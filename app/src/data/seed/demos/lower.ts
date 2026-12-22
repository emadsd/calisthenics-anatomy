/** Demos — hip, thigh, leg and foot. Working side = right. */
import { arms, flatDorsi, halfKneel, hooklying, key, legs, pose, prone, quadruped, sideLyingL, sitChair, sitLong, sp, stand } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { ball, benchUnder } from './common';

/** On the forearms, face down. */
const proneElbows = (...o: Pose[]) => prone(arms({ flex: 90, abd: 10, el: 90, pron: 90, ext: 0 }), ...o);
/** Sitting on the floor leaning back on the hands, knees bent. */
export const sitBack = (...o: Pose[]) =>
  pose(sitLong(), arms({ flex: -32, abd: 14, el: 0, ext: 85, pron: 90 }), legs({ flex: 75, kn: 95, dorsi: 0 }), ...o);

/** Hands behind, hips lifted, one calf on the roller with the other leg crossed on top. */
const calfRoll = (...o: Pose[]) =>
  pose(sitLong(), arms({ flex: -12, abd: 12, el: 0, ext: 85, pron: 90 }), { legR: { flex: 70, kn: 0, dorsi: -10 }, legL: { flex: 72, abd: -8, kn: 6, dorsi: -20 } }, ...o);

/** 90/90 sitting: front hip flexed and externally rotated, back hip abducted and internally rotated. */
export const FRONT_90 = { flex: 78, abd: 22, rot: 87, kn: 92, dorsi: -40, inv: 30 };
export const BACK_90 = { flex: 52, abd: 76, rot: -48, kn: 92, dorsi: -50, inv: -30 };

const ROCK_LEG = { flex: 8, abd: 78, kn: 0, rot: -80, dorsi: 0 };

