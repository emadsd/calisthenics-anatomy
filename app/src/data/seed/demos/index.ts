/**
 * Exercise demos, keyed by exercise ID — one looping animation of the mannequin per exercise
 * (see src/demo) — plus the guided check's demos, keyed by movement-question (pv_…) and self-test
 * (as_…) ID. Every exercise, movement question and self-test must have one (scripts/check-demos.ts).
 */
import type { DemoSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { bandedBarbellDemos, barbellDemos } from './barbell';
import { bandDemos } from './bands';
import { checkDemos } from './checks';
import { combinedDemos } from './combined';
import { completeDemos } from './complete';
import { hybridDemos } from './hybrid';
import { lowerDemos } from './lower';
import { quickDemos } from './quick';
import { shoulderDemos } from './shoulder';
import { sportsDemos } from './sports';
import { strengthDemos } from './strength';
import { trainDemos } from './train';
import { trainMoreDemos } from './trainMore';
import { trainShoulderDemos } from './trainShoulder';
import { trunkDemos } from './trunk';
import { upperDemos } from './upper';
import { weightDemos } from './weights';

const all: Partial<Record<ExerciseId, DemoSpec>> = {
  ...shoulderDemos,
  ...upperDemos,
  ...trunkDemos,
  ...lowerDemos,
  ...completeDemos,
  ...sportsDemos,
  ...strengthDemos,
  ...trainDemos,
  ...trainMoreDemos,
  ...trainShoulderDemos,
  ...hybridDemos,
  ...combinedDemos,
  ...quickDemos,
  ...barbellDemos,
  ...bandedBarbellDemos,
  ...bandDemos,
  ...weightDemos,
};

/** They train the muscles that move the shoulder blades (one of the first two they name), so their demos show the blades.
 *  scripts/check-demos.ts keeps this list complete. */
export const BLADES: readonly ExerciseId[] = [
  'ex_mob_wall_facing_liftoff', 'ex_mob_wall_slide_liftoff', 'ex_stab_pushup_plus', 'ex_stab_prone_y_raise', 'ex_stab_wall_hs_shrugs',
  'ex_stab_planche_lean', 'ex_stab_scap_pullup', 'ex_stab_prone_t_raise', 'ex_iso_active_hang', 'ex_str_incline_row',
  'ex_iso_support_hold', 'ex_str_support_shrugs', 'ex_iso_pike_box_hold', 'ex_iso_wall_l_handstand', 'ex_iso_wall_handstand',
  'ex_str_db_row', 'ex_mix_swimmers', 'ex_mix_overhead_march', 'ex_mix_handstand_taps', 'ex_mix_front_lever_row', 'ex_mix_high_pull',
  'ex_mix_kick_up', 'ex_bar_row', 'ex_bar_row_band', 'ex_band_assisted_planche', 'ex_band_row', 'ex_band_lat_pulldown',
  'ex_band_pull_apart', 'ex_band_punches', 'ex_band_overhead_lift', 'ex_str_db_reverse_fly', 'ex_str_db_shrug',
];
export const DEMOS: Partial<Record<ExerciseId, DemoSpec>> = { ...all, ...Object.fromEntries(BLADES.map((id) => [id, { ...all[id]!, blades: true }])) };

/** Demos of the guided check's movement questions and self-tests. */
export const TEST_DEMOS: Readonly<Record<string, DemoSpec>> = checkDemos;

/** The demo for an exercise, a movement question or a self-test. */
export const demoFor = (id: string): DemoSpec | undefined => DEMOS[id as ExerciseId] ?? TEST_DEMOS[id];
