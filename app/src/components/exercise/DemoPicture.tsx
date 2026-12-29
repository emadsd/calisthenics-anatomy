/** A demonstration as a picture, close round the pose: small in lists, larger on cards. */
import { Image, View } from 'react-native';
import { Icon } from '@/components/ui/primitives';
import { palette } from '@/theme/semantic';
import { PICTURES } from './pictures';

export function DemoThumb({ id, width = 84 }: { id: string; width?: number }) {
  const picture = PICTURES[id];
  const size = { width, height: Math.round(width * 0.75) };
  return (
    // Decoration: the name beside it says what it is.
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={size} className="items-center justify-center overflow-hidden rounded-lg bg-ink-850">
      {picture ? (
        <Image source={picture.thumb} style={size} resizeMode="cover" fadeDuration={0} />
      ) : (
        <Icon name="barbell-outline" size={20} color={palette.fg.faint} />
      )}
    </View>
  );
}

/** The same as the picture of a card: as wide as its parent. */
export function DemoCard({ id, aspect = 4 / 3 }: { id: string; aspect?: number }) {
  const picture = PICTURES[id];
  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={{ width: '100%', aspectRatio: aspect }} className="overflow-hidden bg-ink-850">
      {picture ? <Image source={picture.thumb} style={{ width: '100%', height: '100%' }} resizeMode="cover" fadeDuration={0} /> : null}
    </View>
  );
}
