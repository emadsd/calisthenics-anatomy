/** The dumbbell or the barbell for an exercise: what + and − step through, and when it's time for a heavier one. Pure. */
import type { Amount, ExerciseId } from '@/domain/schema';
import type { LoggedSet, SessionLog } from '@/store/useUserStore';

/** Dumbbells as gyms and shops have them, in kilos: single kilos and the 2.5 kg steps. */
export const WEIGHTS: readonly number[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 12.5, 13, 14, 15, 16, 17, 17.5, 18, 20, 22, 22.5, 24, 25, 26, 27.5, 28, 30, 32, 32.5, 34, 35, 36, 37.5, 38, 40, 42.5, 45, 47.5, 50,
];
/** A barbell with its plates, in kilos: light training bars, then the 20 kg bar and a small plate more on each side. */
export const BAR_WEIGHTS: readonly number[] = [5, 7.5, 10, 12.5, 15, 17.5, ...Array.from({ length: 73 }, (_, i) => 20 + i * 2.5), ...Array.from({ length: 20 }, (_, i) => 205 + i * 5)];

/** Each one of a pair of dumbbells, the only one, or a barbell with its plates. */
export type Load = 'each' | 'one' | 'bar';
const stepsOf = (of: Load | undefined): readonly number[] => (of === 'bar' ? BAR_WEIGHTS : WEIGHTS);
/** Where + starts when nothing was logged yet: a light dumbbell, the empty bar. */
const firstOf = (of: Load | undefined): number => (of === 'bar' ? 20 : 5);

/** One step heavier; the heaviest stays. */
export const heavier = (kg: number | undefined, of?: Load): number => (kg === undefined ? firstOf(of) : (stepsOf(of).find((w) => w > kg) ?? kg));
/** One step lighter; below the lightest there is none: the weight isn't logged. */
export const lighter = (kg: number | undefined, of?: Load): number | undefined => (kg === undefined ? undefined : [...stepsOf(of)].reverse().find((w) => w < kg));

/** "12.5 kg", "12.5 kg each" */
export const formatWeight = (kg: number, of?: Load): string => `${kg} kg${of === 'each' ? ' each' : ''}`;

/** Newest first, as stored: what a strength exercise was last done with. */
export function lastSets(sessions: readonly Pick<SessionLog, 'sets'>[], exerciseId: ExerciseId): LoggedSet[] {
  for (const s of sessions) {
    const sets = (s.sets ?? []).filter((x) => x.exerciseId === exerciseId && !x.skipped && !!x.reps && x.holdSec === undefined);
    if (sets.length) return sets;
  }
  return [];
}

/**
 * The next weight up, once every set of last time reached the top of the target — the point where more reps
 * stop making it harder. Undefined as long as there are reps left to win.
 */
export function readyFor(last: readonly LoggedSet[], target: Amount, sets: number, of?: Load): number | undefined {
  const top = typeof target === 'number' ? target : target.max;
  const kg = last[0]?.kg;
  if (!kg || new Set(last.map((s) => s.n)).size < sets || !last.every((s) => s.kg === kg && (s.reps ?? 0) >= top)) return undefined;
  const next = heavier(kg, of);
  return next > kg ? next : undefined;
}
