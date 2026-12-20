/**
 * Guided session player: walks a routine (or a skill's prehab routine) set by set — animated demo,
 * timer or rep target, rests and side switches — with haptic cues so the phone can sit on the floor.
 * Timers run on wall-clock timestamps; the session pauses itself when the app goes to the background.
 */
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { Badge, EmptyState, Icon } from '@/components/ui/primitives';
import { anatomy, check, isCheckSubjectId, strengthPlan } from '@/data';
import type { Exercise, ExerciseCategory } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { formatAmount, formatDosage } from '@/lib/format';
import { doneFeedback, tapFeedback, tickFeedback } from '@/lib/haptics';
import { goBack } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { categoryLabel, categoryTone, palette, toneClass, toneHex } from '@/theme/semantic';
import {
  buildSession,
  formatClock,
  formatMinutes,
  orderItems,
  sessionSeconds,
  stepSeconds,
  type SessionItem,
  type SessionStep,
  type WorkStep,
} from './buildSession';

interface Source {
  title: string;
  items: SessionItem[];
}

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
      return { title: `Your plan · ${name}`, items: result.items };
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
      return { title: `${skill.name} prehab`, items: orderItems(items) };
    }
    if (id.startsWith('st_')) {
      // A muscle's Strengthen card: its strengthening drills (or the ones to train instead).
      const structure = anatomy.structure(id.slice(3) as never);
      if (!structure) return null;
      const plan = strengthPlan(structure.id);
      const drills = plan.drills.length ? plan.drills : plan.instead;
      if (!drills.length) return null;
      return { title: `Strengthen · ${structure.name}`, items: orderItems(drills.map((exercise) => ({ exercise, dosage: exercise.dosage }))) };
    }
    if (!routine) return null;
    const items = routine.items
      .map((i) => {
        const exercise = anatomy.exercise(i.exerciseId);
        return exercise ? { exercise, dosage: i.dosage ?? exercise.dosage } : null;
      })
      .filter((x): x is SessionItem => x !== null);
    return { title: routine.name, items: orderItems(items) };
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
  const params = useLocalSearchParams<{ id?: string }>();
  const id = String(params.id ?? '');
  const source = useSource(id);
  const steps = useMemo(() => (source ? buildSession(source.items) : []), [source]);
  const insets = useSafeAreaInsets();
  useKeepAwake();

  if (!source || !steps.length) {
    return (
      <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top + 12 }}>
        <View className="px-4">
          <CloseButton onPress={goBack} />
        </View>
        <View className="p-4">
          <EmptyState icon="list-outline" title="Nothing to run" body="This routine is empty or was deleted. Add exercises in My Routines first." />
        </View>
      </View>
    );
  }
  return <Player id={id} source={source} steps={steps} />;
}

function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel="Close the session"
      className="h-10 w-10 items-center justify-center rounded-full border border-ink-700 bg-ink-850 active:opacity-70"
    >
      <Icon name="close" size={20} color={palette.fg.DEFAULT} />
    </Pressable>
  );
}

