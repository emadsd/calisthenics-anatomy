import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { RedFlag } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { palette, toneHex, urgencyLabel, urgencyTone } from '@/theme/semantic';
import { Badge, BulletList, Icon } from '../ui/primitives';

function RedFlagRow({ flag }: { flag: RedFlag }) {
  const [open, setOpen] = useState(flag.urgency === 'emergency');
  const tone = urgencyTone[flag.urgency];
  return (
    <View className="border-t border-caution/20 py-2.5">
      <Pressable
        onPress={() => {
          tapFeedback();
          setOpen((v) => !v);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${urgencyLabel[flag.urgency]}: ${flag.title}`}
        className="flex-row items-start gap-2.5 active:opacity-70"
      >
        <View className="flex-1 gap-1">
          <Badge label={urgencyLabel[flag.urgency]} tone={tone} icon={flag.urgency === 'emergency' ? 'call' : undefined} />
          <Text className="text-sm font-semibold leading-5 text-fg">{flag.title}</Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} color={palette.fg.faint} />
      </Pressable>
      {open ? (
        <View className="mt-2 gap-2.5">
          <BulletList items={flag.signs} tone={tone} />
          <Text className="text-xs leading-4 text-fg-muted">
            <Text className="font-semibold text-fg">Could be: </Text>
            {flag.possibleCauses}
          </Text>
          <View className={cx('rounded-lg p-2.5', flag.urgency === 'emergency' ? 'bg-emergency/15' : 'bg-ink-800')}>
            <Text className={cx('text-sm font-semibold leading-5', flag.urgency === 'emergency' ? 'text-emergency' : 'text-fg')}>
              {flag.action}
            </Text>
          </View>
          <Text className="text-xs italic leading-4 text-fg-faint">Why it’s not a trigger point: {flag.whyNotTrP}</Text>
        </View>
      ) : null}
    </View>
  );
}

/**
 * "When it's NOT a trigger point" — red flags relevant to where this structure hurts.
 * Collapsed to a one-line summary by default; emergency items open themselves when expanded.
 */
export function SafetyCard({ flags, defaultOpen = false }: { flags: readonly RedFlag[]; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  if (!flags.length) return null;
  const emergencies = flags.filter((f) => f.urgency === 'emergency').length;
  return (
    <View className="rounded-2xl border border-caution/40 bg-caution/5 px-4 pt-3">
      <Pressable
        onPress={() => {
          tapFeedback();
          setOpen((v) => !v);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        className="flex-row items-center gap-3 pb-3 active:opacity-70"
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-caution/15">
          <Icon name="medkit-outline" size={18} color={toneHex.caution} />
        </View>
        <View className="flex-1">
          <Text className="text-sm font-semibold text-fg">Safety check — when it’s not a trigger point</Text>
          <Text className="mt-0.5 text-xs text-fg-muted">
            {flags.length} red flag{flags.length === 1 ? '' : 's'}
            {emergencies ? ` · ${emergencies} emergency` : ''} · read before self-treating
          </Text>
        </View>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={16} color={palette.fg.faint} />
      </Pressable>
      {open ? (
        <View className="pb-2">
          {flags.map((f) => (
            <RedFlagRow key={f.id} flag={f} />
          ))}
          <Text className="pb-2 pt-1 text-[11px] leading-4 text-fg-faint">
            Educational content, not a diagnosis. If in doubt, get assessed by a doctor or physiotherapist.
          </Text>
        </View>
      ) : null}
    </View>
  );
}
