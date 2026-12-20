import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ExerciseCard } from '@/components/exercise/ExerciseCard';
import { Badge, BulletList, Icon } from '@/components/ui/primitives';
import { anatomy } from '@/data';
import type { TriggerPoint } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { palette, toneHex } from '@/theme/semantic';

const DEPTH_LABEL = { superficial: 'Superficial', intermediate: 'Mid-depth', deep: 'Deep' } as const;

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">{title}</Text>
      {children}
    </View>
  );
}

export function TriggerPointCard({
  trp,
  expanded,
  onToggle,
}: {
  trp: TriggerPoint;
  expanded: boolean;
  onToggle: () => void;
}) {
  const releases = anatomy.releaseFor(trp.id);
  const referralText = trp.referrals.map((r) => ({
    name: anatomy.painZone(r.painZoneId)?.name ?? r.painZoneId,
    essential: r.intensity === 'essential',
  }));

  return (
    <View className={cx('rounded-2xl border bg-ink-850', expanded ? 'border-pain/40' : 'border-ink-700')}>
      <Pressable
        onPress={() => {
          tapFeedback();
          onToggle();
        }}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${trp.code}, ${trp.name}. Refers to ${referralText.map((r) => r.name).join(', ')}`}
        className="flex-row items-start gap-3 p-4 active:opacity-80"
      >
        <View className="h-9 w-9 items-center justify-center rounded-xl bg-pain/15">
          <Text className="text-xs font-bold text-pain">{trp.code}</Text>
        </View>
        <View className="flex-1 gap-1.5">
          <Text className="text-base font-semibold text-fg">{trp.name}</Text>
          <Text className="text-xs leading-4 text-fg-faint">
            Refers to{' '}
            {referralText.map((r, i) => (
              <Text key={r.name}>
                <Text className={r.essential ? 'font-semibold text-pain-soft' : 'text-fg-muted'}>{r.name}</Text>
                {i < referralText.length - 1 ? ', ' : ''}
              </Text>
            ))}
          </Text>
          <View className="flex-row gap-1.5">
            <Badge label={DEPTH_LABEL[trp.depth]} />
            <Badge label={trp.prevalence === 'common' ? 'Common' : 'Occasional'} tone={trp.prevalence === 'common' ? 'pain' : 'neutral'} />
          </View>
        </View>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={palette.fg.faint} />
      </Pressable>

      {expanded ? (
        <View className="gap-4 border-t border-ink-700 p-4">
          <Block title="Where it is">
            <Text className="text-sm leading-5 text-fg">{trp.location}</Text>
          </Block>
          <Block title="How to find it">
            <Text className="text-sm leading-5 text-fg-muted">{trp.palpation}</Text>
          </Block>
          <Block title="What you’ll feel">
            <BulletList items={trp.symptoms} tone="pain" />
          </Block>
          <Block title="Aggravated by">
            <BulletList items={trp.aggravatedBy} tone="caution" />
          </Block>

          <Block title="Release protocol">
            {releases.length ? (
              <View className="gap-2">
                {releases.map((ex) => (
                  <ExerciseCard key={ex.id} exercise={ex} variant="protocol" source={{ structureId: trp.structureId }} />
                ))}
              </View>
            ) : (
              <View className="flex-row gap-2 rounded-lg bg-ink-800 p-3">
                <Icon name="information-circle-outline" size={16} color={toneHex.stab} />
                <Text className="flex-1 text-sm leading-5 text-fg-muted">
                  {trp.releaseNote ?? 'No self-release protocol for this point in the current content pack.'}
                </Text>
              </View>
            )}
          </Block>

          <Block title="Keeps coming back if…">
            <BulletList items={trp.perpetuatingFactors} />
          </Block>

          <View className="gap-1.5 rounded-xl border border-caution/30 bg-caution/10 p-3">
            <View className="flex-row items-center gap-1.5">
              <Icon name="alert-circle-outline" size={15} color={toneHex.caution} />
              <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-caution">Rule out first</Text>
            </View>
            <BulletList items={trp.ruleOut} tone="caution" />
          </View>
        </View>
      ) : null}
    </View>
  );
}
