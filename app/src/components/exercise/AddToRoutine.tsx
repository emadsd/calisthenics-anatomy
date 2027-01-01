/**
 * "Add to routine" beside an exercise's Start button. With one routine (or none yet) a tap does it; with several, a
 * list opens under the two buttons with a tick on each routine that has the exercise.
 */
import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Dosage, Exercise, SkillId, StructureId } from '@/domain/schema';
import { cx } from '@/lib/cx';
import { tapFeedback } from '@/lib/haptics';
import { OWN_ROUTINE, useUserStore } from '@/store/useUserStore';
import { palette, toneHex } from '@/theme/semantic';
import { Icon } from '../ui/primitives';

export function AddToRoutine({
  exercise,
  dosage,
  source,
  children,
}: {
  exercise: Exercise;
  dosage?: Dosage;
  source?: { structureId?: StructureId; skillId?: SkillId };
  /** The Start button. */
  children: ReactNode;
}) {
  const routines = useUserStore((s) => s.routines);
  const addToRoutine = useUserStore((s) => s.addToRoutine);
  const removeFromRoutine = useUserStore((s) => s.removeFromRoutine);
  const [open, setOpen] = useState(false);
  const has = (r: (typeof routines)[number]) => r.items.some((i) => i.exerciseId === exercise.id);
  const added = routines.some(has);
  // One routine of the user's own needs no question.
  const choose = routines.length > 1 || (routines.length === 1 && routines[0]?.name !== OWN_ROUTINE);
  const add = (routineId?: string) => addToRoutine(exercise.id, { dosage, source }, routineId);
  const rows = [
    ...routines.map((r) => ({ id: r.id, name: r.name, on: has(r), toggle: () => (has(r) ? removeFromRoutine(r.id, exercise.id) : add(r.id)) })),
    ...(routines.some((r) => r.name === OWN_ROUTINE) ? [] : [{ id: 'new', name: OWN_ROUTINE, on: false, toggle: () => add() }]),
  ];
  return (
    <View className="gap-2">
      <View className="flex-row gap-2">
        {children}
        <Pressable
          onPress={() => {
            tapFeedback();
            if (choose) setOpen((v) => !v);
            else if (!added) add();
          }}
          disabled={added && !choose}
          accessibilityRole="button"
          accessibilityState={{ disabled: added && !choose, ...(choose ? { expanded: open } : {}) }}
          accessibilityLabel={choose ? `Choose routines for ${exercise.name}` : added ? `${exercise.name} is in your routine` : `Add ${exercise.name} to your routine`}
          className={cx(
            'flex-1 flex-row items-center justify-center gap-1.5 rounded-xl border px-3 py-3',
            added ? 'border-mob/40 bg-mob/10' : 'border-ink-600 bg-ink-800',
            added && !choose ? null : 'active:opacity-70',
          )}
        >
          <Icon name={added ? 'checkmark-circle' : 'add-circle-outline'} size={17} color={added ? toneHex.mob : palette.fg.DEFAULT} />
          <Text className={cx('text-sm font-semibold', added ? 'text-mob' : 'text-fg')}>{added ? 'In my routine' : 'Add to routine'}</Text>
          {choose ? <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} color={added ? toneHex.mob : palette.fg.muted} /> : null}
        </Pressable>
      </View>
      {choose && open ? (
        <View className="overflow-hidden rounded-xl border border-ink-700 bg-ink-900">
          {rows.map((r, i) => (
            <Pressable
              key={r.id}
              onPress={() => {
                tapFeedback();
                r.toggle();
              }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: r.on }}
              accessibilityLabel={r.name}
              className={cx('flex-row items-center gap-3 px-3 py-3 active:bg-ink-800', i ? 'border-t border-ink-700' : null)}
            >
              <Icon name={r.on ? 'checkmark-circle' : 'ellipse-outline'} size={19} color={r.on ? toneHex.mob : palette.fg.faint} />
              <Text numberOfLines={2} className="flex-1 text-sm font-semibold text-fg">
                {r.name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
