/**
 * Guided session player: walks a routine (or a skill's prehab routine) set by set — animated demo,
 * timer or rep target, rests and side switches — with haptic cues so the phone can sit on the floor.
 * Timers run on wall-clock timestamps; the session pauses itself when the app goes to the background.
 * It's saved after every step (./savedSession): leaving asks first, and it can be continued from the same
 * set later — also when the phone closed the app in between.
 */
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Alert, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { Badge, EmptyState, Icon, IconButton } from '@/components/ui/primitives';
import { TRACK_KINDS, anatomy, check, isCheckSubjectId, isTrackKind, strengthPlan, train, type TrackItem } from '@/data';
import type { Exercise, ExerciseCategory } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { formatAmount, formatDosage, since } from '@/lib/format';
import { doneFeedback, tapFeedback, tickFeedback } from '@/lib/haptics';
import { goBack, openProgress } from '@/lib/navigation';
import { useBackPress } from '@/lib/useBackPress';
import { dropSession, keepSession, logSavedSession, savedSessionFor, useSavesReady } from '@/store/useSavedSessions';
import { useUserStore, type LoggedSet } from '@/store/useUserStore';
import { categoryLabel, categoryTone, palette, toneClass, toneHex } from '@/theme/semantic';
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
import { fromSaved, placeIn, toSaved, type SavedSession, type SessionProgress } from './savedSession';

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

