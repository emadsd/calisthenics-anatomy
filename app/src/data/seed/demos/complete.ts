/** Demos — jaw & head, neck, breathing, hand, deep hip, deep calf and foot. Working side = right. */
import { arms, hooklying, key, kneel, legs, pose, reach, sitChair, sitLong, sp, squat, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, HEAD, UPPER, ball, benchUnder, tableUnder } from './common';

const HAND_CROP = ['handR', 'handL', 'forearmR'] as const;
const FOOT_CROP = ['footR', 'toesR', 'shankR', 'handR'] as const;
const fingers = (part: Parameters<typeof reach>[0], s: number, deg: number, elbow: 'down' | 'out' | 'back' | 'up' | 'front' = 'down') =>
  reach(part, s, deg, { tool: 'fingers', elbow });
const thumb = (part: Parameters<typeof reach>[0], s: number, deg: number, elbow: 'down' | 'out' | 'back' | 'up' | 'front' = 'down') =>
  reach(part, s, deg, { tool: 'thumb', elbow });
/** Seated on a bench with the right ankle on the left knee (figure 4). */
const figure4 = (...o: Pose[]) => sitChair({ legR: { flex: 95, abd: 38, rot: 62, kn: 95, dorsi: 0 } }, ...o);
const sitBack = (...o: Pose[]) =>
  pose(sitLong(), arms({ flex: -32, abd: 14, el: 0, ext: 85, pron: 90 }), legs({ flex: 75, kn: 95, dorsi: 0 }), ...o);

/** Right foot forward and flat, left foot tucked back out of the camera's way. */
const SHORT_FOOT_LEGS: Pose = { legR: { flex: 85, kn: 65, dorsi: -20 }, legL: { flex: 90, kn: 105, dorsi: 15 } };

