/** The way to the watch & heart-rate settings — and, while a sensor is connected, the heart rate itself. */
import { Pressable, Text } from 'react-native';
import { Icon, IconButton } from '@/components/ui/primitives';
import { useNow } from '@/lib/useNow';
import { useWatchSettings } from '@/store/useWatchSettings';
import { palette } from '@/theme/semantic';
import { currentBpm, useSensor } from './sensor';

export function WatchButton({ onPress }: { onPress: () => void }) {
  const chosen = useWatchSettings((s) => s.sensor !== null);
  const state = useSensor((s) => s);
  const bpm = currentBpm(state, useNow(state.bpm !== null));
  if (!chosen || state.phase === 'idle') return <IconButton icon="watch-outline" onPress={onPress} accessibilityLabel="Watch and heart rate" />;
  const looking = state.phase === 'searching' || state.phase === 'connecting';
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={bpm ? `Heart rate ${bpm}` : looking ? 'Heart rate, looking for the sensor' : 'Heart rate, no reading'}
      className="h-10 min-w-[72px] flex-row items-center justify-center gap-1.5 rounded-full border border-ink-700 bg-ink-850 px-3 active:opacity-70"
    >
      <Icon name={bpm ? 'heart' : 'heart-outline'} size={16} color={bpm ? palette.fg.DEFAULT : palette.fg.faint} />
      <Text className={bpm ? 'text-base font-bold tabular-nums text-fg' : 'text-base font-bold text-fg-faint'}>{bpm ?? (looking ? '…' : '–')}</Text>
    </Pressable>
  );
}
