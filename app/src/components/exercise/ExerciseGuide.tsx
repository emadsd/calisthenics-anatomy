/** How an exercise is done, in words: what you need, setup, steps, breathing, cues and cautions. */
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { anatomy } from '@/data';
import type { Dosage, Exercise, Range } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { toneHex } from '@/theme/semantic';
import { BulletList, Icon, SectionLabel } from '../ui/primitives';

/** 0–10 discomfort scale with the target band lit. */
function PressureMeter({ range }: { range: Range }) {
  return (
    <View accessible accessibilityLabel={`Target pressure ${range.min} to ${range.max} out of 10`} className="gap-1.5">
      <View className="flex-row gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => {
          const level = i + 1;
          const lit = level >= range.min && level <= range.max;
          return <View key={level} className={cx('h-2 flex-1 rounded-sm', lit ? 'bg-pain' : level < range.min ? 'bg-pain/25' : 'bg-ink-600')} />;
        })}
      </View>
      <View className="flex-row justify-between">
        <Text className="text-[11px] text-fg-faint">Light</Text>
        <Text className="text-xs font-semibold text-pain-soft">
          {range.min}–{range.max}/10 discomfort
        </Text>
        <Text className="text-[11px] text-fg-faint">Too much</Text>
      </View>
    </View>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View>
      <SectionLabel>{title}</SectionLabel>
      {children}
    </View>
  );
}

export function ExerciseGuide({ exercise, dosage }: { exercise: Exercise; dosage: Dosage }) {
  const equipment = exercise.equipment.flatMap((u) => {
    const one = exercise.category === 'stability' && exercise.weight === 'one' && u.equipmentId === 'eq_dumbbells';
    const name = one ? 'One dumbbell' : anatomy.equipment(u.equipmentId)?.name;
    return name ? [`${name}${u.optional ? ' (optional)' : ''}`] : [];
  });
  const focus = exercise.category === 'active_mobility' ? exercise.endRangeFocus : exercise.category === 'stability' ? exercise.activationFocus : null;
  return (
    <View className="gap-5">
      {exercise.category === 'release' ? <PressureMeter range={exercise.pressure} /> : null}

      <Block title="Set up">
        <View className="gap-2">
          <Text className="text-[15px] leading-6 text-fg">{exercise.setup}</Text>
          {exercise.prerequisite ? (
            <View className="flex-row gap-2 rounded-lg bg-caution/10 p-2.5">
              <Icon name="ribbon-outline" size={15} color={toneHex.caution} />
              <Text className="flex-1 text-sm leading-5 text-fg">
                <Text className="font-semibold text-caution">Advanced. First be able to do: </Text>
                {exercise.prerequisite}
              </Text>
            </View>
          ) : null}
          {equipment.length ? (
            <View className="flex-row items-center gap-2">
              <Icon name="construct-outline" size={14} />
              <Text className="flex-1 text-sm text-fg-muted">{equipment.join(' · ')}</Text>
            </View>
          ) : null}
        </View>
      </Block>

      <Block title="Do it">
        <View className="gap-3">
          {exercise.steps.map((step, i) => (
            <View key={step.text} className="flex-row gap-3">
              <View className="h-6 w-6 items-center justify-center rounded-full bg-ink-700">
                <Text className="text-xs font-bold text-fg">{i + 1}</Text>
              </View>
              <View className="flex-1 gap-0.5">
                <Text className="text-[15px] leading-6 text-fg">{step.text}</Text>
                {step.cue ? <Text className="text-sm italic leading-5 text-stab">{step.cue}</Text> : null}
              </View>
            </View>
          ))}
          {dosage.kind === 'reps' && dosage.tempo ? <Text className="text-sm text-fg-muted">Tempo · {dosage.tempo}</Text> : null}
          {dosage.kind !== 'release' && dosage.note ? <Text className="text-sm leading-5 text-fg-muted">{dosage.note}</Text> : null}
        </View>
      </Block>

      {focus || exercise.coachingCues.length || exercise.breathing ? (
        <Block title="Think about">
          <View className="gap-3">
            <BulletList items={[...(focus ? [focus] : []), ...exercise.coachingCues]} tone="stab" />
            {exercise.breathing ? (
              <View className="flex-row gap-2 rounded-lg bg-stab/10 p-2.5">
                <Icon name="leaf-outline" size={15} color={toneHex.stab} />
                <Text className="flex-1 text-sm leading-5 text-fg">{exercise.breathing}</Text>
              </View>
            ) : null}
          </View>
        </Block>
      ) : null}

      {exercise.cautions.length ? (
        <View className="gap-1.5 rounded-xl border border-caution/30 bg-caution/10 p-3">
          <View className="flex-row items-center gap-1.5">
            <Icon name="warning-outline" size={14} color={toneHex.caution} />
            <Text className="text-sm font-semibold text-caution">Careful</Text>
          </View>
          <BulletList items={exercise.cautions} tone="caution" />
        </View>
      ) : null}
    </View>
  );
}
