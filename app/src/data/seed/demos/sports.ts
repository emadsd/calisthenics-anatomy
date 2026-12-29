/** Demos — sports pack (elbow, ribs, posterior serratus, thumb, collarbone). Working side = right. */
import { hooklying, key, reach, sitChair, sp, spine, stand } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, UPPER, WALL_BEHIND_BALL, ball, benchUnder, tableUnder, wallLean } from './common';

/** Hugging yourself: each hand on the opposite upper arm. */
const HUG: Pose = {
  reachR: reach('upperArmL', 0.18, 15, { tool: 'palm', elbow: 'front' }),
  reachL: reach('upperArmR', 0.18, 345, { tool: 'palm', elbow: 'front' }),
};
/** On the back, a ball under the top inner corner of the right shoulder blade. */
const BLADE_ON_BALL: Pose = { twist: -2.5, lumbar: { flex: 14, rot: -14 }, thorax: { flex: -10, rot: 6 }, neck: { flex: -14, rot: 8 } };
/** The left thumb round behind the right elbow. */
const BEHIND_ELBOW = reach('forearmR', 0.07, 150, { tool: 'thumb', elbow: 'front' });
/** Seated, right forearm resting on the thigh thumb-side up. */
const forearmOnThigh = (...o: Pose[]) => sitChair({ armR: { flex: 18, abd: 10, el: 86, pron: 90 } }, ...o);

