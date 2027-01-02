/** Demos — resistance bands: on their own, and added to a push-up, a pull-up, a dip, a squat or a skill. Where the band
 *  is hooked on is always part of the picture: under the feet, round the back, on the bar or a post. Working side = right. */
import { arms, flatDorsi, hang, key, kneel, legs, pose, prone, quadruped, reach, sideLyingL, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { ArmPose, DemoSpec, Key, PointRef, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { ON_HIPS, combinedDemos } from './combined';
import { SPLIT_LOW, SPLIT_TALL, instead, plus, round } from './common';
import { AT_SHOULDERS, climb, hybridDemos, inAir, squatTo, times, tiptoe } from './hybrid';
import { lowerDemos } from './lower';
import { elbowAtSide, strengthDemos } from './strength';
import { ON_BAR, chinOver, deadHang, trainDemos } from './train';
import { ABS_FOCUS, DELT_FOCUS, GLUTE_FOCUS, HAM_FOCUS, LAT_FOCUS, QUAD_FOCUS, TRICEPS_FOCUS, trainMoreDemos } from './trainMore';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const BICEPS_FOCUS = { at: sp('upperArmR', 0.55, 0), len: 10, wid: 4 };
const UPPER_BACK_FOCUS = { at: sp('chest', 0.28, 160), len: 12, wid: 8 };
const REAR_DELT_FOCUS = { at: sp('upperArmR', 0.1, 170), len: 8, wid: 6 };
const SIDE_ABS_FOCUS = { at: sp('abdomen', 0.4, 60), len: 12, wid: 7 };
const HIP_SIDE_FOCUS = { at: sp('pelvis', 0.45, 90), len: 10, wid: 7 };

// ─── Where a band runs ──────────────────────────────────────────────────────────────────

const PALM_R: PointRef = { joint: 'palmR' };
const PALM_L: PointRef = { joint: 'palmL' };
/** From both hands to the floor under the feet, outside the knees. */
const HANDS_TO_FEET: PropSpec = {
  kind: 'band',
  from: PALM_R,
  via: [sp('thighR', 0.76, 42, 1.4), sp('kneeR', 0.45, 52, 1.4), sp('footR', 0.42, 125, 0.4), sp('footL', 0.42, 125, 0.4), sp('kneeL', 0.45, 52, 1.4), sp('thighL', 0.76, 42, 1.4)],
  to: PALM_L,
};
/** Round the back under the armpits, an end in each hand. */
const ROUND_BACK: PropSpec = { kind: 'band', from: PALM_R, via: round('chest', 0.42, 96, 264), to: PALM_L };
/** Round the back and over the outside of the arms. */
const ROUND_ARMS: PropSpec = { kind: 'band', from: PALM_R, via: [sp('upperArmR', 0.4, 95, 1), sp('upperArmR', 0.16, 140, 1), ...round('chest', 0.24, 128, 232), sp('upperArmL', 0.16, 140, 1), sp('upperArmL', 0.4, 95, 1)], to: PALM_L };
/** Over the shoulders and behind the neck, down to the feet. */
const OVER_SHOULDERS = [sp('chest', 0.1, 48, 1), sp('chest', 0.02, 80, 1), ...round('chest', 0, 130, 230, 1), sp('chest', 0.02, 280, 1), sp('chest', 0.1, 312, 1)];
const SHOULDERS_TO_FEET: PropSpec = { kind: 'band', from: sp('footR', 0.42, 125, 0.4), via: [sp('chest', 0.5, 50, 1.2), ...OVER_SHOULDERS, sp('chest', 0.5, 310, 1.2)], to: sp('footL', 0.42, 125, 0.4) };
/** A belt at the waist. */
const BELT: PropSpec = { kind: 'cuff', round: ['pelvis'], s: 0.3, width: 5 };
/** Both hands on a band that goes round a post or a bar `spot` away. */
const onSpot = (left: number, height: number, front: number): PropSpec => ({ kind: 'band', from: PALM_R, via: [{ spot: [left, height, front] }], to: PALM_L });
const post = (left: number, height: number, front: number): PropSpec => ({ kind: 'post', at: [left, height, front] });
/** A bar overhead to hook a band on. */
const highBar = (height: number, front: number): PropSpec => ({ kind: 'bar', at: { spot: [0, height, front] }, len: 90 });
/** A short loop round both thighs, just above the knees. */
const KNEE_LOOP: PropSpec = { kind: 'cuff', round: ['thighR', 'thighL'], s: 0.8 };

// ─── Positions ──────────────────────────────────────────────────────────────────────────

const G = { grip: 0.95 };
/** Feet hip-width, knees soft. */
const READY = stand({ pitch: 4 }, legs({ flex: 16, kn: 20, dorsi: flatDorsi(20, 16, 4), abd: 6, rot: 4 }));
/** Rowing and pressing on the feet: arms long in front, and the hands at the ribs. */
const LONG: ArmPose = { flex: 80, abd: -2, el: 5, pron: 90, pro: 3, ...G };
const AT_RIBS: ArmPose = { flex: -34, abd: 12, el: 102, pron: 90, pro: -3, ...G };
const PRESSED: ArmPose = { flex: 85, abd: 2, rot: -4, el: 6, pron: 170, pro: 3, ...G };
const AT_CHEST: ArmPose = { flex: -24, abd: 34, rot: 6, el: 122, pron: 150, pro: -2, ...G };
/** Both hands together at the breastbone, half way, and pushed straight out. */
const PALLOF = {
  in: arms({ flex: -8, abd: -0.3, rot: -29.8, el: 129.6, pron: 107.3, ext: 17.5, dev: 1.6, grip: 0.8 }),
  half: arms({ flex: 32.7, abd: -5.5, rot: -16, el: 86.2, pron: 93.9, ext: 12.1, dev: 5.8, grip: 0.8 }),
  out: arms({ flex: 80.7, abd: -10.7, rot: -3, el: 5.9, pron: 88.2, ext: 8.6, dev: 0.9, grip: 0.8 }),
};
/** Woodchop: both hands up on the left, across, and down by the right knee. */
const chop = (rot: number, pitch: number, flex: number, kn: number, armR: ArmPose, armL: ArmPose): Pose =>
  stand({ pitch, neck: { rot: -rot * 0.3 } }, spine({ rot }), legs({ flex, kn, dorsi: flatDorsi(kn, flex, pitch), abd: 9 }), { armR: { ...armR, ...G }, armL: { ...armL, ...G } });
const CHOP = {
  high: chop(-26, 2, 10, 14, { flex: 101.8, abd: -25.7, rot: -0.7, el: 24.4, pron: 109.3, pro: -3.2 }, { flex: 92.8, abd: 1.9, rot: 1.2, el: 44.6, pron: 106.9, pro: -3.2 }),
  middle: chop(4, 10, 24, 26, { flex: 58.5, abd: -18.5, rot: -5.4, el: 44.4, pron: 107.8, pro: -3.3 }, { flex: 51.6, abd: -8.2, rot: 4.3, el: 62.8, pron: 106.2, pro: -3.4 }),
  low: chop(34, 18, 42, 36, { flex: 41.5, abd: -6.7, rot: -1.1, el: 8.8, pron: 111, pro: 5.3 }, { flex: 44.1, abd: -15.7, rot: -0.4, el: 3.3, pron: 110.9, pro: 3.2 }),
};
/** On the left side, hips and knees bent: the top knee open, the feet together. */
const clam = (open: boolean): Pose =>
  sideLyingL({ armR: { flex: 40, abd: 4, el: 60, pron: 120 } }, { legL: { flex: 45, kn: 90, abd: 1, rot: 4, dorsi: 0 }, legR: open ? { flex: 35.8, kn: 90.1, abd: 19.5, rot: 34.1, dorsi: 0 } : { flex: 45, kn: 90, abd: -12.3, rot: -1.4, dorsi: 0 } });
/** Under the bar, a little behind it, so that a band can run down the front of the body. */
const behindBar = (...o: Pose[]): Pose => deadHang(4, { pitch: -6 }, arms({ flex: 166 }), legs({ flex: 8, kn: 2, dorsi: -8, abd: 1 }), ...o);
/** From the bar down the front of the body and under both feet. */
const FOOT_LOOP: PropSpec = {
  kind: 'band',
  from: { joint: 'palms' },
  via: [sp('chest', 0.42, 22, 1.2), sp('pelvis', 0.5, 42, 1.2), sp('thighR', 0.75, 30, 1.2), sp('footR', 0.5, 96, 0.5), sp('footR', 0.5, 180, 0.4), sp('footL', 0.5, 180, 0.4), sp('footL', 0.5, 96, 0.5), sp('thighL', 0.75, 30, 1.2), sp('pelvis', 0.5, 318, 1.2), sp('chest', 0.42, 338, 1.2)],
  to: { joint: 'palms' },
};
/** A belt round the hips, tied to a heavy dumbbell on the floor each side. */
const hipsToFloor = (out: number, front: number): PropSpec[] => [
  { kind: 'anchor', at: [-out, front] },
  { kind: 'anchor', at: [out, front] },
  BELT,
  { kind: 'band', from: sp('pelvis', 0.32, 90, 0.8), to: { spot: [-out, 4.4, front] }, wide: [[0, 0, 3.4], [3.4, 0, 0]] },
  { kind: 'band', from: sp('pelvis', 0.32, 270, 0.8), to: { spot: [out, 4.4, front] }, wide: [[0, 0, 3.4], [3.4, 0, 0]] },
];
/** Side steps in a half squat: feet under the hips, one foot on its way, feet wide. */
const sideStep = (r: number, l: number, liftR = 0, liftL = 0): Pose =>
  stand(
    { pitch: 20 },
    { legR: { flex: 52 + liftR * 0.6, kn: 52 + liftR, dorsi: flatDorsi(52 + liftR, 52 + liftR * 0.6, 20), abd: r, rot: 4 }, legL: { flex: 52 + liftL * 0.6, kn: 52 + liftL, dorsi: flatDorsi(52 + liftL, 52 + liftL * 0.6, 20), abd: l, rot: 4 } },
    PALLOF.in,
  );
const SIDE_STEPS: Key[] = [
  { ...key(sideStep(4, 4), 0.35, 0.25, 'Half squat, band tight above the knees'), pin: ['footR'] },
  { ...key(sideStep(14, 4, 12), 0.35, 0, 'Step out against the band…'), pin: ['footL'], off: ['footR', 'toesR'] },
  { ...key(sideStep(17, 17), 0.35, 0.2, '…feet wide, hips level'), pin: ['footL'] },
  { ...key(sideStep(4, 14, 0, 12), 0.35, 0, 'The other foot follows slowly'), pin: ['footR'], off: ['footL', 'toesL'] },
  { ...key(sideStep(4, 4), 0.35, 0.25, 'Never let the knees fall in'), pin: ['footR'] },
  { ...key(sideStep(4, 14, 0, 12), 0.35, 0, 'And back the other way'), pin: ['footR'], off: ['footL', 'toesL'] },
  { ...key(sideStep(17, 17), 0.35, 0.2, '…feet wide, hips level'), pin: ['footR'] },
  { ...key(sideStep(14, 4, 12), 0.35, 0, 'The other foot follows slowly'), pin: ['footL'], off: ['footR', 'toesR'] },
];
/** Tuck planche: on straight arms, the back level, knees to the chest. */
const planche = (lift: number, ...o: Pose[]): Pose =>
  pose(
    { pitch: 40 + 48 * lift, lumbar: { flex: 8 + 6 * lift }, thorax: { flex: 12 }, neck: { flex: -18 * lift } },
    arms({ flex: 36 + 34 * lift, abd: 6, el: 0, pron: 90, grip: 0.9, pro: 5, elev: -3 }),
    legs({ flex: 132, kn: 144 - 4 * lift, dorsi: -30, abd: 3 }),
    ...o,
  );
/** Front lever with straight legs, under the bar. */
const LEVER = hang({ pitch: -84, lumbar: { flex: 6 }, neck: { flex: 10 } }, arms({ flex: 86, abd: 9, el: 0, elev: -3, pro: -3 }), legs({ flex: 2, kn: 2, dorsi: -34, abd: 1 }));

export const bandDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ ADDED TO BODYWEIGHT: HARDER ═════════════════════════════════════════════════════
  ex_band_pushup: plus(strengthDemos.ex_stab_tempo_pushup!, [{ ...ROUND_BACK, wide: [[0, 0, 3.4], [0, 0, 3.4]] }], { 0: 'Band across the back, its ends under the hands', 2: 'Hardest at the top: push the floor away' }, { view: { yaw: -62, elev: 14 }, focus: [CHEST_FOCUS, TRICEPS_FOCUS] }),
  ex_band_pullup: plus(
    trainDemos.ex_str_pullup!,
    [BELT, { kind: 'anchor', at: [0, 15] }, { kind: 'band', from: sp('pelvis', 0.34, 0, 1.4), to: { spot: [0, 5, 15] }, wide: [[3.4, 0, 0], [3.4, 0, 0]] }],
    { 0: 'Belt on the hips, band to a weight on the floor', 2: 'It pulls hardest with the chin over' },
    { hang: { joint: 'palms', y: 238 } },
  ),
  ex_band_dip: plus(
    trainMoreDemos.ex_str_dip!,
    [{ kind: 'band', from: PALM_R, via: [sp('chest', 0.16, 40, 1.2), sp('chest', 0.03, 72, 1.1), ...round('chest', 0, 130, 230, 1.1), sp('chest', 0.03, 288, 1.1), sp('chest', 0.16, 320, 1.2)], to: PALM_L }],
    { 0: 'Band behind the neck, its ends under the hands', 2: 'Press to locked elbows against the band' },
  ),
  ex_band_squat: {
    view: { yaw: -56, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [HANDS_TO_FEET],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0, 16, 14, AT_SHOULDERS), 1.2, 0.4, 'Stand on the band, its ends at the shoulders'),
      key(squatTo(0.95, 18, 16, AT_SHOULDERS), 2, 0.3, 'Sit down, knees out against the band'),
    ],
  },
  ex_band_good_morning: {
    view: { yaw: -84, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [SHOULDERS_TO_FEET],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand(ON_HIPS, legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) })), 1.1, 0.5, 'Band behind the neck and under the feet'),
      key(stand({ pitch: 62 }, legs({ flex: 71, kn: 18, dorsi: flatDorsi(18, 71, 62) }), ON_HIPS, { neck: { flex: -14 } }), 2.4, 0.4, 'Hips back, flat back'),
    ],
  },
  ex_band_split_squat: {
    view: { yaw: -80, elev: 6 },
    support: ['footR'],
    rest: ['toesL'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'band', from: PALM_R, via: [sp('footR', 0.42, 125, 0.4), sp('footR', 0.42, 235, 0.4)], to: PALM_L }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(pose(SPLIT_TALL, AT_SHOULDERS), 1.2, 0.4, 'Front foot on the band, ends at the shoulders'),
      key(pose(SPLIT_LOW, AT_SHOULDERS), 2.4, 0.4, 'Straight down, back knee near the floor'),
    ],
  },
  ex_band_glute_bridge: plus(trainMoreDemos.ex_str_glute_bridge!, [KNEE_LOOP], { 0: 'Short loop above the knees, push them out', 1: 'Hips up, knees still pushing out · 2 s' }, { view: { yaw: -58, elev: 12 }, focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }, HIP_SIDE_FOCUS] }),
  ex_band_jump_squat: {
    view: { yaw: -58, elev: 6 },
    still: 3,
    pin: ['feet'],
    props: hipsToFloor(44, 2),
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0), 0.6, 0.4, 'Band over the hips, pinned each side'),
      key(squatTo(0.6, 30, 12, arms({ flex: -38, abd: 16, el: 14, pron: 80 })), 0.6, 0.05, 'Sit back, arms behind you'),
      key(tiptoe(14, arms({ flex: 56, abd: 14, el: 40, pron: 80 })), 0.32, 0, 'Jump against the pull'),
      key(inAir(16, arms({ flex: 104, abd: 16, el: 26, pron: 80 })), 0.18, 0, 'Jump against the pull'),
      key(tiptoe(24, arms({ flex: 70, abd: 16, el: 34, pron: 80 })), 0.18, 0, 'Land on the balls of the feet…'),
      key(squatTo(0.5, 30, 12, arms({ flex: 30, abd: 16, el: 40, pron: 80 })), 0.34, 0.6, '…sit into it, and stop'),
    ],
  },
  ex_band_mountain_climber: {
    ...hybridDemos.ex_eng_mountain_climber!,
    view: { yaw: -90, elev: 8 },
    props: [{ kind: 'band', from: sp('footR', 0.55, 180, 0.5), to: sp('footL', 0.55, 180, 0.5), wide: [[3.4, 0, 0], [3.4, 0, 0]] }],
    keys: times(2, () => [key(climb('R'), 0.62, 0.14, 'Short loop round both feet · knee to the chest'), key(climb('L'), 0.62, 0.14, 'Switch against the pull, hips low')]),
  },

  // ═══ ADDED TO BODYWEIGHT: EASIER ═════════════════════════════════════════════════════
  ex_band_assisted_pullup: {
    view: { yaw: -62, elev: 6 },
    ...ON_BAR,
    props: [...(ON_BAR.props ?? []), FOOT_LOOP],
    focus: [LAT_FOCUS, BICEPS_FOCUS],
    keys: [
      key(behindBar(), 1, 0.4, 'Feet in the loop, arms long'),
      key(behindBar(arms({ elev: -3, pro: -2 })), 0.6, 0.2, 'Shoulders down first'),
      key(chinOver({ pitch: -10 }, arms({ flex: 10 }), legs({ flex: 12, kn: 4, dorsi: -8, abd: 1 })), 1.2, 0.5, 'Chin over — the band helps at the bottom'),
      key(behindBar(), 2.4, 0.3, 'Lower for 3 s, all the way'),
    ],
  },
  ex_band_assisted_dip: plus(
    trainMoreDemos.ex_str_dip!,
    [{ kind: 'band', from: PALM_R, via: [sp('shankR', 0.3, 70, 0.6), sp('shankR', 0.3, 0, 0.6), sp('shankL', 0.3, 0, 0.6), sp('shankL', 0.3, 70, 0.6)], to: PALM_L, wide: [[0, 0, 3.4], [0, 0, 3.4]] }],
    { 0: 'Band from bar to bar, shins on it', 1: 'Down for 2 s — the band carries part of you' },
  ),
  ex_band_assisted_front_lever: {
    view: { yaw: -84, elev: 6 },
    still: 1,
    ...ON_BAR,
    props: [...(ON_BAR.props ?? []), { kind: 'band', from: { joint: 'palms' }, via: [sp('shankR', 0.86, 90, 0.6), sp('shankR', 0.86, 180, 0.6), sp('shankL', 0.86, 180, 0.6), sp('shankL', 0.86, 90, 0.6)], to: { joint: 'palms' } }],
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(pose(LEVER, { pitch: -58 }, arms({ flex: 112, elev: 0 })), 1.4, 0.3, 'Loop on the bar, heels in it'),
      key(LEVER, 1.6, 2.4, 'Straight arms press down · one line · hold'),
      key(pose(LEVER, { pitch: -58 }, arms({ flex: 112, elev: 0 })), 1.8, 0.2, 'Lower slowly, still straight'),
    ],
  },
  ex_band_assisted_planche: {
    view: { yaw: -78, elev: 8 },
    still: 1,
    support: ['hands'],
    supportY: 12,
    pin: ['hands'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [7, 34] },
      { kind: 'box', top: { below: ['handL'] }, size: [7, 34] },
      highBar(170, 2),
      BELT,
      { kind: 'band', from: sp('pelvis', 0.26, 180, 2.8), to: { spot: [0, 170, 2] }, wide: [[3.4, 0, 0], [3.4, 0, 0]] },
    ],
    focus: [DELT_FOCUS, { at: sp('chest', 0.45, 95), len: 11, wid: 6 }],
    keys: [
      key(planche(0), 1.2, 0.4, 'Belt on the hips, band to a high bar'),
      key(planche(1), 1.6, 2.4, 'Lean forward, arms locked, back level · hold'),
      key(planche(0), 1.6, 0.3, 'Back down with control'),
    ],
  },
  ex_band_assisted_nordic: plus(
    strengthDemos.ex_stab_nordic_curl!,
    [post(0, 186, -62), { kind: 'band', from: { spot: [0, 178, -62] }, via: [sp('chest', 0.34, 110, 0.9), ...round('chest', 0.34, 84, -84), sp('chest', 0.34, 250, 0.9)], to: { spot: [0, 178, -62] } }],
    { 0: 'Band round the chest from a post behind you', 1: 'Lower slowly — the band holds more and more' },
    { view: { yaw: -80, elev: 8 } },
  ),
  ex_band_assisted_pistol: plus(combinedDemos.ex_mix_pistol_squat!, [post(0, 132, 104), onSpot(0, 120, 102)], { 0: 'Hold a band that goes round a post', 2: 'All the way down, the band keeps you upright' }, { view: { yaw: -70, elev: 6 } }),

  // ═══ BAND ALONE: UPPER BODY ══════════════════════════════════════════════════════════
  ex_band_row: {
    view: { yaw: -64, elev: 8 },
    pin: ['feet'],
    props: [post(0, 142, 104), onSpot(0, 126, 102)],
    focus: [LAT_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(pose(READY, arms(LONG)), 1.6, 0.3, 'Arms long, shoulder blades forward'),
      key(pose(READY, arms(AT_RIBS)), 0.9, 0.8, 'Elbows back past the ribs · squeeze'),
    ],
  },
  ex_band_lat_pulldown: {
    view: { yaw: -52, elev: 6 },
    props: [highBar(212, 12), onSpot(0, 212, 12)],
    focus: [LAT_FOCUS, BICEPS_FOCUS],
    keys: [
      key(kneel(arms({ flex: 164, abd: 22, el: 4, pron: 150, elev: 3, ...G })), 1.8, 0.3, 'Kneel under the bar, arms long'),
      key(kneel(arms({ flex: 60, abd: 62, rot: 24, el: 104, pron: 140, elev: -2, ...G })), 0.6, 0, 'Shoulders down, elbows to the ribs'),
      key(kneel(arms({ flex: 6, abd: 36, rot: 34, el: 136, pron: 140, elev: -4, pro: -2, ...G })), 0.6, 0.8, 'Elbows in the back pockets · 1 s'),
      key(kneel(arms({ flex: 60, abd: 62, rot: 24, el: 104, pron: 140, elev: -2, ...G })), 0.9, 0, 'Up slowly'),
    ],
  },
  ex_band_pull_apart: {
    view: { yaw: -30, elev: 12 },
    pin: ['feet'],
    still: 1,
    props: [{ kind: 'band', from: PALM_R, via: [], to: PALM_L }],
    focus: [REAR_DELT_FOCUS, UPPER_BACK_FOCUS, { at: sp('upperArmR', 0.08, 90), len: 7, wid: 6 }],
    keys: [
      key(stand(arms({ plane: 84, abd: 86, el: 6, pron: 120, ...G })), 1.5, 0.3, 'Arms in front at shoulder height'),
      key(stand(arms({ plane: 13, abd: 86, el: 4, pron: 120, pro: -3, ...G })), 1, 0.8, 'Pull the band apart to the chest · 1 s'),
    ],
  },
  ex_band_face_pull: {
    view: { yaw: -52, elev: 10 },
    pin: ['feet'],
    still: 1,
    props: [post(0, 178, 104), onSpot(0, 168, 102)],
    focus: [REAR_DELT_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(pose(READY, arms({ flex: 100.7, abd: -1.5, rot: -1.5, el: 11.9, pron: 145.4, dev: 10, ...G })), 1.6, 0.3, 'Arms long, band at face height'),
      key(pose(READY, arms({ flex: -4.5, abd: 83.1, rot: 73.3, el: 122, pron: 106.9, dev: 10, pro: -3.8, ...G })), 1, 0.9, 'Hands beside the ears, elbows high · 1 s'),
    ],
  },
  ex_band_chest_press: {
    view: { yaw: -52, elev: 10 },
    pin: ['feet'],
    still: 1,
    props: [ROUND_ARMS],
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(pose(READY, arms(AT_CHEST)), 1.6, 0.3, 'Band round the back, an end in each hand'),
      key(pose(READY, arms(PRESSED)), 0.9, 0.6, 'Press forward and reach'),
    ],
  },
  ex_band_overhead_press: instead(hybridDemos.ex_str_db_press!, [HANDS_TO_FEET], { 0: 'Stand on the band, its ends at the shoulders', 2: 'Hardest at the top: lock out, ribs down' }),
  ex_band_curl: instead(hybridDemos.ex_str_db_curl!, [HANDS_TO_FEET], { 0: 'Stand on the band, arms long' }),
  ex_band_triceps_pushdown: {
    view: { yaw: -60, elev: 6 },
    pin: ['feet'],
    still: 1,
    props: [highBar(205, 34), onSpot(0, 205, 34)],
    focus: [TRICEPS_FOCUS],
    keys: [
      key(pose(READY, { pitch: 8 }, arms({ flex: 10, abd: 6, el: 122, pron: 150, ...G })), 1.6, 0.3, 'Elbows at the ribs, hands at the chest'),
      key(pose(READY, { pitch: 8 }, arms({ flex: 2, abd: 7, el: 5, pron: 150, ...G })), 0.9, 0.7, 'Press down to straight arms · elbows still'),
    ],
  },
  ex_band_lateral_raise: {
    view: { yaw: -26, elev: 8 },
    pin: ['feet'],
    still: 1,
    props: [HANDS_TO_FEET],
    focus: [{ at: sp('upperArmR', 0.1, 80), len: 8, wid: 6 }],
    keys: [
      key(stand(arms({ flex: 4, abd: 12, el: 8, pron: 90, ...G })), 1.8, 0.3, 'Stand on the band, hands at your sides'),
      key(stand(arms({ plane: 18, abd: 84, el: 10, pron: 92, ...G })), 1, 0.5, 'Raise to shoulder height · elbows lead'),
    ],
  },
  ex_band_external_rotation: {
    view: { yaw: -10, elev: 30 },
    props: [post(84, 122, 18), { kind: 'band', from: PALM_R, to: { spot: [82, 110, 18] }, via: [] }, { kind: 'towel', at: sp('chest', 0.86, 92), along: 'across', len: 20, r: 2.8 }],
    focus: [{ at: sp('chest', 0.24, 140), len: 8, wid: 6 }, REAR_DELT_FOCUS],
    keys: [
      key(stand(elbowAtSide(-42)), 1.8, 0.3, 'Forearm across the belly, towel at the elbow'),
      key(stand(elbowAtSide(38)), 1, 1, 'Turn the forearm out · pause'),
    ],
  },
  ex_band_punches: {
    view: { yaw: -50, elev: 10 },
    still: 1,
    props: [ROUND_ARMS],
    pin: ['feet'],
    focus: [CHEST_FOCUS, SIDE_ABS_FOCUS],
    keys: times(2, () => [
      key(pose(READY, arms(AT_CHEST)), 0.32, 0.04, 'Band round the back, fists at the chest'),
      key(pose(READY, { thorax: { rot: -14 }, neck: { rot: 10 } }, { armR: PRESSED, armL: AT_CHEST }), 0.34, 0.06, 'Punch and turn the ribs'),
      key(pose(READY, arms(AT_CHEST)), 0.32, 0.04, 'Snap it back'),
      key(pose(READY, { thorax: { rot: 14 }, neck: { rot: -10 } }, { armL: PRESSED, armR: AT_CHEST }), 0.34, 0.06, 'Other fist — keep the rhythm'),
    ]),
  },
  ex_band_thruster: instead(hybridDemos.ex_str_db_thruster!, [HANDS_TO_FEET], { 0: 'Stand on the band, its ends at the shoulders', 3: '…and press it overhead in one move', 4: '…and press it overhead in one move', 5: 'Back to the shoulders' }),

  // ═══ BAND ALONE: CORE ════════════════════════════════════════════════════════════════
  ex_band_pallof_press: {
    view: { yaw: -24, elev: 14 },
    pin: ['feet'],
    still: 2,
    props: [post(104, 140, 10), { kind: 'band', from: { joint: 'palms' }, via: [], to: { spot: [102, 131, 10] } }],
    focus: [SIDE_ABS_FOCUS, ABS_FOCUS],
    keys: [
      key(pose(READY, PALLOF.in), 1, 0.4, 'Side-on to the post, hands at the breastbone'),
      key(pose(READY, PALLOF.half), 0.6, 0, 'Push straight out…'),
      key(pose(READY, PALLOF.out), 0.6, 1.6, '…and don’t let it turn you · 2 s'),
      key(pose(READY, PALLOF.half), 0.6, 0, 'Back in slowly'),
    ],
  },
  ex_band_woodchop: {
    view: { yaw: -16, elev: 10 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    still: 2,
    props: [post(96, 204, 30), { kind: 'band', from: { joint: 'palms' }, via: [], to: { spot: [94, 196, 30] } }],
    focus: [SIDE_ABS_FOCUS, ABS_FOCUS],
    keys: [
      key(CHOP.high, 1, 0.3, 'Hands high on the side of the post'),
      key(CHOP.middle, 0.5, 0, 'Turn and pull across the body…'),
      key(CHOP.low, 0.5, 0.5, '…down to the outside of the knee'),
      key(CHOP.middle, 0.8, 0, 'Let it back up slowly'),
    ],
  },
  ex_band_dead_bug: {
    view: { yaw: -64, elev: 26 },
    still: 1,
    props: [{ kind: 'anchor', at: [0, -122] }, { kind: 'band', from: PALM_R, via: [{ spot: [0, 5, -122] }], to: PALM_L }],
    focus: [ABS_FOCUS, LAT_FOCUS],
    keys: [
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 74, abd: 2, el: 2, pron: 110, ...G }), legs({ flex: 90, kn: 90, dorsi: 0 })), 1, 0.5, 'Pull the band over the chest and hold it there'),
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 74, abd: 2, el: 2, pron: 110, ...G }), { legR: { flex: 18, kn: 5, dorsi: 0 }, legL: { flex: 90, kn: 90, dorsi: 0 } }), 1.6, 0.6, 'One leg long — arms don’t move'),
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 74, abd: 2, el: 2, pron: 110, ...G }), legs({ flex: 90, kn: 90, dorsi: 0 })), 1.2, 0.2, 'Low back stays down'),
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 74, abd: 2, el: 2, pron: 110, ...G }), { legL: { flex: 18, kn: 5, dorsi: 0 }, legR: { flex: 90, kn: 90, dorsi: 0 } }), 1.6, 0.6, 'Other leg'),
    ],
  },

  // ═══ BAND ALONE: HIPS, LEGS, ANKLES ══════════════════════════════════════════════════
  ex_band_lateral_walk: {
    view: { yaw: -14, elev: 8 },
    still: 2,
    rest: ['feet'],
    pin: ['feet'],
    props: [KNEE_LOOP],
    focus: [HIP_SIDE_FOCUS, GLUTE_FOCUS],
    keys: SIDE_STEPS,
  },
  ex_band_clamshell: {
    view: { yaw: 8, elev: 22 },
    still: 1,
    props: [KNEE_LOOP],
    free: ['legR'],
    focus: [HIP_SIDE_FOCUS, GLUTE_FOCUS],
    keys: [
      key(clam(false), 1.6, 0.4, 'On your side, loop above the knees, feet together'),
      key(clam(true), 1, 1, 'Open the top knee · hips don’t roll back'),
    ],
  },
  ex_band_kickback: {
    view: { yaw: -84, elev: 10 },
    still: 1,
    support: ['kneeL', 'shankL'],
    rest: ['hands'],
    lock: ['armR', 'armL', 'legL'],
    props: [{ kind: 'band', from: PALM_R, to: sp('footR', 0.5, 135, 0.8), wide: [[0, 3, 0], [0, 4, 0]] }],
    focus: [GLUTE_FOCUS, HAM_FOCUS],
    keys: [
      key(quadruped({ legR: { flex: 92, kn: 112, dorsi: 0, toe: 0 } }), 1.6, 0.3, 'Band under the hand, round the foot'),
      key(quadruped({ legR: { flex: -6, kn: 4, dorsi: 0, toe: 0 } }), 1, 0.9, 'Press the heel straight back · squeeze'),
    ],
  },
  ex_band_knee_drive: {
    view: { yaw: -66, elev: 6 },
    still: 1,
    support: ['footL'],
    pin: ['footL'],
    lock: ['legL'],
    props: [{ kind: 'band', from: sp('footR', 0.55, 0, 0.6), to: sp('footL', 0.45, 180, 0.3), wide: [[7, 0, 0], [7, 0, 0]] }],
    focus: [{ at: sp('thighR', 0.12, 0), len: 10, wid: 6 }, ABS_FOCUS],
    keys: [
      key(stand(ON_HIPS, { legR: { flex: 8, kn: 14, dorsi: 2 }, legL: { flex: 0, kn: 2, dorsi: 2 } }), 1.4, 0.3, 'One foot on the band, the other in the loop'),
      key(stand(ON_HIPS, { legR: { flex: 96, kn: 96, dorsi: 8 }, legL: { flex: 0, kn: 2, dorsi: 2 } }), 0.9, 1, 'Knee above the hip · stand tall · 1 s'),
    ],
  },
  ex_band_leg_curl: {
    view: { yaw: -80, elev: 12 },
    still: 1,
    free: ['legR'],
    props: [{ kind: 'anchor', at: [-10, -152] }, { kind: 'band', from: sp('shankR', 0.9, 180, 0.6), to: { spot: [-10, 5, -152] }, wide: [[7, 0, 0], [3, 0, 0]] }],
    focus: [HAM_FOCUS],
    keys: [
      key(prone({ legR: { flex: 3, kn: 12, dorsi: -20 } }), 1.8, 0.3, 'Face down, band round the ankle'),
      key(prone({ legR: { flex: 1, kn: 108, dorsi: 0 } }), 1, 0.8, 'Heel to the seat · hips stay down'),
    ],
  },
  ex_band_knee_extension: {
    view: { yaw: -80, elev: 6 },
    still: 1,
    support: ['footL'],
    pin: ['footL'],
    lock: ['legL'],
    free: ['legR'],
    props: [post(-11, 74, 96), { kind: 'band', from: { spot: [-11, 52, 94] }, via: [sp('kneeR', 0.4, 90, 0.7), sp('kneeR', 0.4, 140, 0.7), sp('kneeR', 0.4, 180, 0.7), sp('kneeR', 0.4, 220, 0.7), sp('kneeR', 0.4, 270, 0.7)], to: { spot: [-11, 52, 94] } }],
    focus: [{ at: sp('thighR', 0.78, 320), len: 9, wid: 6 }, QUAD_FOCUS],
    keys: [
      key(stand(ON_HIPS, { legR: { flex: 21, kn: 40, dorsi: -2, toe: 20 }, legL: { flex: 1, kn: 2, dorsi: 1 } }), 1.4, 0.3, 'Band behind the knee, from a post in front'),
      key(stand(ON_HIPS, { legR: { flex: 0, kn: 0, dorsi: 0, toe: 0 }, legL: { flex: 1, kn: 2, dorsi: 1 } }), 0.9, 1.2, 'Straighten it against the band · hold 2 s'),
    ],
  },
  ex_band_dorsiflexion: {
    view: { yaw: -70, elev: 14 },
    still: 1,
    free: ['legR', 'legL'],
    props: [{ kind: 'anchor', at: [-10, 142] }, { kind: 'band', from: sp('footR', 0.68, 0, 0.5), to: { spot: [-10, 7, 142] }, wide: [[7, 0, 0], [3, 0, 0]] }],
    focus: [{ at: sp('shankR', 0.35, 20), len: 14, wid: 5 }],
    keys: [
      key(sitLong({ legR: { dorsi: -36 } }), 1.8, 0.3, 'Band over the foot, pulling the toes away'),
      key(sitLong({ legR: { dorsi: 14 } }), 1, 1, 'Pull the toes to the shin · pause'),
    ],
  },
  ex_band_calf_press: {
    view: { yaw: -72, elev: 12 },
    still: 1,
    free: ['legR'],
    props: [{ kind: 'band', from: PALM_R, via: [sp('footR', 0.72, 150, 0.5), sp('footR', 0.72, 210, 0.5)], to: PALM_L }],
    focus: [{ at: sp('shankR', 0.3, 180), len: 11, wid: 6 }],
    keys: [
      key(sitLong({ pitch: -4, legR: { flex: 88, dorsi: 14 } }, arms({ flex: 34, abd: 2, el: 46, pron: 100, ext: 0, ...G })), 1.8, 0.3, 'Band round the ball of the foot'),
      key(sitLong({ pitch: -4, legR: { flex: 88, dorsi: -40 } }, arms({ flex: 34, abd: 2, el: 46, pron: 100, ext: 0, ...G })), 1, 1, 'Point the foot slowly · pause'),
    ],
  },

  // ═══ MOBILITY WITH A BAND ════════════════════════════════════════════════════════════
  ex_band_ankle_rocks: plus(
    lowerDemos.ex_mob_knee_to_wall!,
    [post(-10, 34, -92), { kind: 'band', from: { spot: [-10, 9, -92] }, via: [sp('shankR', 0.95, 270, 0.6), sp('shankR', 0.95, 320, 0.6), sp('shankR', 0.95, 0, 0.6), sp('shankR', 0.95, 40, 0.6), sp('shankR', 0.95, 90, 0.6)], to: { spot: [-10, 9, -92] } }],
    { 0: 'Band low on the ankle, pulling it back' },
  ),
  ex_band_hip_flexor: plus(
    trainDemos.ex_flex_half_kneeling_hip_flexor!,
    [post(10, 90, 128), { kind: 'band', from: { spot: [10, 50, 126] }, via: [sp('thighL', 0.18, 270, 1), sp('thighL', 0.18, 215, 1), sp('thighL', 0.18, 180, 1.2), sp('thighL', 0.18, 140, 1), sp('thighL', 0.18, 95, 1)], to: { spot: [10, 50, 126] } }],
    { 0: 'Band high round the back thigh, from a post in front', 2: 'Let it draw the hip forward, reach up · hold' },
  ),
  ex_band_lat_stretch: {
    view: { yaw: -84, elev: 8 },
    still: 1,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [post(-18, 168, 128), { kind: 'band', from: PALM_R, to: { spot: [-18, 156, 126] }, wide: [[3, 0, 0], [3, 0, 0]] }],
    focus: [LAT_FOCUS, { at: sp('chest', 0.25, 100), len: 9, wid: 6 }],
    keys: [
      key(stand({ pitch: 26 }, legs({ flex: 40, kn: 24, dorsi: flatDorsi(24, 40, 26) }), { armR: { flex: 128, abd: 4, el: 12, pron: 90, ...G }, reachL: reach('thighL', 0.45, 10, { tool: 'palm', elbow: 'back' }) }), 1.4, 0.4, 'Hold a band that is tied high'),
      key(stand({ pitch: 62, thorax: { side: -8 } }, legs({ flex: 84, kn: 30, dorsi: flatDorsi(30, 84, 62) }), { armR: { flex: 164, abd: 4, el: 2, pron: 90, elev: 5, ...G }, neck: { flex: 6 }, reachL: reach('thighL', 0.55, 10, { tool: 'palm', elbow: 'back' }) }), 2, 3, 'Sit the hips back, arm long · breathe into the side'),
    ],
  },
  ex_band_overhead_lift: {
    view: { yaw: -66, elev: 6 },
    still: 2,
    pin: ['feet'],
    props: [{ kind: 'barbell', id: 'bar', plate: 0, len: 110 }, post(0, 118, 112), { kind: 'band', from: { on: 'bar', at: 0 }, to: { spot: [0, 108, 110] }, wide: [[8, 0, 0], [3, 0, 0]] }],
    focus: [{ at: sp('chest', 0.45, 160), len: 12, wid: 8 }, DELT_FOCUS],
    keys: [
      key(stand(arms({ flex: 82, abd: 16, rot: -3.1, el: 3, pron: 172, ext: 4, dev: 12, ...G })), 1, 0.3, 'Stick at shoulder height, band from the front'),
      key(stand(arms({ flex: 130, abd: 12, rot: -3.5, el: 4, pron: 172, ext: 4, dev: 8, elev: 1, ...G })), 0.9, 0, 'Arms straight, up against the pull'),
      key(stand(arms({ flex: 180, abd: 8.6, rot: -3.6, el: 3, pron: 173.4, ext: 4, dev: 5.6, elev: 3, ...G })), 0.9, 1.8, 'Behind the ears, ribs down · hold 2 s'),
      key(stand(arms({ flex: 130, abd: 12, rot: -3.5, el: 4, pron: 172, ext: 4, dev: 8, elev: 1, ...G })), 1, 0, 'Down slowly'),
    ],
  },

  // ═══ DUMBBELLS AND A BAND ════════════════════════════════════════════════════════════
  ex_band_db_press: plus(hybridDemos.ex_str_db_press!, [HANDS_TO_FEET], { 0: 'Stand on the band, hold its ends with the dumbbells', 2: 'Hardest at the top: lock out, ribs down' }),
  ex_band_db_floor_press: plus(hybridDemos.ex_str_db_floor_press!, [ROUND_BACK], { 0: 'Band under the back, its ends in the hands', 2: 'Press up against both' }),
  ex_band_db_curl: plus(hybridDemos.ex_str_db_curl!, [HANDS_TO_FEET], { 0: 'Stand on the band, its ends with the dumbbells' }),
  ex_band_db_rdl: plus(hybridDemos.ex_str_db_rdl!, [HANDS_TO_FEET], { 0: 'Stand on the band, its ends with the dumbbells', 1: 'Hips back, dumbbells close to the legs' }, { view: { yaw: -70, elev: 6 } }),
  ex_band_goblet_squat: plus(hybridDemos.ex_str_goblet_squat!, [KNEE_LOOP], { 0: 'Short loop above the knees, dumbbell at the chest', 1: 'Sit down, knees out against the loop' }, { view: { yaw: -34, elev: 10 } }),
};
