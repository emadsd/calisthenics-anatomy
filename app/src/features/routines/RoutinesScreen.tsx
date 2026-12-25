/**
 * My Routines — saved exercises, ordered as a session runs: release → active mobility → stability.
 * Persisted offline (AsyncStorage). Unknown IDs (content removed in an update) are shown, not crashed on.
 */
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Card, EmptyState, Icon, IconButton } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { ExerciseCategory } from '@/domain/schema';
import { ProgressButton } from '@/features/progress/ProgressButton';
import { SavedSessions } from '@/features/session/SavedSessions';
import { buildSession, formatMinutes, sessionSeconds } from '@/features/session/buildSession';
import { cx } from '@/lib/cx';
import { ago } from '@/lib/format';
import { startSession } from '@/lib/navigation';
import { logSavedSession, savedSessionFor } from '@/store/useSavedSessions';
import { useLastSession, useUserStore, type Routine } from '@/store/useUserStore';
import { categoryLabel, categoryTone, palette, toneClass } from '@/theme/semantic';

const ORDER: ExerciseCategory[] = ['release', 'active_mobility', 'stability'];

export default function RoutinesScreen() {
  const insets = useSafeAreaInsets();
  const hasHydrated = useUserStore((s) => s.hasHydrated);
  const routines = useUserStore((s) => s.routines);

  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: 32, paddingHorizontal: 16, gap: 16 }}>
        <View className="gap-1">
          <View className="flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-3xl font-bold tracking-tight text-fg">
              My Routines
            </Text>
            <ProgressButton />
          </View>
          <Text className="text-sm text-fg-faint">Saved on this device — works offline in the gym.</Text>
        </View>
        <SavedSessions />
        {!hasHydrated ? null : routines.some((r) => r.items.length) ? (
          routines.map((r) => <RoutineCard key={r.id} routine={r} />)
        ) : (
          <EmptyState
            icon="list-outline"
            title="Build your routine"
            body="Tap “Add to routine” on any release, mobility or stability drill — from a muscle, a joint or a skill."
          />
        )}
      </ScrollView>
    </View>
  );
}

function RoutineCard({ routine }: { routine: Routine }) {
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
          deleteRoutine(routine.id);
        },
      },
    ]);

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-lg font-bold text-fg">{routine.name}</Text>
          <Text className="text-xs text-fg-faint">
            {routine.items.length} exercise{routine.items.length === 1 ? '' : 's'} · release → mobility → stability
          </Text>
        </View>
        <IconButton icon="trash-outline" onPress={confirmDelete} accessibilityLabel={`Delete ${routine.name}`} />
      </View>

      {runnable.length ? (
        <Pressable
          onPress={() => startSession(routine.id)}
          accessibilityRole="button"
          accessibilityLabel={`Start ${routine.name}, about ${minutes}`}
          className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
        >
          <Icon name="play" size={18} color={palette.ink['950']} />
          <Text className="text-base font-bold text-ink-950">Start · {minutes}</Text>
        </Pressable>
      ) : null}
      {last ? <Text className="-mt-1 text-center text-xs text-fg-faint">Last done {ago(last)}</Text> : null}

      {ORDER.map((category) => {
        const items = resolved.filter((r) => r.exercise?.category === category);
        if (!items.length) return null;
        return (
          <View key={category} className="gap-2">
            <Text className={cx('text-xs font-bold uppercase tracking-[1px]', toneClass[categoryTone[category]].text)}>
              {categoryLabel[category]}
            </Text>
            {items.map(({ item, exercise }) =>
              exercise ? (
                <ExerciseCard
                  key={item.exerciseId}
                  exercise={exercise}
                  dosage={item.dosage}
                  trailing={
                    <Pressable
                      onPress={() => removeFromRoutine(routine.id, item.exerciseId)}
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${exercise.name}`}
                      className="h-7 w-7 items-center justify-center rounded-full active:bg-ink-700"
                    >
                      <Icon name="close" size={16} color={palette.fg.faint} />
                    </Pressable>
                  }
                />
              ) : null,
            )}
          </View>
        );
      })}

      {missing.map(({ item }) => (
        <View key={item.exerciseId} className="flex-row items-center justify-between rounded-xl bg-ink-800 px-3 py-2.5">
          <Text className="flex-1 text-xs text-fg-faint">Removed in a content update ({item.exerciseId})</Text>
          <Pressable onPress={() => removeFromRoutine(routine.id, item.exerciseId)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove">
            <Icon name="close" size={16} color={palette.fg.faint} />
          </Pressable>
        </View>
      ))}
    </Card>
  );
}
