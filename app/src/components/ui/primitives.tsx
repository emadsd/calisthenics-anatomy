/**
 * Shared UI primitives. Dark-first, NativeWind classes only, every interactive element has an
 * accessibility role/label and a ≥ 40 pt touch target (via size or hitSlop).
 */
import { Ionicons } from '@expo/vector-icons';
import { useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, Text, View, type ViewProps } from 'react-native';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { palette, toneClass, toneHex, type Tone } from '@/theme/semantic';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 16, color = palette.fg.muted }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function Card({ className, children, ...rest }: ViewProps & { className?: string }) {
  return (
    <View className={cx('rounded-2xl border border-ink-700 bg-ink-850 p-4', className)} {...rest}>
      {children}
    </View>
  );
}

export function SectionLabel({ children, right, className }: { children: string; right?: ReactNode; className?: string }) {
  return (
    <View className={cx('mb-2 flex-row items-center justify-between', className)}>
      <Text accessibilityRole="header" className="text-[11px] font-semibold uppercase tracking-[1.2px] text-fg-faint">
        {children}
      </Text>
      {right}
    </View>
  );
}

export function Badge({ label, tone = 'neutral', icon }: { label: string; tone?: Tone; icon?: IconName }) {
  const t = toneClass[tone];
  return (
    <View className={cx('flex-row items-center gap-1 self-start rounded-md px-1.5 py-0.5', t.bg)}>
      {icon ? <Icon name={icon} size={10} color={toneHex[tone]} /> : null}
      <Text className={cx('text-[10px] font-bold uppercase tracking-[0.6px]', t.text)}>{label}</Text>
    </View>
  );
}

interface ChipProps {
  label: string;
  tone?: Tone;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconName;
  dot?: boolean;
  accessibilityLabel?: string;
}

export function Chip({ label, tone = 'neutral', selected = false, onPress, icon, dot, accessibilityLabel }: ChipProps) {
  const t = toneClass[tone];
  return (
    <Pressable
      onPress={
        onPress
          ? () => {
              tapFeedback();
              onPress();
            }
          : undefined
      }
      disabled={!onPress}
      hitSlop={6}
      accessibilityRole={onPress ? 'button' : 'text'}
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel ?? label}
      className={cx(
        'flex-row items-center gap-1.5 rounded-full border px-3 py-1.5',
        selected ? cx(t.bg, t.border) : 'border-ink-600 bg-ink-800',
        onPress ? 'active:opacity-70' : null,
      )}
    >
      {dot ? <View className={cx('h-1.5 w-1.5 rounded-full', t.solid)} /> : null}
      {icon ? <Icon name={icon} size={13} color={selected ? toneHex[tone] : palette.fg.muted} /> : null}
      <Text className={cx('text-xs font-semibold', selected ? t.text : 'text-fg-muted')}>{label}</Text>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  active = false,
  tone = 'focus',
}: {
  icon: IconName;
  onPress: () => void;
  accessibilityLabel: string;
  active?: boolean;
  tone?: Tone;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: active }}
      className="h-10 w-10 items-center justify-center rounded-full border border-ink-700 bg-ink-850 active:opacity-70"
    >
      <Icon name={icon} size={18} color={active ? toneHex[tone] : palette.fg.DEFAULT} />
    </Pressable>
  );
}

/** An on/off switch. The row's text belongs in `accessibilityLabel` too: a screen reader reads the two as one. */
export function Toggle({ on, onChange, accessibilityLabel }: { on: boolean; onChange: (on: boolean) => void; accessibilityLabel: string }) {
  return (
    <Pressable
      onPress={() => {
        tapFeedback();
        onChange(!on);
      }}
      hitSlop={10}
      accessibilityRole="switch"
      accessibilityState={{ checked: on }}
      accessibilityLabel={accessibilityLabel}
      className={cx('h-7 w-12 justify-center rounded-full border px-0.5 active:opacity-70', on ? 'items-end border-stab bg-stab' : 'items-start border-ink-500 bg-ink-800')}
    >
      <View className={cx('h-5 w-5 rounded-full', on ? 'bg-ink-950' : 'bg-fg-muted')} />
    </Pressable>
  );
}

export interface SegmentOption<K extends string> {
  key: K;
  label: string;
  icon?: IconName;
}

export function SegmentedControl<K extends string>({
  options,
  value,
  onChange,
  fit = false,
}: {
  options: readonly SegmentOption<K>[];
  value: K;
  onChange: (key: K) => void;
  /** Segments as wide as their labels plus an equal share of the rest, instead of all the same: for five of them. */
  fit?: boolean;
}) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-xl border border-ink-700 bg-ink-900 p-1">
      {options.map((o) => {
        const active = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => {
              if (!active) tapFeedback();
              onChange(o.key);
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            className={cx(
              fit ? 'grow' : 'flex-1',
              'flex-row items-center justify-center gap-1.5 rounded-lg py-2.5',
              active ? 'bg-ink-700' : 'active:bg-ink-800',
            )}
          >
            {o.icon ? <Icon name={o.icon} size={14} color={active ? palette.fg.DEFAULT : palette.fg.faint} /> : null}
            <Text className={cx('text-[13px] font-semibold', active ? 'text-fg' : 'text-fg-faint')}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BulletList({ items, tone = 'neutral' }: { items: readonly string[]; tone?: Tone }) {
  return (
    <View className="gap-1.5">
      {items.map((item) => (
        <View key={item} className="flex-row gap-2.5">
          <View className={cx('mt-[7px] h-1.5 w-1.5 rounded-full', toneClass[tone].solid)} />
          <Text className="flex-1 text-sm leading-5 text-fg-muted">{item}</Text>
        </View>
      ))}
    </View>
  );
}

/** Label/value row for anatomy facts. */
export function FactRow({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row gap-3 border-b border-ink-700 py-2.5">
      <Text className="w-24 text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">{label}</Text>
      <Text className="flex-1 text-sm leading-5 text-fg">{value}</Text>
    </View>
  );
}

/** Expandable section with a pressable header. Uncontrolled unless `open` is passed. */
export function Disclosure({
  title,
  subtitle,
  icon,
  tone = 'neutral',
  defaultOpen = false,
  open,
  onToggle,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  tone?: Tone;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: () => void;
  children: ReactNode;
}) {
  const [innerOpen, setInnerOpen] = useState(defaultOpen);
  const isOpen = open ?? innerOpen;
  return (
    <View>
      <Pressable
        onPress={() => {
          tapFeedback();
          if (onToggle) onToggle();
          else setInnerOpen((v) => !v);
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        className="flex-row items-center gap-3 py-2 active:opacity-70"
      >
        {icon ? <Icon name={icon} size={16} color={toneHex[tone]} /> : null}
        <View className="flex-1">
          <Text className="text-sm font-semibold text-fg">{title}</Text>
          {subtitle ? <Text className="mt-0.5 text-xs text-fg-faint">{subtitle}</Text> : null}
        </View>
        <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} color={palette.fg.faint} />
      </Pressable>
      {isOpen ? <View className="pb-2 pt-1">{children}</View> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  return (
    <View className="items-center gap-2 rounded-2xl border border-dashed border-ink-600 px-6 py-8">
      <Icon name={icon} size={26} color={palette.fg.faint} />
      <Text className="text-center text-base font-semibold text-fg">{title}</Text>
      <Text className="text-center text-sm leading-5 text-fg-muted">{body}</Text>
    </View>
  );
}
