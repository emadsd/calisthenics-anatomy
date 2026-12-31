import type { HoldDosage, RepsDosage, TrackLevel, TrainingTrack } from '../../../domain/schema';

/** Reps, with the rest after each set. */
const reps = (sets: number, min: number, max: number, restSec: number, more: Partial<RepsDosage> = {}): RepsDosage => ({ kind: 'reps', sets, reps: { min, max }, perSide: false, restSec, ...more });
/** Keep moving for `sec` seconds, then rest. */
const work = (rounds: number, sec: number, restSec: number, more: Partial<HoldDosage> = {}): HoldDosage => ({ kind: 'hold', sets: rounds, holdSec: sec, perSide: false, restSec, moving: true, ...more });
const hold = (sets: number, min: number, max: number, restSec: number, perSide = false): HoldDosage => ({ kind: 'hold', sets, holdSec: { min, max }, perSide, restSec });
const each = { perSide: true } as const;

type Entry = TrackLevel['exercises'][number];
const ex = (block: string, exerciseId: Entry['exerciseId'], dosage: Entry['dosage'], note?: string): Entry => ({ exerciseId, dosage, block, ...(note ? { note } : {}) });

/** Blocks that begin with W only warm up. */
const march = ex('W1', 'ex_eng_high_knees', work(1, 60, 15), 'Easy: a brisk march is enough to get warm.');
const squat = ex('W2', 'ex_mob_deep_squat_breathing', { kind: 'hold', sets: 1, holdSec: 45, perSide: false, restSec: 15 });
const shoulders = ex('W2', 'ex_mob_shoulder_cars', reps(1, 3, 4, 15, each));
const back = [ex('W1', 'ex_mob_cat_cow', reps(1, 6, 8, 15)), ex('W2', 'ex_mob_quadruped_tspine_rotation', reps(1, 5, 6, 15, each))];

/**
 * The Hybrid program: four training days that take turns — weights, bodyweight strength and conditioning in
 * every week. Each day is a track (a self-test, three levels) and one session, always in this order: a short
 * warm-up, the fast work while the muscles are fresh, supersets of a dumbbell and a bodyweight exercise, and the
 * core or a circuit at the end. An own program; the way it is put together follows what hybrid coaches publish
 * about their training (see ARCHITECTURE.md).
 */
