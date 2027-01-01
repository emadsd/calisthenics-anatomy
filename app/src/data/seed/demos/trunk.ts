/** Demos — trunk and hip flexors. Working side = right. */
import { arms, halfKneel, hooklying, key, legs, pose, reach, sideLyingL, sp, supine } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { ball } from './common';

/** On the back, a ball under the low back on the right. */
const LOW_BACK_ON_BALL = hooklying({ twist: -2, lumbar: { flex: 10.5, rot: -17 }, thorax: { flex: -8, rot: 17 }, neck: { flex: -8, rot: 2 } });
/** Half kneeling, back shin up a wall, both hands on the front thigh. */
const couch = (...o: Pose[]) =>
  halfKneel(
    { legL: { flex: -31, kn: 146, dorsi: -72 }, legR: { flex: 106, kn: 112, dorsi: 6 } },
    { reachR: reach('thighR', 0.88, 0, { tool: 'palm' }), reachL: reach('thighR', 0.8, 330, { tool: 'palm' }) },
    ...o,
  );
/** On the left forearm, the right hand on the hip. */
export const sidePlank = (...o: Pose[]) =>
  sideLyingL(
    { lumbar: { side: 0 }, neck: { side: 0 }, armL: { flex: 0, abd: 88, el: 90, rot: 0, pron: 90 }, reachR: reach('pelvis', 0.3, 88, { tool: 'palm', elbow: 'out' }) },
    legs({ flex: 0, kn: 0, abd: 0, rot: 0, dorsi: 0 }),
    ...o,
  );

export const trunkDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_ql_ball: {
    view: { yaw: -40, elev: 48 },
    rest: ['feet'],
    props: [ball(sp('abdomen', 0.62, 138))],
    focus: [{ at: sp('abdomen', 0.55, 130), len: 9, wid: 6 }],
    keys: [
      key(LOW_BACK_ON_BALL, 1.2, 1.8, 'Ball below the ribs, off the spine · hold'),
      key(pose(LOW_BACK_ON_BALL, { legR: { rot: -26, abd: -10 }, legL: { rot: 28, abd: 18 } }), 2, 0.5, 'Let the knees drop away from the ball'),
      key(LOW_BACK_ON_BALL, 1.8, 0.4, 'and return'),
    ],
  },

  ex_rel_lumbar_erector_ball: {
    view: { yaw: -75, elev: 22 },
    rest: ['feet'],
    props: [ball(sp('abdomen', 0.75, 162))],
    focus: [{ at: sp('abdomen', 0.72, 160), len: 9, wid: 5 }],
    keys: [
      key(LOW_BACK_ON_BALL, 1.2, 1.8, 'Ball on the muscle beside the spine · hold'),
      key(pose(LOW_BACK_ON_BALL, { pitch: -95, lumbar: { flex: 14 } }), 1.4, 0.4, 'Flatten the low back…'),
      key(pose(LOW_BACK_ON_BALL, { pitch: -85, lumbar: { flex: 5 } }), 1.6, 0.4, '…then arch gently'),
    ],
  },

  ex_mob_couch_stretch_active: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL'],
    rest: ['footR'],
    pin: ['kneeL'],
    lock: ['legR'],
    props: [{ kind: 'wall', touch: { against: ['shankL', 'footL', 'toesL', 'kneeL'] }, face: 'back' }],
    free: ['legL'],
    focus: [{ at: sp('thighL', 0.15, 0), len: 12, wid: 6 }, { at: sp('pelvis', 0.55, 75), len: 7, wid: 5 }],
    keys: [
      key(couch({}), 1.2, 0.8, 'Back shin up the wall, front foot flat'),
      key(couch({ pitch: -9, lumbar: { flex: 9 }, legL: { flex: -38, kn: 147.5 }, legR: { flex: 97, kn: 104, dorsi: -1.5 } }), 1.6, 2, 'Tuck the tailbone · squeeze the back glute'),
      key(couch({ pitch: -10, lumbar: { flex: 10 }, legL: { flex: -39, kn: 147.5 }, legR: { flex: 97, kn: 104, dorsi: -1.5 } }), 0.8, 1.6, 'Press the shin into the wall 5 s'),
      key(couch({ pitch: -9, lumbar: { flex: 9 }, legL: { flex: -37, kn: 146 }, legR: { flex: 97, kn: 104, dorsi: -1.5 } }), 1, 1.6, 'Try to lift the back knee'),
    ],
  },

  ex_stab_hollow_body_hold: {
    view: { yaw: -90, elev: 8 },
    focus: [{ at: sp('abdomen', 0.4, 0), len: 14, wid: 9 }],
    keys: [
      key(supine({ lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 95, kn: 95, dorsi: -10 }), arms({ flex: 25, el: 5, pron: 90 })), 1.4, 0.8, 'Low back down · tuck hollow'),
      key(supine({ lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 32, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 1.8, 2.5, 'Extend legs and arms · hold, breathing'),
      key(supine({ lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 }, breath: 0.8 }, legs({ flex: 32, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 1.5, 0.5, 'Low back stays down'),
    ],
  },

  ex_stab_dead_bug: {
    view: { yaw: -64, elev: 26 },
    focus: [{ at: sp('abdomen', 0.4, 0), len: 14, wid: 9 }],
    keys: [
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 90, el: 0, pron: 90 }), legs({ flex: 90, kn: 90, dorsi: 0 })), 1.2, 0.5, 'Arms up, hips and knees at 90°'),
      key(supine({ lumbar: { flex: 7 }, armR: { flex: 172 }, legL: { flex: 18, kn: 5 } }, arms({ el: 0, pron: 90 }), { armL: { flex: 90 }, legR: { flex: 90, kn: 90, dorsi: 0 } }), 2, 0.6, 'Reach one arm back, the opposite leg long'),
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 90, el: 0, pron: 90 }), legs({ flex: 90, kn: 90, dorsi: 0 })), 1.6, 0.3, 'Return — low back stays down'),
      key(supine({ lumbar: { flex: 7 }, armL: { flex: 172 }, legR: { flex: 18, kn: 5 } }, arms({ el: 0, pron: 90 }), { armR: { flex: 90 }, legL: { flex: 90, kn: 90, dorsi: 0 } }), 2, 0.6, 'Switch sides'),
      key(supine({ lumbar: { flex: 7 } }, arms({ flex: 90, el: 0, pron: 90 }), legs({ flex: 90, kn: 90, dorsi: 0 })), 1.6, 0.3, 'Return'),
    ],
  },

  ex_stab_side_plank: {
    view: { yaw: 0, elev: 10 },
    balance: { a: ['forearmL'], b: ['footL'], axis: 'roll', range: 40 },
    support: ['forearmL', 'footL'],
    pin: ['forearmL'],
    focus: [{ at: sp('abdomen', 0.5, 270), len: 12, wid: 8 }, { at: sp('pelvis', 0.45, 270), len: 8, wid: 6 }],
    keys: [
      key(sidePlank({}), 1.2, 1.6, 'Hips up — straight line head to feet'),
      key(sidePlank({ legR: { abd: 32 } }), 1.4, 2, 'Lift the top leg · hold 5 s'),
      key(sidePlank({}), 1.4, 0.6, 'Lower — keep the hips up'),
    ],
  },
};
