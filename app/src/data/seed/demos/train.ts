/** Demos — Train tab (flexibility, isometric holds, strength). Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, flatDorsi, halfKneel, hang, key, legs, plank, pose, quadruped, reach, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { SPLIT_LOW, SPLIT_TALL } from './common';

// ─── Shared positions ───────────────────────────────────────────────────────────────────

/** Hands on a pull-up bar 218 cm up; the bar is drawn through the palms. */
export const ON_BAR: Pick<DemoSpec, 'ground' | 'hang' | 'pin' | 'props'> = {
  ground: 'none',
  hang: { joint: 'palms', y: 218 },
  pin: { joint: 'palms' },
  props: [{ kind: 'bar', at: { joint: 'palms' } }],
};
/** Dead hang (`elev` + shoulders up to the ears, − pulled down). */
export const deadHang = (elev = 5, ...o: Pose[]) => hang(arms({ elev }), ...o);
/** Chin over the bar: upper arms down at the sides, elbows fully bent. */
export const chinOver = (...o: Pose[]) => hang(arms({ flex: 18, abd: 22, rot: 0, pron: 170, el: 148, elev: -2 }), legs({ flex: 14, kn: 38, dorsi: -25 }), { neck: { flex: -6 } }, ...o);

/** Strap from both hands to the sole of the right foot. */
const STRAP: PropSpec = { kind: 'band', from: { joint: 'palms' }, to: sp('footR', 0.68, 180, 0.6) };
/** Lying on the back, right leg raised `leg`°, hands on a strap (`pull` = how far the elbows bend). */
const strapLeg = (leg: number, armFlex: number, pull: number, ...o: Pose[]) =>
  supine({ legR: { flex: leg, kn: 0, dorsi: 4, abd: 2 }, legL: { flex: 0, kn: 0, dorsi: -10 } }, arms({ flex: armFlex, abd: 8, el: pull, pron: 90, grip: 0.9 }), ...o);

/** Long sit folding forward `fold`° from the hips (legs stay flat: hip flexion = 90 + pitch). */
export const seatedFold = (fold: number, round: number, reachFlex: number, ...o: Pose[]) =>
  pose(sitLong({ pitch: fold }), legs({ flex: 90 + fold, kn: 0, dorsi: 2 }), spine({ flex: round }), arms({ flex: reachFlex, abd: 8, el: 0, pron: 90, ext: 10 }), ...o);

/** Standing fold with straight (or `kn`-soft) legs: feet flat, arms hanging. */
export const standFold = (fold: number, round: number, kn = 0, ...o: Pose[]) => {
  const hip = fold + kn / 2;
  return stand(
    { pitch: fold },
    legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip, fold), abd: 2 }),
    spine({ flex: round }),
    { neck: { flex: 10 } },
    arms({ flex: fold + round, abd: 6, el: 4, pron: 80 }),
    ...o,
  );
};

/** Frog: on the forearms, knees wide, shins parallel: hips over the knees, then rocked back 9 and 15 cm. */
const frogPose = (pitch: number, armFlex: number, el: number, leg: Pose['legR']) =>
  pose({ pitch }, arms({ flex: armFlex, abd: 10, el, pron: 165, ext: 6 }), legs({ toe: -8, ...leg }));
const FROG = frogPose(86.9, 100.7, 78.2, { flex: 92.7, abd: 60.7, rot: -3.1, kn: 99.6, dorsi: -64 });
const FROG_BACK = frogPose(92.7, 108.5, 75.5, { flex: 103.6, abd: 50.7, rot: -9.1, kn: 99.4, dorsi: -66.3 });
const FROG_FAR = frogPose(91.8, 117.3, 65.6, { flex: 114.3, abd: 53, rot: -18.3, kn: 106.5, dorsi: -65.8 });

