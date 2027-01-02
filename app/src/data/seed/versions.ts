/**
 * The same movement with other equipment: bodyweight, with a band pulling against it, dumbbells, a barbell, a band on
 * the barbell. The page of each offers the others under "Do it with". The label says what it is done with — or, where
 * two are done with the same, what the difference is.
 */
import type { ExerciseId } from '../../domain/schema';

export interface Version {
  id: ExerciseId;
  label: string;
}
/** One movement, its versions in the order they are shown. */
export type Family = readonly Version[];

const family = (...versions: [label: string, id: ExerciseId][]): Family => versions.map(([label, id]) => ({ id, label }));

export const FAMILIES: readonly Family[] = [
  // ── Push ──
  family(['Bodyweight', 'ex_stab_tempo_pushup'], ['Band', 'ex_band_pushup'], ['Band, standing', 'ex_band_chest_press'], ['Dumbbells', 'ex_str_db_floor_press'], ['Dumbbells + band', 'ex_band_db_floor_press'], ['Barbell', 'ex_bar_bench_press'], ['Barbell + band', 'ex_bar_bench_press_band']),
  family(['Bodyweight', 'ex_str_pike_pushup'], ['Band', 'ex_band_overhead_press'], ['Dumbbells', 'ex_str_db_press'], ['Dumbbells + band', 'ex_band_db_press'], ['Barbell', 'ex_bar_press'], ['Barbell + band', 'ex_bar_press_band'], ['Landmine', 'ex_bar_landmine_press'], ['Landmine + band', 'ex_bar_landmine_press_band']),
  family(['Dumbbells', 'ex_mix_push_press'], ['Landmine', 'ex_bar_landmine_push_press'], ['Landmine + band', 'ex_bar_landmine_push_press_band']),
  family(['Bodyweight', 'ex_str_dip'], ['Band helps', 'ex_band_assisted_dip'], ['Band resists', 'ex_band_dip'], ['Dumbbell', 'ex_str_weighted_dip']),
  family(['Bodyweight', 'ex_stab_planche_lean'], ['Band helps', 'ex_band_assisted_planche']),
  // ── Pull ──
  family(['Bodyweight', 'ex_str_pullup'], ['Band helps', 'ex_band_assisted_pullup'], ['Band resists', 'ex_band_pullup'], ['Dumbbell', 'ex_str_weighted_pullup'], ['Band alone', 'ex_band_lat_pulldown']),
  family(['Bodyweight', 'ex_str_incline_row'], ['Band', 'ex_band_row'], ['Dumbbell', 'ex_str_db_row'], ['Barbell', 'ex_bar_row'], ['Barbell + band', 'ex_bar_row_band']),
  family(['Bodyweight', 'ex_iso_tuck_front_lever'], ['Band helps', 'ex_band_assisted_front_lever']),
  family(['Band', 'ex_stab_straight_arm_pulldown'], ['Dumbbell', 'ex_mix_pullover']),
  // ── Arms and shoulders ──
  family(['Band', 'ex_band_curl'], ['Dumbbells', 'ex_str_db_curl'], ['Dumbbells + band', 'ex_band_db_curl'], ['Barbell', 'ex_bar_curl'], ['Barbell + band', 'ex_bar_curl_band']),
  family(['Bodyweight', 'ex_stab_bench_triceps_extension'], ['Band', 'ex_band_triceps_pushdown'], ['Dumbbell', 'ex_str_db_triceps_extension']),
  family(['Bodyweight', 'ex_stab_wall_abduction_isometric'], ['Band', 'ex_band_lateral_raise'], ['Dumbbells', 'ex_str_db_lateral_raise']),
  family(['Bodyweight', 'ex_stab_prone_t_raise'], ['Band apart', 'ex_band_pull_apart'], ['Band to the face', 'ex_band_face_pull'], ['Dumbbells', 'ex_str_db_reverse_fly']),
  family(['Band', 'ex_band_external_rotation'], ['Light dumbbell', 'ex_stab_sidelying_er']),
  family(['Bodyweight', 'ex_mob_wall_facing_liftoff'], ['Band', 'ex_band_overhead_lift']),
  // ── Legs ──
  family(['Bodyweight', 'ex_str_box_squat'], ['Band', 'ex_band_squat'], ['Dumbbell', 'ex_str_goblet_squat'], ['Dumbbell + band', 'ex_band_goblet_squat'], ['Barbell', 'ex_bar_squat'], ['Barbell + band', 'ex_bar_squat_band']),
  family(['Bodyweight', 'ex_str_hip_hinge'], ['Band', 'ex_band_good_morning'], ['Dumbbells', 'ex_str_db_rdl'], ['Dumbbells + band', 'ex_band_db_rdl'], ['Barbell', 'ex_bar_deadlift'], ['Barbell + band', 'ex_bar_deadlift_band']),
  family(['Bodyweight', 'ex_stab_split_squat'], ['Band', 'ex_band_split_squat']),
  family(['Bodyweight', 'ex_str_bulgarian_split_squat'], ['Dumbbells', 'ex_str_db_bulgarian']),
  family(['Bodyweight', 'ex_str_reverse_lunge'], ['Dumbbells', 'ex_str_db_lunge']),
  family(['Bodyweight', 'ex_str_cossack_squat'], ['Dumbbells', 'ex_str_db_lateral_lunge']),
  family(['Bodyweight', 'ex_str_step_up'], ['Dumbbells', 'ex_str_db_step_up']),
  family(['Bodyweight', 'ex_mix_pistol_squat'], ['Band helps', 'ex_band_assisted_pistol']),
  family(['Bodyweight', 'ex_str_glute_bridge'], ['Band', 'ex_band_glute_bridge']),
  family(['Bodyweight', 'ex_str_hip_thrust'], ['Barbell', 'ex_bar_hip_thrust'], ['Barbell + band', 'ex_bar_hip_thrust_band']),
  family(['Bodyweight', 'ex_stab_nordic_curl'], ['Band helps', 'ex_band_assisted_nordic']),
  family(['Towel', 'ex_str_sliding_leg_curl'], ['Band', 'ex_band_leg_curl']),
  family(['Bodyweight', 'ex_stab_side_lying_abduction'], ['Band, steps', 'ex_band_lateral_walk'], ['Band, lying', 'ex_band_clamshell']),
  family(['Bodyweight', 'ex_stab_calf_raise_straight'], ['Band', 'ex_band_calf_press'], ['Dumbbells', 'ex_str_db_calf_raise']),
  family(['Bodyweight', 'ex_stab_tibialis_raise'], ['Band', 'ex_band_dorsiflexion']),
  family(['Bodyweight', 'ex_pow_jump_squat'], ['Band', 'ex_band_jump_squat'], ['Dumbbells', 'ex_mix_db_squat_jump']),
  // ── Core and engine ──
  family(['Bodyweight', 'ex_stab_dead_bug'], ['Band', 'ex_band_dead_bug']),
  family(['Dumbbell', 'ex_str_db_twist'], ['Band', 'ex_band_woodchop'], ['Landmine', 'ex_bar_landmine_twist']),
  family(['Bodyweight', 'ex_eng_mountain_climber'], ['Band', 'ex_band_mountain_climber']),
  family(['Band', 'ex_band_thruster'], ['Dumbbells', 'ex_str_db_thruster']),
  // ── Range ──
  family(['Bodyweight', 'ex_mob_knee_to_wall'], ['Band', 'ex_band_ankle_rocks']),
  family(['Bodyweight', 'ex_flex_half_kneeling_hip_flexor'], ['Band', 'ex_band_hip_flexor']),
  family(['Bench', 'ex_flex_bench_lat_stretch'], ['Band', 'ex_band_lat_stretch']),
];
