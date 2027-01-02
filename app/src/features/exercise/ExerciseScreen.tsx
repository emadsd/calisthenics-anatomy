/**
 * One exercise — route /exercise/[id]?from=<plan>: the demonstration, the same movement with other equipment ("Do it
 * with": a band, dumbbells, a barbell), the dose (the plan's own when it was opened from one), Start, how to do it, and
 * what it works. Opened from what the Exercises tab found, a bar at the bottom goes on to the next one. Either way the
 * demonstration changes in place, like the next clip of a list.
 */
import { useLocalSearchParams } from 'expo-router';
import { Fragment, useMemo, useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddToRoutine } from '@/components/exercise/AddToRoutine';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { ExerciseGuide } from '@/components/exercise/ExerciseGuide';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Badge, Chip, EmptyState, Icon, SectionLabel } from '@/components/ui/primitives';
import { QUALITY_LABEL, anatomy, qualitiesOf, versionsOf, type Family } from '@/data';
import type { Exercise, ExerciseId } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { TrackLinks } from '@/features/train/trainUi';
import { cx } from '@/lib/cx';
import { formatDosage, formatTechnique } from '@/lib/format';
import { tapFeedback } from '@/lib/haptics';
import { openStructure, startSession } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { categoryTone, palette, qualityTone, toneClass } from '@/theme/semantic';
import { entryIn, oneExerciseSession, seriesIn, type Series } from './context';

export default function ExerciseScreen() {
  const params = useLocalSearchParams<{ id?: string; from?: string }>();
  const insets = useSafeAreaInsets();
  const id = String(params.id ?? '') as ExerciseId;
  const series = useMemo(() => seriesIn(params.from, id), [params.from, id]);
  const [at, setAt] = useState(series?.at ?? 0);
  const opened = series ? series.exercises[at] : anatomy.exercise(id);
  /** The same movement with other equipment, once it was chosen. */
  const [version, setVersion] = useState<ExerciseId | null>(null);
  const exercise = (version && anatomy.exercise(version)) ?? opened;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView ref={scroll} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: (series ? 0 : insets.bottom) + 40, paddingHorizontal: 16, gap: 16 }}>
        {exercise ? (
          <Body exercise={exercise} from={params.from} label={series?.title} onVersion={setVersion} />
        ) : (
          <>
            <BackBar />
            <EmptyState icon="alert-circle-outline" title="Exercise not found" body="It isn’t in this version of the app." />
          </>
        )}
      </ScrollView>
      {series ? (
        <SeriesBar
          series={series}
          at={at}
          onGo={(to) => {
            tapFeedback();
            setAt(to);
            setVersion(null);
            scroll.current?.scrollTo({ y: 0, animated: false });
          }}
        />
      ) : null}
    </View>
  );
}

/** Which one of them this is, the one before and the next. */
function SeriesBar({ series, at, onGo }: { series: Series; at: number; onGo: (to: number) => void }) {
  const insets = useSafeAreaInsets();
  const before = series.exercises[at - 1];
  const next = series.exercises[at + 1];
  return (
    <View className="flex-row items-center gap-3 border-t border-ink-700 bg-ink-900 px-4 pt-2.5" style={{ paddingBottom: insets.bottom + 10 }}>
      <Pressable
        onPress={() => onGo(at - 1)}
        disabled={!before}
        accessibilityRole="button"
        accessibilityState={{ disabled: !before }}
        accessibilityLabel={before ? `Previous: ${before.name}` : 'Previous'}
        className={cx('min-h-[46px] w-12 items-center justify-center rounded-xl border border-ink-600 bg-ink-800', before ? 'active:opacity-70' : 'opacity-40')}
      >
        <Icon name="play-skip-back" size={17} color={palette.fg.DEFAULT} />
      </Pressable>
      <Text accessibilityLiveRegion="polite" className="text-[13px] font-semibold text-fg-muted">
        {at + 1} of {series.exercises.length}
      </Text>
      <Pressable
        onPress={() => onGo(at + 1)}
        disabled={!next}
        accessibilityRole="button"
        accessibilityState={{ disabled: !next }}
        accessibilityLabel={next ? `Next: ${next.name}` : 'The last one'}
        className={cx('min-h-[46px] flex-1 flex-row items-center justify-between gap-2 rounded-xl border border-ink-600 bg-ink-800 px-3.5', next ? 'active:opacity-70' : 'opacity-40')}
      >
        <Text numberOfLines={1} className="shrink text-sm font-semibold text-fg">
          {next ? `Next: ${next.name}` : 'The last one'}
        </Text>
        <Icon name="play-skip-forward" size={17} color={palette.fg.DEFAULT} />
      </Pressable>
    </View>
  );
}