function Player({ id, source, steps }: { id: string; source: Source; steps: SessionStep[] }) {
  const insets = useSafeAreaInsets();
  const logSession = useUserStore((s) => s.logSession);
  const [, force] = useState(0);
  const rerender = () => force((n) => n + 1);
  // Mutable session clock (read by the ticking interval without stale closures).
  const st = useRef({
    index: 0,
    startedAt: Date.now(),
    stepStart: Date.now(),
    pausedAt: null as number | null,
    extra: 0,
    lastBeep: -1,
    lastPhase: -1,
    finishedAt: null as number | null,
  }).current;
  const [showHow, setShowHow] = useState(false);

  const step = steps[st.index] as SessionStep;
  const finished = st.finishedAt !== null;

  const goTo = (next: number, auto: boolean) => {
    if (next >= steps.length) {
      st.finishedAt = Date.now();
      logSession(id, (st.finishedAt - st.startedAt) / 1000);
      doneFeedback();
      AccessibilityInfo.announceForAccessibility('Session complete');
      rerender();
      return;
    }
    const now = Date.now();
    st.index = Math.max(0, next);
    st.stepStart = now;
    if (st.pausedAt !== null) st.pausedAt = now;
    st.extra = 0;
    st.lastBeep = -1;
    st.lastPhase = -1;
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
      st.stepStart += Date.now() - st.pausedAt;
      st.pausedAt = null;
    }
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

  // Leaving the app pauses the session (timers would otherwise race on return).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') pause();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const confirmExit = () => {
    if (finished || (st.index === 0 && Date.now() - st.startedAt < 15000)) {
      goBack();
      return;
    }
    pause();
    Alert.alert('End the session?', 'Your progress in this session will not be saved.', [
      { text: 'Keep going', style: 'cancel', onPress: resume },
      { text: 'End', style: 'destructive', onPress: goBack },
    ]);
  };

  if (finished) {
    const minutes = formatMinutes(((st.finishedAt as number) - st.startedAt) / 1000);
    return (
      <View className="flex-1 items-center justify-center gap-5 bg-ink-950 px-6" style={{ paddingTop: insets.top, paddingBottom: insets.bottom }}>
        <View className="h-20 w-20 items-center justify-center rounded-full bg-mob/15">
          <Icon name="checkmark-done" size={40} color={toneHex.mob} />
        </View>
        <Text accessibilityRole="header" className="text-center text-2xl font-bold text-fg">
          Session complete
        </Text>
        <Text className="text-center text-sm text-fg-muted">
          {source.title} · {minutes} · {source.items.length} exercise{source.items.length === 1 ? '' : 's'}
        </Text>
        <Text className="text-center text-xs leading-4 text-fg-faint">
          Re-test a stiff or sore spot now — the change right after release is the best sign you worked the right place.
        </Text>
        <Pressable onPress={goBack} accessibilityRole="button" className="mt-2 rounded-full bg-stab px-8 py-3 active:opacity-80">
          <Text className="text-base font-bold text-ink-950">Done</Text>
        </Pressable>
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
  const workTotal = steps.filter((s) => s.kind === 'work').length;
  const nextWork = step.kind === 'rest' ? (steps.slice(st.index + 1).find((s) => s.kind === 'work') as WorkStep | undefined) : undefined;
  const tone = toneOf(exercise.category);

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, paddingHorizontal: 16, gap: 14 }}>
        {/* Header */}
        <View className="flex-row items-center gap-3">
          <CloseButton onPress={confirmExit} />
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

        <ExerciseDemo
          key={`${step.exerciseId}-${(step.kind === 'work' ? step.side : nextWork?.side) ?? ''}`}
          exerciseId={step.exerciseId}
          tone={tone}
          aspect={1.35}
          mirror={(step.kind === 'work' ? step.side : nextWork?.side) === 'left'}
          active={!paused}
          controls="compact"
        />

        {/* Timer / reps */}
        <StepPanel step={step} elapsed={elapsed} remaining={remaining} total={total} tone={tone} onDone={() => goTo(st.index + 1, false)} />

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
          <RoundButton icon="play-skip-forward" label={step.kind === 'rest' ? 'Skip the rest' : 'Skip this step'} onPress={() => goTo(st.index + 1, false)} />
        </View>
        {total !== null && step.kind === 'work' ? (
          <Pressable
            onPress={() => {
              st.extra += 15;
              tapFeedback();
              rerender();
            }}
            accessibilityRole="button"
            accessibilityLabel="Add 15 seconds"
            className="self-center rounded-full border border-ink-600 px-4 py-2 active:opacity-70"
          >
            <Text className="text-xs font-semibold text-fg-muted">+15 s</Text>
          </Pressable>
        ) : null}
        {paused ? <Text className="text-center text-xs font-semibold text-caution">Paused</Text> : null}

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
  onDone,
}: {
  step: SessionStep;
  elapsed: number;
  remaining: number | null;
  total: number | null;
  tone: 'pain' | 'mob' | 'stab';
  onDone: () => void;
}) {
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
        <Pressable onPress={onDone} accessibilityRole="button" accessibilityLabel="Done, next step" className="mt-1 flex-row items-center gap-2 rounded-full bg-stab px-7 py-3 active:opacity-80">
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
