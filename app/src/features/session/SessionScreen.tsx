/**
 * Guided session player: walks a routine (or a skill's prehab routine) set by set — animated demo,
 * timer or rep target, rests and side switches — with haptic cues so the phone can sit on the floor.
 * Timers run on wall-clock timestamps; the session pauses itself when the app goes to the background.
 * It's saved after every step (./savedSession): leaving asks first, and it can be continued from the same
 * set later — also when the phone closed the app in between.
 * With a watch (src/features/watch): cues go to the wrist and its buttons come back, and a heart-rate sensor
 * is read all along — it can hold a rest until the trainee has recovered.
 */
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { Badge, EmptyState, Icon, IconButton } from '@/components/ui/primitives';
import { GEAR, TRACK_KINDS, anatomy, check, gearPlan, isCheckSubjectId, isTrackKind, strengthPlan, train, type TrackItem } from '@/data';
import type { Exercise, ExerciseCategory } from '@/domain/schema';
import { entryIn, readOneExercise } from '@/features/exercise/context';
import { describeSets } from '@/features/progress/progress';
import { WatchButton } from '@/features/watch/WatchButton';
import { WatchSheet } from '@/features/watch/WatchScreen';
import { announces, cueAt, finishedCue, leadCue, pausedCue, type Cue, type CueButton, type Moved } from '@/features/watch/cues';
import { HOLD_AT, addReading, heartSummary, newHeartLog, restGoesOn } from '@/features/watch/heart';
import { clearCue, cueShown, onCuePress, sendCue } from '@/features/watch/notifications';
import { currentBpm, useSensor, useSensorConnection } from '@/features/watch/sensor';
import { cx } from '@/lib/cx';
import { formatAmount, formatDosage, since } from '@/lib/format';
import { doneFeedback, tapFeedback, tickFeedback } from '@/lib/haptics';
import { goBack, openProgress } from '@/lib/navigation';
import { useBackPress } from '@/lib/useBackPress';
import { dropSession, keepSession, logSavedSession, savedSessionFor, useSavesReady } from '@/store/useSavedSessions';
import { useUserStore, type LoggedSet } from '@/store/useUserStore';
import { useWatchSettings } from '@/store/useWatchSettings';
import { categoryTone, exerciseLabel, palette, toneClass, toneHex } from '@/theme/semantic';
import {
  applyCheckRules,
  buildSession,
  formatClock,
  lo,
  formatMinutes,
  orderItems,
  sessionSeconds,
  stepSeconds,
  type CheckFinding,
  type SessionChange,
  type SessionItem,
  type SessionStep,
  type WorkStep,
} from './buildSession';
import { REST_TITLE, turnLabel, workAt, workLabel } from './labels';
import { fromSaved, placeIn, toSaved, type SavedSession, type SessionProgress } from './savedSession';
import { sourceTitle } from './sourceTitle';
import { formatWeight, heavier, lastSets, lighter, readyFor, type Load } from './weights';

interface Source {
  title: string;
  items: SessionItem[];
  /** What the check rules changed (skipped / swapped exercises), shown at the start. */
  changes: SessionChange[];
}

/** Every saved check, re-scored, as findings for the session rules (read once, when the session is built). */
function savedFindings(): CheckFinding[] {
  const out: CheckFinding[] = [];
  for (const [subjectId, saved] of Object.entries(useUserStore.getState().checks)) {
    if (!isCheckSubjectId(subjectId)) continue;
    const r = check.result(subjectId, saved.answers);
    if (!r || (!r.stoppedBy && !r.assessFirst)) continue;
    const subjectName = anatomy.structure(subjectId as never)?.name ?? anatomy.painZone(subjectId as never)?.name ?? 'pain';
    out.push({ subjectId, subjectName, completedAt: saved.completedAt, stoppedBy: r.stoppedBy, assessFirst: r.assessFirst });
  }
  return out;
}

/** Applies the check rules to a source's exercises. */
function withRules(title: string, items: SessionItem[], planSubjectId?: string): Source {
  const ruled = applyCheckRules(items, savedFindings(), {
    now: Date.now(),
    regionOf: (sid) => anatomy.structure(sid)?.regionId,
    exercise: (eid) => anatomy.exercise(eid),
    planSubjectId,
  });
  return { title, items: ruled.items, changes: ruled.changes };
}

const asItem = ({ exercise, dosage, block, note }: TrackItem): SessionItem => ({ exercise, dosage, ...(block !== undefined ? { block } : {}), ...(note ? { note } : {}) });

