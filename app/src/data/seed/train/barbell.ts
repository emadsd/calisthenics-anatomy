import type { Exercise, StabilityExercise } from '../../../domain/schema';
import { BACK_RULE, BAND_ON_BAR_RULE, KNEE_RULE, POWER_RULE, RACK_RULE, SHOULDER_RULE, WEIGHT_RULE, banded } from './gear';

/** A barbell lift: a session asks for the weight on the bar. */
const lift = (e: Omit<StabilityExercise, 'category' | 'drill' | 'weight'>): StabilityExercise => ({ ...e, category: 'stability', drill: 'gear', weight: 'bar' });
const BAR = { equipmentId: 'eq_barbell' } as const;
const BENCH = { equipmentId: 'eq_bench' } as const;
/** With a band on the bar: the weight itself is less. */
const LESS = 'Start with about two thirds of your usual weight: near the top the band adds the rest.';
const HOLDER_RULE = 'See that the end on the floor can’t slide, and keep hands and feet away from it.';

const press = lift({
  id: 'ex_bar_press',
  trains: ['strength'],
  name: 'Military Press',
  aliases: ['Overhead Press', 'Shoulder Press', 'OHP', 'Marine Press'],
  summary: 'A barbell from the collarbones to overhead, standing: shoulders and triceps press, the whole trunk holds still.',
  activationFocus: 'Shoulders and triceps press, abs and glutes keep the ribs down',
  targets: { structureIds: ['mus_deltoid', 'mus_triceps_brachii', 'mus_upper_trapezius', 'mus_serratus_anterior', 'mus_rectus_abdominis'] },
  equipment: [BAR],
  setup: 'Take the bar from a rack at chest height: hands just outside the shoulders, bar at the collarbones, forearms upright. Step back, feet hip-width.',
  steps: [
    { text: 'Squeeze the glutes, ribs down, big breath.' },
    { text: 'Press straight up. Pull the chin back so the bar can pass the face.', cue: 'Once it has passed, the head comes through.' },
    { text: 'Lock the arms over the middle of the feet, then lower for 2 s to the collarbones.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 6, max: 10 }, perSide: false, tempo: '1 s up · 2 s down', restSec: 120 },
  breathing: 'Breathe in and brace at the bottom, out once the bar has passed the face.',
  coachingCues: ['The bar stays close to the face', 'No leaning back'],
  cautions: [WEIGHT_RULE, SHOULDER_RULE, 'The lower back arches to finish the rep? Take less weight.'],
});

const landminePress = lift({
  id: 'ex_bar_landmine_press',
  trains: ['strength', 'stability'],
  name: 'Landmine Press',
  aliases: ['Marine Press'],
  summary: 'One end of the barbell rests on the floor, the other is pressed up and away with one hand. Kind to the shoulder, and the trunk must not turn.',
  activationFocus: 'Front of the shoulder, upper chest and serratus press, the abs stop the turn',
  targets: { structureIds: ['mus_deltoid', 'mus_pectoralis_major', 'mus_serratus_anterior', 'mus_triceps_brachii', 'mus_external_oblique'] },
  equipment: [BAR],
  setup: 'One end of the bar in a landmine holder, or wedged into a corner with a towel. Plates on the other end. Hold that end at the right shoulder, left foot in front.',
  steps: [
    { text: 'Lean a little toward the bar, ribs down, free hand on the hip.' },
    { text: 'Press the end of the bar up and forward until the arm is long.', cue: 'Then push a little further: the shoulder blade slides round the ribs.' },
    { text: 'Lower for 2 s to the front of the shoulder. All reps, then the other side.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 12 }, perSide: true, tempo: '1 s up · 2 s down', restSec: 60 },
  breathing: 'Exhale as you press, inhale on the way down.',
  coachingCues: ['Hips and chest keep facing the bar', 'Elbow in front of the ribs, not out to the side'],
  cautions: [WEIGHT_RULE, SHOULDER_RULE, HOLDER_RULE],
});

const squat = lift({
  id: 'ex_bar_squat',
  trains: ['strength'],
  name: 'Barbell Back Squat',
  summary: 'A barbell across the upper back, down between the knees and up again — the basic strength lift for legs and hips.',
  activationFocus: 'Quads and glutes drive up, the back holds one line',
  targets: { structureIds: ['mus_vastus_lateralis', 'mus_gluteus_maximus', 'mus_rectus_femoris', 'mus_adductor_magnus', 'mus_erector_spinae'] },
  equipment: [BAR],
  setup: 'Bar in a rack a hand below shoulder height. Duck under it: it lies on the muscle of the upper back, not on the neck, hands a bit wider than the shoulders. Stand up with it and take two small steps back.',
  steps: [
    { text: 'Feet shoulder-width, toes a little out. Big breath, belly tight.' },
    { text: 'Sit down between the knees, chest up, until the thighs are about level.', cue: 'Knees follow the toes, heels stay heavy.' },
    { text: 'Push the floor away: hips and chest rise together.' },
  ],
  dosage: { kind: 'reps', sets: 4, reps: { min: 5, max: 8 }, perSide: false, tempo: '2 s down · 1 s up', restSec: 150 },
  breathing: 'In and brace at the top, out as you pass the hardest point.',
  coachingCues: ['Whole foot on the floor', 'Elbows under the bar'],
  cautions: [WEIGHT_RULE, RACK_RULE, BACK_RULE, KNEE_RULE],
});

const deadlift = lift({
  id: 'ex_bar_deadlift',
  trains: ['strength'],
  name: 'Barbell Deadlift',
  summary: 'The bar from the floor to the hips in one strong line: hamstrings, glutes and the whole back.',
  activationFocus: 'Glutes and hamstrings open the hips, back and lats keep the bar close',
  targets: { structureIds: ['mus_gluteus_maximus', 'mus_biceps_femoris', 'mus_medial_hamstrings', 'mus_erector_spinae', 'mus_latissimus_dorsi', 'mus_adductor_magnus'] },
  equipment: [BAR],
  setup: 'Bar over the middle of the feet, feet hip-width. Hinge down and hold it just outside the shins, arms straight. Small plates? Raise the bar on blocks or other plates.',
  steps: [
    { text: 'Chest up until the back is flat and the arms are tight: take the slack out of the bar.', cue: 'Squeeze something in both armpits.' },
    { text: 'Push the floor away. The bar slides up along the legs.' },
    { text: 'Stand tall, glutes tight, no leaning back. Down: hips back first, knees bend once the bar has passed them.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 4, max: 6 }, perSide: false, tempo: '1 s up · 2 s down', restSec: 150 },
  breathing: 'In and brace before every rep, out at the top.',
  coachingCues: ['The bar touches the legs', 'Flat back from the first centimetre'],
  cautions: [WEIGHT_RULE, BACK_RULE],
});

const row = lift({
  id: 'ex_bar_row',
  trains: ['strength'],
  name: 'Bent-Over Barbell Row',
  summary: 'Hinge, and row the bar to the belly — the whole upper back at once, while the lower back and hamstrings hold the hinge.',
  activationFocus: 'Lats and the muscles between the shoulder blades',
  targets: { structureIds: ['mus_latissimus_dorsi', 'mus_rhomboids', 'mus_middle_trapezius', 'mus_biceps_brachii', 'mus_erector_spinae'] },
  equipment: [BAR],
  setup: 'Hands a little wider than the shoulders. Hinge until the trunk is about 30° above level, knees soft, arms long.',
  steps: [
    { text: 'Shoulder blades back first.' },
    { text: 'Row the bar to the belly, elbows past the ribs.', cue: 'Pull with the elbows; the hands are only hooks.' },
    { text: 'Hold for a moment and lower for 2 s. The trunk doesn’t move.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 12 }, perSide: false, tempo: '1 s up · 2 s down', restSec: 90 },
  breathing: 'Out as you row, in on the way down.',
  coachingCues: ['Flat back, neck long', 'No swinging up with the hips'],
  cautions: [WEIGHT_RULE, BACK_RULE],
});

const bench = lift({
  id: 'ex_bar_bench_press',
  trains: ['strength'],
  name: 'Bench Press',
  summary: 'On your back on a bench, the bar down to the chest and up: the classic for chest, shoulders and triceps.',
  activationFocus: 'Chest and triceps press, the shoulder blades stay pinned back',
  targets: { structureIds: ['mus_pectoralis_major', 'mus_triceps_brachii', 'mus_deltoid', 'mus_serratus_anterior'] },
  equipment: [BAR, BENCH],
  setup: 'Eyes under the bar, feet flat, hands a bit wider than the shoulders. Pull the shoulder blades back and down, and bring the bar over the shoulders.',
  steps: [
    { text: 'Lower for 2 s to the lower chest, elbows half-way out (about 45°).' },
    { text: 'Touch lightly, without a bounce.' },
    { text: 'Press up and slightly back until the arms are locked over the shoulders.', cue: 'Push the feet into the floor.' },
  ],
  dosage: { kind: 'reps', sets: 4, reps: { min: 6, max: 10 }, perSide: false, tempo: '2 s down · 1 s up', restSec: 120 },
  breathing: 'In on the way down, out as you press.',
  coachingCues: ['Forearms upright', 'Seat and shoulder blades stay on the bench'],
  cautions: [WEIGHT_RULE, 'Press inside a rack with safety bars, or with a partner at the bar. Alone: no collars, so the plates can slide off.', SHOULDER_RULE],
});

const thrust = lift({
  id: 'ex_bar_hip_thrust',
  trains: ['strength'],
  name: 'Barbell Hip Thrust',
  summary: 'Upper back on a bench, a barbell across the hips: the heaviest way to train the glutes without loading the lower back.',
  activationFocus: 'Glutes, hardest at the top',
  targets: { structureIds: ['mus_gluteus_maximus', 'mus_biceps_femoris', 'mus_medial_hamstrings', 'mus_adductor_magnus'] },
  equipment: [BAR, BENCH],
  setup: 'Sit with the lower edge of the shoulder blades on a bench that can’t slide. Roll the bar into the crease of the hips, a pad or a folded towel under it. Feet flat, shins upright at the top.',
  steps: [
    { text: 'Ribs down, chin in.' },
    { text: 'Drive through the heels until trunk and thighs are level. Squeeze for 1 s.', cue: 'Tuck the tailbone: the lower back doesn’t finish the lift.' },
    { text: 'Lower for 2 s, just off the floor, and again.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 12 }, perSide: false, tempo: '1 s up · 1 s hold · 2 s down', restSec: 90 },
  breathing: 'Out as the hips go up.',
  coachingCues: ['Knees over the ankles', 'Eyes forward, not at the ceiling'],
  cautions: [WEIGHT_RULE, 'Lower-back pain: lower the bar, tuck the tailbone and stop when the hips are level.'],
});

const curl = lift({
  id: 'ex_bar_curl',
  trains: ['strength'],
  name: 'Barbell Curl',
  summary: 'Both arms curl one bar, palms up — the heaviest curl for the biceps.',
  activationFocus: 'Biceps, with the elbows still',
  targets: { structureIds: ['mus_biceps_brachii', 'mus_brachialis', 'mus_wrist_flexors'] },
  equipment: [BAR],
  setup: 'Stand tall, hands shoulder-width on the bar, palms forward, arms long.',
  steps: [
    { text: 'Elbows at the ribs, shoulders down.' },
    { text: 'Curl the bar up to the chest.', cue: 'Only the forearms move.' },
    { text: 'Lower for 2–3 s until the arms are long.' },
  ],
  dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 12 }, perSide: false, tempo: '1 s up · 2 s down', restSec: 75 },
  breathing: 'Out as you curl.',
  coachingCues: ['Wrists straight', 'No swing from the hips'],
  cautions: [WEIGHT_RULE, 'Wrists or elbows ache on a straight bar? Take dumbbells and let the hands turn.'],
});

const pushPress = lift({
  id: 'ex_bar_landmine_push_press',
  trains: ['power', 'strength'],
  name: 'Landmine Push Press',
  summary: 'A short dip, and the legs throw the end of the bar up before the arms finish it — power from the floor to the hands.',
  activationFocus: 'Quads and glutes start it, shoulders and triceps finish',
  targets: { structureIds: ['mus_deltoid', 'mus_vastus_lateralis', 'mus_triceps_brachii', 'mus_gluteus_maximus', 'mus_serratus_anterior'] },
  equipment: [BAR],
  setup: 'One end of the bar in a landmine holder or a corner. Stand facing it, feet hip-width, both hands round the loaded end at the chest.',
  steps: [
    { text: 'Short, quick dip: knees bend a little, trunk upright.' },
    { text: 'Drive up as fast as you can and press the bar up and away.', cue: 'Legs first, arms last.' },
    { text: 'Arms long. Lower to the chest under control, reset, repeat.' },
  ],
  dosage: { kind: 'reps', sets: 4, reps: { min: 4, max: 6 }, perSide: false, tempo: 'Fast up · soft down', restSec: 90 },
  breathing: 'In on the dip, out as you press.',
  coachingCues: ['Heels down in the dip', 'Every rep as fast as the first'],
  cautions: [POWER_RULE, WEIGHT_RULE, HOLDER_RULE],
});

/** Barbell lifts, and the same with a band pulling on the bar. */
export const barbellExercises: Exercise[] = [
  press,
  banded(press, {
    id: 'ex_bar_press_band',
    name: 'Banded Military Press',
    summary: 'The military press with a band pulling the bar down: light at the shoulders, hardest at the top where the arms lock.',
    setup: 'Stand on the middle of a long band, feet hip-width, and hook its ends over the bar just outside the hands. Bar at the collarbones.',
    steps: [
      { text: 'Both sides of the band equally tight. Glutes on, ribs down.' },
      { text: 'Press straight up. The higher the bar, the harder the band pulls: speed up toward the top.', cue: 'Chin back, then the head comes through.' },
      { text: 'Lock the arms for a moment and lower for 2–3 s. Don’t let the band throw the bar down.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 6, max: 8 }, perSide: false, tempo: '1 s up · 2–3 s down', restSec: 120 },
    coachingCues: ['Push hardest at the top', 'No leaning back'],
    cautions: [LESS, BAND_ON_BAR_RULE, SHOULDER_RULE],
  }),
  landminePress,
  banded(landminePress, {
    id: 'ex_bar_landmine_press_band',
    name: 'Banded Landmine Press',
    summary: 'The landmine press with a band from the bar to your front foot: the higher you press, the harder it pulls back.',
    setup: 'One end of the bar in a landmine holder or a corner. Loop a long band round the bar between the plates and your hand, and stand on the other end with the front foot. End of the bar at the right shoulder, left foot in front.',
    steps: [
      { text: 'The band is just tight with the bar at the shoulder. Ribs down, free hand on the hip.' },
      { text: 'Press up and forward, through the band: it pulls hardest at the top.', cue: 'Finish with a reach, shoulder blade forward.' },
      { text: 'Lower for 2–3 s — you lower the bar, not the band. All reps, then the other side.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 10 }, perSide: true, tempo: '1 s up · 2–3 s down', restSec: 75 },
    cautions: [LESS, BAND_ON_BAR_RULE, SHOULDER_RULE, HOLDER_RULE],
  }),
  pushPress,
  banded(pushPress, {
    id: 'ex_bar_landmine_push_press_band',
    name: 'Banded Landmine Push Press',
    summary: 'Legs throw the bar, the band brakes it: you have to keep pushing to the very end of the press.',
    setup: 'One end of the bar in a landmine holder or a corner. Loop a long band round the bar behind your hands and stand on it with both feet. Both hands round the end of the bar at the chest.',
    steps: [
      { text: 'Short, quick dip: knees bend a little, trunk upright.' },
      { text: 'Drive up as fast as you can and press through the band.', cue: 'Faster at the end than at the start.' },
      { text: 'Lower to the chest under control, reset, repeat.' },
    ],
    cautions: [POWER_RULE, LESS, BAND_ON_BAR_RULE, HOLDER_RULE],
  }),
  lift({
    id: 'ex_bar_landmine_twist',
    trains: ['strength', 'stability'],
    name: 'Landmine Twist',
    summary: 'Swing the end of the bar from hip to hip with long arms — the sides of the belly turn it, and brake it.',
    activationFocus: 'Obliques turn and brake, hips and shoulders follow',
    targets: { structureIds: ['mus_external_oblique', 'mus_internal_oblique', 'mus_rectus_abdominis', 'mus_deltoid', 'mus_gluteus_medius'] },
    equipment: [BAR],
    setup: 'One end of the bar in a landmine holder or a corner. Stand facing it, feet wider than the hips, the other end in both hands in front of the face.',
    steps: [
      { text: 'Arms long, elbows soft, knees soft.' },
      { text: 'Turn the ribs and take the bar down to one hip.', cue: 'Stop it with the belly before it reaches the thigh.' },
      { text: 'Pull it back up through the middle and down to the other hip.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 12 }, perSide: false, tempo: '1 s each way', restSec: 60, note: 'Count both sides together as one rep.' },
    breathing: 'Out as the bar goes down.',
    coachingCues: ['The ribs turn, the lower back stays quiet', 'Slow enough to stop anywhere'],
    cautions: [WEIGHT_RULE, 'Lower-back pain: smaller swings, turn the hips and the back foot with them, take a lighter bar.', HOLDER_RULE],
  }),
  squat,
  banded(squat, {
    id: 'ex_bar_squat_band',
    name: 'Banded Back Squat',
    summary: 'Bands from the bar to the floor: lighter at the bottom, heavier the higher you come, so you push hard all the way up.',
    setup: 'Bar in a rack. Hang a long band over each end of the bar and pin it straight below, under a heavy dumbbell or the foot of the rack. Get under the bar and walk out in small steps.',
    steps: [
      { text: 'Both bands hang straight down, equally tight, and stay tight at the bottom.' },
      { text: 'Sit down between the knees for 2 s. The bands pull you down: don’t drop.' },
      { text: 'Drive up as fast as you can. It gets heavier to the top.', cue: 'Push the floor away until the knees are straight.' },
    ],
    dosage: { kind: 'reps', sets: 4, reps: { min: 4, max: 6 }, perSide: false, tempo: '2 s down · fast up', restSec: 150 },
    cautions: [LESS, BAND_ON_BAR_RULE, RACK_RULE, BACK_RULE],
  }),
  deadlift,
  banded(deadlift, {
    id: 'ex_bar_deadlift_band',
    name: 'Banded Deadlift',
    summary: 'Stand on a band that is hooked over the bar: easy off the floor, and the glutes have to finish the lift.',
    setup: 'Stand on the middle of a long band, feet hip-width, and hook its ends over the bar outside the hands. Bar over the middle of the feet.',
    steps: [
      { text: 'Back flat, arms tight, both sides of the band equally tight.', cue: 'Squeeze something in both armpits.' },
      { text: 'Push the floor away and keep speeding up: the band pulls harder with every centimetre.' },
      { text: 'Stand tall, glutes tight for 1 s. Lower slowly: hips back first.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 4, max: 6 }, perSide: false, tempo: 'Fast up · 2–3 s down', restSec: 150 },
    cautions: [LESS, BAND_ON_BAR_RULE, BACK_RULE],
  }),
  row,
  banded(row, {
    id: 'ex_bar_row_band',
    name: 'Banded Barbell Row',
    summary: 'The barbell row with a band under the feet: the last centimetres, where the shoulder blades meet, become the hardest.',
    setup: 'Stand on the middle of a long band and hook its ends over the bar between the hands. Hinge until the trunk is about 30° above level, knees soft, arms long.',
    steps: [
      { text: 'Shoulder blades back first.' },
      { text: 'Row the bar to the belly against the band.', cue: 'Hold the top for 1 s: that is where the band works.' },
      { text: 'Lower for 2–3 s. The trunk doesn’t move.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 10 }, perSide: false, tempo: '1 s up · 1 s hold · 2–3 s down', restSec: 90 },
    cautions: [LESS, BAND_ON_BAR_RULE, BACK_RULE],
  }),
  bench,
  banded(bench, {
    id: 'ex_bar_bench_press_band',
    name: 'Banded Bench Press',
    summary: 'Bands pull the bar to the floor: light on the chest, hard at the lockout — the triceps have to finish it.',
    setup: 'Hang a long band over each end of the bar and pin it straight below, under a heavy dumbbell or the foot of the bench. Lie down, shoulder blades back and down, bar over the shoulders.',
    steps: [
      { text: 'Both bands equally tight, and still tight with the bar on the chest.' },
      { text: 'Lower for 2–3 s to the lower chest. Brake the bands.' },
      { text: 'Press up fast and lock the arms against the pull.', cue: 'Spread the bar apart at the top.' },
    ],
    dosage: { kind: 'reps', sets: 4, reps: { min: 5, max: 8 }, perSide: false, tempo: '2–3 s down · fast up', restSec: 120 },
    cautions: [LESS, BAND_ON_BAR_RULE, 'Press inside a rack with safety bars, or with a partner at the bar: bands push it down faster than weight alone.', SHOULDER_RULE],
  }),
  thrust,
  banded(thrust, {
    id: 'ex_bar_hip_thrust_band',
    name: 'Banded Hip Thrust',
    summary: 'A band over the bar makes the top the hardest point — exactly where the glutes work most.',
    setup: 'Upper back on a bench that can’t slide, bar in the crease of the hips with a pad under it. Hang a band over the bar on each side of the hips, each pinned under a heavy dumbbell.',
    steps: [
      { text: 'Ribs down, chin in, both bands equally tight.' },
      { text: 'Drive through the heels until trunk and thighs are level. Hold 2 s against the bands.', cue: 'Tuck the tailbone.' },
      { text: 'Lower for 2–3 s, just off the floor, and again.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 10 }, perSide: false, tempo: '1 s up · 2 s hold · 2–3 s down', restSec: 90 },
    cautions: [LESS, BAND_ON_BAR_RULE, 'Lower-back pain: lower the bar, tuck the tailbone and stop when the hips are level.'],
  }),
  curl,
  banded(curl, {
    id: 'ex_bar_curl_band',
    name: 'Banded Barbell Curl',
    summary: 'A band under the feet keeps the biceps working at the top, where a normal curl gets easy.',
    setup: 'Stand on the middle of a long band and hook its ends over the bar between the hands. Hands shoulder-width, palms forward, arms long.',
    steps: [
      { text: 'Elbows at the ribs, shoulders down.' },
      { text: 'Curl up against the band and hold for 1 s at the chest.', cue: 'Only the forearms move.' },
      { text: 'Lower for 3 s: the band wants to pull the bar down.' },
    ],
    dosage: { kind: 'reps', sets: 3, reps: { min: 8, max: 10 }, perSide: false, tempo: '1 s up · 1 s hold · 3 s down', restSec: 75 },
    cautions: [LESS, BAND_ON_BAR_RULE, 'Wrists or elbows ache on a straight bar? Take dumbbells and let the hands turn.'],
  }),
];
