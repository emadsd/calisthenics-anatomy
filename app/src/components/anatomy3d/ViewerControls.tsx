/** Overlay controls for <AnatomyView/>: x-ray depth (left) and camera presets (right). */
import { Pressable, Text, View } from 'react-native';
import { XRAY_LABEL, XRAY_LEVELS, type XrayLevel } from '@/anatomy3d/drawState';
import { Icon } from '@/components/ui/primitives';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { palette, toneHex } from '@/theme/semantic';
import type { ViewPreset } from './AnatomyView';

export function XrayControl({ value, auto, onChange }: { value: XrayLevel; auto: boolean; onChange: (v: XrayLevel) => void }) {
  return (
    <View className="gap-1 rounded-2xl border border-ink-700 bg-ink-900/90 p-1" accessibilityRole="radiogroup" accessibilityLabel="Depth">
      <View className="flex-row items-center justify-center gap-1 px-1 pb-0.5 pt-1">
        <Icon name="layers-outline" size={11} color={palette.fg.faint} />
        <Text className="text-[9px] font-bold uppercase tracking-[1px] text-fg-faint">{auto ? 'Depth · auto' : 'Depth'}</Text>
      </View>
      {XRAY_LEVELS.map((level) => {
        const active = level === value;
        return (
          <Pressable
            key={level}
            onPress={() => {
              tapFeedback();
              onChange(level);
            }}
            hitSlop={4}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${XRAY_LABEL[level]} layer`}
            className={cx('items-center rounded-xl px-2.5 py-1.5', active ? 'bg-focus/20' : 'active:bg-ink-800')}
          >
            <Text className={cx('text-[11px] font-semibold', active ? 'text-focus' : 'text-fg-muted')}>{XRAY_LABEL[level]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const PRESETS: { key: ViewPreset; label: string }[] = [
  { key: 'front', label: 'Front' },
  { key: 'back', label: 'Back' },
  { key: 'right', label: 'Side' },
];

export function ViewPresets({ onPreset, onReset }: { onPreset: (p: ViewPreset) => void; onReset: () => void }) {
  return (
    <View className="gap-1 rounded-2xl border border-ink-700 bg-ink-900/90 p-1">
      {PRESETS.map((p) => (
        <Pressable
          key={p.key}
          onPress={() => {
            tapFeedback();
            onPreset(p.key);
          }}
          hitSlop={4}
          accessibilityRole="button"
          accessibilityLabel={`${p.label} view`}
          className="items-center rounded-xl px-2.5 py-1.5 active:bg-ink-800"
        >
          <Text className="text-[11px] font-semibold text-fg-muted">{p.label}</Text>
        </Pressable>
      ))}
      <Pressable
        onPress={() => {
          tapFeedback();
          onReset();
        }}
        hitSlop={4}
        accessibilityRole="button"
        accessibilityLabel="Re-centre the view"
        className="items-center rounded-xl py-1.5 active:bg-ink-800"
      >
        <Icon name="scan-outline" size={15} color={toneHex.focus} />
      </Pressable>
    </View>
  );
}