function useSource(id: string): Source | null {
  const routine = useUserStore((s) => s.routines.find((r) => r.id === id));
  const saved = useUserStore((s) => (id.startsWith('ck_') ? s.checks[id.slice(3)] : undefined));
  return useMemo(() => {
    if (id.startsWith('ck_')) {
      // The plan from a guided check, re-scored from its saved answers.
      const subjectId = id.slice(3);
      if (!saved || !isCheckSubjectId(subjectId)) return null;
      const result = check.result(subjectId, saved.answers);
      if (!result?.items.length) return null;
      const name = anatomy.structure(subjectId as never)?.name ?? anatomy.painZone(subjectId as never)?.name ?? '';
      return withRules(`Your plan · ${name}`, result.items, subjectId);
    }
    if (id.startsWith('ex_')) {
      // One exercise from its page, with the dose of the plan it was opened from.
      const one = readOneExercise(id);
      const exercise = anatomy.exercise(one.id);
      if (!exercise) return null;
      const entry = entryIn(one.context, one.id, useUserStore.getState().routines);
      return withRules(exercise.name, [{ exercise, dosage: entry?.dosage ?? exercise.dosage, ...(entry?.note ? { note: entry.note } : {}) }]);
    }
    if (id.startsWith('sk_')) {
      const skill = anatomy.skill(id as never);
      if (!skill) return null;
      const entries = [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability];
      const items = entries
        .map((e) => {
          const exercise = anatomy.exercise(e.exerciseId);
          return exercise ? { exercise, dosage: e.dosage ?? exercise.dosage, ...(e.note ? { note: e.note } : {}) } : null;
        })
        .filter((x): x is SessionItem => x !== null);
      return withRules(`${skill.name} prehab`, orderItems(items));
    }
    if (id.startsWith('st_')) {
      // A muscle's Strengthen card: its strengthening drills (or the ones to train instead), or those with the equipment
      // at hand ("st_mus_deltoid~bands.barbell").
      const [muscle, chosen = ''] = id.slice(3).split('~');
      const structure = anatomy.structure(muscle as never);
      if (!structure) return null;
      const gear = GEAR.filter((g) => chosen.split('.').includes(g));
      const plan = strengthPlan(structure.id);
      const drills = gear.length ? gearPlan(structure.id, gear) : plan.drills.length ? plan.drills : plan.instead;
      if (!drills.length) return null;
      return withRules(sourceTitle(id, []), orderItems(drills.map((exercise) => ({ exercise, dosage: exercise.dosage }))));
    }
    if (id.startsWith('tr_')) {
      // One Train track at the trainee's level (level 1 until they've tested or picked one).
      const plan = train.plan(id, useUserStore.getState().trackLevels[id]?.level ?? 1);
      if (!plan?.items.length) return null;
      return withRules(`${plan.track.name} · Level ${plan.level.level}`, orderItems(plan.items.map(asItem)));
    }
    if (id.startsWith('tk_')) {
      // Every track of one kind the trainee has a level for, as one session.
      const kind = id.slice(3);
      const info = TRACK_KINDS.find((k) => k.kind === kind);
      // Training days run one at a time, each as its own track.
      if (!isTrackKind(kind) || !info || info.days) return null;
      const { plans, items } = train.kindPlan(kind, useUserStore.getState().trackLevels);
      if (!items.length) return null;
      return withRules(`${info.label} · ${plans.length} track${plans.length === 1 ? '' : 's'}`, orderItems(items.map(asItem)));
    }
    if (!routine) return null;
    const items = routine.items
      .map((i) => {
        const exercise = anatomy.exercise(i.exerciseId);
        return exercise ? { exercise, dosage: i.dosage ?? exercise.dosage } : null;
      })
      .filter((x): x is SessionItem => x !== null);
    return withRules(routine.name, orderItems(items));
    // Built once per session: editing the routine mid-session must not reshuffle the steps.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
}

/** How far a − or + held down goes at most: past the heaviest dumbbell, or 110 kg more on a bar. */
const HOLD_STEPS = 45;
/** A hold let go before this (s) wasn't one. */
const MIN_HOLD = 3;
/** Rests this long (s) inside a superset or circuit may wait for the heart rate; shorter ones are part of its pace. */
const FULL_REST = 45;

/** Time-limited steps end by themselves; rep steps wait for "Done". */
const timedLength = (s: SessionStep): number | null => (s.kind === 'work' && s.mode === 'reps' ? null : stepSeconds(s));

const toneOf = (c: ExerciseCategory) => categoryTone[c] as 'pain' | 'mob' | 'stab';
/** Done with dumbbells or a barbell. */
const loadOf = (e: Exercise): Load | undefined => (e.category === 'stability' ? e.weight : undefined);
const LOAD_LABEL: Record<Load, string> = { each: 'Each dumbbell', one: 'Dumbbell', bar: 'Bar + plates' };
const nameOf = (w: WorkStep): string => anatomy.exercise(w.exerciseId)?.name ?? 'Next exercise';

export default function SessionScreen() {
  const params = useLocalSearchParams<{ id?: string; resume?: string }>();
  // The saves load within milliseconds, normally long before any session is opened.
  return useSavesReady() ? <Session id={String(params.id ?? '')} resume={params.resume === '1'} /> : <View className="flex-1 bg-ink-950" />;
}

function Session({ id, resume }: { id: string; resume: boolean }) {
  const source = useSource(id);
  const steps = useMemo(() => (source ? buildSession(source.items) : []), [source]);
  const insets = useSafeAreaInsets();
  useKeepAwake();
  // This session, if it was left before the end. Read once: the player's own saves mustn't bring the question back.
  const [saved] = useState(() => savedSessionFor(id));
  const [choice, setChoice] = useState<'ask' | 'continue' | 'fresh'>(!saved ? 'fresh' : resume ? 'continue' : 'ask');
  const from = useMemo((): SessionProgress | null => {
    if (!saved || !steps.length) return null;
    return { ...fromSaved(saved, steps), seconds: saved.seconds, painBefore: saved.painBefore, heart: saved.heart };
  }, [saved, steps]);

  if (!source || !steps.length) {
    const ruledOut = !!source?.changes.length;
    return (
      <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top + 12 }}>
        <View className="px-4">
          <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
        </View>
        <View className="gap-3 p-4">
          <EmptyState
            icon="list-outline"
            title="Nothing to run"
            body={
              ruledOut
                ? 'Every exercise here was left out because of your recent checks.'
                : id.startsWith('tk_')
                  ? 'Take the level test on a track first — this session trains every track you have a level for.'
                  : 'This routine is empty or was deleted. “Add to routine” on any exercise puts it there.'
            }
          />
          {ruledOut ? <ChangesCard changes={source.changes} /> : null}
        </View>
      </View>
    );
  }
  if (choice === 'ask' && saved && from) {
    const place = placeIn(steps, from.index);
    return (
      <View className="flex-1 bg-ink-950 px-4" style={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }}>
        <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
        <View className="flex-1 items-center justify-center gap-4">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-stab/15">
            <Icon name="bookmark" size={36} color={toneHex.stab} />
          </View>
          <Text accessibilityRole="header" className="text-center text-2xl font-bold text-fg">
            Continue where you left off?
          </Text>
          <View className="gap-1">
            <Text className="text-center text-sm font-semibold text-fg-muted">{source.title}</Text>
            <Text className="text-center text-sm text-fg-muted">
              Stopped at step {place.at} of {place.of} · about {formatMinutes(place.left)} left · {since(saved.savedAt)}
            </Text>
          </View>
          <View className="mt-2 w-full gap-2.5">
            <Pressable
              onPress={() => setChoice('continue')}
              accessibilityRole="button"
              className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3.5 active:opacity-80"
            >
              <Icon name="play" size={18} color={palette.ink['950']} />
              <Text className="text-base font-bold text-ink-950">Continue</Text>
            </Pressable>
            {/* The save stays until the new run has a step of its own, so a stray tap here loses nothing. */}
            <Pressable
              onPress={() => setChoice('fresh')}
              accessibilityRole="button"
              className="items-center rounded-xl border border-ink-600 py-3.5 active:opacity-70"
            >
              <Text className="text-base font-semibold text-fg-muted">Start over</Text>
            </Pressable>
          </View>
        </View>
      </View>
    );
  }
  return <Player id={id} source={source} steps={steps} from={choice === 'continue' ? from : null} replaces={choice === 'fresh' ? saved : null} />;
}

