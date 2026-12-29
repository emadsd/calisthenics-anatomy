import { Pressable, Text } from 'react-native';
import type { Dosage, Exercise, SkillId, StructureId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { useIsInRoutine, useUserStore } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';
import { Icon } from '../ui/primitives';

export function AddToRoutineButton({
  exercise,
  dosage,
  source,
  className,
}: {
  exercise: Exercise;
  dosage?: Dosage;
  source?: { structureId?: StructureId; skillId?: SkillId };
  className?: string;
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
      accessibilityRole="button"
      accessibilityState={{ disabled: added }}
      accessibilityLabel={added ? `${exercise.name} is in your routine` : `Add ${exercise.name} to your routine`}
      className={cx(
        'flex-row items-center justify-center gap-1.5 rounded-xl border px-4 py-3',
        added ? 'border-mob/40 bg-mob/10' : 'border-ink-600 bg-ink-800 active:opacity-70',
        className,
      )}
    >
      <Icon name={added ? 'checkmark-circle' : 'add-circle-outline'} size={17} color={added ? toneHex.mob : palette.fg.DEFAULT} />
      <Text className={cx('text-sm font-semibold', added ? 'text-mob' : 'text-fg')}>{added ? 'In my routine' : 'Add to routine'}</Text>
    </Pressable>
  );
}
