import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { anatomy } from '@/data';
import type { Dosage, Exercise, Range, SkillId, StructureId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { formatDosage, formatTechnique } from '@/lib/format';
import { tapFeedback } from '@/lib/haptics';
import { useIsInRoutine, useUserStore } from '@/store/useUserStore';
import { categoryLabel, categoryTone, palette, toneClass, toneHex } from '@/theme/semantic';
import { Badge, BulletList, Icon } from '../ui/primitives';
import { ExerciseDemo } from './ExerciseDemo';

/** 0–10 discomfort scale with the target band lit. */
export function PressureMeter({ range }: { range: Range }) {
  return (
    <View accessible accessibilityLabel={`Target pressure ${range.min} to ${range.max} out of 10`} className="gap-1.5">
      <View className="flex-row gap-[3px]">
        {Array.from({ length: 10 }, (_, i) => {
          const level = i + 1;
          const lit = level >= range.min && level <= range.max;
          return (
            <View
              key={level}
              className={cx('h-2 flex-1 rounded-sm', lit ? 'bg-pain' : level < range.min ? 'bg-pain/25' : 'bg-ink-600')}
            />
          );
        })}
      </View>
      <View className="flex-row justify-between">
        <Text className="text-[10px] text-fg-faint">Light</Text>
        <Text className="text-[11px] font-semibold text-pain-soft">
          {range.min}–{range.max}/10 discomfort
        </Text>
        <Text className="text-[10px] text-fg-faint">Too much</Text>
      </View>
    </View>
  );
}

export function AddToRoutineButton({
  exercise,
  dosage,
  source,
}: {
  exercise: Exercise;
  dosage?: Dosage;
  source?: { structureId?: StructureId; skillId?: SkillId };
}) {
  const added = useIsInRoutine(exercise.id);
  const addToRoutine = useUserStore((s) => s.addToRoutine);
  return (
    <Pressable
      onPress={() => {
        if (added) return;
        tapFeedback();
        addToRoutine(exercise.id, { dosage, source });
      }}
      disabled={added}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={added ? `${exercise.name} is in your routine` : `Add ${exercise.name} to your routine`}
      className={cx(
        'flex-row items-center gap-1.5 self-start rounded-full border px-3 py-2',
        added ? 'border-mob/40 bg-mob/10' : 'border-ink-600 bg-ink-800 active:opacity-70',
      )}
    >
      <Icon name={added ? 'checkmark-circle' : 'add-circle-outline'} size={15} color={added ? toneHex.mob : palette.fg.DEFAULT} />
      <Text className={cx('text-xs font-semibold', added ? 'text-mob' : 'text-fg')}>
        {added ? 'In my routine' : 'Add to routine'}
      </Text>
    </Pressable>
  );
}

interface ExerciseCardProps {
  exercise: Exercise;
  /** Context dosage (e.g. pre-workout dose inside a skill routine). */
  dosage?: Dosage;
  note?: string;
  /** 'protocol' renders fully expanded without the collapse toggle (used inside TrP cards). */
  variant?: 'compact' | 'protocol';
  defaultExpanded?: boolean;
  /** Show the animated demo even while the card is collapsed (the featured drill of a section). */
  previewDemo?: boolean;
  /** Start that preview playing when it appears (default true; false while another demo leads the screen). */
  previewAutoPlay?: boolean;
  source?: { structureId?: StructureId; skillId?: SkillId };
  trailing?: ReactNode;
}

export function ExerciseCard({
  exercise,
  dosage,
  note,
  variant = 'compact',
  defaultExpanded = false,
  previewDemo = false,
  previewAutoPlay = true,
  source,
  trailing,
}: ExerciseCardProps) {
  const [expanded, setExpanded] = useState(variant === 'protocol' || defaultExpanded);
  const tone = categoryTone[exercise.category];
  const effectiveDosage = dosage ?? exercise.dosage;
  const technique = exercise.category === 'release' ? exercise.technique : undefined;
  const equipment = exercise.equipment
    .map((u) => {
      const name = anatomy.equipment(u.equipmentId)?.name;
      return name ? `${name}${u.optional ? ' (optional)' : ''}` : null;
    })
    .filter((n): n is string => n !== null);

  const header = (
    <View className="flex-row items-start gap-3">
      <View className={cx('mt-1.5 h-2 w-2 rounded-full', toneClass[tone].solid)} />
      <View className="flex-1 gap-1">
        <View className="flex-row flex-wrap items-center gap-1.5">
          <Badge label={categoryLabel[exercise.category]} tone={tone} />
          {technique ? <Badge label={formatTechnique[technique]} /> : null}
        </View>
        <Text className="text-[15px] font-semibold text-fg">{exercise.name}</Text>
        <Text className="text-xs font-medium text-fg-muted">{formatDosage(effectiveDosage, technique)}</Text>
      </View>
      {trailing}
      {variant === 'compact' ? (
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={16} color={palette.fg.faint} />
      ) : null}
    </View>
  );

  return (
    <View className="rounded-xl border border-ink-700 bg-ink-900 p-3">
      {variant === 'compact' ? (
        <Pressable
          onPress={() => {
            tapFeedback();
            setExpanded((v) => !v);
          }}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          accessibilityLabel={`${exercise.name}, ${categoryLabel[exercise.category]}`}
          className="active:opacity-80"
        >
          {header}
        </Pressable>
      ) : (
        header
      )}

      {note ? <Text className="ml-5 mt-2 text-xs italic leading-4 text-fg-faint">{note}</Text> : null}

      {previewDemo && !expanded ? (
        <View className="ml-5 mt-3">
          <ExerciseDemo exerciseId={exercise.id} tone={tone === 'pain' || tone === 'mob' ? tone : 'stab'} autoPlay={previewAutoPlay} />
        </View>
      ) : null}

      {expanded ? (
        <View className="ml-5 mt-3 gap-3">
          {/* Opening a card is a request to see it move; protocol cards (always open) start still. */}
          <ExerciseDemo
            exerciseId={exercise.id}
            tone={tone === 'pain' || tone === 'mob' ? tone : 'stab'}
            autoPlay={variant === 'compact' || previewDemo}
            controls="full"
            title={exercise.name}
          />
          <Text className="text-sm leading-5 text-fg-muted">{exercise.summary}</Text>
          {equipment.length ? (
            <View className="flex-row items-center gap-1.5">
              <Icon name="construct-outline" size={13} color={palette.fg.faint} />
              <Text className="flex-1 text-xs text-fg-faint">{equipment.join(' · ')}</Text>
            </View>
          ) : null}
          {exercise.category === 'release' ? <PressureMeter range={exercise.pressure} /> : null}
          {exercise.category === 'active_mobility' ? (
            <Text className="text-xs font-semibold text-mob">End range: {exercise.endRangeFocus}</Text>
          ) : null}
          {exercise.category === 'stability' ? (
            <Text className="text-xs font-semibold text-stab">Focus: {exercise.activationFocus}</Text>
          ) : null}

          <View className="gap-0.5">
            <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">Setup</Text>
            <Text className="text-sm leading-5 text-fg">{exercise.setup}</Text>
          </View>

          <View className="gap-2.5">
            {exercise.steps.map((step, i) => (
              <View key={step.text} className="flex-row gap-2.5">
                <View className="h-5 w-5 items-center justify-center rounded-full bg-ink-700">
                  <Text className="text-[11px] font-bold text-fg">{i + 1}</Text>
                </View>
                <View className="flex-1 gap-0.5">
                  <Text className="text-sm leading-5 text-fg">{step.text}</Text>
                  {step.cue ? <Text className="text-xs italic leading-4 text-stab">{step.cue}</Text> : null}
                </View>
              </View>
            ))}
          </View>

          {effectiveDosage.kind === 'reps' && effectiveDosage.tempo ? (
            <Text className="text-xs text-fg-muted">Tempo · {effectiveDosage.tempo}</Text>
          ) : null}
          {effectiveDosage.kind !== 'release' && effectiveDosage.note ? (
            <Text className="text-xs text-fg-muted">{effectiveDosage.note}</Text>
          ) : null}

          {exercise.breathing ? (
            <View className="flex-row gap-2 rounded-lg bg-stab/10 p-2.5">
              <Icon name="leaf-outline" size={14} color={toneHex.stab} />
              <Text className="flex-1 text-xs leading-4 text-fg">{exercise.breathing}</Text>
            </View>
          ) : null}

          {exercise.coachingCues.length ? (
            <View className="gap-1.5">
              <Text className="text-xs font-semibold uppercase tracking-[0.6px] text-fg-faint">Cues</Text>
              <BulletList items={exercise.coachingCues} tone="stab" />
            </View>
          ) : null}

          {exercise.cautions.length ? (
            <View className="gap-1.5 rounded-lg border border-caution/30 bg-caution/10 p-2.5">
              <View className="flex-row items-center gap-1.5">
                <Icon name="warning-outline" size={13} color={toneHex.caution} />
                <Text className="text-xs font-semibold text-caution">Cautions</Text>
              </View>
              <BulletList items={exercise.cautions} tone="caution" />
            </View>
          ) : null}

          <AddToRoutineButton exercise={exercise} dosage={dosage} source={source} />
        </View>
      ) : null}
    </View>
  );
}