export const completeDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_jaw_massage: {
    view: { yaw: -42, elev: 6, crop: [...HEAD, 'handR'] },
    ...BENCH_SEAT,
    focus: [{ at: sp('head', 0.76, 72), len: 5, wid: 3.5 }],
    keys: [
      key(sitChair({ reachR: fingers('head', 0.76, 72) }), 1.2, 1.8, 'Two fingertips on the jaw bulge · hold'),
      key(sitChair({ jaw: 14, reachR: fingers('head', 0.77, 72) }), 1, 0.2, 'Open the mouth a little…'),
      key(sitChair({ jaw: 1, reachR: fingers('head', 0.76, 72) }), 1, 0.2, '…and close'),
      key(sitChair({ reachR: fingers('head', 0.62, 76) }), 0.8, 0.1, 'Stroke down from the cheekbone…'),
      key(sitChair({ reachR: fingers('head', 0.84, 72) }), 1.6, 0.3, '…to the angle of the jaw'),
    ],
  },

  ex_rel_scalp_massage: {
    view: { yaw: -30, elev: 10, crop: [...HEAD, 'handR', 'handL'] },
    ...BENCH_SEAT,
    focus: [{ at: sp('head', 0.28, 0), len: 6, wid: 8 }, { at: sp('head', 0.42, 180), len: 6, wid: 8 }],
    keys: [
      key(sitChair({ reachR: fingers('head', 0.27, 22), reachL: fingers('head', 0.27, 338) }), 1.2, 1.4, 'Fingertips above the eyebrows · press'),
      key(sitChair({ reachR: fingers('head', 0.24, 28), reachL: fingers('head', 0.24, 332) }), 0.8, 0.1, 'Glide the skin in small circles'),
      key(sitChair({ reachR: fingers('head', 0.29, 18), reachL: fingers('head', 0.29, 342) }), 0.8, 0.1, 'Glide the skin in small circles'),
      key(sitChair({ reachR: fingers('head', 0.43, 158, 'out'), reachL: fingers('head', 0.43, 202, 'out') }), 1.6, 1.6, 'Back of the head, above the ridge'),
    ],
  },

  ex_rel_neck_extensor_pin: {
    view: { yaw: -128, elev: 10, crop: [...HEAD, 'chest', 'handR', 'forearmR'] },
    ...BENCH_SEAT,
    focus: [{ at: sp('neck', 0.25, 165), len: 6, wid: 4 }],
    keys: [
      key(sitChair({ reachR: fingers('neck', 0.22, 185, 'out') }), 1.2, 1.4, 'Grip beside the spine below the skull'),
      key(sitChair({ reachR: fingers('neck', 0.22, 185, 'out'), nod: 12 }), 0.9, 0.1, 'Small “yes” nods'),
      key(sitChair({ reachR: fingers('neck', 0.22, 185, 'out'), nod: -2 }), 0.9, 0.1, 'Small “yes” nods'),
      key(sitChair({ reachR: fingers('neck', 0.55, 185, 'out') }), 1.4, 0.6, 'Move down a finger-width at a time'),
    ],
  },

  ex_rel_costal_margin: {
    view: { yaw: -40, elev: 12, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('chest', 0.92, 25), len: 8, wid: 5 }],
    keys: [
      key(sitChair({ thorax: { flex: 14 }, breath: 0.6, reachR: fingers('chest', 0.9, 28), reachL: fingers('chest', 0.9, 48, 'out') }), 1.2, 0.8, 'Fingertips under the rib edge'),
      key(sitChair({ thorax: { flex: 20 }, breath: 0, reachR: fingers('chest', 0.93, 28), reachL: fingers('chest', 0.93, 48, 'out') }), 2.4, 0.8, 'Breathe out · let the fingers sink under'),
      key(sitChair({ thorax: { flex: 14 }, breath: 0.6, reachR: fingers('chest', 0.9, 28), reachL: fingers('chest', 0.9, 48, 'out') }), 1.8, 0.3, 'Hold through 3 slow breaths'),
    ],
  },

  ex_rel_coracobrachialis_pin: {
    view: { yaw: -15, elev: 10, crop: [...UPPER] },
    focus: [{ at: sp('upperArmR', 0.28, 250), len: 8, wid: 4 }],
    keys: [
      key(stand({ reachL: fingers('upperArmR', 0.28, 250, 'down') }), 1.2, 1.6, 'Fingers on the inner arm below the armpit'),
      key(stand({ armR: { abd: 70, flex: -18, el: 10, pron: 60 }, reachL: fingers('upperArmR', 0.28, 250, 'down') }), 1.8, 0.4, 'Lift the arm out to the side and back…'),
      key(stand({ reachL: fingers('upperArmR', 0.28, 250, 'down') }), 1.6, 0.3, '…and lower'),
    ],
  },

  ex_rel_pronator_pin: {
    view: { yaw: -30, elev: 32, crop: [...HAND_CROP, 'upperArmR'] },
    ...BENCH_SEAT,
    focus: [{ at: sp('forearmR', 0.2, 35), len: 7, wid: 4 }],
    keys: [
      key(sitChair({ armR: { flex: 22, abd: 8, el: 62, pron: 0 }, reachL: thumb('forearmR', 0.2, 35) }), 1.2, 1.4, 'Thumb below the inner elbow crease'),
      key(sitChair({ armR: { flex: 22, abd: 8, el: 62, pron: 150 }, reachL: thumb('forearmR', 0.2, 35) }), 1.4, 0.3, 'Turn the palm down…'),
      key(sitChair({ armR: { flex: 22, abd: 8, el: 62, pron: 0 }, reachL: thumb('forearmR', 0.2, 35) }), 1.4, 0.3, '…and up'),
    ],
  },

  ex_rel_hand_intrinsics: {
    view: { yaw: -20, elev: 40, crop: [...HAND_CROP] },
    ...BENCH_SEAT,
    focus: [{ at: sp('handR', 0.25, 30), len: 4, wid: 3 }],
    keys: [
      key(sitChair({ armR: { flex: 22, abd: 6, el: 75, pron: 10 }, reachL: thumb('handR', 0.25, 30) }), 1.2, 1.4, 'Press the thumb pad'),
      key(sitChair({ armR: { flex: 22, abd: 6, el: 75, pron: 10, spread: 1 }, reachL: thumb('handR', 0.25, 30) }), 1, 0.3, 'Spread the fingers…'),
      key(sitChair({ armR: { flex: 22, abd: 6, el: 75, pron: 10, spread: 0 }, reachL: thumb('handR', 0.25, 30) }), 1, 0.3, '…and close'),
      key(sitChair({ armR: { flex: 22, abd: 6, el: 75, pron: 10 }, reachL: thumb('handR', 0.3, 320) }), 1.2, 1.2, 'Then the little-finger pad'),
    ],
  },

  ex_rel_deep_rotator_ball: {
    view: { yaw: -62, elev: 20 },
    balance: { a: ['hands'], b: ['ball'], range: 30 },
    support: ['ball', 'hands', 'footL'],
    props: [ball(sp('glutes', 0.85, 165))],
    focus: [{ at: sp('glutes', 0.78, 150), len: 8, wid: 6 }],
    keys: [
      key(sitBack({ legR: { flex: 70, kn: 95, dorsi: 0 }, legL: { flex: 68, kn: 95 } }), 1.2, 1.6, 'Ball under the lower buttock · lean onto it'),
      key(sitBack({ legR: { flex: 70, kn: 95, rot: -22, abd: -8 }, legL: { flex: 68, kn: 95 } }), 1.6, 0.3, 'Let the knee drop in…'),
      key(sitBack({ legR: { flex: 70, kn: 95, rot: 28, abd: 26 }, legL: { flex: 68, kn: 95 } }), 1.8, 0.3, '…and out'),
    ],
  },

  ex_rel_pectineus_ball: {
    view: { yaw: -25, elev: 50 },
    focus: [{ at: sp('thighR', 0.08, 315), len: 6, wid: 4 }],
    keys: [
      key(hooklying({ legR: { flex: 50, abd: 42, rot: 40, kn: 75 }, reachR: fingers('thighR', 0.08, 318) }), 1.2, 1.6, 'Fingers just inside the groin pulse · hold'),
      key(hooklying({ legR: { flex: 22, abd: 30, rot: 30, kn: 25, dorsi: -20 }, reachR: fingers('thighR', 0.08, 318) }), 1.8, 0.3, 'Slide the heel out…'),
      key(hooklying({ legR: { flex: 50, abd: 42, rot: 40, kn: 75 }, reachR: fingers('thighR', 0.08, 318) }), 1.8, 0.3, '…and back'),
    ],
  },

  ex_rel_inner_shin_pin: {
    view: { yaw: -30, elev: 34, crop: [...FOOT_CROP, 'kneeR', 'thighL'] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('shankR', 0.32, 300), len: 9, wid: 4 }],
    keys: [
      key(figure4({ thorax: { flex: 18 }, reachR: thumb('shankR', 0.32, 300) }), 1.2, 1.4, 'Thumb behind the inner edge of the shin'),
      key(figure4({ thorax: { flex: 18 }, legR: { dorsi: 18, inv: 18 }, reachR: thumb('shankR', 0.32, 300) }), 1, 0.1, 'Slow ankle circles…'),
      key(figure4({ thorax: { flex: 18 }, legR: { dorsi: -30, inv: -8 }, reachR: thumb('shankR', 0.32, 300) }), 1.2, 0.1, '…each way'),
      key(figure4({ thorax: { flex: 18 }, legR: { toe: -30 }, reachR: thumb('shankR', 0.32, 300) }), 0.8, 0.2, 'Curl the toes…'),
      key(figure4({ thorax: { flex: 18 }, legR: { toe: 35 }, reachR: thumb('shankR', 0.32, 300) }), 0.8, 0.2, '…and spread them'),
    ],
  },

  ex_rel_popliteus_pin: {
    view: { yaw: -45, elev: 16, crop: [...FOOT_CROP, 'kneeR', 'thighR', 'forearmR'] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('shankR', 0.1, 215), len: 6, wid: 4 }],
    keys: [
      key(sitChair({ thorax: { flex: 22 }, reachR: fingers('shankR', 0.1, 215, 'out') }), 1.2, 1.4, 'Fingertips behind the knee, inner side'),
      key(sitChair({ thorax: { flex: 22 }, legR: { rot: -16 }, reachR: fingers('shankR', 0.1, 215, 'out') }), 1.2, 0.2, 'Turn the toes in…'),
      key(sitChair({ thorax: { flex: 22 }, legR: { rot: 16 }, reachR: fingers('shankR', 0.1, 215, 'out') }), 1.4, 0.2, '…and out'),
    ],
  },

  ex_rel_sole_ball: {
    view: { yaw: -90, elev: 10, crop: ['footR', 'toesR', 'shankR', 'footL', 'toesL', 'shankL', 'kneeR', 'kneeL'] },
    support: ['footL', 'ball'],
    pin: ['footL'],
    props: [ball({ anchor: 'roll' })],
    focus: [{ at: sp('footR', 0.5, 180), len: 9, wid: 4 }],
    keys: [
      // Knee bends keep the sole ~7 cm up — the height of the ball — as the foot slides over it.
      key(stand({ at: { roll: sp('footR', 0.22, 180) }, legR: { flex: 30, kn: 45, dorsi: 15 } }), 1.2, 0.3, 'Roll from the front of the heel…'),
      key(stand({ at: { roll: sp('footR', 0.72, 180) }, legR: { flex: 5, kn: 38, dorsi: 33 } }), 2.4, 0.3, '…to the ball of the foot'),
      key(stand({ at: { roll: sp('footR', 0.5, 180) }, legR: { flex: 18, kn: 44, dorsi: 26, toe: 25 } }), 1.6, 1.4, 'Stop on a tender spot · spread the toes'),
    ],
  },

  ex_rel_foot_top_thumb: {
    view: { yaw: -40, elev: 30, crop: [...FOOT_CROP, 'forearmR'] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('footR', 0.35, 60), len: 5, wid: 3 }],
    keys: [
      key(sitChair({ thorax: { flex: 38 }, lumbar: { flex: 15 }, reachR: thumb('footR', 0.35, 60) }), 1.4, 1.4, 'Thumb on the outer top of the foot'),
      key(sitChair({ thorax: { flex: 38 }, lumbar: { flex: 15 }, legR: { toe: 32 }, reachR: thumb('footR', 0.35, 60) }), 0.9, 0.3, 'Lift the toes…'),
      key(sitChair({ thorax: { flex: 38 }, lumbar: { flex: 15 }, reachR: thumb('footR', 0.35, 60) }), 0.9, 0.3, '…and lower'),
    ],
  },

  ex_mob_jaw_control: {
    view: { yaw: -78, elev: 4, crop: [...HEAD] },
    focus: [{ at: sp('head', 0.7, 65), len: 5, wid: 3, tone: 'mob' }],
    keys: [
      key(stand(), 1, 0.6, 'Tongue on the roof of the mouth'),
      key(stand({ jaw: 26 }), 1.8, 0.5, 'Open slowly — chin travels straight down'),
      key(stand({ jaw: 3 }), 1.8, 0.4, 'Close slowly, teeth apart'),
    ],
  },

  ex_mob_forearm_rotation: {
    view: { yaw: 8, elev: 16, crop: [...HAND_CROP, 'upperArmR'] },
    ...BENCH_SEAT,
    props: [{ kind: 'dumbbell', hand: 'R', lever: true }, tableUnder(['forearmR']), benchUnder()],
    focus: [{ at: sp('forearmR', 0.25, 40), len: 8, wid: 4 }],
    keys: [
      key(sitChair({ armR: { flex: 30, abd: 6, el: 60, pron: 90, grip: 0.9 } }), 1, 0.6, 'Weight pointing up, thumb side up'),
      key(sitChair({ armR: { flex: 30, abd: 6, el: 60, pron: 165, grip: 0.9 } }), 1.8, 1.6, 'Turn the palm down · pause 2 s'),
      key(sitChair({ armR: { flex: 30, abd: 6, el: 60, pron: 10, grip: 0.9 } }), 2.6, 1.6, 'Turn to palm up · pause 2 s'),
    ],
  },

  ex_mob_deep_squat_breathing: {
    view: { yaw: -70, elev: 8 },
    focus: [{ at: sp('pelvis', 0.9, 180), len: 8, wid: 6, tone: 'mob' }, { at: sp('abdomen', 0.4, 0), len: 10, wid: 8, tone: 'mob' }],
    keys: [
      key(squat({ breath: 0.2 }), 1.2, 0.4, 'Knees out, spine long'),
      key(squat({ breath: 1, thorax: { flex: 16 } }), 2.6, 0.4, 'Breathe in · belly, back and pelvic floor widen'),
      key(squat({ breath: 0 }), 3.2, 0.4, 'Breathe out · stay soft'),
    ],
  },

  ex_mob_toe_extension_kneel: {
    view: { yaw: -90, elev: 8, crop: ['footR', 'toesR', 'shankR', 'kneeR', 'thighR', 'glutes', 'pelvis'] },
    support: ['knees', 'toes'],
    pin: ['toesR'],
    focus: [{ at: sp('footR', 0.6, 180), len: 8, wid: 4 }],
    keys: [
      key(kneel(legs({ kn: 95, dorsi: 22, toe: 62 })), 1.2, 0.5, 'Kneel with the toes tucked under'),
      key(kneel({ pitch: -6 }, legs({ flex: 40, kn: 140, dorsi: 30, toe: 70 })), 1.8, 2, 'Sit back toward the heels · hold'),
      key(kneel({ pitch: 12 }, legs({ flex: 10, kn: 100, dorsi: 22, toe: 62 })), 1.4, 0.8, 'Lean forward to ease off'),
    ],
  },

  ex_stab_chin_nod: {
    view: { yaw: -90, elev: 8, crop: [...HEAD, 'chest'] },
    focus: [{ at: sp('neck', 0.4, 0), len: 6, wid: 5 }],
    keys: [
      key(hooklying(), 1, 0.8, 'Head on a thin towel'),
      key(hooklying({ nod: 14 }), 1.2, 3.5, 'Nod “yes” — chin to throat · hold 10 s'),
      key(hooklying(), 1.2, 0.8, 'Relax fully'),
    ],
  },

  ex_stab_90_90_breathing: {
    view: { yaw: -90, elev: 8 },
    props: [{ kind: 'wall', touch: sp('footR', 0.25, 180), face: 'back' }],
    focus: [{ at: sp('abdomen', 0.4, 0), len: 12, wid: 9 }, { at: sp('chest', 0.9, 30), len: 9, wid: 6 }],
    keys: [
      key(supine(legs({ flex: 90, kn: 90, dorsi: 0 })), 1, 0.6, 'Heels on the wall, hips and knees at 90°'),
      key(supine({ breath: 1 }, legs({ flex: 90, kn: 90, dorsi: 0 })), 2.6, 0.3, 'Breathe in — belly, sides, back'),
      key(supine({ breath: 0, lumbar: { flex: 6 } }, legs({ flex: 92, kn: 90, dorsi: 0 })), 3, 2.2, 'Breathe out fully · ribs drop · pause 2–3 s'),
    ],
  },

  ex_stab_short_foot: {
    view: { yaw: 90, elev: 12, crop: ['footR', 'toesR', 'shankR'] },
    ...BENCH_SEAT,
    focus: [{ at: sp('footR', 0.45, 260), len: 7, wid: 3 }],
    keys: [
      key(sitChair(SHORT_FOOT_LEGS), 1, 0.8, 'Toes long and relaxed'),
      key(sitChair(SHORT_FOOT_LEGS, { legR: { arch: 1 } }), 1.2, 3, 'Draw the ball of the foot to the heel · hold'),
      key(sitChair(SHORT_FOOT_LEGS), 1, 0.8, 'Relax'),
    ],
  },

  ex_stab_finger_spreads: {
    view: { yaw: 0, elev: 6, crop: ['handR'] },
    props: [{ kind: 'loop', hand: 'R' }],
    focus: [{ at: sp('handR', 0.45, 180), len: 5, wid: 6 }],
    keys: [
      key(stand({ armR: { flex: 40, el: 105, pron: 0 } }), 1, 0.5, 'Band round the fingers and thumb'),
      key(stand({ armR: { flex: 40, el: 105, pron: 0, spread: 1 } }), 1, 1.6, 'Spread wide · hold 2 s'),
      key(stand({ armR: { flex: 40, el: 105, pron: 0, spread: 0 } }), 1.6, 0.3, 'Close slowly'),
    ],
  },

  ex_stab_heel_raise_inversion: {
    view: { yaw: -90, elev: 6 },
    support: ['toesR'],
    supportY: 8,
    pin: ['toesR'],
    props: [
      { kind: 'box', top: { below: ['toesR'] }, size: [24, 16] },
      { kind: 'wall', touch: { joint: 'palmL' }, face: 'front', gap: 2 },
    ],
    focus: [{ at: sp('shankR', 0.35, 225), len: 12, wid: 6 }],
    keys: [
      key(stand({ armL: { flex: 75, el: 10, pron: 90, ext: 30 }, legL: { flex: 20, kn: 60 }, legR: { dorsi: 14 } }), 1.2, 0.4, 'Ball of the foot on the block'),
      key(stand({ armL: { flex: 75, el: 10, pron: 90, ext: 30 }, legL: { flex: 20, kn: 60 }, legR: { dorsi: -38, inv: 12 } }), 1.4, 1.6, 'Rise over the big toe · pause 2 s'),
      key(stand({ armL: { flex: 75, el: 10, pron: 90, ext: 30 }, legL: { flex: 20, kn: 60 }, legR: { dorsi: 16 } }), 3, 0.4, 'Lower for 3 s below the block'),
    ],
  },
};