/** Kneeling, elbows on a bench in front, the head hanging between the arms (`pitch` of the trunk, `ribs` bend). */
const elbowsOnBench = (pitch: number, ribs: number): Pose =>
  pose({ pitch, thorax: { flex: ribs }, neck: { flex: 45 }, nod: 20 }, legs({ flex: pitch, kn: 91, dorsi: -59, abd: 4 }), arms({ flex: 177, abd: 9, el: 124, pron: 90 }));

/** Wall sit: back flat, trunk upright; (hip, knee) chosen so the hips slide straight down the wall
 *  while the feet stay planted (hip→ankle distance stays one thigh length). */
export const wallSit = (hip: number, kn: number, ...o: Pose[]) =>
  stand(legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip), abd: 4 }), arms({ flex: 18, abd: 8, el: 30, pron: 70 }), ...o);

/** Squat to a box: `drop` 0 = standing … 1 = sitting on the box. One leg (`single`): the left leg reaches forward. */
export const boxSquat = (drop: number, single = false, ...o: Pose[]) => {
  const pitch = 34 * drop;
  const thigh = 85 * drop; // thigh angle from vertical, forward
  const shank = -24 * drop; // shank angle from vertical (knee ahead of the ankle)
  const hip = thigh + pitch;
  const kn = thigh - shank;
  const legR = { flex: hip, kn, dorsi: flatDorsi(kn, hip, pitch), abd: single ? 2 : 8, rot: single ? 0 : 8 };
  const legL = single ? { flex: 38 + 44 * drop + pitch, kn: 8, dorsi: 0, abd: 4 } : { ...legR, rot: 8 };
  return stand({ pitch }, { legR, legL }, arms({ flex: 48 + 62 * drop, abd: 8, el: 6, pron: 85 }), ...o);
};

/** Supported on parallettes, trunk upright, knees bent `hip`/`kn` (`elev` − pushes the shoulders down). */
export const tuckSit = (hip: number, kn: number, elev: number, ...o: Pose[]) =>
  stand({ lumbar: { flex: 6 } }, legs({ flex: hip, kn, dorsi: 2, abd: 4 }), arms({ flex: 6, abd: 8, el: 0, pron: 90, grip: 0.9, elev }), ...o);

/** Push-ups with the hands on a bench, and with the feet on one: top and bottom. */
const INCLINE_TOP: Pose = { pitch: 52, ...pose(arms({ flex: 43.4, abd: 8.8, el: 3, ext: 88 }), legs({ dorsi: 6 })) };
const INCLINE_BOTTOM: Pose = { pitch: 69.3, ...pose(arms({ flex: -42.7, abd: 32.4, rot: -3.7, el: 115.5, ext: 98 }), legs({ dorsi: 30 })) };
const DECLINE_TOP: Pose = { pitch: 92, ...pose(arms({ flex: 80.2, abd: 8.8, el: 3, ext: 88 }), legs({ dorsi: 11 })) };
const DECLINE_BOTTOM: Pose = { pitch: 105.4, neck: { flex: -20 }, ...pose(arms({ flex: -7.7, abd: 36.8, rot: 4.3, el: 131, ext: 98 }), legs({ dorsi: 0 })) };

/** Low lunge → supported front split, right foot forward, the back knee down, hands on blocks (`slide` 0 … 1). */
const SLIDES: Record<number, [pitch: number, backHip: number, backKnee: number, frontHip: number, frontKnee: number, ankle: number, arm: number, elbow: number, wrist: number]> = {
  0: [52, 40.5, 81, 144.4, 112, 22.6, 31.7, 35.5, 85],
  0.35: [40, 5.1, 57.6, 141.4, 77, 13.8, 24.7, 36.4, 81],
  0.5: [33, -8.7, 50.8, 132.1, 62, 8.1, 22.1, 36.3, 77],
  0.7: [26, -23.7, 42.8, 120, 42, 14.6, 17.4, 41.8, 72],
  1: [14, -47, 30, 98, 12, 7.8, 12, 49.3, 60],
};
export const splitSlide = (slide: 0 | 0.35 | 0.5 | 0.7 | 1, ...o: Pose[]) => {
  const [pitch, backHip, backKnee, frontHip, frontKnee, ankle, arm, elbow, wrist] = SLIDES[slide] as (typeof SLIDES)[number];
  return pose(
    { pitch },
    { legR: { flex: frontHip, kn: frontKnee, dorsi: ankle, abd: 3 }, legL: { flex: backHip, kn: backKnee, dorsi: -52, toe: -8, abd: 3 } },
    arms({ ...PALM_DOWN, flex: arm, abd: 16, el: elbow, ext: wrist }),
    ...o,
  );
};

