/** What an exercise is done with, in the groups people own it in — for the Exercises tab and a muscle's page. Pure. */
import type { EquipmentId, Exercise } from '../domain/schema';

export type GearId = 'none' | 'bands' | 'dumbbells' | 'barbell' | 'bar' | 'dips' | 'bench' | 'ball';
export const GEAR: readonly GearId[] = ['none', 'bands', 'dumbbells', 'barbell', 'bar', 'dips', 'bench', 'ball'];
export const GEAR_LABEL: Record<GearId, string> = {
  none: 'No equipment',
  bands: 'Bands',
  dumbbells: 'Dumbbells',
  barbell: 'Barbell',
  bar: 'Pull-up bar',
  dips: 'Dip bars',
  bench: 'Bench',
  ball: 'Ball & roller',
};

/** A wall, a towel, a strap, a broomstick and a book instead of a block are at hand anywhere: they count as nothing. */
const GROUP: Partial<Record<EquipmentId, GearId>> = {
  eq_band: 'bands', eq_loop_band: 'bands', eq_mini_band: 'bands',
  eq_dumbbells: 'dumbbells', eq_light_dumbbell: 'dumbbells',
  eq_barbell: 'barbell',
  eq_pullup_bar: 'bar',
  eq_dip_bars: 'dips', eq_parallettes: 'dips',
  eq_bench: 'bench',
  eq_lacrosse_ball: 'ball', eq_peanut_ball: 'ball', eq_foam_roller: 'ball',
};

/** "Bands + Barbell" */
export const gearTitle = (gear: readonly GearId[]): string => GEAR.filter((g) => gear.includes(g)).map((g) => GEAR_LABEL[g]).join(' + ');

/** All of it that the exercise can't do without, in the order of the chips; 'none' alone when that is nothing. */
export function gearOf(e: Exercise): readonly GearId[] {
  const needs = new Set(e.equipment.map((u) => (u.optional ? undefined : GROUP[u.equipmentId])));
  const gear = GEAR.filter((g) => needs.has(g));
  return gear.length ? gear : ['none'];
}
