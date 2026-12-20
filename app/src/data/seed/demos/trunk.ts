/** Demos — trunk and hip flexors. Working side = right. */
import { arms, halfKneel, hooklying, key, legs, reach, sideLyingL, sp, supine } from '../../../demo/poses';
import type { DemoSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { ball } from './common';

export const trunkDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_ql_ball: {
    view: { yaw: -40, elev: 48 },
    balance: { a: ['ball'], b: ['chest'], axis: 'twist', range: 25, once: true },
    props: [ball(sp('abdomen', 0.62, 138))],
    focus: [{ at: sp('abdomen', 0.55, 130), len: 9, wid: 6 }],
    keys: [
      key(hooklying(), 1.2, 1.8, 'Ball below the ribs, off the spine · hold'),
      key(hooklying({ legR: { rot: -28, abd: -12 }, legL: { rot: 30, abd: 18 } }), 2, 0.5, 'Let the knees drop away from the ball'),
      key(hooklying(), 1.8, 0.4, 'and return'),
    ],
  },

  ex_rel_lumbar_erector_ball: {
    view: { yaw: -75, elev: 22 },
    balance: { a: ['ball'], b: ['chest'], axis: 'twist', range: 25, once: true },
    props: [ball(sp('abdomen', 0.75, 162))],
    focus: [{ at: sp('abdomen', 0.72, 160), len: 9, wid: 5 }],
    keys: [
      key(hooklying(), 1.2, 1.8, 'Ball on the muscle beside the spine · hold'),
      key(hooklying({ pitch: -97, lumbar: { flex: 7 } }), 1.4, 0.4, 'Flatten the low back…'),
      key(hooklying({ pitch: -84, lumbar: { flex: -6 } }), 1.6, 0.4, '…then arch gently'),
    ],
  },

  ex_mob_couch_stretch_active: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL', 'shankL', 'footR'],
    pin: ['kneeL'],
    props: [{ kind: 'wall', touch: sp('shankL', 0.6, 0), face: 'back' }],
    focus: [{ at: sp('thighL', 0.15, 0), len: 12, wid: 6 }, { at: sp('pelvis', 0.55, 75), len: 7, wid: 5 }],
    keys: [
      key(halfKneel({ legL: { flex: -30, kn: 150, dorsi: -35 }, legR: { flex: 100, kn: 105, dorsi: 5 }, reachR: reach('thighR', 0.88, 0, { tool: 'palm' }), reachL: reach('thighR', 0.82, 330, { tool: 'palm' }) }), 1.2, 0.8, 'Back shin up the wall, front foot flat'),
      key(halfKneel({ pitch: -9, lumbar: { flex: 9 }, legL: { flex: -36, kn: 150, dorsi: -35 }, legR: { flex: 100, kn: 105, dorsi: 5 }, reachR: reach('thighR', 0.88, 0, { tool: 'palm' }), reachL: reach('thighR', 0.82, 330, { tool: 'palm' }) }), 1.6, 2, 'Tuck the tailbone · squeeze the back glute'),
      key(halfKneel({ pitch: -9, lumbar: { flex: 9 }, legL: { flex: -38, kn: 146, dorsi: -35 }, legR: { flex: 100, kn: 105, dorsi: 5 }, reachR: reach('thighR', 0.88, 0, { tool: 'palm' }), reachL: reach('thighR', 0.82, 330, { tool: 'palm' }) }), 0.8, 1.6, 'Press the shin into the wall 5 s'),
      key(halfKneel({ pitch: -9, lumbar: { flex: 9 }, legL: { flex: -32, kn: 140, dorsi: -35 }, legR: { flex: 100, kn: 105, dorsi: 5 }, reachR: reach('thighR', 0.88, 0, { tool: 'palm' }), reachL: reach('thighR', 0.82, 330, { tool: 'palm' }) }), 1, 1.6, 'Try to lift the back knee'),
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
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 } }, legs({ flex: 0, kn: 0, dorsi: 0 })), 1.2, 1.6, 'Hips up — straight line head to feet'),
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 }, legR: { flex: 0, kn: 0, abd: 32 }, legL: { flex: 0, kn: 0 } }), 1.4, 2, 'Lift the top leg · hold 5 s'),
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 } }, legs({ flex: 0, kn: 0, dorsi: 0 })), 1.4, 0.6, 'Lower — keep the hips up'),
    ],
  },
};
