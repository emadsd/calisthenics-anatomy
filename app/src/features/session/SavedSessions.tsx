/**
 * Continue cards for the sessions left before the end (Train and My Routines), newest first. Nothing shows
 * when there are none.
 */
import { Alert, Pressable, Text, View } from 'react-native';
import { Icon, IconButton } from '@/components/ui/primitives';
import { since } from '@/lib/format';
import { startSession } from '@/lib/navigation';
import { dropSession, logSavedSession, useSavedList } from '@/store/useSavedSessions';
import { palette, toneHex } from '@/theme/semantic';
import { formatMinutes } from './buildSession';
import type { SavedSession } from './savedSession';

export function SavedSessions() {
  const saved = useSavedList();
  return saved.length ? (
    <>
      {saved.map((s) => (
        <SavedCard key={s.sourceId} saved={s} />
      ))}
    </>
  ) : null;
}

function SavedCard({ saved }: { saved: SavedSession }) {
  const done = saved.sets.filter((s) => !s.skipped).length;
  const confirmDelete = () => {
    const where = `“${saved.title}”, stopped at step ${saved.at} of ${saved.of}.`;
    const cancel = { text: 'Cancel', style: 'cancel' as const };
    const remove = { text: 'Delete', style: 'destructive' as const, onPress: () => dropSession(saved.sourceId) };
    // The last button is the main action on Android: the one that keeps the work, when there is any.
    if (done)
      Alert.alert('Not continuing this session?', `${where} Log it to keep the ${done} set${done === 1 ? '' : 's'} you did in your history.`, [
        remove,
        cancel,
        { text: 'Log it', onPress: () => logSavedSession(saved) },
      ]);
    else Alert.alert('Delete the saved session?', where, [cancel, remove]);
  };
  return (
    <View className="gap-3 rounded-2xl border border-stab/40 bg-stab/10 p-3.5">
      <View className="flex-row items-center gap-3">
        <Icon name="bookmark" size={20} color={toneHex.stab} />
        <View className="flex-1">
          <Text className="text-xs font-bold uppercase tracking-[1px] text-stab">Saved session</Text>
          <Text numberOfLines={1} className="text-base font-bold text-fg">
            {saved.title}
          </Text>
          <Text className="text-xs text-fg-muted">
            Step {saved.at} of {saved.of} · {formatMinutes(saved.left)} left · {since(saved.savedAt)}
          </Text>
        </View>
        <IconButton icon="trash-outline" onPress={confirmDelete} accessibilityLabel={`Delete the saved session ${saved.title}`} />
      </View>
      <Pressable
        onPress={() => startSession(saved.sourceId, { resume: true })}
        accessibilityRole="button"
        accessibilityLabel={`Continue ${saved.title} from step ${saved.at} of ${saved.of}`}
        className="flex-row items-center justify-center gap-2 rounded-xl bg-stab py-3 active:opacity-80"
      >
        <Icon name="play" size={18} color={palette.ink['950']} />
        <Text className="text-base font-bold text-ink-950">Continue</Text>
      </Pressable>
    </View>
  );
}
