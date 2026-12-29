/** An exercise in a list: its picture, name and dose. Opens the exercise's page. */
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Dosage, Exercise } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { formatDosage } from '@/lib/format';
import { openExercise, type ExerciseContext } from '@/lib/navigation';
import { categoryLabel, categoryTone, palette, toneClass } from '@/theme/semantic';
import { Icon } from '../ui/primitives';
import { DemoThumb } from './DemoPicture';

export function ExerciseRow({
  exercise,
  dosage = exercise.dosage,
  note,
  kind = false,
  from,
  trailing,
}: {
  exercise: Exercise;
  /** The dose in this plan, when it isn't the general one. */
  dosage?: Dosage;
  note?: string;
  /** Say what kind of exercise it is (in lists that mix them). */
  kind?: boolean;
  /** The plan this list belongs to: the page then shows the dose and note it has there. */
  from?: ExerciseContext;
  /** A button in place of the arrow. */
  trailing?: ReactNode;
}) {
  const dose = formatDosage(dosage, exercise.category === 'release' ? exercise.technique : undefined);
  return (
    <View className="flex-row items-center rounded-xl border border-ink-700 bg-ink-900">
      <Pressable
        onPress={() => openExercise(exercise.id, from)}
        accessibilityRole="button"
        accessibilityLabel={`${exercise.name}, ${categoryLabel[exercise.category].toLowerCase()}, ${dose}`}
        className="flex-1 flex-row items-center gap-3 p-2 active:opacity-70"
      >
        <DemoThumb id={exercise.id} />
        <View className="flex-1 gap-0.5">
          <Text numberOfLines={2} className="text-[15px] font-semibold leading-5 text-fg">
            {exercise.name}
          </Text>
          <Text numberOfLines={2} className="text-xs leading-4 text-fg-muted">
            {kind ? <Text className={cx('font-semibold', toneClass[categoryTone[exercise.category]].text)}>{categoryLabel[exercise.category]} · </Text> : null}
            {dose}
          </Text>
          {note ? (
            <Text numberOfLines={2} className="text-xs italic leading-4 text-fg-faint">
              {note}
            </Text>
          ) : null}
        </View>
        {trailing ? null : <Icon name="chevron-forward" size={16} color={palette.fg.faint} />}
      </Pressable>
      {trailing ? <View className="pr-2">{trailing}</View> : null}
    </View>
  );
}