const asItem = ({ exercise, dosage }: TrackItem): SessionItem => ({ exercise, dosage });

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
    if (id.startsWith('sk_')) {
      const skill = anatomy.skill(id as never);
      if (!skill) return null;
      const entries = [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability];
      const items = entries
        .map((e) => {
          const exercise = anatomy.exercise(e.exerciseId);
          return exercise ? { exercise, dosage: e.dosage ?? exercise.dosage } : null;
        })
        .filter((x): x is SessionItem => x !== null);
      return withRules(`${skill.name} prehab`, orderItems(items));
    }
    if (id.startsWith('st_')) {
      // A muscle's Strengthen card: its strengthening drills (or the ones to train instead).
      const structure = anatomy.structure(id.slice(3) as never);
      if (!structure) return null;
      const plan = strengthPlan(structure.id);
      const drills = plan.drills.length ? plan.drills : plan.instead;
      if (!drills.length) return null;
      return withRules(`Strengthen · ${structure.name}`, orderItems(drills.map((exercise) => ({ exercise, dosage: exercise.dosage }))));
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
      if (!isTrackKind(kind)) return null;
      const { plans, items } = train.kindPlan(kind, useUserStore.getState().trackLevels);
      if (!items.length) return null;
      const label = TRACK_KINDS.find((k) => k.kind === kind)?.label ?? 'Train';
      return withRules(`${label} · ${plans.length} track${plans.length === 1 ? '' : 's'}`, orderItems(items.map(asItem)));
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

const SIDE_LABEL = { right: 'Right side', left: 'Left side' } as const;
const UNIT_LABEL = { spot: 'Spot', level: 'Level', set: 'Set' } as const;
const REST_TITLE = { set: 'Rest', side: 'Switch sides', spot: 'Move to the next spot', exercise: 'Get ready' } as const;

const workLabel = (w: WorkStep): string =>
  [w.side ? SIDE_LABEL[w.side] : null, w.of > 1 ? `${UNIT_LABEL[w.unit]} ${w.n} of ${w.of}` : null].filter(Boolean).join(' · ') ||
  (w.unit === 'set' ? 'One set' : `One ${w.unit}`);

/** Time-limited steps end by themselves; rep steps wait for "Done". */
const timedLength = (s: SessionStep): number | null => (s.kind === 'work' && s.mode === 'reps' ? null : stepSeconds(s));

const toneOf = (c: ExerciseCategory) => categoryTone[c] as 'pain' | 'mob' | 'stab';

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
    return { ...fromSaved(saved, steps), seconds: saved.seconds, painBefore: saved.painBefore };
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
                  : 'This routine is empty or was deleted. Add exercises in My Routines first.'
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
    };
  });
  const [notes, setNotes] = useState<{ painBefore?: number; painAfter?: number; rpe?: number }>({ painBefore: from?.painBefore });
  const [showHow, setShowHow] = useState(false);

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
    } else if (s.mode === 'cycle') {
      entry.reps = how === 'auto' ? s.reps : Math.min(s.reps, Math.floor(held / (s.hold + s.relax)));
      entry.holdSec = s.hold;
      if (how === 'skip') entry.skipped = true;
    } else {
      entry.holdSec = how === 'auto' ? s.seconds + st.extra : Math.min(held, s.seconds + st.extra);
      if (how === 'skip') entry.skipped = true;
    }
    st.logged.set(st.index, entry);
  };

  /** Time trained so far, pauses left out. */
  const trainedSeconds = () => ((st.finishedAt ?? st.pausedAt ?? Date.now()) - st.startedAt) / 1000;

  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const setsDone = () => [...st.logged.values()].filter((x) => !x.skipped).length;

  /** Saves the session as it stands, once there is a step to save. */
  const save = () => {
    if (st.finishedAt !== null || st.left || !st.logged.size) return;
    if (st.replaces) logSavedSession(st.replaces);
    st.replaces = null;
    keepSession(
      toSaved({ id, title: source.title }, steps, { index: st.index, logged: st.logged, seconds: trainedSeconds(), painBefore: st.painBefore }, Date.now()),
    );
  };

  const goTo = (next: number, auto: boolean) => {
    if (next >= steps.length) {
      st.finishedAt = st.pausedAt ?? Date.now();
      const sets = [...st.logged.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => v);
      if (st.replaces) logSavedSession(st.replaces);
      st.logKey = logSession(id, trainedSeconds(), { title: source.title, painBefore: st.painBefore, sets, of: workTotal });
      dropSession(id);
      doneFeedback();
      AccessibilityInfo.announceForAccessibility('Session complete');
      rerender();
      return;
    }
    const now = Date.now();
    st.index = Math.max(0, next);
    st.stepStart = now;
    if (st.pausedAt !== null) {
      st.startedAt += now - st.pausedAt;
      st.pausedAt = now;
    }
    st.extra = 0;
    st.lastBeep = -1;
    st.lastPhase = -1;
    save();
    if (auto) doneFeedback();
    else tapFeedback();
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
    st.waiting = false;
    rerender();
  };

  // Clock: drives timers, countdown haptics and auto-advance.
  useEffect(() => {
    const timer = setInterval(() => {
      if (st.finishedAt !== null || st.pausedAt !== null) return;
      const s = steps[st.index] as SessionStep;
      const len = timedLength(s);
      if (len !== null) {
        const remaining = len + st.extra - (Date.now() - st.stepStart) / 1000;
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
          goTo(st.index + 1, true);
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
      if (state === 'active') return;
      pause();
      save();
    });
    return () => sub.remove();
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
      ask('Leave the session?', `You’re at step ${at} of ${of}. Save it to continue from here later — it waits in Train and My Routines.`, (stay) => [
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
      { text: 'Finish', onPress: () => goTo(steps.length, false) },
    ]);
  useBackPress(() => {
    if (finished) return false;
    confirmLeave();
    return true;
  });

  if (finished) {
    const minutes = formatMinutes(trainedSeconds());
    const done = setsDone();
    return (
      <View className="flex-1 items-center justify-center gap-5 bg-ink-950 px-6" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View className="h-20 w-20 items-center justify-center rounded-full bg-mob/15">
          <Icon name="checkmark-done" size={40} color={toneHex.mob} />
        </View>
        <Text accessibilityRole="header" className="text-center text-2xl font-bold text-fg">
          Session complete
        </Text>
        <Text className="text-center text-sm text-fg-muted">
          {source.title} · {minutes} · {done < workTotal ? `${done} of ${workTotal}` : done} set{workTotal === 1 ? '' : 's'}
        </Text>
        <Text className="text-center text-xs leading-4 text-fg-faint">
          Re-test a stiff or sore spot now — the change right after release is the best sign you worked the right place.
        </Text>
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
        <View className="mt-2 flex-row items-center gap-3">
          <Pressable
            onPress={() => openProgress({ replace: true })}
            accessibilityRole="button"
            className="rounded-full border border-ink-600 px-5 py-3 active:opacity-70"
          >
            <Text className="text-base font-semibold text-fg-muted">See your progress</Text>
          </Pressable>
          <Pressable onPress={goBack} accessibilityRole="button" className="rounded-full bg-stab px-8 py-3 active:opacity-80">
            <Text className="text-base font-bold text-ink-950">Done</Text>
          </Pressable>
        </View>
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
  // A hold let go early: "Done at 14 s" logs the time really held (skipping it would leave it out of the graphs).
  const heldReps = step.kind === 'work' && step.mode === 'cycle' ? Math.min(step.reps, Math.floor(elapsed / (step.hold + step.relax))) : 0;
  const early =
    step.kind !== 'work' || exercise.category === 'release'
      ? null
      : step.mode === 'timer' && elapsed >= 3
        ? `Done at ${Math.round(elapsed)} s`
        : step.mode === 'cycle' && heldReps > 0
          ? `Done after ${heldReps}`
          : null;
  const doneEarly = () => {
    record('done');
    goTo(st.index + 1, false);
  };

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, gap: 14 }}>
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
            {nextWork ? <Text className="text-sm text-fg-muted">{workLabel(nextWork)}</Text> : null}
          </View>
        ) : (
          <View className="gap-1">
            <View className="flex-row flex-wrap items-center gap-1.5">
              <Badge label={categoryLabel[exercise.category]} tone={tone} />
              <Text className="text-xs font-semibold text-fg-muted">{workLabel(step)}</Text>
            </View>
            <Text className="text-xl font-bold text-fg">{exercise.name}</Text>
            <Text className="text-xs text-fg-faint">{formatDosage(source.items[step.item]?.dosage ?? exercise.dosage, exercise.category === 'release' ? exercise.technique : undefined)}</Text>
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
          onDone={(done) => {
            record('done', done);
            goTo(st.index + 1, false);
          }}
        />

        {/* Controls */}
        <View className="flex-row items-center justify-center gap-5">
          <RoundButton icon="play-skip-back" label="Previous step" onPress={() => goTo(st.index - 1, false)} disabled={st.index === 0} />
          <Pressable
            onPress={paused ? resume : pause}
            accessibilityRole="button"
            accessibilityLabel={paused ? 'Resume' : 'Pause'}
            className="h-16 w-16 items-center justify-center rounded-full bg-fg active:opacity-80"
          >
            <Icon name={paused ? 'play' : 'pause'} size={28} color={palette.ink['950']} />
          </Pressable>
          <RoundButton
            icon="play-skip-forward"
            label={step.kind === 'rest' ? 'Skip the rest' : 'Skip this step'}
            onPress={() => {
              record('skip');
              goTo(st.index + 1, false);
            }}
          />
        </View>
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
    </View>
  );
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
  onDone,
}: {
  step: SessionStep;
  elapsed: number;
  remaining: number | null;
  total: number | null;
  tone: 'pain' | 'mob' | 'stab';
  /** Offer "reps in reserve" (stability sets). */
  askRir: boolean;
  onDone: (done?: { reps?: number; rir?: number }) => void;
}) {
  const target = step.kind === 'work' && step.mode === 'reps' ? lo(step.reps) : 0;
  const [reps, setReps] = useState(target);
  const [rir, setRir] = useState<number | undefined>(undefined);
  const bar = (fraction: number, color: string) => (
    <View className="h-2 w-full overflow-hidden rounded-full bg-ink-700">
      <View className="h-full rounded-full" style={{ width: `${Math.min(100, Math.max(0, fraction * 100))}%`, backgroundColor: color }} />
    </View>
  );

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
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">{step.unit === 'set' ? 'Reps' : 'Reps on this spot'}</Text>
        <Text className={cx('text-5xl font-bold tabular-nums', toneClass[tone].text)}>{formatAmount(step.reps)}</Text>
        {step.tempo ? <Text className="text-xs text-fg-muted">Tempo · {step.tempo}</Text> : null}
        <View className="flex-row items-center gap-3">
          <Text className="text-xs text-fg-faint">Done</Text>
          <Pressable onPress={() => setReps((r) => Math.max(0, r - 1))} accessibilityRole="button" accessibilityLabel="One rep fewer" hitSlop={6} className="h-8 w-8 items-center justify-center rounded-full border border-ink-600 active:opacity-70">
            <Icon name="remove" size={16} color={palette.fg.DEFAULT} />
          </Pressable>
          <Text accessibilityLabel={`${reps} reps done`} className="w-8 text-center text-lg font-bold tabular-nums text-fg">
            {reps}
          </Text>
          <Pressable onPress={() => setReps((r) => r + 1)} accessibilityRole="button" accessibilityLabel="One rep more" hitSlop={6} className="h-8 w-8 items-center justify-center rounded-full border border-ink-600 active:opacity-70">
            <Icon name="add" size={16} color={palette.fg.DEFAULT} />
          </Pressable>
        </View>
        {askRir ? (
          <ScoreRow label="Reps left in the tank (RIR)" from={0} to={5} value={rir} onPick={setRir} compact lastLabel="5+" />
        ) : null}
        <Pressable onPress={() => onDone({ reps, rir })} accessibilityRole="button" accessibilityLabel="Done, next step" className="mt-1 flex-row items-center gap-2 rounded-full bg-stab px-7 py-3 active:opacity-80">
          <Icon name="checkmark" size={18} color={palette.ink['950']} />
          <Text className="text-base font-bold text-ink-950">Done</Text>
        </Pressable>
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
        <Text className="text-xs font-bold uppercase tracking-[1px] text-fg-faint">{step.kind === 'work' && step.unit !== 'set' ? 'Hold the pressure' : 'Hold'}</Text>
        <Text className={cx('text-5xl font-bold tabular-nums', toneClass[tone].text)}>{formatClock(remaining)}</Text>
        {bar(elapsed / total, toneHex[tone])}
      </View>
    );
  }
  return null;
}

/** A row of number chips (pain 0–10, RPE 1–10, RIR 0–5). Tapping the chosen one again keeps it. */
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
      <View className="flex-row flex-wrap gap-1">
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
              className={cx('h-8 min-w-[30px] items-center justify-center rounded-lg px-1.5', on ? 'bg-stab' : 'border border-ink-700 bg-ink-850')}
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