export const trainDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ FLEXIBILITY ═════════════════════════════════════════════════════════════════════
  ex_flex_strap_hamstring: {
    view: { yaw: -90, elev: 10 },
    props: [STRAP],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(strapLeg(52, 38, 10), 1.2, 0.6, 'Strap round the foot, the other leg long'),
      key(strapLeg(78, 50, 34), 1.8, 2, 'Pull to an even stretch · hold'),
      key(strapLeg(76, 50, 32), 0.6, 1.8, 'Press the heel into the strap 5 s'),
      key(strapLeg(88, 56, 52), 1.4, 1.8, 'Relax · take up the slack'),
    ],
  },

  ex_flex_seated_pike: {
    view: { yaw: -90, elev: 8 },
    support: ['butt', 'thighR', 'thighL', 'shankR', 'shankL', 'footR', 'footL'],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(seatedFold(4, 0, 42), 1.2, 0.6, 'Sit tall, legs together, toes up'),
      key(seatedFold(40, 14, 116), 2, 1.4, 'Fold from the hips, hands down the legs'),
      key(seatedFold(38, 14, 114), 0.6, 1.8, 'Press the heels down 5 s'),
      key(seatedFold(48, 18, 133), 1.4, 2, 'Relax · fold a little further'),
    ],
  },

  ex_flex_elevated_pike: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    supportY: 40,
    pin: ['feet'],
    props: [{ kind: 'box', top: sp('footR', 0.4, 180), size: [52, 28] }],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(standFold(70, 12, 24), 1.4, 0.6, 'Soft knees, fold and let the arms hang'),
      key(standFold(112, 30), 2, 2, 'Straighten the knees · hands past the edge'),
      key(standFold(116, 32, 0, { breath: 0.7 }), 1.2, 1.8, 'Quads on · long breaths out'),
    ],
  },

  ex_flex_frog_stretch: {
    view: { yaw: -132, elev: 34 },
    support: ['kneeR', 'kneeL'],
    rest: ['forearms'],
    pin: ['knees'],
    free: ['legR', 'legL'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 14, wid: 6 }],
    keys: [
      key(FROG, 1.2, 0.6, 'Knees wide, ankles in line with the knees'),
      key(FROG_FAR, 1.6, 0.3, 'Rock the hips back slowly…'),
      key(FROG, 1.4, 0.3, '…and forward'),
      key(FROG_BACK, 1.4, 2.4, 'Settle where it’s deepest · hold'),
    ],
  },

  ex_flex_pancake_good_morning: {
    view: { yaw: -68, elev: 12 },
    pin: ['feet'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 14, wid: 6 }, { at: sp('thighR', 0.55, 180), len: 12, wid: 5 }],
    keys: [
      key(stand(legs({ abd: 24, rot: 18, kn: 8, flex: 4, dorsi: flatDorsi(8, 4) }), { reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }), 1, 0.6, 'Wide stance, hands behind the head'),
      key(
        stand({ pitch: 58 }, legs({ abd: 24, rot: 18, kn: 10, flex: 63, dorsi: flatDorsi(10, 63, 58) }), { neck: { flex: -10 }, reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }),
        3,
        1,
        'Hips back, flat back · lower for 3 s',
      ),
      key(stand(legs({ abd: 24, rot: 18, kn: 8, flex: 4, dorsi: flatDorsi(8, 4) }), { reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.4, 'Squeeze the glutes and rise'),
    ],
  },

  ex_flex_half_kneeling_hip_flexor: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL'],
    rest: ['shankL', 'footR'],
    pin: ['kneeL'],
    lock: ['legR'],
    focus: [{ at: sp('thighL', 0.15, 0), len: 12, wid: 6 }, { at: sp('pelvis', 0.55, 75), len: 7, wid: 5 }],
    keys: [
      key(halfKneel({ legR: { flex: 92, kn: 86, dorsi: -6 } }), 1, 0.6, 'Kneel tall, both knees at 90°'),
      key(halfKneel({ pitch: -7, lumbar: { flex: 7 }, legR: { flex: 88, kn: 88 }, legL: { flex: -13, kn: 84 } }), 1.2, 0.8, 'Tuck the tailbone · squeeze the back glute'),
      key(
        halfKneel({ pitch: -7, lumbar: { flex: 7 }, thorax: { side: 8 }, legR: { flex: 78, kn: 110 }, legL: { flex: -30, kn: 66 }, armL: { flex: 168, abd: 12, el: 6, pron: 80 } }),
        1.8,
        2.4,
        'Shift forward, reach up · hold',
      ),
    ],
  },

  ex_flex_split_slides: {
    view: { yaw: -90, elev: 8 },
    support: ['kneeL', 'thighL'],
    rest: ['footR'],
    pin: ['kneeL'],
    lock: ['armR', 'armL'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [11, 22] },
      { kind: 'box', top: { below: ['handL'] }, size: [11, 22] },
    ],
    focus: [{ at: sp('thighR', 0.55, 180), len: 16, wid: 6 }, { at: sp('thighL', 0.15, 0), len: 12, wid: 6 }],
    keys: [
      key(splitSlide(0), 1.2, 0.6, 'Low lunge, hands on blocks, hips square'),
      key(splitSlide(0.35), 1.2, 0, 'Slide the front heel forward slowly'),
      key(splitSlide(0.7), 1.2, 0, 'Hips square — the blocks hold you'),
      key(splitSlide(1), 1, 2.2, 'Weight in the hands · hold the stretch'),
      key(splitSlide(0.5), 1.4, 0, 'Bend the front knee to come out'),
    ],
  },

  ex_flex_puppy_stretch: {
    view: { yaw: -90, elev: 8 },
    support: ['kneeR', 'kneeL'],
    rest: ['hands'],
    pin: ['knees'],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('chest', 0.42, 235), len: 12, wid: 7 }],
    keys: [
      key(quadruped(), 1, 0.5, 'Hands and knees'),
      key(quadruped({ pitch: 98 }, legs({ flex: 98 }), arms({ flex: 142.8, el: 0, ext: 50 })), 1.6, 0.4, 'Walk the hands forward, hips over the knees'),
      key(quadruped({ pitch: 128.7, thorax: { flex: -14 }, neck: { flex: 12.6 } }, legs({ flex: 127.2 }), arms({ flex: 185, el: 0, ext: 19 })), 1.8, 2.6, 'Let the chest sink · hold'),
    ],
  },

  ex_flex_bench_lat_stretch: {
    view: { yaw: -90, elev: 8, pad: 0.2 },
    support: ['knees'],
    pin: ['knees'],
    props: [{ kind: 'box', top: { below: ['forearms'] }, size: [62, 30], shift: [0, 14] }],
    free: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.4, 180), len: 10, wid: 4 }],
    keys: [
      key(elbowsOnBench(92.4, 0), 1.2, 0.6, 'Elbows on the bench, hands behind the head'),
      key(elbowsOnBench(98.5, -8), 1.8, 2.6, 'Chest sinks below the bench · hold'),
      key(elbowsOnBench(92.4, 0), 1.4, 0.4, 'Ribs down — breathe out'),
    ],
  },

  // ═══ ISOMETRICS ══════════════════════════════════════════════════════════════════════
  ex_iso_forearm_plank: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['forearms'], b: ['toes'] },
    support: ['forearmR', 'forearmL', 'toes'],
    pin: ['toes'],
    focus: [{ at: sp('abdomen', 0.45, 0), len: 14, wid: 9 }],
    keys: [
      key(pose({ pitch: 90 }, arms({ flex: 90, abd: 8, el: 90, pron: 165, ext: 6 }), legs({ dorsi: 10, toe: 50 })), 1.2, 0.8, 'Elbows under the shoulders, body straight'),
      key(pose({ pitch: 90, lumbar: { flex: 5 } }, arms({ flex: 90, abd: 8, el: 90, pron: 165, ext: 6 }), legs({ dorsi: 10, toe: 50 })), 0.8, 2.4, 'Ribs down, glutes squeezed · hold'),
      key(pose({ pitch: 90, lumbar: { flex: 5 }, breath: 0.8 }, arms({ flex: 90, abd: 8, el: 90, pron: 165, ext: 6 }), legs({ dorsi: 10, toe: 50 })), 1.2, 1, 'Keep breathing — no sagging hips'),
    ],
  },

  ex_iso_tuck_l_sit: {
    view: { yaw: -36, elev: 14 },
    support: ['hands'],
    supportY: 12,
    pin: ['hands'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [7, 34] },
      { kind: 'box', top: { below: ['handL'] }, size: [7, 34] },
    ],
    focus: [{ at: sp('abdomen', 0.45, 0), len: 14, wid: 9 }, { at: sp('chest', 0.42, 125), len: 10, wid: 6, tone: 'stab' }],
    keys: [
      key(tuckSit(118, 130, 0), 1.2, 0.6, 'Hands on the parallettes, feet resting'),
      key(tuckSit(146, 152, -5), 1, 2.6, 'Push tall, knees up · hold'),
      key(tuckSit(150, 156, -5, { breath: 0.7 }), 0.8, 1.2, 'Elbows locked, shoulders down'),
    ],
  },

  ex_iso_dead_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('forearmR', 0.3, 0), len: 10, wid: 4, tone: 'stab' }],
    keys: [
      key(deadHang(5), 1, 1.2, 'Hang with straight arms'),
      key(deadHang(6, { breath: 0.9 }), 1.6, 1, 'Relax the shoulders · breathe in'),
      key(deadHang(5, { breath: 0.1 }), 2, 1, 'Long breath out — stay long'),
    ],
  },

  ex_iso_active_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 160), len: 12, wid: 8 }],
    keys: [
      key(deadHang(5), 1, 0.6, 'Dead hang, arms straight'),
      key(deadHang(-4, arms({ pro: -2 }), { thorax: { flex: -6 } }), 1.2, 2.8, 'Shoulders down — body rises · hold'),
      key(deadHang(5), 1.6, 0.3, 'Lower back to the dead hang'),
    ],
  },

  ex_iso_flexed_arm_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    still: 0,
    keys: [
      key(chinOver(), 1.2, 2.6, 'Chin over the bar, elbows tight · hold'),
      key(chinOver({ breath: 0.6 }), 0.8, 0.8, 'Shoulders down — keep breathing'),
      key(deadHang(5), 3, 0.6, 'Sinking? Lower slowly for 3 s'),
    ],
  },

  ex_iso_wall_sit: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['chest'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'wall', touch: { against: ['chest', 'glutes', 'head'] }, face: 'back' }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }],
    keys: [
      key(wallSit(45, 28), 1, 0.4, 'Back flat on the wall, feet out'),
      key(wallSit(88, 88), 2, 2.8, 'Slide down — thighs level · hold'),
      key(wallSit(88, 88, { breath: 0.7 }), 1, 1, 'Knees over the ankles · breathe'),
      key(wallSit(45, 28), 1.6, 0.4, 'Slide back up'),
    ],
  },

  ex_iso_split_squat_hold: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    rest: ['toesL'],
    lock: ['legR', 'legL'],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    keys: [
      key(SPLIT_TALL, 1.2, 0.4, 'Long split stance, back heel up'),
      key(SPLIT_LOW, 2, 2.6, 'Back knee just off the floor · hold'),
      key(pose(SPLIT_LOW, { breath: 0.7 }), 1, 1, 'Tall torso, weight in the front heel'),
      key(SPLIT_TALL, 1.2, 0.4, 'Drive up through the front foot'),
    ],
  },

  // ═══ STRENGTH ════════════════════════════════════════════════════════════════════════
  ex_str_incline_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], offset: 44, range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['hands'] }, size: [64, 34], shift: [0, 13] }],
    focus: [{ at: sp('chest', 0.3, 20), len: 12, wid: 10 }, { at: sp('upperArmR', 0.45, 180), len: 10, wid: 4 }],
    keys: [
      key(plank(INCLINE_TOP), 1.2, 0.5, 'Hands on the bench, body straight'),
      key(plank(INCLINE_BOTTOM), 2, 0.4, 'Chest to the bench edge · 2 s'),
      key(plank(INCLINE_TOP), 1.2, 0.4, 'Push the bench away'),
    ],
  },

  ex_str_decline_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], offset: -44, range: 70 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['toes'] }, size: [44, 30] }],
    focus: [{ at: sp('chest', 0.15, 20), len: 12, wid: 10 }, { at: sp('upperArmR', 0.1, 30), len: 9, wid: 5 }],
    keys: [
      key(plank(DECLINE_TOP), 1.2, 0.5, 'Feet on the bench, body straight'),
      key(plank(DECLINE_BOTTOM), 3, 0.4, 'Lower for 3 s — hips stay up'),
      key(plank(DECLINE_TOP), 1.3, 0.4, 'Press up, push the floor away'),
    ],
  },

  ex_str_incline_row: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['heels'], offset: 96, range: 50 },
    support: ['heels'],
    pin: ['heels'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'bar', at: { joint: 'palms' } }],
    focus: [{ at: sp('chest', 0.42, 160), len: 12, wid: 8 }, { at: sp('chest', 0.45, 125), len: 10, wid: 6 }],
    keys: [
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ ...PALM_DOWN, flex: 92, abd: 12, el: 0, grip: 0.85 })), 1.2, 0.5, 'Under the bar, arms straight, body straight'),
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ flex: 8, abd: 30, el: 108, rot: 0, pron: 170, grip: 0.85, pro: -2 })), 1.2, 1, 'Pull the chest to the bar · pause'),
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ ...PALM_DOWN, flex: 92, abd: 12, el: 0, grip: 0.85 })), 2, 0.4, 'Lower for 2 s to straight arms'),
    ],
  },

  ex_str_negative_pullup: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    still: 0,
    keys: [
      key(chinOver(), 1.2, 0.8, 'Start with the chin over the bar'),
      key(deadHang(4), 5, 0.6, 'Lower for 5 s — fight the drop'),
      key(chinOver(), 1.4, 0.4, 'Step back up · repeat'),
    ],
  },

  ex_str_pullup: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(deadHang(5), 1, 0.4, 'Dead hang, grip a little wider'),
      key(deadHang(-4, arms({ pro: -2 })), 0.6, 0.2, 'Shoulders down first'),
      key(chinOver(), 1.2, 0.5, 'Elbows to the ribs — chin over'),
      key(deadHang(5), 3, 0.4, 'Lower for 3 s to straight arms'),
    ],
  },

  ex_str_box_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['butt'] }, size: [42, 34], shift: [0, -5] }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    still: 0,
    keys: [
      key(boxSquat(1), 2, 0.3, 'Hips back — sit to a light touch'),
      key(boxSquat(0), 1.2, 0.6, 'Stand straight back up, knees out'),
    ],
  },

  ex_str_box_pistol: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    props: [{ kind: 'box', top: { below: ['butt'] }, size: [42, 34], shift: [0, -5] }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    still: 0,
    keys: [
      key(boxSquat(1, true), 3, 0.3, 'On one leg, sit back for 3 s'),
      key(boxSquat(0, true), 1.2, 0.6, 'Stand up — knee over the middle toes'),
    ],
  },
};