interface PlayerProps {
  id: string;
  source: Source;
  steps: SessionStep[];
  /** Continue from here. */
  from: SessionProgress | null;
  /** The saved session this run was started over: it goes into the history once this run has a step of its own. */
  replaces: SavedSession | null;
}

function Player({ id, source, steps, from, replaces }: PlayerProps) {
  const insets = useSafeAreaInsets();
  const logSession = useUserStore((s) => s.logSession);
  const annotateSession = useUserStore((s) => s.annotateSession);
  const setWeight = useUserStore((s) => s.setWeight);
  const weights = useUserStore((s) => s.weights);
  /** The sessions before this one. */
  const [history] = useState(() => useUserStore.getState().sessions);
  const restUnder = useWatchSettings((s) => s.restUnder);
  useSensorConnection();
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  // Mutable session clock (read by the ticking interval without stale closures).
  const [st] = useState(() => {
    const now = Date.now();
    const index = from?.index ?? 0;
    // A continued session waits for Play before a timer runs; a rep set has no timer to wait for.
    const waiting = !!from && timedLength(steps[index] as SessionStep) !== null;
    return {
      index,
      /** When the session would have started had there been no pauses. */
      startedAt: now - (from?.seconds ?? 0) * 1000,
      stepStart: now,
      pausedAt: waiting ? now : (null as number | null),
      waiting,
      extra: 0,
      lastBeep: -1,
      lastPhase: -1,
      finishedAt: null as number | null,
      /** Logged work steps by step index (redoing a step after "Previous" overwrites it). */
      logged: new Map<number, LoggedSet>(from?.logged),
      painBefore: from?.painBefore,
      /** `completedAt` of the logged session — the key for the end-of-session notes. */
      logKey: null as number | null,
      /** When "Leave the session?" last opened. */
      askedAt: 0,
      /** The trainee chose to leave: the screen is closing, nothing more to save. */
      left: false,
      replaces,
      /** Names this run on its cues: a button pressed on an earlier session's cue is not for this one. */
      run: now,
      /** The last step the watch has announced, where the session was at its last cue, and the step that one is about. */
      told: -1,
      saidAt: -1,
      about: -1,
      /** Something happened while the session stood still: going on, the watch may need its cue again. */
      quiet: false,
      heart: newHeartLog(from?.heart),
      /** When the last logged reading came in. */
      heardAt: 0,
      /** A rest that waits for the heart rate to come down: on = waiting, over = it goes on counting. */
      hold: 'no' as 'no' | 'on' | 'over',
    };
  });
  const [notes, setNotes] = useState<{ painBefore?: number; painAfter?: number; rpe?: number }>({ painBefore: from?.painBefore });
  const [showHow, setShowHow] = useState(false);
  /** What the trainee says they did in the step `at` (a set of reps). */
  const [counted, setCounted] = useState<(Count & { at: number }) | null>(null);
  /** The watch settings, open over the session; whether it was running before. */
  const [sheet, setSheet] = useState<'closed' | 'was running' | 'was paused'>('closed');

  const step = steps[st.index] as SessionStep;
  const finished = st.finishedAt !== null;

  /** Records the current work step as done (or skipped) before moving on. */
  const record = (how: 'auto' | 'done' | 'skip', done?: { reps?: number; rir?: number }) => {
    const s = steps[st.index] as SessionStep;
    if (s.kind !== 'work') return;
    const now = st.pausedAt ?? Date.now();
    const held = Math.round((now - st.stepStart) / 1000);
    const entry: LoggedSet = { exerciseId: s.exerciseId, n: s.n, ...(s.side ? { side: s.side } : {}) };
    if (s.mode === 'reps') {
      if (how === 'skip') entry.skipped = true;
      else entry.reps = done?.reps ?? lo(s.reps);
      if (done?.rir !== undefined) entry.rir = done.rir;
      const exercise = anatomy.exercise(s.exerciseId);
      const kg = exercise && loadOf(exercise) ? useUserStore.getState().weights[s.exerciseId] : undefined;
      if (kg !== undefined && !entry.skipped) entry.kg = kg;
    } else if (s.mode === 'cycle') {
      entry.reps = how === 'auto' ? s.reps : Math.min(s.reps, Math.floor(held / (s.hold + s.relax)));
      entry.holdSec = s.hold;
      if (how === 'skip' || !entry.reps) entry.skipped = true;
    } else {
      entry.holdSec = how === 'auto' ? s.seconds + st.extra : Math.min(held, s.seconds + st.extra);
      if (s.moving) entry.moving = true;
      if (how === 'skip' || entry.holdSec < MIN_HOLD) entry.skipped = true;
    }
    st.logged.set(st.index, entry);
  };

  /** Time trained so far, pauses left out. */
  const trainedSeconds = () => ((st.finishedAt ?? st.pausedAt ?? Date.now()) - st.startedAt) / 1000;

  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const setsDone = () => [...st.logged.values()].filter((x) => !x.skipped).length;

  /** Sends a cue to the watch, if there is one to send and the trainee wants them. */
  const tell = (cue: Cue | null) => {
    if (!cue || !useWatchSettings.getState().buzz) return;
    st.told = announces(cue) ?? st.told;
    st.saidAt = st.index;
    st.about = cue.step ?? -1;
    sendCue(cue, st.run);
  };

  /** Saves the session as it stands, once there is a step to save. */
  const save = () => {
    if (st.finishedAt !== null || st.left || !st.logged.size) return;
    if (st.replaces) logSavedSession(st.replaces);
    st.replaces = null;
    keepSession(
      toSaved(
        { id, title: source.title },
        steps,
        { index: st.index, logged: st.logged, seconds: trainedSeconds(), painBefore: st.painBefore, heart: heartSummary(st.heart) },
        Date.now(),
      ),
    );
  };

  const goTo = (next: number, moved: Moved) => {
    if (next >= steps.length) {
      st.finishedAt = st.pausedAt ?? Date.now();
      const sets = [...st.logged.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      const heart = heartSummary(st.heart);
      if (st.replaces) logSavedSession(st.replaces);
      st.logKey = logSession(id, trainedSeconds(), { title: source.title, painBefore: st.painBefore, sets, of: workTotal, heart });
      dropSession(id);
      if (moved === 'phone') clearCue();
      else tell(finishedCue(trainedSeconds(), setsDone(), heart?.avg));
      doneFeedback();
      AccessibilityInfo.announceForAccessibility('Session complete');
      rerender();
      return;
    }
    const now = Date.now();
    // Going back, a step that was announced before is news again.
    if (next <= st.index) st.told = -1;
    st.index = Math.max(0, next);
    st.stepStart = now;
    if (st.pausedAt !== null) {
      st.startedAt += now - st.pausedAt;
      st.pausedAt = now;
    }
    st.extra = 0;
    st.lastBeep = -1;
    st.lastPhase = -1;
    st.hold = 'no';
    save();
    const cue = st.pausedAt === null ? cueAt(steps, st.index, moved, st.told, nameOf) : null;
    if (st.pausedAt !== null) st.quiet = true;
    if (cue) tell(cue);
    // Nothing to say — but a step that’s behind shouldn’t stay on the watch with a button that does nothing.
    else if (st.about !== workAt(steps, st.index)) clearCue(st.run);
    if (moved === 'phone') tapFeedback();
    else doneFeedback();
    const s = steps[st.index] as SessionStep;
    const ex = anatomy.exercise(s.exerciseId);
    AccessibilityInfo.announceForAccessibility(
      s.kind === 'rest' ? `${REST_TITLE[s.reason]}, ${s.seconds} seconds` : `${ex?.name ?? 'Exercise'}, ${workLabel(s)}`,
    );
    rerender();
  };

  const pause = () => {
    if (st.pausedAt === null) st.pausedAt = Date.now();
    rerender();
  };
  const resume = () => {
    if (st.pausedAt !== null) {
      const pausedFor = Date.now() - st.pausedAt;
      st.stepStart += pausedFor;
      st.startedAt += pausedFor;
      st.pausedAt = null;
    }
    // The watch may know nothing of this step yet, or show something else.
    const shown = cueShown(st.run) && (st.told === st.index || st.saidAt === st.index);
    if ((st.waiting || st.quiet) && !shown) {
      const s = steps[st.index] as SessionStep;
      const left = stepSeconds(s) + st.extra - (Date.now() - st.stepStart) / 1000;
      tell(cueAt(steps, st.index, 'start', -1, nameOf, s.kind === 'rest' ? left : undefined));
    }
    st.waiting = false;
    st.quiet = false;
    rerender();
  };

  // Clock: drives timers, countdown haptics and auto-advance.
  useEffect(() => {
    const timer = setInterval(() => {
      if (st.finishedAt !== null || st.pausedAt !== null) return;
      const s = steps[st.index] as SessionStep;
      const len = timedLength(s);
      const sensor = useSensor.getState();
      const bpm = currentBpm(sensor, Date.now());
      if (bpm !== null && sensor.at !== st.heardAt) {
        st.heardAt = sensor.at;
        addReading(st.heart, trainedSeconds(), bpm);
      }
      if (len !== null) {
        let remaining = len + st.extra - (Date.now() - st.stepStart) / 1000;
        // Rests between sets and exercises can wait for the heart rate: held just before the 3-2-1, then let go once.
        const mayWait = s.kind === 'rest' && (s.reason === 'set' || s.reason === 'exercise' || (s.reason === 'turn' && s.seconds >= FULL_REST));
        if (mayWait && remaining <= HOLD_AT && st.hold !== 'over') {
          if (restGoesOn(bpm, useWatchSettings.getState().restUnder, st.extra)) {
            st.hold = 'on';
            st.extra += HOLD_AT - remaining;
            remaining = HOLD_AT;
            // However the next set was announced, its start is now later: that will be worth a buzz.
            st.told = -1;
          } else st.hold = 'over';
        }
        tell(leadCue(steps, st.index, remaining, st.told, nameOf));
        const whole = Math.ceil(remaining);
        if (whole >= 1 && whole <= 3 && whole !== st.lastBeep) {
          st.lastBeep = whole;
          tickFeedback();
        }
        if (s.kind === 'work' && s.mode === 'cycle') {
          // A tap at every hold ↔ relax change.
          const t = (Date.now() - st.stepStart) / 1000;
          const period = s.hold + s.relax;
          const phase = Math.floor(t / period) * 2 + (t % period >= s.hold ? 1 : 0);
          if (phase !== st.lastPhase && st.lastPhase !== -1) tickFeedback();
          st.lastPhase = phase;
        }
        if (remaining <= 0) {
          record('auto');
          goTo(st.index + 1, 'timer');
          return;
        }
      }
      rerender();
    }, 200);
    return () => clearInterval(timer);
    // The interval reads the mutable clock `st`; it only needs to start once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Leaving the app pauses the session (timers would otherwise race on return) and saves it: the phone may
  // close an app in the background at any time.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (st.finishedAt !== null || st.left) return;
      if (state === 'active') {
        // Here again: Play is on the screen, so the watch needn't ask for it.
        if (st.quiet) clearCue(st.run);
        return;
      }
      if (st.pausedAt === null) {
        tell(pausedCue);
        st.quiet = true;
      }
      pause();
      save();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** A button pressed on the watch does what the same button does here. */
  const pressed = useRef<(press: { button: CueButton; run: number; step: number }) => void>(() => undefined);
  pressed.current = ({ button, run, step: about }) => {
    // In the background no timer runs: what the watch shows then has no buttons.
    if (run !== st.run || st.finishedAt !== null || st.left || AppState.currentState !== 'active') return;
    const target = workAt(steps, st.index);
    // An older cue: the session has moved on.
    if (about !== target) return;
    if (st.pausedAt !== null) resume();
    const work = steps[target] as WorkStep;
    if (st.index !== target && (button === 'start' || work.mode !== 'reps')) return goTo(target, 'watch');
    if (button !== 'done') return;
    // "Done" in the rest before a set: it was started early.
    if (st.index !== target) {
      st.index = target;
      st.stepStart = Date.now();
      st.extra = 0;
    }
    record('done');
    goTo(target + 1, 'watch');
  };
  // The watch: the first cue, its buttons, and nothing left on it afterwards.
  useEffect(() => {
    if (st.pausedAt === null) tell(cueAt(steps, st.index, 'start', st.told, nameOf));
    const stop = onCuePress((press) => pressed.current(press));
    return () => {
      stop();
      clearCue(st.run);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Asks with the clock stopped. "Keep going" — or closing the question — goes on as before (`stay`). */
  const ask = (title: string, message: string, buttons: (stay: () => void) => Parameters<typeof Alert.alert>[2]) => {
    const now = Date.now();
    if (now - st.askedAt < 600) return; // a second Back before the question is up
    st.askedAt = now;
    const wasPaused = st.pausedAt !== null;
    pause();
    const stay = () => {
      if (!wasPaused) resume();
    };
    Alert.alert(title, message, buttons(stay), { cancelable: true, onDismiss: stay });
  };

  /** The back button, and Android's Back (its button or an edge swipe): never closes a session without asking. */
  const confirmLeave = () => {
    const leave = (how: 'save' | 'discard' | 'nothing to save') => {
      if (how === 'save') save();
      if (how === 'discard') dropSession(id);
      st.left = true;
      goBack();
    };
    const { at, of } = placeIn(steps, st.index);
    // Android shows at most three buttons, the last one as the main action.
    if (st.logged.size) {
      ask('Leave the session?', `You’re at step ${at} of ${of}. Save it to continue from here later — it waits on the Train tab.`, (stay) => [
        { text: 'Discard', style: 'destructive', onPress: () => leave('discard') },
        { text: 'Keep going', style: 'cancel', onPress: stay },
        { text: 'Save & leave', onPress: () => leave('save') },
      ]);
    } else {
      ask('Leave the session?', 'No step is done yet, so there’s nothing to save.', (stay) => [
        { text: 'Keep going', style: 'cancel', onPress: stay },
        { text: 'Leave', onPress: () => leave('nothing to save') },
      ]);
    }
  };
  /** Ends the session early: the finish screen (pain after, effort), with what was done logged. */
  const confirmFinish = () =>
    ask('Finish the session here?', `${setsDone()} of ${workTotal} sets done. They go into your history and graphs.`, (stay) => [
      { text: 'Keep going', style: 'cancel', onPress: stay },
      { text: 'Finish', onPress: () => goTo(steps.length, 'phone') },
    ]);
  useBackPress(() => {
    if (finished) return false;
    confirmLeave();
    return true;
  });

  if (finished) {
    const minutes = formatMinutes(trainedSeconds());
    const done = setsDone();
    const heart = heartSummary(st.heart);
    return (
      // A key of its own: this scroll view isn't the player's, and starts at the top.
      <View key="finish" className="flex-1 bg-ink-950">
        {/* Centred, and scrolls when it doesn't fit: a small phone, or large text. */}
        <ScrollView
          contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: 20, paddingHorizontal: 24, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }}
        >
          <View className="h-20 w-20 items-center justify-center rounded-full bg-mob/15">
            <Icon name="checkmark-done" size={40} color={toneHex.mob} />
          </View>
          <Text accessibilityRole="header" className="text-center text-2xl font-bold text-fg">
            Session complete
          </Text>
          <Text className="text-center text-sm text-fg-muted">
            {source.title} · {minutes} · {done < workTotal ? `${done} of ${workTotal}` : done} set{workTotal === 1 ? '' : 's'}
          </Text>
          {heart ? (
            <View className="flex-row items-center gap-1.5">
              <Icon name="heart" size={14} color={palette.fg.muted} />
              <Text className="text-sm text-fg-muted">
                Average {heart.avg} · highest {heart.max} bpm
              </Text>
            </View>
          ) : null}
          {source.items.some((i) => i.exercise.category === 'release') ? (
            <Text className="text-center text-xs leading-4 text-fg-faint">
              Re-test a stiff or sore spot now — the change right after release is the best sign you worked the right place.
            </Text>
          ) : null}
          <ScoreRow
            label="Pain now (0–10)"
            from={0}
            to={10}
            value={notes.painAfter}
            onPick={(v) => {
              setNotes((n) => ({ ...n, painAfter: v }));
              if (st.logKey !== null) annotateSession(st.logKey, { painAfter: v });
            }}
          />
          <ScoreRow
            label="How hard was it? (RPE 1–10)"
            from={1}
            to={10}
            value={notes.rpe}
            onPick={(v) => {
              setNotes((n) => ({ ...n, rpe: v }));
              if (st.logKey !== null) annotateSession(st.logKey, { rpe: v });
            }}
          />
          {st.painBefore !== undefined && notes.painAfter !== undefined ? (
            <Text className="text-center text-xs text-fg-muted">
              Pain {st.painBefore} → {notes.painAfter}
              {notes.painAfter > st.painBefore ? ' · worse: ease off the dose next time, and redo the check if it keeps rising.' : notes.painAfter < st.painBefore ? ' · better.' : ' · no change.'}
            </Text>
          ) : null}
          <View className="mt-2 flex-row flex-wrap items-center justify-center gap-3">
            <Pressable
              onPress={openProgress}
              accessibilityRole="button"
              className="rounded-full border border-ink-600 px-5 py-3 active:opacity-70"
            >
              <Text className="text-base font-semibold text-fg-muted">See your progress</Text>
            </Pressable>
            <Pressable onPress={goBack} accessibilityRole="button" className="rounded-full bg-stab px-8 py-3 active:opacity-80">
              <Text className="text-base font-bold text-ink-950">Done</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    );
  }

  const paused = st.pausedAt !== null;
  const elapsed = ((st.pausedAt ?? Date.now()) - st.stepStart) / 1000;
  const len = timedLength(step);
  const total = len === null ? null : len + st.extra;
  const remaining = total === null ? null : Math.max(0, total - elapsed);
  const exercise = anatomy.exercise(step.exerciseId) as Exercise;
  const left = sessionSeconds(steps, st.index + 1) + (remaining ?? stepSeconds(step));
  const workIndex = steps.slice(0, st.index + 1).filter((s) => s.kind === 'work').length;
  const nextWork = step.kind === 'rest' ? (steps.slice(st.index + 1).find((s) => s.kind === 'work') as WorkStep | undefined) : undefined;
  const tone = toneOf(exercise.category);
  // The plan's own word on it, and how its reps are counted.
  const planned = step.kind === 'work' ? source.items[step.item] : undefined;
  const note = [planned?.note, planned && planned.dosage.kind !== 'release' ? planned.dosage.note : undefined].filter(Boolean).join(' ');
  const load = loadOf(exercise);
  const kg = load ? weights[exercise.id] : undefined;
  // What to beat: the same exercise the last time it was trained.
  const before = step.kind === 'work' && step.mode === 'reps' && exercise.category === 'stability' ? lastSets(history, exercise.id) : [];
  const ready = step.kind === 'work' && step.mode === 'reps' && load ? readyFor(before, step.reps, step.of, load) : undefined;
  // A hold let go early: "Done at 14 s" logs the time really held (skipping it would leave it out of the graphs).
  const heldReps = step.kind === 'work' && step.mode === 'cycle' ? Math.min(step.reps, Math.floor(elapsed / (step.hold + step.relax))) : 0;
  const early =
    step.kind !== 'work' || exercise.category === 'release'
      ? null
      : step.mode === 'timer' && elapsed >= MIN_HOLD
        ? `Done at ${Math.round(elapsed)} s`
        : step.mode === 'cycle' && heldReps > 0
          ? `Done after ${heldReps}`
          : null;
  // Reps (null for a timed step): the target's lower bound until the trainee says otherwise.
  const target = step.kind === 'work' && step.mode === 'reps' ? lo(step.reps) : null;
  const count: Count = counted?.at === st.index ? counted : { reps: target ?? 0 };
  const doneEarly = () => {
    record('done');
    goTo(st.index + 1, 'phone');
  };
  const openSheet = () => {
    tapFeedback();
    setSheet(paused ? 'was paused' : 'was running');
    st.quiet = true;
    pause();
  };
  const closeSheet = () => {
    setSheet('closed');
    if (sheet === 'was running') resume();
  };

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 20, paddingHorizontal: 16, gap: 14 }}>
        {/* Header */}
        <View className="flex-row items-center gap-3">
          <IconButton icon="chevron-back" onPress={confirmLeave} accessibilityLabel="Leave the session" />
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base font-bold text-fg">
              {source.title}
            </Text>
            <Text className="text-xs text-fg-faint">
              {workIndex} of {workTotal} · about {formatMinutes(left)} left
            </Text>
          </View>
          <WatchButton onPress={openSheet} />
        </View>
        <View className="h-1.5 overflow-hidden rounded-full bg-ink-700" accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: st.index }}>
          <View className="h-full rounded-full bg-stab" style={{ width: `${(st.index / steps.length) * 100}%` }} />
        </View>

        {st.index === 0 && st.logged.size === 0 ? (
          <>
            {source.changes.length ? <ChangesCard changes={source.changes} /> : null}
            <ScoreRow
              label="Pain right now (0–10, optional)"
              from={0}
              to={10}
              value={notes.painBefore}
              onPick={(v) => {
                st.painBefore = v;
                setNotes((n) => ({ ...n, painBefore: v }));
              }}
            />
          </>
        ) : null}

        {/* What now */}
        {step.kind === 'rest' ? (
          <View className="gap-1">
            <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">{REST_TITLE[step.reason]}</Text>
            <Text className="text-xl font-bold text-fg">Up next: {exercise.name}</Text>
            {nextWork ? <Text className="text-sm text-fg-muted">{[workLabel(nextWork), kg !== undefined ? formatWeight(kg, load) : null].filter(Boolean).join(' · ')}</Text> : null}
          </View>
        ) : (
          <View className="gap-1">
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Badge label={exerciseLabel(exercise)} tone={tone} />
              <Text className="text-xs font-semibold text-fg-muted">{[workLabel(step), turnLabel(step)].filter(Boolean).join(' · ')}</Text>
            </View>
            <Text className="text-xl font-bold text-fg">{exercise.name}</Text>
            <Text className="text-xs text-fg-faint">{formatDosage(planned?.dosage ?? exercise.dosage, exercise.category === 'release' ? exercise.technique : undefined)}</Text>
            {note ? <Text className="text-xs italic leading-4 text-fg-muted">{note}</Text> : null}
          </View>
        )}

        {/* No key: one demo (and one 3D view) for the whole session; it switches exercise and side in place. */}
        <ExerciseDemo
          exerciseId={step.exerciseId}
          tone={tone}
          aspect={1.35}
          mirror={(step.kind === 'work' ? step.side : nextWork?.side) === 'left'}
          active={!paused}
          controls="compact"
        />

        {/* Timer / reps */}
        <StepPanel
          key={st.index}
          step={step}
          elapsed={elapsed}
          remaining={remaining}
          total={total}
          tone={tone}
          askRir={exercise.category === 'stability'}
          waitingFor={st.hold === 'on' ? restUnder : null}
          count={count}
          onCount={(c) => setCounted({ ...c, at: st.index })}
          load={load}
          kg={kg}
          onWeight={(v) => setWeight(exercise.id, v)}
          lastTime={before.length ? `Last time: ${describeSets(before.filter((s) => s.side !== 'left'))}` : null}
          goUp={ready !== undefined && (kg ?? 0) < ready ? ready : null}
        />

        {total !== null && step.kind === 'work' ? (
          <View className="flex-row justify-center gap-2.5">
            <Pressable
              onPress={() => {
                st.extra += 15;
                tapFeedback();
                rerender();
              }}
              accessibilityRole="button"
              accessibilityLabel="Add 15 seconds"
              className="rounded-full border border-ink-600 px-4 py-2 active:opacity-70"
            >
              <Text className="text-xs font-semibold text-fg-muted">+15 s</Text>
            </Pressable>
            {early ? (
              <Pressable onPress={doneEarly} hitSlop={6} accessibilityRole="button" className="rounded-full border border-ink-600 px-4 py-2 active:opacity-70">
                <Text className="text-xs font-semibold tabular-nums text-fg-muted">{early}</Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
        {paused ? (
          <Text className="text-center text-xs font-semibold text-caution">{st.waiting ? 'Welcome back — press play when you’re ready' : 'Paused'}</Text>
        ) : null}

        {/* How to */}
        <Pressable
          onPress={() => setShowHow((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showHow }}
          className="flex-row items-center justify-between rounded-xl border border-ink-700 bg-ink-900 px-3 py-2.5 active:opacity-80"
        >
          <Text className="text-sm font-semibold text-fg">How to do it</Text>
          <Icon name={showHow ? 'chevron-up' : 'chevron-down'} size={16} color={palette.fg.faint} />
        </Pressable>
        {showHow ? (
          <View className="gap-2.5 rounded-xl border border-ink-700 bg-ink-900 p-3">
            <Text className="text-sm leading-5 text-fg">{exercise.setup}</Text>
            {exercise.steps.map((s, i) => (
              <View key={s.text} className="flex-row gap-2.5">
                <Text className="w-4 text-xs font-bold text-fg-faint">{i + 1}</Text>
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm leading-5 text-fg">{s.text}</Text>
                  {s.cue ? <Text className="text-xs italic leading-4 text-stab">{s.cue}</Text> : null}
                </View>
              </View>
            ))}
          </View>
        ) : null}

        {st.logged.size ? (
          <Pressable onPress={confirmFinish} hitSlop={6} accessibilityRole="button" className="flex-row items-center justify-center gap-1.5 py-2 active:opacity-70">
            <Icon name="flag-outline" size={14} color={palette.fg.faint} />
            <Text className="text-xs font-semibold text-fg-faint">Finish here</Text>
          </Pressable>
        ) : null}
      </ScrollView>
      {/* Controls: always in reach, however far the page is scrolled. */}
      <View className="flex-row items-center justify-center gap-4 border-t border-ink-700 bg-ink-900 px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
        <RoundButton icon="play-skip-back" label="Previous step" onPress={() => goTo(st.index - 1, 'phone')} disabled={st.index === 0} />
        {target === null ? null : (
          <Pressable
            onPress={() => {
              record('done', { reps: count.reps, rir: count.rir });
              goTo(st.index + 1, 'phone');
            }}
            accessibilityRole="button"
            accessibilityLabel="Done, next step"
            className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-stab active:opacity-80"
          >
            <Icon name="checkmark" size={20} color={palette.ink['950']} />
            <Text className="text-lg font-bold text-ink-950">Done</Text>
          </Pressable>
        )}
        <Pressable
          onPress={paused ? resume : pause}
          accessibilityRole="button"
          accessibilityLabel={paused ? 'Resume' : 'Pause'}
          className={cx('items-center justify-center rounded-full bg-fg active:opacity-80', target === null ? 'h-14 w-24' : 'h-12 w-12')}
        >
          <Icon name={paused ? 'play' : 'pause'} size={target === null ? 26 : 20} color={palette.ink['950']} />
        </Pressable>
        <RoundButton
          icon="play-skip-forward"
          label={step.kind === 'rest' ? 'Skip the rest' : 'Skip this step'}
          onPress={() => {
            record('skip');
            goTo(st.index + 1, 'phone');
          }}
        />
      </View>
      <WatchSheet visible={sheet !== 'closed'} onClose={closeSheet} />
    </View>
  );
}

/** What was done in a set of reps: how many, and how many were left in the tank. */
interface Count {
  reps: number;
  rir?: number;
}

function RoundButton({ icon, label, onPress, disabled }: { icon: 'play-skip-back' | 'play-skip-forward'; label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      className={cx('h-12 w-12 items-center justify-center rounded-full border border-ink-600 bg-ink-850 active:opacity-70', disabled && 'opacity-40')}
    >
      <Icon name={icon} size={20} color={palette.fg.DEFAULT} />
    </Pressable>
  );
}

function StepPanel({
  step,
  elapsed,
  remaining,
  total,
  tone,
  askRir,
  waitingFor,
  count: { reps, rir },
  onCount,
  load,
  kg,
  onWeight,
  lastTime,
  goUp,
}: {
  step: SessionStep;
  elapsed: number;
  remaining: number | null;
  total: number | null;
  tone: 'pain' | 'mob' | 'stab';
  /** Offer "reps in reserve" (stability sets). */
  askRir: boolean;
  /** This rest goes on until the heart rate is under this. */
  waitingFor: number | null;
  count: Count;
  onCount: (count: Count) => void;
  /** Done with dumbbells or a barbell — and how heavy, once the trainee has said so. */
  load: Load | undefined;
  kg: number | undefined;
  onWeight: (kg: number | undefined) => void;
  /** What was done the last time, and the heavier weight it earned. */
  lastTime: string | null;
  goUp: number | null;
}) {
  const bar = (fraction: number, color: string) => (
    <View className="h-2 w-full overflow-hidden rounded-full bg-ink-700">
      <View className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, fraction * 100))}%`, backgroundColor: color }} />
    </View>
  );

  if (step.kind === 'rest' && waitingFor) {
    return (
      <View className="items-center gap-2 rounded-2xl border border-ink-700 bg-ink-900 p-4">
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">Rest goes on</Text>
        <RestingBpm />
        <Text className="text-center text-sm text-fg-muted">until your heart rate is under {waitingFor} — or skip it when you’re ready</Text>
      </View>
    );
  }
  if (step.kind === 'rest' && remaining !== null && total !== null) {
    return (
      <View className="items-center gap-2 rounded-2xl border border-ink-700 bg-ink-900 p-4" accessible accessibilityLabel={`Rest, ${Math.ceil(remaining)} seconds left`}>
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">Rest</Text>
        <Text className="text-5xl font-bold tabular-nums text-fg">{formatClock(remaining)}</Text>
        {bar(1 - remaining / total, palette.fg.faint)}
      </View>
    );
  }
  if (step.kind === 'work' && step.mode === 'reps') {
    return (
      <View className="items-center gap-3 rounded-2xl border border-ink-700 bg-ink-900 p-4">
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">{step.category === 'release' ? 'Reps on this spot' : 'Reps'}</Text>
        <Text className={cx('text-5xl font-bold tabular-nums', toneClass[tone].text)}>{formatAmount(step.reps)}</Text>
        {step.tempo ? <Text className="text-xs text-fg-muted">Tempo · {step.tempo}</Text> : null}
        <View className="flex-row flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Stepper
            label="Done"
            above={!!load}
            value={String(reps)}
            says={`${reps} reps done`}
            fewer={{ says: 'One rep fewer', onPress: () => onCount({ reps: Math.max(0, reps - 1), rir }) }}
            more={{ says: 'One rep more', onPress: () => onCount({ reps: reps + 1, rir }) }}
          />
          {load ? (
            <Stepper
              label={LOAD_LABEL[load]}
              above
              value={kg === undefined ? '– kg' : formatWeight(kg)}
              says={kg === undefined ? 'No weight logged' : `Weight: ${formatWeight(kg, load)}`}
              fewer={{ says: 'Lighter', onPress: () => onWeight(lighter(kg, load)) }}
              more={{ says: 'Heavier', onPress: () => onWeight(heavier(kg, load)) }}
            />
          ) : null}
        </View>
        {lastTime ? (
          <Text className="text-center text-xs leading-4 text-fg-faint">
            {lastTime}
            {goUp !== null ? <Text className="font-semibold text-mob"> · time for {formatWeight(goUp)}</Text> : null}
          </Text>
        ) : null}
        {askRir ? (
          <ScoreRow label="Reps left in the tank (RIR)" from={0} to={5} value={rir} onPick={(v) => onCount({ reps, rir: v })} compact lastLabel="5+" />
        ) : null}
      </View>
    );
  }
  if (step.kind === 'work' && step.mode === 'cycle' && total !== null) {
    const period = step.hold + step.relax;
    const rep = Math.min(step.reps, Math.floor(elapsed / period) + 1);
    const inRep = elapsed - (rep - 1) * period;
    const holding = inRep < step.hold;
    const phaseLeft = holding ? step.hold - inRep : period - inRep;
    return (
      <View className="items-center gap-2 rounded-2xl border border-ink-700 bg-ink-900 p-4" accessible accessibilityLabel={`Rep ${rep} of ${step.reps}, ${holding ? 'hold' : 'relax'}`}>
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">
          Rep {rep} of {step.reps}
        </Text>
        <Text className={cx('text-3xl font-bold', holding ? toneClass[tone].text : 'text-fg-muted')}>{holding ? 'Hold' : 'Relax'}</Text>
        <Text className="text-5xl font-bold tabular-nums text-fg">{Math.max(1, Math.ceil(phaseLeft))}</Text>
        {bar(elapsed / total, toneHex[tone])}
      </View>
    );
  }
  if (remaining !== null && total !== null) {
    return (
      <View className="items-center gap-2 rounded-2xl border border-ink-700 bg-ink-900 p-4" accessible accessibilityLabel={`${Math.ceil(remaining)} seconds left`}>
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">{step.kind !== 'work' ? '' : step.category === 'release' ? 'Hold the pressure' : step.mode === 'timer' && step.moving ? 'Keep going' : 'Hold'}</Text>
        <Text className={cx('text-5xl font-bold tabular-nums', toneClass[tone].text)}>{formatClock(remaining)}</Text>
        {bar(elapsed / total, toneHex[tone])}
      </View>
    );
  }
  return null;
}

/** One step of a Stepper — held down, it goes on by itself until it is let go. */
function StepButton({ icon, says, onPress }: { icon: 'add' | 'remove'; says: string; onPress: () => void }) {
  const step = useRef(onPress);
  step.current = onPress;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };
  // The step of the session can end under the finger.
  useEffect(() => stop, []);
  const goOn = () => {
    stop();
    let left = HOLD_STEPS;
    timer.current = setInterval(() => (left-- > 0 ? step.current() : stop()), 120);
  };
  return (
    <Pressable
      onPress={onPress}
      onLongPress={goOn}
      delayLongPress={350}
      onPressOut={stop}
      accessibilityRole="button"
      accessibilityLabel={says}
      hitSlop={6}
      className="h-8 w-8 items-center justify-center rounded-full border border-ink-600 active:opacity-70"
    >
      <Icon name={icon} size={16} color={palette.fg.DEFAULT} />
    </Pressable>
  );
}

/** − value +, with its name beside it, or `above` when two of them stand next to each other. */
function Stepper({
  label,
  above,
  value,
  says,
  fewer,
  more,
}: {
  label: string;
  above: boolean;
  value: string;
  says: string;
  fewer: { says: string; onPress: () => void };
  more: { says: string; onPress: () => void };
}) {
  return (
    <View className={above ? 'items-center gap-1.5' : 'flex-row items-center gap-3'}>
      <Text className="text-xs text-fg-faint">{label}</Text>
      <View className="flex-row items-center gap-3">
        <StepButton icon="remove" {...fewer} />
        <Text accessibilityLabel={says} className={cx('text-center text-lg font-bold tabular-nums text-fg', label === 'Done' ? 'w-8' : 'min-w-[64px]')}>
          {value}
        </Text>
        <StepButton icon="add" {...more} />
      </View>
    </View>
  );
}

function RestingBpm() {
  const bpm = useSensor((s) => s.bpm);
  return (
    <View className="flex-row items-center gap-2" accessible accessibilityLabel={`Heart rate ${bpm ?? 'unknown'}`}>
      <Icon name="heart" size={26} color={palette.fg.DEFAULT} />
      <Text className="text-5xl font-bold tabular-nums text-fg">{bpm ?? '–'}</Text>
    </View>
  );
}

/** A row of number chips (pain 0–10, RPE 1–10, RIR 0–5), always on one line. Tapping the chosen one again keeps it. */
function ScoreRow({
  label,
  from,
  to,
  value,
  onPick,
  compact,
  lastLabel,
}: {
  label: string;
  from: number;
  to: number;
  value: number | undefined;
  onPick: (v: number) => void;
  compact?: boolean;
  lastLabel?: string;
}) {
  const values = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  return (
    <View className={cx('gap-1.5', !compact && 'self-stretch rounded-xl border border-ink-700 bg-ink-900 p-3')}>
      <Text className="text-xs font-semibold text-fg-muted">{label}</Text>
      <View className="flex-row gap-1">
        {values.map((v) => {
          const on = value === v;
          return (
            <Pressable
              key={v}
              onPress={() => {
                tapFeedback();
                onPick(v);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${label}: ${v === to && lastLabel ? lastLabel : v}`}
              className={cx('items-center justify-center rounded-lg', compact ? 'h-8 min-w-[30px] px-1.5' : 'h-9 flex-1', on ? 'bg-stab' : 'border border-ink-700 bg-ink-850')}
            >
              <Text className={cx('text-xs font-bold', on ? 'text-ink-950' : 'text-fg-muted')}>{v === to && lastLabel ? lastLabel : v}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** What the check rules changed, so the user knows why an exercise is missing or different. */
function ChangesCard({ changes }: { changes: SessionChange[] }) {
  return (
    <View className="gap-2 rounded-xl border border-caution/40 bg-caution/10 p-3" accessibilityRole="summary">
      <Text className="text-xs font-bold uppercase tracking-[1px] text-caution">Adjusted for your checks</Text>
      {changes.map((c) => {
        const from = anatomy.exercise(c.exerciseId)?.name ?? c.exerciseId;
        const to = c.replacementId ? (anatomy.exercise(c.replacementId)?.name ?? c.replacementId) : null;
        return (
          <View key={`${c.kind}-${c.exerciseId}`} className="gap-0.5">
            <Text className="text-sm font-semibold text-fg">{to ? `${from} → ${to}` : `Skipped: ${from}`}</Text>
            <Text className="text-xs leading-4 text-fg-muted">{c.reason}</Text>
          </View>
        );
      })}
    </View>
  );
}
