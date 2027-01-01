/**
 * One exercise — route /exercise/[id]?from=<plan>: the demonstration, the dose (the plan's own when it was
 * opened from one), Start, how to do it, and what it works.
 */
import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AddToRoutine } from '@/components/exercise/AddToRoutine';
import { ExerciseDemo } from '@/components/exercise/ExerciseDemo';
import { ExerciseGuide } from '@/components/exercise/ExerciseGuide';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { Badge, Chip, EmptyState, Icon, SectionLabel } from '@/components/ui/primitives';
import { QUALITY_LABEL, anatomy, qualitiesOf } from '@/data';
import type { Exercise, ExerciseId } from '@/domain/schema';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { TrackLinks } from '@/features/train/trainUi';
import { cx } from '@/lib/cx';
import { formatDosage, formatTechnique } from '@/lib/format';
import { openStructure, startSession } from '@/lib/navigation';
import { useUserStore } from '@/store/useUserStore';
import { categoryTone, palette, qualityTone, toneClass } from '@/theme/semantic';
import { entryIn, oneExerciseSession } from './context';

export default function ExerciseScreen() {
  const params = useLocalSearchParams<{ id?: string; from?: string }>();
  const insets = useSafeAreaInsets();
  const exercise = anatomy.exercise(String(params.id ?? '') as ExerciseId);
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: 16, gap: 16 }}>
        {exercise ? (
          <Body key={exercise.id} exercise={exercise} from={params.from} />
        ) : (
          <>
            <BackBar />
            <EmptyState icon="alert-circle-outline" title="Exercise not found" body="It isn’t in this version of the app." />
          </>
        )}
      </ScrollView>
    </View>
  );
}

function Body({ exercise, from }: { exercise: Exercise; from: string | undefined }) {
  const routines = useUserStore((s) => s.routines);
  const plan = entryIn(from, exercise.id, routines);
  const dosage = plan?.dosage ?? exercise.dosage;
  const tone = categoryTone[exercise.category];
  const technique = exercise.category === 'release' ? exercise.technique : undefined;
  const minutes = formatMinutes(sessionSeconds(buildSession([{ exercise, dosage }])));
  const tracks = anatomy.tracksUsing(exercise.id);
  return (
    <>
      <BackBar label={plan?.label} />
      <ExerciseDemo exerciseId={exercise.id} tone={tone === 'pain' || tone === 'mob' ? tone : 'stab'} aspect={1.3} controls="full" title={exercise.name} />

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
    </>
  );
}
