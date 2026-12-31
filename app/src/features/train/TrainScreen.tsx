/**
 * Train — the first tab: what to do now. A session left before its end, the next session of each program
 * (hybrid, flexibility, isometric, strength), your own routines and the skills. Everything else is a page deeper.
 */
import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DemoCard, DemoThumb } from '@/components/exercise/DemoPicture';
import { TabHeader } from '@/components/ui/PageHeader';
import { Icon, IconButton, SectionLabel } from '@/components/ui/primitives';
import { TRACK_KINDS, anatomy, train } from '@/data';
import type { CalisthenicsSkill, TrackKind } from '@/domain/schema';
import { SavedSessions } from '@/features/session/SavedSessions';
import { buildSession, formatMinutes, orderItems, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/format';
import { openExercises, openProgram, openRoutine, openSkill, openWatch, startSession } from '@/lib/navigation';
import { useLastSession, useUserStore, type Routine } from '@/store/useUserStore';
import { palette, toneClass } from '@/theme/semantic';
import { KIND_PICTURE, KIND_TONE, SKILL_PICTURE } from './trainUi';

export default function TrainScreen() {
  const insets = useSafeAreaInsets();
  const hydrated = useUserStore((s) => s.hasHydrated);
  const routines = useUserStore((s) => s.routines);
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 22 }}>
        <TabHeader title="Train">
          <IconButton icon="watch-outline" onPress={openWatch} accessibilityLabel="Watch and heart rate" />
        </TabHeader>

        <SavedSessions />

        <View>
          <SectionLabel>Programs</SectionLabel>
          <View className="gap-2">
            {TRACK_KINDS.map(({ kind, label, days }) =>
              days ? <DaysRow key={kind} kind={kind} label={label} /> : <ProgramRow key={kind} kind={kind} label={label} />,
            )}
          </View>
        </View>

        <View>
          <SectionLabel>My routines</SectionLabel>
          <View className="gap-2">
            {routines.map((r) => (
              <RoutineRow key={r.id} routine={r} />
            ))}
            {hydrated && !routines.length ? (
              <Pressable
                onPress={openExercises}
                accessibilityRole="button"
                accessibilityLabel="Build your own routine from the exercises"
                className="flex-row items-center gap-3 rounded-xl border border-dashed border-ink-600 p-3 active:opacity-70"
              >
                <Icon name="add-circle-outline" size={20} color={palette.fg.DEFAULT} />
                <Text className="flex-1 text-sm leading-5 text-fg-muted">Build your own: “Add to routine” on any exercise puts it here.</Text>
                <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
              </Pressable>
            ) : null}
          </View>
        </View>

        <View>
          <SectionLabel>Skills</SectionLabel>
          <View className="flex-row flex-wrap justify-between gap-y-3">
            {anatomy.skills().map((s) => (
              <SkillCard key={s.id} skill={s} />
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const minutesOf = (items: Parameters<typeof buildSession>[0]): string => formatMinutes(sessionSeconds(buildSession(orderItems(items))));

/** The round button that starts a row's session. A sibling of the row's own button, so a screen reader reaches both. */
function PlayButton({ tone, label, onPress }: { tone: keyof typeof toneClass; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={label}
      className={cx('mr-3 h-11 w-11 items-center justify-center rounded-full active:opacity-75', toneClass[tone].solid)}
    >
      <Icon name="play" size={20} color={palette.ink['950']} />
    </Pressable>
  );
}

/** One program: how far you are in it, and today's session from every track you have a level for. */
function ProgramRow({ kind, label }: { kind: TrackKind; label: string }) {
  const levels = useUserStore((s) => s.trackLevels);
  const { plans, items } = useMemo(() => train.kindPlan(kind, levels), [kind, levels]);
  const total = anatomy.tracks(kind).length;
  const minutes = plans.length ? minutesOf(items) : null;
  return (
    <ProgramCard
      kind={kind}
      label={label}
      status={minutes ? `Today · ${items.length} exercises · ${minutes}` : 'Start with a 1-minute level test'}
      detail={plans.length ? `${plans.length} of ${total} tracks at your level` : `${total} tracks`}
      start={minutes ? { label: `Start today’s ${label.toLowerCase()}, about ${minutes}`, onPress: () => startSession(`tk_${kind}`) } : undefined}
    />
  );
}

/** A program of training days that take turns: the next one. */
function DaysRow({ kind, label }: { kind: TrackKind; label: string }) {
  const levels = useUserStore((s) => s.trackLevels);
  const sessions = useUserStore((s) => s.sessions);
  const { days, next } = useMemo(() => train.days(kind, levels, sessions), [kind, levels, sessions]);
  const plan = next?.plan;
  const started = days.some((d) => d.plan);
  const minutes = plan ? minutesOf(plan.items) : null;
  return (
    <ProgramCard
      kind={kind}
      label={label}
      status={next && started ? `Next · ${next.track.name}` : 'Start with a short level test'}
      lit={started}
      detail={next && started ? `${minutes ?? 'Level test first'} · day ${days.indexOf(next) + 1} of ${days.length}` : `${days.length} days · dumbbells and a bar`}
      start={plan ? { label: `Start ${plan.track.name}, about ${minutes}`, onPress: () => startSession(plan.track.id) } : undefined}
    />
  );
}

function ProgramCard({
  kind,
  label,
  status,
  lit = false,
  detail,
  start,
}: {
  kind: TrackKind;
  label: string;
  status: string;
  /** Show the status as something to do, although there is nothing to start yet. */
  lit?: boolean;
  detail: string;
  start?: { label: string; onPress: () => void };
}) {
  return (
    <View className="flex-row items-center rounded-2xl border border-ink-700 bg-ink-900">
      <Pressable
        onPress={() => openProgram(kind)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${detail}. ${status}`}
        className="flex-1 flex-row items-center gap-3 p-2.5 active:opacity-70"
      >
        <DemoThumb id={KIND_PICTURE[kind]} width={96} />
        <View className="flex-1 gap-0.5">
          <Text className="text-lg font-bold text-fg">{label}</Text>
          <Text className={cx('text-[13px] leading-5', start || lit ? cx('font-semibold', toneClass[KIND_TONE[kind]].text) : 'text-fg-muted')}>{status}</Text>
          <Text className="text-xs text-fg-faint">{detail}</Text>
        </View>
        {start ? null : <Icon name="chevron-forward" size={18} color={palette.fg.faint} />}
      </Pressable>
      {start ? <PlayButton tone={KIND_TONE[kind]} {...start} /> : null}
    </View>
  );
}

function RoutineRow({ routine }: { routine: Routine }) {
  const last = useLastSession(routine.id);
  const items = routine.items.flatMap((i) => {
    const exercise = anatomy.exercise(i.exerciseId);
    return exercise ? [{ exercise, dosage: i.dosage ?? exercise.dosage }] : [];
  });
  const minutes = items.length ? minutesOf(items) : null;
  const count = `${items.length} exercise${items.length === 1 ? '' : 's'}`;
  return (
    <View className="flex-row items-center rounded-2xl border border-ink-700 bg-ink-900">
      <Pressable
        onPress={() => openRoutine(routine.id)}
        accessibilityRole="button"
        accessibilityLabel={`${routine.name}, ${count}`}
        className="flex-1 flex-row items-center gap-3 p-2.5 active:opacity-70"
      >
        <DemoThumb id={items[0]?.exercise.id ?? ''} width={72} />
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={1} className="text-base font-bold text-fg">
            {routine.name}
          </Text>
          <Text className="text-[13px] text-fg-muted">
            {count}
            {minutes ? ` · ${minutes}` : ''}
          </Text>
          {last ? <Text className="text-xs text-fg-faint">Last done {ago(last)}</Text> : null}
        </View>
        {minutes ? null : <Icon name="chevron-forward" size={18} color={palette.fg.faint} />}
      </Pressable>
      {minutes ? <PlayButton tone="stab" label={`Start ${routine.name}, about ${minutes}`} onPress={() => startSession(routine.id)} /> : null}
    </View>
  );
}

function SkillCard({ skill }: { skill: CalisthenicsSkill }) {
  return (
    <Pressable
      onPress={() => openSkill(skill.id)}
      accessibilityRole="button"
      accessibilityLabel={`${skill.name}, ${skill.level}`}
      className="w-[48.5%] overflow-hidden rounded-2xl border border-ink-700 bg-ink-900 active:opacity-75"
    >
      <DemoCard id={SKILL_PICTURE[skill.id] ?? skill.routine.stability[0]?.exerciseId ?? ''} />
      <View className="gap-0.5 px-3 pb-3 pt-2">
        <Text numberOfLines={1} className="text-[15px] font-bold text-fg">
          {skill.name}
        </Text>
        <Text className="text-xs capitalize text-fg-faint">{skill.level}</Text>
      </View>
    </Pressable>
  );
}