export const lowerDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_glute_ball: {
    view: { yaw: -62, elev: 20 },
    balance: { a: ['hands'], b: ['ball'], range: 30 },
    support: ['ball', 'hands', 'footL'],
    props: [ball(sp('glutes', 0.62, 180))],
    focus: [{ at: sp('glutes', 0.5, 160), len: 10, wid: 7 }],
    keys: [
      key(sitBack({ legR: { flex: 80, abd: 35, rot: 58, kn: 100 }, legL: { flex: 62, kn: 95, dorsi: 5 } }), 1.2, 1.6, 'Ankle over the knee · lean onto the ball'),
      key(sitBack({ legR: { flex: 80, abd: 25, rot: 30, kn: 100 }, legL: { flex: 62, kn: 95, dorsi: 5 } }), 1.6, 0.4, 'Let the crossed knee drop in…'),
      key(sitBack({ legR: { flex: 80, abd: 40, rot: 72, kn: 100 }, legL: { flex: 62, kn: 95, dorsi: 5 } }), 1.6, 0.4, '…and out'),
    ],
  },

  ex_rel_tfl_ball: {
    view: { yaw: -90, elev: 16 },
    balance: { a: ['forearms'], b: ['ball'], range: 30 },
    support: ['forearms', 'ball', 'feet'],
    props: [ball(sp('pelvis', 0.62, 48))],
    focus: [{ at: sp('pelvis', 0.6, 55), len: 8, wid: 5 }],
    keys: [
      key(proneElbows({ twist: 18 }), 1.2, 1.6, 'Ball below and outside the hip point · hold'),
      key(proneElbows({ twist: 18, legR: { kn: 95, dorsi: -40 } }), 1.4, 0.3, 'Bend the knee…'),
      key(proneElbows({ twist: 18 }), 1.4, 0.3, '…and straighten'),
    ],
  },

  ex_rel_quads_roller: {
    view: { yaw: -90, elev: 10 },
    balance: { a: ['forearms'], b: ['roller'] },
    pin: { anchor: 'roll' },
    support: ['forearms', 'roller', 'feet'],
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: { anchor: 'roll' }, len: 12, wid: 8 }],
    keys: [
      key(proneElbows({ at: { roll: sp('thighR', 0.2, 0) } }), 1.4, 0.3, 'Roll from below the hip…'),
      key(proneElbows({ at: { roll: sp('thighR', 0.82, 0) } }), 2.6, 0.3, '…to above the kneecap'),
      key(proneElbows({ at: { roll: sp('thighR', 0.55, 0) }, legR: { kn: 95, dorsi: -40 } }), 1.6, 0.4, 'Pin a spot · bend the knee'),
      key(proneElbows({ at: { roll: sp('thighR', 0.55, 0) } }), 1.4, 0.3, 'and straighten'),
    ],
  },

  ex_rel_adductor_roller: {
    view: { yaw: -40, elev: 45 },
    balance: [
      { a: ['forearms'], b: ['pelvis'], once: true },
      { a: ['roller'], b: ['thighL'], axis: 'twist', range: 30 },
    ],
    pin: { anchor: 'roll' },
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: { anchor: 'roll' }, len: 12, wid: 7 }],
    keys: [
      key(proneElbows({ at: { roll: sp('thighR', 0.8, 270) }, legR: { flex: 8, abd: 62, kn: 95, rot: 80 } }), 1.4, 0.3, 'Inner thigh on the roller, above the knee'),
      key(proneElbows({ at: { roll: sp('thighR', 0.32, 270) }, legR: { flex: 8, abd: 62, kn: 95, rot: 80 } }), 2.4, 0.3, 'Roll toward the groin'),
      key(proneElbows({ at: { roll: sp('thighR', 0.55, 270) }, legR: { flex: 8, abd: 62, kn: 30, rot: 80 } }), 1.6, 0.4, 'Pin a spot · straighten the knee'),
      key(proneElbows({ at: { roll: sp('thighR', 0.55, 270) }, legR: { flex: 8, abd: 62, kn: 95, rot: 80 } }), 1.6, 0.3, 'and bend'),
    ],
  },

  ex_rel_hamstring_ball: {
    view: { yaw: -90, elev: 8 },
    support: ['ball', 'glutes'],
    supportY: 54,
    balance: { a: ['ball'], b: ['glutes'], axis: 'roll', range: 20 },
    props: [ball(sp('thighR', 0.5, 180)), benchUnder(['ball'])],
    focus: [{ at: sp('thighR', 0.45, 180), len: 10, wid: 6 }],
    keys: [
      key(sitChair({ pitch: 10, legR: { kn: 90, dorsi: -10 }, legL: { kn: 80, dorsi: -10 } }), 1.2, 1.6, 'Ball mid-thigh · lean forward'),
      key(sitChair({ pitch: 10, legR: { kn: 15, dorsi: 0 }, legL: { kn: 80, dorsi: -10 } }), 1.8, 0.3, 'Straighten the knee slowly…'),
      key(sitChair({ pitch: 10, legR: { kn: 90, dorsi: -10 }, legL: { kn: 80, dorsi: -10 } }), 1.8, 0.3, '…and lower'),
    ],
  },

  ex_rel_calf_roller: {
    view: { yaw: -90, elev: 10 },
    balance: { a: ['hands'], b: ['roller'], range: 30 },
    support: ['hands', 'roller'],
    pin: { anchor: 'roll' },
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: { anchor: 'roll' }, len: 10, wid: 6 }],
    keys: [
      key(calfRoll({ at: { roll: sp('shankR', 0.22, 180) } }), 1.4, 0.3, 'Hips up · roll from below the knee…'),
      key(calfRoll({ at: { roll: sp('shankR', 0.72, 180) } }), 2.4, 0.3, '…to the start of the Achilles'),
      key(calfRoll({ at: { roll: sp('shankR', 0.45, 180) }, legR: { dorsi: 15 } }), 1.2, 0.2, 'Pin a spot · pump the ankle…'),
      key(calfRoll({ at: { roll: sp('shankR', 0.45, 180) }, legR: { dorsi: -35 } }), 1.2, 0.2, '…up and down'),
    ],
  },

  ex_rel_lateral_shin_ball: {
    view: { yaw: -60, elev: 26 },
    balance: [
      { a: ['hands'], b: ['kneeL'], once: true },
      { a: ['ball'], b: ['shankL'], axis: 'twist', range: 20 },
    ],
    props: [ball(sp('shankR', 0.28, 45))],
    focus: [{ at: sp('shankR', 0.25, 40), len: 9, wid: 4 }],
    keys: [
      key(quadruped(), 1.2, 1.6, 'Ball just outside the shin bone · lean in'),
      key(quadruped({ legR: { inv: 18, dorsi: -25 } }), 1.2, 0.2, 'Circle the ankle…'),
      key(quadruped({ legR: { inv: -10, dorsi: -50 } }), 1.2, 0.2, '…slowly'),
    ],
  },

  ex_mob_90_90_switch: {
    view: { yaw: -15, elev: 50 },
    focus: [{ at: sp('pelvis', 0.5, 90), len: 10, wid: 7 }],
    keys: [
      key(sitBack({ legR: FRONT_90, legL: BACK_90 }), 1.2, 0.8, 'Front shin across, back shin out to the side'),
      key(sitBack({ legR: FRONT_90, legL: { ...BACK_90, abd: 64, rot: -64 } }), 0.8, 1.6, 'Lift the back knee · hold 3 s'),
      key(sitBack(legs({ flex: 88, abd: 18, rot: 0, kn: 112, dorsi: 24 })), 1.4, 0.2, 'Lift both knees…'),
      key(sitBack({ legL: FRONT_90, legR: BACK_90 }), 1.4, 0.8, '…and rotate to the other side'),
      key(sitBack({ legL: FRONT_90, legR: { ...BACK_90, abd: 64, rot: -64 } }), 0.8, 1.6, 'Lift the back knee · hold 3 s'),
      key(sitBack(legs({ flex: 88, abd: 18, rot: 0, kn: 112, dorsi: 24 })), 1.4, 0.2, 'Switch back'),
    ],
  },

  ex_mob_adductor_rockback: {
    view: { yaw: -50, elev: 40 },
    balance: { a: ['hands'], b: ['kneeL'] },
    support: ['kneeL', 'shankL', 'footL', 'toesL', 'footR'],
    pin: ['kneeL'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('thighR', 0.3, 270), len: 13, wid: 6 }],
    keys: [
      key(quadruped({ legR: ROCK_LEG }, arms({ el: 8 })), 1.2, 0.6, 'Leg straight out to the side, back flat'),
      key(quadruped({ legR: ROCK_LEG, legL: { flex: 128, kn: 128 } }, arms({ flex: 132, el: 8 })), 1.8, 0.8, 'Rock the hips back toward the heel'),
      key(quadruped({ legR: ROCK_LEG }, arms({ el: 8 })), 1.6, 0.3, 'and forward'),
    ],
  },

  ex_mob_pancake_active: {
    view: { yaw: -42, elev: 26 },
    support: ['butt', 'thighR', 'thighL', 'shankR', 'shankL', 'footR', 'footL'],
    focus: [{ at: sp('thighR', 0.4, 270), len: 13, wid: 6 }, { at: sp('pelvis', 0.4, 20), len: 8, wid: 5, tone: 'stab' }],
    keys: [
      key(pose(sitLong(), legs({ flex: 90, abd: 46, kn: 0, rot: 10, dorsi: -10 }), arms({ flex: 20, abd: 10, el: 0, ext: 80, pron: 90 })), 1.2, 0.6, 'Wide straddle · tilt the pelvis forward'),
      key(pose(sitLong({ pitch: 32 }), legs({ flex: 122, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 75, abd: 10, el: 0, ext: 85, pron: 90 })), 1.8, 0.6, 'Walk the hands forward, long spine'),
      key(pose(sitLong({ pitch: 32 }), legs({ flex: 122, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 120, abd: 10, el: 0, pron: 90 })), 1, 2.4, 'Lift the hands · hold the fold 3–5 s'),
      key(pose(sitLong({ pitch: 36 }), legs({ flex: 126, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 84, abd: 10, el: 0, ext: 80, pron: 90 })), 1.2, 0.6, 'Hands down · sink 1–2 cm'),
    ],
  },

  ex_mob_active_pike_compression: {
    view: { yaw: -90, elev: 8 },
    support: ['butt', 'hands', 'shankR', 'shankL', 'footR', 'footL'],
    focus: [{ at: sp('thighR', 0.2, 0), len: 12, wid: 7, tone: 'stab' }, { at: sp('thighR', 0.55, 180), len: 12, wid: 6 }],
    keys: [
      key(pose(sitLong({ pitch: 6 }), arms({ flex: 34, abd: 12, el: 0, ext: 80, pron: 90 }), legs({ flex: 96, kn: 0, dorsi: -8 })), 1.2, 0.6, 'Sit tall, pelvis tilted forward'),
      key(pose(sitLong({ pitch: 6 }), arms({ flex: 34, abd: 12, el: 0, ext: 80, pron: 90 }), legs({ flex: 100, kn: 0, dorsi: -8 })), 1, 2.4, 'Lift both heels 2–5 cm · hold 3 s'),
      key(pose(sitLong({ pitch: 6 }), arms({ flex: 34, abd: 12, el: 0, ext: 80, pron: 90 }), legs({ flex: 96, kn: 0, dorsi: -8 })), 1.4, 0.4, 'Lower slowly'),
    ],
  },

  ex_mob_knee_to_wall: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL', 'shankL', 'footR'],
    pin: ['kneeL'],
    lock: ['legR'],
    props: [{ kind: 'wall', touch: sp('toesR', 1, 0), face: 'front', gap: 9 }],
    focus: [{ at: sp('shankR', 0.55, 180), len: 12, wid: 6 }],
    keys: [
      key(halfKneel({ legR: { flex: 92, kn: 92, dorsi: flatDorsi(92, 92) } }), 1.2, 0.5, 'Front foot a hand-width from the wall'),
      key(halfKneel({ pitch: 4, legR: { flex: 72, kn: 116, dorsi: flatDorsi(116, 72, 4) }, legL: { flex: -24, kn: 66 } }), 1.6, 0.8, 'Knee to the wall, heel down'),
      key(halfKneel({ legR: { flex: 92, kn: 92, dorsi: flatDorsi(92, 92) } }), 1.4, 0.3, 'and back'),
    ],
  },

  ex_stab_copenhagen_plank: {
    view: { yaw: 0, elev: 12 },
    balance: { a: ['forearmL'], b: ['kneeR'], axis: 'roll', range: 45, offset: -44 },
    support: ['forearmL'],
    lock: ['legR'],
    props: [{ kind: 'box', top: { below: ['kneeR'] }, size: [36, 40] }],
    focus: [{ at: sp('thighR', 0.35, 270), len: 13, wid: 6 }],
    keys: [
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 }, legR: { flex: 0, kn: 70, dorsi: -20 }, legL: { flex: 0, kn: 0, abd: -6 } }), 1.2, 2, 'Top knee on the bench · press down, hips up'),
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 }, legR: { flex: 0, kn: 70, dorsi: -20 }, legL: { flex: 0, kn: 0, abd: -32 } }), 1.4, 1.4, 'Harder: lift the bottom leg to the bench'),
      key(sideLyingL({ armL: { abd: 90, el: 90, pron: 90 }, armR: { abd: 5, el: 10 }, legR: { flex: 0, kn: 70, dorsi: -20 }, legL: { flex: 0, kn: 0, abd: -6 } }), 1.4, 0.6, 'Lower the bottom leg'),
    ],
  },

  ex_stab_side_lying_abduction: {
    view: { yaw: 0, elev: 16 },
    props: [{ kind: 'wall', touch: sp('glutes', 0.5, 180), face: 'back' }],
    focus: [{ at: sp('pelvis', 0.45, 90), len: 10, wid: 7 }],
    keys: [
      key(sideLyingL({ armL: { flex: 160, el: 80 }, armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, dorsi: 0 }, legL: { flex: 35, kn: 70 } }), 1.2, 0.5, 'Back and top heel against the wall'),
      key(sideLyingL({ armL: { flex: 160, el: 80 }, armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, abd: 32, dorsi: 0 }, legL: { flex: 35, kn: 70 } }), 1.4, 1.6, 'Slide the heel up the wall · hold 2 s'),
      key(sideLyingL({ armL: { flex: 160, el: 80 }, armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, dorsi: 0 }, legL: { flex: 35, kn: 70 } }), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_single_leg_bridge: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['head', 'chest'], b: ['footR'], range: 40 },
    support: ['head', 'chest', 'footR', 'butt'],
    lock: ['legR'],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }],
    keys: [
      key(hooklying({ legL: { flex: 88, kn: 30, dorsi: 0 } }), 1.2, 0.5, 'One foot planted, the other leg up'),
      key(hooklying({ legR: { flex: 8 }, legL: { flex: 42, kn: 30, dorsi: 0 }, neck: { flex: 18 } }), 1.4, 1.6, 'Drive through the heel · hips up · hold 2 s'),
      key(hooklying({ legL: { flex: 88, kn: 30, dorsi: 0 } }), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_tibialis_raise: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['feet'],
    props: [{ kind: 'wall', touch: sp('chest', 0.3, 180), face: 'back' }],
    focus: [{ at: sp('shankR', 0.3, 30), len: 12, wid: 5 }],
    keys: [
      key(stand({ pitch: -11 }, legs({ dorsi: flatDorsi(0, 0, -11) })), 1, 0.4, 'Back on the wall, heels 30–40 cm out'),
      key(stand({ pitch: -11 }, legs({ dorsi: flatDorsi(0, 0, -11) + 28 })), 0.9, 1, 'Lift the toes high · hold 1 s'),
      key(stand({ pitch: -11 }, legs({ dorsi: flatDorsi(0, 0, -11) })), 1.2, 0.3, 'Lower slowly'),
    ],
  },
};
