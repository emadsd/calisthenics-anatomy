/** Demos — neck, upper back and arm. Working side = right. */
import { arms, hang, hooklying, key, kneel, prone, reach, sideLyingR, sitChair, sp, stand } from '../../../demo/poses';
import type { DemoSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, UPPER, WALL_BEHIND_BALL, ball, benchUnder, seatedTable, tableUnder, wallLean } from './common';

const PRESS_L = (part: Parameters<typeof reach>[0], s: number, deg: number, tool: 'fingers' | 'thumb' | 'palm' = 'fingers') =>
  reach(part, s, deg, { tool, elbow: 'down' });

export const upperDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_upper_trap_pinch: {
    view: { yaw: -22, elev: 14, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('chest', 0.07, 112), len: 8, wid: 5 }],
    keys: [
      key(sitChair({ reachL: PRESS_L('chest', 0.07, 112) }), 1.2, 1.8, 'Pinch the ridge · hold 30–60 s'),
      key(sitChair({ reachL: PRESS_L('chest', 0.07, 112), neck: { side: -24 } }), 1.6, 0.6, 'Tip the ear away'),
      key(sitChair({ reachL: PRESS_L('chest', 0.07, 112) }), 1.4, 0.4, 'Back to centre'),
    ],
  },

  ex_rel_levator_wall_ball: {
    view: { yaw: -102, elev: 16, crop: [...UPPER] },
    pin: sp('chest', 0.09, 170),
    props: [ball(sp('chest', 0.09, 170)), WALL_BEHIND_BALL],
    focus: [{ at: sp('neck', 0.85, 150), len: 7, wid: 4 }],
    keys: [
      key(wallLean(), 1.2, 1.8, 'Ball at the top inner corner of the blade · hold'),
      key(wallLean({ neck: { rot: -38 } }), 1.6, 0.5, 'Turn the head away — chin level'),
      key(wallLean(), 1.4, 0.4, 'and back'),
    ],
  },

  ex_rel_suboccipital_balls: {
    view: { yaw: -90, elev: 10, crop: ['head', 'neck', 'chest', 'upperArmR'] },
    props: [{ kind: 'ball', id: 'balls', at: sp('head', 0.6, 180), r: 3.2, pair: 2.8 }],
    focus: [{ at: sp('head', 0.62, 165), len: 5, wid: 4 }],
    keys: [
      key(hooklying({ neck: { flex: -6 } }), 1.2, 2, 'Let the head sink onto the balls'),
      key(hooklying({ neck: { flex: -6 }, nod: 9 }), 1, 0.2, 'Tiny “yes” nods…'),
      key(hooklying({ neck: { flex: -6 }, nod: -4 }), 1, 0.2, '…2–3 cm'),
      key(hooklying({ neck: { flex: -6, rot: 12 } }), 1.1, 0.2, 'Tiny “no” turns'),
      key(hooklying({ neck: { flex: -6, rot: -12 } }), 1.4, 0.2, 'Tiny “no” turns'),
    ],
  },

  ex_rel_scapular_wall_ball: {
    view: { yaw: -105, elev: 16, crop: [...UPPER] },
    pin: sp('chest', 0.36, 166),
    props: [ball(sp('chest', 0.36, 166)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.36, 160), len: 10, wid: 5 }],
    keys: [
      key(wallLean({ armR: { plane: 125, abd: 88, el: 10, pron: 80 } }), 1.4, 1.6, 'Arm across the chest · hold the spot'),
      key(wallLean({ armR: { flex: 168, el: 5, pron: 80 } }), 2, 0.4, 'Reach overhead…'),
      key(wallLean({ armR: { plane: 125, abd: 88, el: 10, pron: 80 } }), 2, 0.4, '…and back across'),
    ],
  },

  ex_rel_teres_wall_ball: {
    view: { yaw: 165, elev: 12, crop: [...UPPER] },
    pin: sp('chest', 0.38, 128),
    props: [ball(sp('chest', 0.38, 128)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.36, 132), len: 9, wid: 5 }],
    keys: [
      key(stand({ roll: 6, yaw: -12 }), 1.2, 1.6, 'Ball at the back of the armpit · lean in'),
      key(stand({ roll: 6, yaw: -12, armR: { abd: 168, el: 8, pron: 30 } }), 1.8, 0.4, 'Raise the arm overhead…'),
      key(stand({ roll: 6, yaw: -12 }), 1.8, 0.4, '…and down'),
    ],
  },

  ex_rel_subscapularis_armpit: {
    view: { yaw: -60, elev: 42, crop: [...UPPER] },
    focus: [{ at: sp('chest', 0.3, 112), len: 8, wid: 5 }],
    keys: [
      key(hooklying({ armR: { abd: 45, el: 90, rot: 0, pron: 90 }, reachL: reach('chest', 0.3, 108, { tool: 'fingers', elbow: 'front' }) }), 1.2, 1.6, 'Fingertips into the back wall of the armpit · hold'),
      key(hooklying({ armR: { abd: 45, el: 90, rot: 45, pron: 90 }, reachL: reach('chest', 0.3, 108, { tool: 'fingers', elbow: 'front' }) }), 1.4, 0.3, 'Rotate the forearm back…'),
      key(hooklying({ armR: { abd: 45, el: 90, rot: -45, pron: 90 }, reachL: reach('chest', 0.3, 108, { tool: 'fingers', elbow: 'front' }) }), 1.8, 0.3, '…and forward'),
    ],
  },

  ex_rel_pec_major_ball: {
    view: { yaw: -90, elev: 6, crop: [...UPPER] },
    pin: sp('chest', 0.14, 38),
    props: [ball(sp('chest', 0.14, 38)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.18, 32), len: 9, wid: 6 }],
    keys: [
      key(stand({ pitch: 7, armR: { plane: 20, abd: 70, el: 70, rot: 50, pron: 40 } }), 1.2, 1.6, 'Ball below the collarbone · lean in'),
      key(stand({ pitch: 7, armR: { plane: 20, abd: 135, el: 40, rot: 50, pron: 40 } }), 1.8, 0.4, 'Slide the hand up the wall…'),
      key(stand({ pitch: 7, armR: { plane: 20, abd: 70, el: 70, rot: 50, pron: 40 } }), 1.8, 0.4, '…and back down — ribs down'),
    ],
  },

  ex_rel_triceps_roller: {
    view: { yaw: 0, elev: 18 },
    balance: { a: ['roller'], b: ['pelvis', 'glutes'], axis: 'roll', range: 35 },
    pin: { anchor: 'roll' },
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: { anchor: 'roll' }, len: 10, wid: 6 }],
    keys: [
      key(sideLyingR({ at: { roll: sp('upperArmR', 0.25, 180) }, armR: { abd: 168, rot: 90, el: 10 }, armL: { flex: 30, el: 30 } }), 1.4, 0.3, 'Roll from the armpit…'),
      key(sideLyingR({ at: { roll: sp('upperArmR', 0.78, 180) }, armR: { abd: 168, rot: 90, el: 10 }, armL: { flex: 30, el: 30 } }), 2.2, 0.3, '…to just above the elbow'),
      key(sideLyingR({ at: { roll: sp('upperArmR', 0.55, 180) }, armR: { abd: 168, rot: 90, el: 100 }, armL: { flex: 30, el: 30 } }), 1.6, 0.3, 'Pin a spot · bend the elbow'),
      key(sideLyingR({ at: { roll: sp('upperArmR', 0.55, 180) }, armR: { abd: 168, rot: 90, el: 10 }, armL: { flex: 30, el: 30 } }), 1.6, 0.3, 'and straighten'),
    ],
  },

  ex_rel_forearm_extensors: {
    view: { yaw: -48, elev: 30, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [ball(sp('forearmR', 0.25, 180)), tableUnder(['ball']), benchUnder()],
    focus: [{ at: sp('forearmR', 0.25, 175), len: 8, wid: 4 }],
    keys: [
      key(seatedTable(0, { reachL: reach('forearmR', 0.3, 0, { tool: 'palm', elbow: 'out' }) }), 1.2, 1.6, 'Back of the forearm on the ball · press down'),
      key(seatedTable(0, { reachL: reach('forearmR', 0.3, 0, { tool: 'palm', elbow: 'out' }), armR: { grip: 1 } }), 1, 0.4, 'Make a fist…'),
      key(seatedTable(0, { reachL: reach('forearmR', 0.3, 0, { tool: 'palm', elbow: 'out' }), armR: { grip: 0, ext: -35 } }), 1.2, 0.4, '…open and bend the wrist…'),
      key(seatedTable(0, { reachL: reach('forearmR', 0.3, 0, { tool: 'palm', elbow: 'out' }), armR: { ext: 35 } }), 1.2, 0.4, '…and back'),
    ],
  },

  ex_rel_forearm_flexors: {
    view: { yaw: -48, elev: 30, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [ball(sp('forearmR', 0.25, 0)), tableUnder(['ball']), benchUnder()],
    focus: [{ at: sp('forearmR', 0.25, 5), len: 8, wid: 4 }],
    keys: [
      key(seatedTable(170, { reachL: reach('forearmR', 0.3, 180, { tool: 'palm', elbow: 'out' }) }), 1.2, 1.6, 'Palm down on the ball · press · hold 30 s'),
      key(seatedTable(170, { reachL: reach('forearmR', 0.3, 180, { tool: 'palm', elbow: 'out' }), armR: { ext: 35 } }), 1.2, 0.3, 'Lift the hand…'),
      key(seatedTable(170, { reachL: reach('forearmR', 0.3, 180, { tool: 'palm', elbow: 'out' }), armR: { ext: -35, spread: 1 } }), 1.2, 0.3, '…lower it, spread the fingers'),
    ],
  },

  ex_rel_brachialis_pin: {
    view: { yaw: -40, elev: 20, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('upperArmR', 0.72, 65), len: 8, wid: 4 }],
    keys: [
      key(sitChair({ armR: { abd: 14, flex: 10, el: 88, pron: 0 }, reachL: reach('upperArmR', 0.72, 65, { tool: 'thumb', elbow: 'down' }) }), 1.2, 1.6, 'Thumb under the biceps, outer side · hold'),
      key(sitChair({ armR: { abd: 14, flex: 10, el: 15, pron: 0 }, reachL: reach('upperArmR', 0.72, 65, { tool: 'thumb', elbow: 'down' }) }), 1.8, 0.3, 'Straighten the elbow slowly…'),
      key(sitChair({ armR: { abd: 14, flex: 10, el: 88, pron: 0 }, reachL: reach('upperArmR', 0.72, 65, { tool: 'thumb', elbow: 'down' }) }), 1.6, 0.3, '…and bend'),
    ],
  },

  ex_mob_shoulder_extension_liftoff: {
    view: { yaw: -90, elev: 10 },
    focus: [{ at: sp('upperArmR', 0.15, 10), len: 8, wid: 5 }, { at: sp('chest', 0.25, 40), len: 8, wid: 6 }],
    keys: [
      key(prone({ neck: { flex: 6 } }, arms({ abd: 8, el: 0, pron: 0, rot: -20 })), 1, 0.4, 'Arms by the sides, palms up'),
      key(prone({ neck: { flex: 6 } }, arms({ abd: 8, el: 0, pron: 0, rot: -20, pro: -2, elev: -1.5 })), 0.8, 0.2, 'Blades gently back and down'),
      key(prone({ neck: { flex: 6 } }, arms({ flex: -32, abd: 8, el: 0, pron: 0, rot: -20, pro: -2, elev: -1.5 })), 1.3, 2.4, 'Lift the straight arms · hold 3–5 s'),
      key(prone({ neck: { flex: 6 } }, arms({ abd: 8, el: 0, pron: 0, rot: -20 })), 1.4, 0.4, 'Lower slowly'),
    ],
  },

  ex_stab_scap_pullup: {
    view: { yaw: -68, elev: 6 },
    ground: 'none',
    hang: { joint: 'palms', y: 218 },
    pin: { joint: 'palms' },
    props: [{ kind: 'bar', at: { joint: 'palms' } }],
    focus: [{ at: sp('chest', 0.42, 160), len: 12, wid: 8 }],
    keys: [
      key(hang(arms({ elev: 5 })), 1, 0.6, 'Relaxed dead hang'),
      key(hang(arms({ elev: -4, pro: -2 }), { thorax: { flex: -6 } }), 1.2, 1.8, 'Blades down · body rises 3–5 cm · hold 2 s'),
      key(hang(arms({ elev: 5 })), 1.6, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_straight_arm_pulldown: {
    view: { yaw: -90, elev: 6 },
    props: [{ kind: 'band', from: { joint: 'palms' }, to: { rel: [0, 118, 95] } }],
    focus: [{ at: sp('chest', 0.5, 125), len: 12, wid: 7 }],
    keys: [
      key(kneel(arms({ flex: 150, abd: 8, el: 0, pron: 90, grip: 0.8 })), 1, 0.3, 'Kneel tall, ribs down'),
      key(kneel(arms({ flex: 150, abd: 8, el: 0, pron: 90, grip: 0.8, elev: -3 })), 0.6, 0.2, 'Blades down first'),
      key(kneel(arms({ flex: 4, abd: 8, el: 0, pron: 90, grip: 0.8, elev: -3 })), 1.4, 1, 'Sweep to the hips · squeeze 1 s'),
      key(kneel(arms({ flex: 150, abd: 8, el: 0, pron: 90, grip: 0.8 })), 2, 0.3, 'Return slowly'),
    ],
  },

  ex_stab_false_grip_hang: {
    view: { yaw: -68, elev: 6 },
    ground: 'none',
    hang: { joint: 'palms', y: 218 },
    pin: { joint: 'palms' },
    props: [{ kind: 'bar', at: { joint: 'palms' } }],
    focus: [{ at: sp('forearmR', 0.3, 0), len: 9, wid: 4 }],
    keys: [
      key(hang(arms({ el: 12, ext: -55, grip: 0.7, elev: 2 })), 1, 0.8, 'Heel of the palm over the bar, wrist bent'),
      key(hang(arms({ el: 16, ext: -58, grip: 0.7, elev: -2 })), 1, 2.5, 'Hold · shoulders active'),
    ],
  },
};
