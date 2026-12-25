/** Opens the Progress screen — in the header of Train and My Routines. */
import { Pressable, Text } from 'react-native';
import { Icon } from '@/components/ui/primitives';
import { openProgress } from '@/lib/navigation';
import { palette } from '@/theme/semantic';

export function ProgressButton() {
  return (
    <Pressable
      onPress={() => openProgress()}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel="Progress and history"
      className="flex-row items-center gap-1.5 rounded-full border border-ink-600 bg-ink-850 px-3 py-2 active:opacity-70"
    >
      <Icon name="stats-chart-outline" size={14} color={palette.fg.DEFAULT} />
      <Text className="text-xs font-semibold text-fg">Progress</Text>
    </Pressable>
  );
}
