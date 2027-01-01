/**
 * One of your routines — /routine/[id]: Start, and its exercises in the order a session runs them: release →
 * mobility → strength. Unknown IDs (content removed in an update) are shown, not crashed on.
 */
import { useLocalSearchParams } from 'expo-router';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseRow } from '@/components/exercise/ExerciseRow';
import { BackBar, PageTitle } from '@/components/ui/PageHeader';
import { EmptyState, Icon, IconButton } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import { CATEGORY_ORDER, buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/format';
import { goBack, openExercises, startSession } from '@/lib/navigation';
import { logSavedSession, savedSessionFor } from '@/store/useSavedSessions';
import { useLastSession, useUserStore, type Routine } from '@/store/useUserStore';
import { categoryLabel, categoryTone, palette, toneClass } from '@/theme/semantic';

export default function RoutineScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const insets = useSafeAreaInsets();
  const hydrated = useUserStore((s) => s.hasHydrated);
  const routine = useUserStore((s) => s.routines.find((r) => r.id === params.id));
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, paddingHorizontal: 16, gap: 16 }}>
        {routine ? (
          <Body routine={routine} />
        ) : (
          <>
            <BackBar />
            {hydrated ? <EmptyState icon="list-outline" title="Routine not found" body="It was deleted." /> : null}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={label} className="h-9 w-9 items-center justify-center rounded-full active:bg-ink-700">
      <Icon name="close" size={17} color={palette.fg.faint} />
    </Pressable>
  );
}

function Body({ routine }: { routine: Routine }) {
  const removeFromRoutine = useUserStore((s) => s.removeFromRoutine);
  const deleteRoutine = useUserStore((s) => s.deleteRoutine);
  const last = useLastSession(routine.id);
  const resolved = routine.items.map((item) => ({ item, exercise: anatomy.exercise(item.exerciseId) }));
  const missing = resolved.filter((r) => !r.exercise);
  const runnable = resolved.flatMap((r) => (r.exercise ? [{ exercise: r.exercise, dosage: r.item.dosage ?? r.exercise.dosage }] : []));
  const minutes = runnable.length ? formatMinutes(sessionSeconds(buildSession(runnable))) : null;

  const confirmDelete = () =>
    Alert.alert('Delete routine?', `“${routine.name}” and its ${routine.items.length} exercises will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          // Nothing left to continue: what was done of a session left before the end goes into the history.
          const saved = savedSessionFor(routine.id);
          if (saved) logSavedSession(saved);
          goBack();
          deleteRoutine(routine.id);
        },
      },
    ]);

  return (
    <>
      <BackBar label="My routine">
        <IconButton icon="trash-outline" onPress={confirmDelete} accessibilityLabel={`Delete ${routine.name}`} />
      </BackBar>
      <View className="gap-1">
        <PageTitle>{routine.name}</PageTitle>
        <Text className="text-sm text-fg-muted">
          {routine.items.length} exercise{routine.items.length === 1 ? '' : 's'}
          {last ? ` · last done ${ago(last)}` : ''}
        </Text>
      </View>

      {runnable.length ? (
        <Pressable
          onPress={() => startSession(routine.id)}
          accessibilityRole="button"
          accessibilityLabel={`Start ${routine.name}, about ${minutes}`}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3.5 active:opacity-80"
        >
          <Icon name="play" size={18} color={palette.ink['950']} />
          <Text className="text-base font-bold text-ink-950">Start · {minutes}</Text>
        </Pressable>
      ) : null}

      {CATEGORY_ORDER.map((category) => {
        const items = resolved.filter((r) => r.exercise?.category === category);
        return items.length ? (
          <View key={category} className="gap-2">
            <Text accessibilityRole="header" className={cx('text-xs font-bold uppercase tracking-[1px]', toneClass[categoryTone[category]].text)}>
              {categoryLabel[category]}
            </Text>
            {items.map(({ item, exercise }) =>
              exercise ? (
                <ExerciseRow
                  key={item.exerciseId}
                  exercise={exercise}
                  dosage={item.dosage}
                  kind
                  from={routine.id}
                  trailing={<RemoveButton label={`Remove ${exercise.name}`} onPress={() => removeFromRoutine(routine.id, item.exerciseId)} />}
                />
              ) : null,
            )}
          </View>
        ) : null;
      })}

      {missing.map(({ item }) => (
        <View key={item.exerciseId} className="flex-row items-center justify-between rounded-xl bg-ink-800 px-3 py-1.5">
          <Text className="flex-1 text-xs text-fg-faint">Removed in a content update ({item.exerciseId})</Text>
          <RemoveButton label="Remove" onPress={() => removeFromRoutine(routine.id, item.exerciseId)} />
        </View>
      ))}

      <Pressable
        onPress={openExercises}
        accessibilityRole="button"
        className="flex-row items-center justify-center gap-2 rounded-xl border border-ink-600 py-3 active:opacity-70"
      >
        <Icon name="add" size={17} color={palette.fg.DEFAULT} />
        <Text className="text-sm font-semibold text-fg">Add exercises</Text>
      </Pressable>
    </>
  );
}