/** The other ways to do it: without anything, against a band, with dumbbells, a barbell, a band on the barbell. */
function DoItWith({ family, id, onPick }: { family: Family; id: ExerciseId; onPick: (id: ExerciseId) => void }) {
  return (
    <View className="gap-2">
      <SectionLabel className="mb-0">Do it with</SectionLabel>
      <View className="flex-row flex-wrap gap-2">
        {family.map((v) => (
          <Chip key={v.id} label={v.label} tone="focus" selected={v.id === id} onPress={() => onPick(v.id)} accessibilityLabel={`Do it with: ${v.label}`} />
        ))}
      </View>
    </View>
  );
}

function Body({ exercise, from, label, onVersion }: { exercise: Exercise; from: string | undefined; label: string | undefined; onVersion: (id: ExerciseId) => void }) {
  const routines = useUserStore((s) => s.routines);
  const plan = entryIn(from, exercise.id, routines);
  const dosage = plan?.dosage ?? exercise.dosage;
  const tone = categoryTone[exercise.category];
  const technique = exercise.category === 'release' ? exercise.technique : undefined;
  const minutes = formatMinutes(sessionSeconds(buildSession([{ exercise, dosage }])));
  const tracks = anatomy.tracksUsing(exercise.id);
  const family = versionsOf(exercise.id);
  return (
    <>
      <BackBar label={plan?.label ?? label} />
      <ExerciseDemo exerciseId={exercise.id} tone={tone === 'pain' || tone === 'mob' ? tone : 'stab'} aspect={1.3} controls="full" title={exercise.name} />
      {family ? <DoItWith family={family} id={exercise.id} onPick={onVersion} /> : null}

      {/* The demonstration stays and changes what it shows; everything else starts afresh with the exercise. */}
      <Fragment key={exercise.id}>
        <View className="gap-2">
          <View className="flex-row flex-wrap gap-1.5">
            {qualitiesOf(exercise).map((q) => (
              <Badge key={q} label={QUALITY_LABEL[q]} tone={qualityTone[q]} />
            ))}
            {technique ? <Badge label={formatTechnique[technique]} /> : null}
          </View>
          <PageTitle>{exercise.name}</PageTitle>
          <Text className={cx('text-lg font-semibold', toneClass[tone].text)}>{formatDosage(dosage, technique)}</Text>
          {plan?.note ? <Text className="text-sm italic leading-5 text-fg-muted">{plan.note}</Text> : null}
          <Text className="text-[15px] leading-6 text-fg-muted">{exercise.summary}</Text>
        </View>

        <AddToRoutine exercise={exercise} dosage={plan?.dosage} source={plan?.skillId ? { skillId: plan.skillId } : undefined}>
          <Pressable
            onPress={() => startSession(oneExerciseSession(exercise.id, plan ? from : undefined))}
            accessibilityRole="button"
            accessibilityLabel={`Start ${exercise.name}, about ${minutes}`}
            className={cx('flex-1 flex-row items-center justify-center gap-2 rounded-xl py-3 active:opacity-80', toneClass[tone].solid)}
          >
            <Icon name="play" size={17} color={palette.ink['950']} />
            <Text className="text-base font-bold text-ink-950">Start · {minutes}</Text>
          </Pressable>
        </AddToRoutine>

        <ExerciseGuide exercise={exercise} dosage={dosage} />

        <View>
          <SectionLabel>Works</SectionLabel>
          <View className="flex-row flex-wrap gap-1.5">
            {exercise.targets.structureIds.map((id) => {
              const s = anatomy.structure(id);
              return s ? <Chip key={id} label={s.name} tone={tone} dot onPress={() => openStructure(id)} /> : null;
            })}
          </View>
        </View>

        {tracks.length ? (
          <View>
            <SectionLabel>Part of</SectionLabel>
            <TrackLinks tracks={tracks} />
          </View>
        ) : null}
      </Fragment>
    </>
  );
}
