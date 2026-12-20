import { Pressable, Text, View } from 'react-native';
import { Badge, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { FunctionalPartner, Muscle, PartnerTendency } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { openStructure } from '@/lib/navigation';
import { palette, toneClass, type Tone } from '@/theme/semantic';

const GROUPS: { tendency: PartnerTendency; title: string; tone: Tone; hint: string }[] = [
  { tendency: 'overactive', title: 'Likely overworking', tone: 'pain', hint: 'Calm down · release' },
  { tendency: 'underactive', title: 'Likely underactive', tone: 'stab', hint: 'Wake up · activate' },
  { tendency: 'tight', title: 'Likely tight', tone: 'mob', hint: 'Lengthen · mobilise' },
];

/** Synergists & antagonists sorted by how they typically behave when THIS muscle is in trouble. */
export function BalanceBoard({ muscle }: { muscle: Muscle }) {
  if (!muscle.partners.length) return null;
  return (
    <View className="gap-3">
      {GROUPS.map((g) => {
        const partners = muscle.partners.filter((p) => p.tendency === g.tendency);
        if (!partners.length) return null;
        return (
          <View key={g.tendency} className={cx('overflow-hidden rounded-2xl border', toneClass[g.tone].border)}>
            <View className={cx('flex-row items-center justify-between px-3 py-2', toneClass[g.tone].bg)}>
              <Text className={cx('text-xs font-bold uppercase tracking-[0.8px]', toneClass[g.tone].text)}>{g.title}</Text>
              <Text className="text-[11px] text-fg-muted">{g.hint}</Text>
            </View>
            {partners.map((p) => (
              <PartnerRow key={p.structureId} partner={p} />
            ))}
          </View>
        );
      })}
    </View>
  );
}

function PartnerRow({ partner }: { partner: FunctionalPartner }) {
  const structure = anatomy.structure(partner.structureId);
  if (!structure) return null;
  return (
    <Pressable
      onPress={() => openStructure(structure.id)}
      accessibilityRole="button"
      accessibilityLabel={`${structure.name}, ${partner.role}. ${partner.note}`}
      className="flex-row items-start gap-3 border-t border-ink-700 bg-ink-850 px-3 py-3 active:opacity-80"
    >
      <View className="flex-1 gap-1">
        <View className="flex-row items-center gap-2">
          <Text className="text-sm font-semibold text-fg">{structure.name}</Text>
          <Badge label={partner.role} tone={partner.role === 'synergist' ? 'focus' : 'neutral'} />
        </View>
        <Text className="text-xs text-fg-faint">{partner.action}</Text>
        <Text className="text-xs leading-4 text-fg-muted">{partner.note}</Text>
      </View>
      <Icon name="chevron-forward" size={16} color={palette.fg.faint} />
    </Pressable>
  );
}