export const sportsDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_anconeus_pin: {
    view: { yaw: -128, elev: 20, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('forearmR', 0.07, 150), len: 5, wid: 3.5 }],
    keys: [
      key(forearmOnThigh({ reachL: BEHIND_ELBOW }), 1.2, 1.6, 'Thumb behind the outer elbow · hold'),
      key(forearmOnThigh({ armR: { el: 18 }, reachL: BEHIND_ELBOW }), 1.6, 0.3, 'Straighten the elbow slowly…'),
      key(forearmOnThigh({ reachL: BEHIND_ELBOW }), 1.6, 0.3, '…and bend'),
    ],
  },

  ex_rel_intercostal_glide: {
    view: { yaw: -32, elev: 10, crop: [...UPPER] },
    focus: [{ at: sp('chest', 0.45, 82), len: 4, wid: 10 }],
    keys: [
      key(stand({ reachR: reach('head', 0.12, 40, { tool: 'palm', elbow: 'out' }), reachL: reach('chest', 0.46, 74, { tool: 'palm', elbow: 'front', grip: 0.16 }) }), 1.4, 1, 'Fingertips in a gap between the side ribs'),
      key(stand({ reachR: reach('head', 0.12, 40, { tool: 'palm', elbow: 'out' }), reachL: reach('chest', 0.46, 48, { tool: 'palm', elbow: 'front', grip: 0.16 }) }), 2, 0.3, 'Glide along it toward the front'),
      key(stand({ breath: 1, reachR: reach('head', 0.12, 40, { tool: 'palm', elbow: 'out' }), reachL: reach('chest', 0.46, 62, { tool: 'palm', elbow: 'front', grip: 0.16 }) }), 1.8, 0.6, 'Hold a sore spot · breathe into the hand'),
      key(stand({ breath: 0, reachR: reach('head', 0.12, 40, { tool: 'palm', elbow: 'out' }), reachL: reach('chest', 0.56, 74, { tool: 'palm', elbow: 'front', grip: 0.16 }) }), 1.8, 0.4, 'One rib space down'),
    ],
  },

  ex_mob_side_bend_breathing: {
    view: { yaw: 0, elev: 5 },
    pin: ['feet'],
    focus: [{ at: sp('chest', 0.5, 95), len: 14, wid: 8 }],
    keys: [
      key(stand({ armR: { abd: 172, el: 5, pron: 20 } }), 1.2, 0.5, 'Arm overhead, hips level'),
      key(stand({ armR: { abd: 172, el: 5, pron: 20 }, armL: { abd: 33, el: 6 } }, spine({ side: -30 }), { neck: { side: -8 } }), 2, 0.4, 'Reach up and over from the ribs'),
      key(stand({ breath: 1, armR: { abd: 172, el: 5, pron: 20 }, armL: { abd: 33, el: 6 } }, spine({ side: -30 }), { neck: { side: -8 } }), 2, 0.6, 'Breathe into the long side'),
      key(stand({ breath: 0, armR: { abd: 176, el: 3, pron: 20 }, armL: { abd: 38, el: 6 } }, spine({ side: -35 }), { neck: { side: -8 } }), 1.6, 1, 'Reach 2 cm further on the exhale'),
      key(stand({ armR: { abd: 172, el: 5, pron: 20 } }), 2, 0.3, 'Return slowly'),
    ],
  },

  ex_rel_upper_blade_hug: {
    view: { yaw: -72, elev: 30 },
    rest: ['feet'],
    props: [ball(sp('chest', 0.2, 164))],
    focus: [{ at: sp('chest', 0.22, 158), len: 8, wid: 5 }],
    keys: [
      key(hooklying(BLADE_ON_BALL, HUG), 1.2, 1.6, 'Ball at the top inner blade · hug your shoulders'),
      key(hooklying(BLADE_ON_BALL, HUG, { breath: 1 }), 2.2, 0.4, 'Breathe into the upper back…'),
      key(hooklying(BLADE_ON_BALL, HUG, { breath: 0 }), 2.6, 0.6, '…let the ball sink on the exhale'),
    ],
  },

  ex_rel_lower_rib_back_ball: {
    view: { yaw: -112, elev: 14, crop: [...UPPER] },
    pin: sp('chest', 0.88, 150),
    props: [ball(sp('chest', 0.88, 150)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.85, 148), len: 8, wid: 6 }],
    keys: [
      key(wallLean(), 1.2, 1.6, 'Ball on the lowest back ribs · lean in'),
      key(wallLean(spine({ side: -16 }), { armL: { abd: 22 } }), 1.8, 0.4, 'Side-bend away from the ball…'),
      key(wallLean(), 1.8, 0.4, '…and back'),
    ],
  },

  ex_rel_thumb_extensor_pin: {
    view: { yaw: -15, elev: 38, crop: ['handR', 'forearmR', 'handL'] },
    ...BENCH_SEAT,
    props: [tableUnder(['forearmR']), benchUnder()],
    focus: [{ at: sp('forearmR', 0.52, 150), len: 7, wid: 3 }],
    keys: [
      key(sitChair({ armR: { flex: 32, abd: 6, el: 60, pron: 90 }, reachL: reach('forearmR', 0.52, 150, { tool: 'thumb', elbow: 'down' }) }), 1.2, 1.4, 'Thumb on the mid-forearm, thumb side'),
      key(sitChair({ armR: { flex: 32, abd: 6, el: 60, pron: 90, thumb: 1 }, reachL: reach('forearmR', 0.52, 150, { tool: 'thumb', elbow: 'down' }) }), 1, 0.4, 'Lift the thumb out…'),
      key(sitChair({ armR: { flex: 32, abd: 6, el: 60, pron: 90, thumb: 0 }, reachL: reach('forearmR', 0.52, 150, { tool: 'thumb', elbow: 'down' }) }), 1, 0.4, '…and lower it'),
    ],
  },

  ex_rel_subclavius_hook: {
    view: { yaw: -30, elev: 12, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('chest', 0.05, 32), len: 6, wid: 3 }],
    keys: [
      key(sitChair({ armR: { flex: 6, abd: 12, el: 30, pron: 100 }, reachL: reach('chest', 0.05, 32, { tool: 'fingers', elbow: 'down' }) }), 1.2, 1.6, 'Fingertips hooked under the collarbone'),
      key(sitChair({ armR: { flex: 6, abd: 12, el: 30, pron: 100, pro: -3, elev: -2 }, reachL: reach('chest', 0.05, 32, { tool: 'fingers', elbow: 'down' }) }), 1.4, 0.4, 'Roll the shoulder back and down'),
      key(sitChair({ armR: { flex: 6, abd: 12, el: 30, pron: 100 }, reachL: reach('chest', 0.05, 32, { tool: 'fingers', elbow: 'down' }) }), 1.4, 0.4, 'and relax'),
    ],
  },
};
