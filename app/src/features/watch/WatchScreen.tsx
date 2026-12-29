/** The watch & heart-rate panel as a screen (from Train), and as a sheet over a running session. */
import { Modal, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from '@/components/ui/primitives';
import { goBack } from '@/lib/navigation';
import { WatchPanel } from './WatchPanel';

const TITLE = 'Watch & heart rate';

export default function WatchScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-ink-950">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 16 }}>
        <View className="flex-row items-center gap-3">
          <IconButton icon="chevron-back" onPress={goBack} accessibilityLabel="Back" />
          <Text accessibilityRole="header" className="flex-1 text-2xl font-bold tracking-tight text-fg">
            {TITLE}
          </Text>
        </View>
        <WatchPanel />
      </ScrollView>
    </View>
  );
}

/** A window of its own, so the session underneath — its 3D view above all — stays exactly as it is. */
export function WatchSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {/* This window lies over the app's own strip behind the clock (src/app/_layout.tsx), so its scrolling starts below it. */}
      <View className="flex-1 bg-ink-950" style={{ paddingTop: insets.top }}>
        <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: insets.bottom + 32, paddingHorizontal: 16, gap: 16 }}>
          <View className="flex-row items-center gap-3">
            <Text accessibilityRole="header" className="flex-1 text-2xl font-bold tracking-tight text-fg">
              {TITLE}
            </Text>
            <IconButton icon="close" onPress={onClose} accessibilityLabel="Back to the session" />
          </View>
          {visible ? <WatchPanel /> : null}
        </ScrollView>
      </View>
    </Modal>
  );
}