export const hybridTracks: TrainingTrack[] = [
  {
    id: 'tr_hyb_push',
    kind: 'hybrid',
    name: 'Push & Press',
    summary: 'Chest, shoulders and triceps: fast push-ups first, then dumbbell presses in turns with bodyweight pushing.',
    structureIds: ['mus_pectoralis_major', 'mus_deltoid', 'mus_triceps_brachii', 'mus_serratus_anterior', 'mus_external_oblique'],
    test: {
      assessmentId: 'as_max_pushups',
      question: 'Clean push-ups in a row: how many?',
      options: [
        { level: 1, label: 'Fewer than 10' },
        { level: 2, label: '10–20' },
        { level: 3, label: 'More than 20' },
      ],
    },
    levels: [
      {
        level: 1,
        name: 'Build the base',
        goal: '10 clean push-ups, and presses that don’t arch the back.',
        exercises: [
          march,
          shoulders,
          ex('A', 'ex_str_db_floor_press', reps(3, 10, 12, 75, { tempo: '2 s down · 1 s pause · 1 s up' })),
          ex('A', 'ex_str_incline_pushup', reps(3, 8, 12, 75, { tempo: '2 s down · 1 s up' })),
          ex('B', 'ex_str_db_press', reps(3, 10, 12, 60, { tempo: '1 s up · 2 s down' })),
          ex('B', 'ex_eng_shoulder_taps', work(3, 20, 60), 'Feet wide, slow taps.'),
          ex('C', 'ex_str_suitcase_march', reps(2, 16, 20, 45, { ...each, tempo: '2 s a step', note: 'Count every step.' })),
        ],
        nextStep: 'Move up at 10 clean push-ups in a row.',
      },
      {
        level: 2,
        name: 'Fast and strong',
        goal: '20 clean push-ups, with the hands leaving the floor.',
        exercises: [
          march,
          shoulders,
          ex('P', 'ex_pow_explosive_pushup', reps(3, 4, 6, 75, { tempo: '1 s down · fast up' })),
          ex('A', 'ex_str_db_floor_press', reps(3, 8, 12, 90, { tempo: '2 s down · 1 s pause · 1 s up' })),
          ex('A', 'ex_str_decline_pushup', reps(3, 6, 12, 90, { tempo: '2 s down · 1 s up' })),
          ex('B', 'ex_str_db_press', reps(3, 8, 12, 60, { tempo: '1 s up · 2 s down' })),
          ex('B', 'ex_eng_shoulder_taps', work(3, 30, 60)),
          ex('C', 'ex_str_suitcase_march', reps(2, 20, 30, 45, { ...each, tempo: '2 s a step', note: 'Count every step.' })),
        ],
        nextStep: 'Move up at more than 20 clean push-ups, and explosive ones that leave the floor every time.',
      },
      {
        level: 3,
        name: 'Explosive',
        goal: 'Clapping push-ups and strong straight-bar dips — the press of the muscle-up.',
        exercises: [
          march,
          shoulders,
          ex('P', 'ex_pow_clap_pushup', reps(4, 3, 5, 90, { tempo: '1 s down · explode' })),
          ex('A', 'ex_str_db_floor_press', reps(3, 6, 10, 90, { tempo: '2 s down · 1 s pause · 1 s up' }), 'Heavier than before, still two reps in reserve.'),
          ex('A', 'ex_str_archer_pushup', reps(3, 4, 8, 90, { ...each, tempo: '2 s down · 1 s up' })),
          ex('B', 'ex_str_db_press', reps(3, 6, 10, 90, { tempo: '1 s up · 2 s down' })),
          ex('B', 'ex_str_bar_dip', reps(3, 5, 10, 90, { tempo: '2 s down · 1 s up' }), 'No bar you can get over? Dips between two chairs or on dip bars.'),
          ex('C', 'ex_iso_l_sit', hold(3, 10, 20, 45)),
        ],
        nextStep: 'Add weight in small steps; take the straight-bar dips to 10 before the muscle-up.',
      },
    ],
    skillIds: ['sk_muscle_up'],
    retestWeeks: 4,
  },
  {
    id: 'tr_hyb_pull',
    kind: 'hybrid',
    name: 'Pull & Muscle-Up',
    summary: 'Back, biceps and grip: the steps toward the muscle-up while you’re fresh, then rows and pull-ups in turns.',
    structureIds: ['mus_latissimus_dorsi', 'mus_biceps_brachii', 'mus_rhomboids', 'mus_rectus_abdominis'],
    test: {
      assessmentId: 'as_max_pullups',
      question: 'Strict pull-ups in a row: how many?',
      options: [
        { level: 1, label: 'Up to 3' },
        { level: 2, label: '4–9' },
        { level: 3, label: '10 or more' },
      ],
    },
    levels: [
      {
        level: 1,
        name: 'First pull-ups',
        goal: '4 strict pull-ups from a dead hang.',
        exercises: [
          march,
          ex('W2', 'ex_stab_scap_pullup', reps(2, 6, 8, 45, { tempo: '1 s up · 1 s hold · 2 s down' })),
          ex('A', 'ex_str_negative_pullup', reps(3, 3, 5, 90, { tempo: '5 s down' })),
          ex('A', 'ex_stab_hollow_body_hold', hold(3, 15, 30, 75)),
          ex('B', 'ex_str_db_row', reps(3, 10, 12, 75, { ...each, tempo: '1 s up · 1 s squeeze · 2 s down' })),
          ex('B', 'ex_str_db_curl', reps(3, 10, 12, 75, { tempo: '1 s up · 3 s down' })),
          ex('C', 'ex_str_hanging_knee_raise', reps(2, 6, 10, 60, { tempo: '1 s up · 2 s down' })),
        ],
        nextStep: 'Move up at 4 strict pull-ups.',
      },
      {
        level: 2,
        name: 'Pull with speed',
        goal: '10 strict pull-ups, and the bar at the chest.',
        exercises: [
          march,
          ex('W2', 'ex_stab_scap_pullup', reps(2, 8, 10, 45, { tempo: '1 s up · 1 s hold · 2 s down' })),
          ex('P', 'ex_pow_knee_drive_swing', reps(3, 4, 6, 75)),
          ex('Q', 'ex_pow_high_pullup', reps(3, 2, 4, 120, { tempo: 'fast up · 2 s down' }), 'As high as you can: chin, collarbone, chest.'),
          ex('A', 'ex_str_chin_up', reps(3, 4, 8, 75, { tempo: '1 s up · 3 s down' })),
          ex('A', 'ex_str_db_row', reps(3, 8, 12, 75, { ...each, tempo: '1 s up · 1 s squeeze · 2 s down' })),
          ex('B', 'ex_str_db_curl', reps(3, 8, 12, 60, { tempo: '1 s up · 3 s down' })),
          ex('B', 'ex_str_hanging_knee_raise', reps(3, 8, 12, 60, { tempo: '1 s up · 2 s down' })),
        ],
        nextStep: 'Move up at 10 strict pull-ups: then the muscle-up is a question of technique.',
      },
      {
        level: 3,
        name: 'Over the bar',
        goal: 'Clean muscle-ups, one at a time, then in a row.',
        exercises: [
          march,
          ex('W2', 'ex_stab_scap_pullup', reps(2, 8, 10, 45, { tempo: '1 s up · 1 s hold · 2 s down' })),
          ex('P', 'ex_pow_muscle_up', reps(4, 1, 3, 150), 'Not there yet? Knee-drive swings, or a band under one foot.'),
          ex('Q', 'ex_pow_high_pullup', reps(3, 3, 5, 120, { tempo: 'fast up · 2 s down' })),
          ex('A', 'ex_str_pullup', reps(3, 6, 10, 90, { tempo: '1 s up · 2 s down' })),
          ex('A', 'ex_str_renegade_row', reps(3, 6, 8, 90, { ...each, tempo: '1 s up · 2 s down' })),
          ex('B', 'ex_str_db_curl', reps(3, 8, 12, 60, { tempo: '1 s up · 3 s down' })),
          ex('B', 'ex_str_hanging_leg_raise', reps(3, 5, 10, 60, { tempo: '1 s up · 3 s down' })),
        ],
        nextStep: 'Singles become doubles; keep the strict pull-ups going, or hang a little weight on them.',
      },
    ],
    skillIds: ['sk_muscle_up'],
    retestWeeks: 4,
  },
  {
    id: 'tr_hyb_legs',
    kind: 'hybrid',
    name: 'Legs & Jumps',
    summary: 'Squat, hinge and lunge with dumbbells — jumps first, the core last.',
    structureIds: ['mus_vastus_lateralis', 'mus_gluteus_maximus', 'mus_biceps_femoris', 'mus_gastrocnemius', 'mus_external_oblique'],
    test: {
      assessmentId: 'as_sit_to_stand',
      question: 'Sit to a chair and stand up on one leg: how many clean reps?',
      options: [
        { level: 1, label: 'I can’t stand up on one leg' },
        { level: 2, label: '1–4, or my knee caves in' },
        { level: 3, label: '5 or more on each leg' },
      ],
    },
    levels: [
      {
        level: 1,
        name: 'Learn to load',
        goal: 'A deep goblet squat and a flat-backed hinge.',
        exercises: [
          march,
          squat,
          ex('A', 'ex_str_goblet_squat', reps(3, 10, 12, 60, { tempo: '2 s down · 1 s up' })),
          ex('A', 'ex_str_glute_bridge', reps(3, 10, 15, 60, { tempo: '1 s up · 1 s hold · 1 s down' })),
          ex('B', 'ex_str_db_rdl', reps(3, 10, 12, 75, { tempo: '3 s down · 1 s up' })),
          ex('B', 'ex_str_reverse_lunge', reps(3, 6, 8, 75, { ...each, tempo: '2 s down · 1 s up' })),
          ex('C', 'ex_stab_calf_raise_straight', reps(2, 10, 15, 30, { ...each, tempo: '1 s up · 2 s down' })),
          ex('C', 'ex_stab_side_plank', hold(2, 20, 30, 30, true)),
        ],
        nextStep: 'Move up when you can stand up from a chair on one leg.',
      },
      {
        level: 2,
        name: 'Load and jump',
        goal: 'Soft landings, and lunges with real weight.',
        exercises: [
          march,
          squat,
          ex('P', 'ex_pow_jump_squat', reps(3, 4, 6, 75), 'Stand still between reps: height, not speed.'),
          ex('A', 'ex_str_goblet_squat', reps(3, 10, 15, 90, { tempo: '3 s down · 1 s up' })),
          ex('A', 'ex_str_db_rdl', reps(3, 8, 12, 90, { tempo: '3 s down · 1 s up' })),
          ex('B', 'ex_str_db_lunge', reps(3, 8, 10, 75, { ...each, tempo: '2 s down · 1 s up' })),
          ex('C', 'ex_str_db_twist', reps(3, 12, 20, 30, { note: 'Each turn counts as one.' })),
          ex('C', 'ex_stab_calf_raise_straight', reps(3, 10, 15, 30, { ...each, tempo: '1 s up · 2 s down' })),
        ],
        nextStep: 'Move up at 5 single-leg sit-to-stands on each leg.',
      },
      {
        level: 3,
        name: 'One leg, full power',
        goal: 'Pistols to a low box and jumping lunges that land without a sound.',
        exercises: [
          march,
          squat,
          ex('P', 'ex_pow_jump_lunge', reps(4, 6, 8, 90, { note: 'Count every landing.' }), 'Height and a quiet landing before speed.'),
          ex('A', 'ex_str_box_pistol', reps(3, 4, 8, 90, { ...each, tempo: '3 s down · 1 s up' })),
          ex('A', 'ex_str_db_rdl', reps(3, 8, 10, 90, { tempo: '3 s down · 1 s up' }), 'Heavy, with a back that doesn’t move.'),
          ex('B', 'ex_str_db_lunge', reps(3, 8, 12, 90, { ...each, tempo: '2 s down · 1 s up' })),
          ex('C', 'ex_str_db_twist', reps(3, 16, 24, 30, { note: 'Each turn counts as one.' }), 'Heels off the floor.'),
          ex('C', 'ex_stab_side_plank', hold(3, 30, 45, 30, true)),
        ],
        nextStep: 'Lower the box, then add weight to the lunges.',
      },
    ],
    skillIds: [],
    retestWeeks: 4,
  },
  {
    id: 'tr_hyb_engine',
    kind: 'hybrid',
    name: 'Full Body & Engine',
    summary: 'One heavy superset for the whole body, then a circuit against the clock: five stations, short breaks.',
    structureIds: ['mus_vastus_lateralis', 'mus_gluteus_maximus', 'mus_deltoid', 'mus_latissimus_dorsi', 'mus_rectus_abdominis', 'mus_iliopsoas'],
    test: {
      assessmentId: 'as_burpees_2min',
      question: 'Burpees in two minutes, chest to the floor and a jump on every rep: how many?',
      options: [
        { level: 1, label: 'Fewer than 15' },
        { level: 2, label: '15–30' },
        { level: 3, label: 'More than 30' },
      ],
      minutes: 2,
    },
    levels: [
      {
        level: 1,
        name: 'Get going',
        goal: 'Three rounds without having to stop. No jumping needed.',
        exercises: [
          ...back,
          ex('A', 'ex_str_goblet_squat', reps(3, 10, 12, 60, { tempo: '2 s down · 1 s up' })),
          ex('A', 'ex_str_db_row', reps(3, 8, 12, 60, { ...each, tempo: '1 s up · 2 s down' })),
          ex('C', 'ex_eng_step_burpee', work(3, 20, 40)),
          ex('C', 'ex_eng_shoulder_taps', work(3, 20, 40)),
          ex('C', 'ex_eng_high_knees', work(3, 20, 40), 'Marching counts: one foot always on the floor.'),
          ex('C', 'ex_str_glute_bridge', work(3, 20, 40), 'One bridge after the other, squeeze at the top.'),
          ex('C', 'ex_iso_forearm_plank', { kind: 'hold', sets: 3, holdSec: 20, perSide: false, restSec: 40 }),
        ],
        nextStep: 'Move up at 15 burpees in two minutes.',
      },
      {
        level: 2,
        name: 'Half on, half off',
        goal: 'The same number of reps in the third round as in the first.',
        exercises: [
          ...back,
          ex('A', 'ex_str_db_thruster', reps(3, 8, 10, 90)),
          ex('A', 'ex_str_pullup', reps(3, 3, 8, 90, { tempo: '1 s up · 2 s down' }), 'No full pull-ups yet? Lower yourself slowly.'),
          ex('B', 'ex_str_renegade_row', reps(2, 6, 8, 60, { ...each, tempo: '1 s up · 2 s down' })),
          ex('C', 'ex_eng_burpee', work(3, 30, 30)),
          ex('C', 'ex_eng_mountain_climber', work(3, 30, 30)),
          ex('C', 'ex_pow_jump_squat', work(3, 30, 30), 'Small jumps, one after the other.'),
          ex('C', 'ex_eng_shoulder_taps', work(3, 30, 30)),
          ex('C', 'ex_eng_high_knees', work(3, 30, 30)),
        ],
        nextStep: 'Move up at more than 30 burpees in two minutes.',
      },
      {
        level: 3,
        name: 'Full throttle',
        goal: 'Strong first, then fast: 40 seconds on, 20 off.',
        exercises: [
          ...back,
          ex('P', 'ex_str_db_clean_press', reps(4, 4, 6, 90)),
          ex('A', 'ex_str_db_thruster', reps(3, 8, 12, 90)),
          ex('A', 'ex_str_pullup', reps(3, 6, 10, 90, { tempo: '1 s up · 2 s down' })),
          ex('C', 'ex_eng_burpee', work(3, 40, 20)),
          ex('C', 'ex_eng_mountain_climber', work(3, 40, 20)),
          ex('C', 'ex_pow_jump_lunge', work(3, 40, 20)),
          ex('C', 'ex_str_hollow_rock', work(3, 40, 20)),
          ex('C', 'ex_eng_high_knees', work(3, 40, 20)),
        ],
        nextStep: 'Add a fourth round, or run 15 easy minutes on a day off.',
      },
    ],
    skillIds: [],
    retestWeeks: 4,
  },
];
