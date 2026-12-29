/** Demos — hip, thigh, leg and foot. Working side = right. */
import { PALM_DOWN, arms, flatDorsi, halfKneel, hipsUp, hooklying, key, legs, pose, prone, quadruped, sideLyingL, sitChair, sitLong, sp, stand } from '../../../demo/poses';
import type { DemoSpec, LegPose, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { ball } from './common';

/** On the forearms, face down. */
const proneElbows = (...o: Pose[]) => prone(arms({ flex: 90, abd: 10, el: 90, pron: 165, ext: 0 }), ...o);
/** On the elbows, hips and legs on the floor. */
const onElbows = (...o: Pose[]) =>
  prone({ pitch: 90, lumbar: { flex: -12 }, thorax: { flex: -28 }, neck: { flex: -14 } }, arms({ flex: 54, abd: 10, el: 90, pron: 165, ext: 0 }), legs({ flex: 6, kn: 6 }), ...o);
/** The same with a ball under the front of the right hip. */
const HIP_ON_BALL: Pose = {
  pitch: 86.5, twist: 6, lumbar: { flex: -5.5, rot: -12 }, thorax: { flex: -20, rot: 6 },
  armR: { flex: 65 }, armL: { flex: 65 }, legR: { flex: 6, kn: 9, abd: 4 }, legL: { flex: 5, kn: 9, abd: 1.5 },
};
/** Sitting on the floor leaning back on the hands, knees bent. */
export const sitBack = (...o: Pose[]) =>
  pose(sitLong(), arms({ flex: -34, abd: 16, el: 0, ext: 67, pron: 45 }), legs({ flex: 136, abd: 8, kn: 96, dorsi: -42 }), ...o);
/** Leaning back on the hands with a ball under the right buttock, left foot flat. */
export const onGluteBall = (...o: Pose[]) =>
  sitBack({ pitch: -27, roll: 2, lumbar: { flex: 10 } }, arms({ flex: -46, abd: 18, ext: 60 }), legs({ flex: 111, kn: 111, dorsi: -25 }), ...o);
/** 90/90 sitting: front hip flexed and externally rotated, back hip abducted and internally rotated. */
export const FRONT_90 = { flex: 83, abd: 13, rot: 84, kn: 92, dorsi: -29, inv: 8 };
export const BACK_90 = { flex: 50.5, abd: 73.5, rot: -52, kn: 92, dorsi: -52, inv: -30 };
/** 90/90 sitting, the hands on the floor behind; `front` = the leg folded in front. */
export const sit9090 = (front: 'R' | 'L', ...o: Pose[]) => {
  const k = front === 'R' ? 1 : -1;
  return sitBack({ pitch: -5, roll: 4 * k, lumbar: { side: -4 * k } }, arms({ flex: -15, abd: 17 }), front === 'R' ? { legR: FRONT_90, legL: BACK_90 } : { legL: FRONT_90, legR: BACK_90 }, ...o);
};
export const KNEE_LIFTED = { ...BACK_90, flex: 60, abd: 99.6, rot: -54, dorsi: -56 };
/** Between the two sides: both knees up, feet flat. */
const KNEES_UP: Pose = { roll: 0, lumbar: { side: 0 }, ...legs({ flex: 138, abd: 19, rot: 0, kn: 94, dorsi: -47, inv: -14 }), ...arms({ flex: -36, abd: 17, el: 0, ext: 66, pron: 45 }) };
/** On the way from a 90/90 (step 1) to both knees up (step 4): each foot sweeps along the floor while its knee swings
 *  over it like a windscreen wiper. */
const SWEEP: Record<1 | 2 | 3 | 4, { front: LegPose; back: LegPose }> = {
  1: { front: { flex: 95.3, abd: 22.4, rot: 72.6, kn: 97.9, dorsi: -31.4, inv: 6 }, back: { flex: 95.6, abd: 51.9, rot: -83.9, kn: 116.7, dorsi: -46.1, inv: -29.7 } },
  2: { front: { flex: 112, abd: 27, rot: 53.5, kn: 101, dorsi: -36.6, inv: 2.1 }, back: { flex: 125.4, abd: 24.6, rot: -81, kn: 131.3, dorsi: -48.4, inv: -22.3 } },
  3: { front: { flex: 127.5, abd: 25, rot: 31.3, kn: 101.6, dorsi: -41.9, inv: -4.6 }, back: { flex: 160.3, abd: 21.6, rot: -49.1, kn: 131.8, dorsi: -45.7, inv: -10.9 } },
  4: { front: { flex: 135.9, abd: 20.6, rot: 12.8, kn: 99.1, dorsi: -45.1, inv: -10.3 }, back: { flex: 154.9, abd: 27.2, rot: -17.1, kn: 118, dorsi: -41.5, inv: -13.3 } },
};
const sweep = (front: 'R' | 'L', step: 1 | 2 | 3 | 4): Pose => {
  const k = (front === 'R' ? 1 : -1) * (4 - 0.8 * step);
  const { front: f, back: b } = SWEEP[step];
  return sit9090(front, { roll: k, lumbar: { side: -k }, ...(front === 'R' ? { legR: f, legL: b } : { legL: f, legR: b }) });
};
/** Right shin raised onto a ball, on hands and knees. */
const SHIN_ON_BALL = { flex: 103, kn: 118.5, dorsi: -60, rot: -10.8 };
/** Side lying on the left forearm, right knee on a bench. */
const copenhagen = (side: number, ...o: Pose[]) =>
  sideLyingL(
    { lumbar: { side }, neck: { side: 0 }, armL: { flex: 0, abd: 74, el: 90, rot: 0, pron: 90 }, armR: { abd: 8, el: 10 } },
    { legR: { flex: 0, kn: 70, abd: 12, dorsi: -20 }, legL: { flex: 0, kn: 0, rot: 0, dorsi: 0 } },
    ...o,
  );

/** Hands behind, hips lifted, one calf on the roller with the other leg crossed on top. */
const calfRoll = (...o: Pose[]) =>
  pose(sitLong(), arms({ flex: -12, abd: 12, el: 0, ext: 72, pron: 45 }), { legR: { flex: 70, kn: 0, dorsi: -10 }, legL: { flex: 72, abd: -8, kn: 6, dorsi: -20 } }, ...o);

/** On hands and knees: the right leg straight out to the side, foot flat. */
const SIDE_LEG = { abd: 66, kn: 0, rot: -26, dorsi: 25, inv: 30 };

export const lowerDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_glute_ball: {
    view: { yaw: -62, elev: 20 },
    support: ['ball'],
    rest: ['hands', 'footL', 'toesL'],
    props: [ball(sp('glutes', 0.84, 170))],
    focus: [{ at: sp('glutes', 0.62, 165), len: 10, wid: 7 }],
    keys: [
      key(onGluteBall({ legR: { flex: 100, abd: 30, rot: 74, kn: 104, dorsi: 0 } }), 1.2, 1.6, 'Ankle over the knee · lean onto the ball'),
      key(onGluteBall({ legR: { flex: 100, abd: 18, rot: 52, kn: 104, dorsi: 0 } }), 1.6, 0.4, 'Let the crossed knee drop in…'),
      key(onGluteBall({ legR: { flex: 100, abd: 38, rot: 84, kn: 104, dorsi: 0 } }), 1.6, 0.4, '…and out'),
    ],
  },

  ex_rel_tfl_ball: {
    view: { yaw: -90, elev: 16 },
    support: ['ball', 'forearms'],
    rest: ['forearms', 'thighL', 'kneeL', 'feet'],
    props: [ball(sp('pelvis', 0.62, 48))],
    focus: [{ at: sp('pelvis', 0.6, 55), len: 8, wid: 5 }],
    keys: [
      key(onElbows(HIP_ON_BALL), 1.2, 1.6, 'Ball below and outside the hip point · hold'),
      key(onElbows(HIP_ON_BALL, { legR: { kn: 95, dorsi: -40 } }), 1.4, 0.3, 'Bend the knee…'),
      key(onElbows(HIP_ON_BALL), 1.4, 0.3, '…and straighten'),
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
    supportY: 46.5,
    balance: { a: ['ball'], b: ['glutes'], axis: 'roll', range: 20 },
    props: [ball(sp('thighR', 0.5, 180)), { kind: 'box', top: { below: ['ball'] }, size: [46, 44], shift: [9, -12] }],
    free: ['armR', 'armL', 'legR', 'legL'],
    focus: [{ at: sp('thighR', 0.45, 180), len: 10, wid: 6 }],
    keys: [
      key(sitChair({ pitch: 10, legR: { flex: 100, kn: 84, dorsi: -4 }, legL: { flex: 99, kn: 86, dorsi: -4 } }), 1.2, 1.6, 'Ball mid-thigh · lean forward'),
      key(sitChair({ pitch: 10, legR: { flex: 100, kn: 15, dorsi: 0 }, legL: { flex: 99, kn: 86, dorsi: -4 } }), 1.8, 0.3, 'Straighten the knee slowly…'),
      key(sitChair({ pitch: 10, legR: { flex: 100, kn: 84, dorsi: -4 }, legL: { flex: 99, kn: 86, dorsi: -4 } }), 1.8, 0.3, '…and lower'),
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
    support: ['kneeL'],
    rest: ['hands'],
    free: ['legR'],
    props: [ball(sp('shankR', 0.28, 30))],
    focus: [{ at: sp('shankR', 0.25, 34), len: 9, wid: 4 }],
    keys: [
      key(quadruped({ roll: -8, legR: SHIN_ON_BALL }), 1.2, 1.6, 'Ball just outside the shin bone · lean in'),
      key(quadruped({ roll: -8, legR: { ...SHIN_ON_BALL, inv: 18, dorsi: -56 } }), 1.2, 0.2, 'Circle the ankle…'),
      key(quadruped({ roll: -8, legR: { ...SHIN_ON_BALL, inv: -12, dorsi: -68 } }), 1.2, 0.2, '…slowly'),
    ],
  },

  ex_mob_90_90_switch: {
    view: { yaw: -15, elev: 42 },
    support: ['butt'],
    rest: ['hands'],
    focus: [{ at: sp('pelvis', 0.5, 90), len: 10, wid: 7 }],
    keys: [
      key(sit9090('R'), 0.4, 0.8, 'Front shin across, back shin out to the side'),
      key(sit9090('R', { legL: KNEE_LIFTED }), 1, 1.6, 'Lift the back knee · hold 3 s'),
      ...([1, 2, 3, 4] as const).map((k) => key(sweep('R', k), k === 1 ? 0.5 : 0.32, 0, 'Lift both knees…')),
      key(sit9090('R', KNEES_UP), 0.35, 0, 'Lift both knees…'),
      ...([4, 3, 2, 1] as const).map((k) => key(sweep('L', k), 0.32, 0, '…and rotate to the other side')),
      key(sit9090('L'), 0.4, 0.8, '…and rotate to the other side'),
      key(sit9090('L', { legR: KNEE_LIFTED }), 1, 1.6, 'Lift the back knee · hold 3 s'),
      ...([1, 2, 3, 4] as const).map((k) => key(sweep('L', k), k === 1 ? 0.5 : 0.32, 0, 'Switch back')),
      key(sit9090('L', KNEES_UP), 0.35, 0, 'Switch back'),
      ...([4, 3, 2, 1] as const).map((k) => key(sweep('R', k), 0.32, 0, 'Switch back')),
    ],
  },

  ex_mob_adductor_rockback: {
    view: { yaw: -50, elev: 40 },
    support: ['kneeL', 'shankL', 'footL', 'toesL'],
    rest: ['footR'],
    pin: ['kneeL'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('thighR', 0.3, 270), len: 13, wid: 6 }],
    keys: [
      key(quadruped({ legR: { ...SIDE_LEG, flex: 67 }, legL: { flex: 70, kn: 85 } }, arms({ flex: 73, el: 6 })), 1.2, 0.6, 'Leg straight out to the side, back flat'),
      key(quadruped({ legR: { ...SIDE_LEG, flex: 90 }, legL: { flex: 109, kn: 122 } }, arms({ flex: 104, el: 6 })), 1.8, 0.8, 'Rock the hips back toward the heel'),
      key(quadruped({ legR: { ...SIDE_LEG, flex: 67 }, legL: { flex: 70, kn: 85 } }, arms({ flex: 73, el: 6 })), 1.6, 0.3, 'and forward'),
    ],
  },

  ex_mob_pancake_active: {
    view: { yaw: -42, elev: 26 },
    support: ['butt', 'thighR', 'thighL', 'shankR', 'shankL', 'footR', 'footL'],
    focus: [{ at: sp('thighR', 0.4, 270), len: 13, wid: 6 }, { at: sp('pelvis', 0.4, 20), len: 8, wid: 5, tone: 'stab' }],
    keys: [
      key(pose(sitLong({ pitch: 1 }), legs({ flex: 95.5, abd: 46, kn: 0, rot: 10, dorsi: -10 }), arms({ flex: 18, abd: -10, el: 37, ext: 36, pron: 165 })), 1.2, 0.6, 'Wide straddle · tilt the pelvis forward'),
      key(pose(sitLong({ pitch: 32 }), legs({ flex: 124, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 84, abd: 4, el: 0, ext: 40, pron: 165 })), 1.8, 0.6, 'Walk the hands forward, long spine'),
      key(pose(sitLong({ pitch: 32 }), legs({ flex: 124, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 122, abd: 6, el: 0, pron: 165 })), 1, 2.4, 'Lift the hands · hold the fold 3–5 s'),
      key(pose(sitLong({ pitch: 36 }), legs({ flex: 128, abd: 46, kn: 0, rot: 10, dorsi: -10 }), { lumbar: { flex: 8 } }, arms({ flex: 92, abd: 4, el: 0, ext: 36, pron: 165 })), 1.2, 0.6, 'Hands down · sink 1–2 cm'),
    ],
  },

  ex_mob_active_pike_compression: {
    view: { yaw: -90, elev: 8 },
    support: ['butt'],
    rest: ['hands'],
    focus: [{ at: sp('thighR', 0.2, 0), len: 12, wid: 7, tone: 'stab' }, { at: sp('thighR', 0.55, 180), len: 12, wid: 6 }],
    keys: [
      key(pose(sitLong({ pitch: 6 }), arms({ ...PALM_DOWN, flex: 26, abd: 14, el: 6, ext: 70 }), legs({ flex: 99, kn: 0, dorsi: -8 })), 1.2, 0.6, 'Sit tall, pelvis tilted forward'),
      key(pose(sitLong({ pitch: 6 }), arms({ ...PALM_DOWN, flex: 26, abd: 14, el: 6, ext: 70 }), legs({ flex: 104, kn: 0, dorsi: -8 })), 1, 2.4, 'Lift both heels 2–5 cm · hold 3 s'),
      key(pose(sitLong({ pitch: 6 }), arms({ ...PALM_DOWN, flex: 26, abd: 14, el: 6, ext: 70 }), legs({ flex: 99, kn: 0, dorsi: -8 })), 1.4, 0.4, 'Lower slowly'),
    ],
  },

  ex_mob_knee_to_wall: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL'],
    rest: ['shankL', 'footR'],
    pin: ['kneeL'],
    lock: ['legR'],
    props: [{ kind: 'wall', touch: sp('toesR', 1, 0), face: 'front', gap: 9 }],
    focus: [{ at: sp('shankR', 0.55, 180), len: 12, wid: 6 }],
    keys: [
      key(halfKneel({ legR: { flex: 96, kn: 95.5, dorsi: 0 } }), 1.2, 0.5, 'Front foot a hand-width from the wall'),
      key(halfKneel({ pitch: 4, legR: { flex: 84, kn: 116, dorsi: 34 }, legL: { flex: -22, kn: 64 } }), 1.6, 0.8, 'Knee to the wall, heel down'),
      key(halfKneel({ legR: { flex: 96, kn: 95.5, dorsi: 0 } }), 1.4, 0.3, 'and back'),
    ],
  },

  ex_stab_copenhagen_plank: {
    view: { yaw: 0, elev: 12 },
    support: ['forearmL'],
    pin: ['forearmL'],
    lock: ['legR'],
    props: [{ kind: 'box', top: { below: ['kneeR'] }, size: [40, 46], height: 5 }],
    free: ['legL', 'armR'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 13, wid: 6 }],
    keys: [
      key(copenhagen(5.5, { roll: -79 }, { legL: { abd: -2 } }), 1.2, 2, 'Top knee on the bench · press down, hips up'),
      key(copenhagen(9.5, { roll: -83 }, { legL: { abd: -10.5 } }), 1.4, 1.4, 'Harder: lift the bottom leg to the bench'),
      key(copenhagen(5.5, { roll: -79 }, { legL: { abd: -2 } }), 1.4, 0.6, 'Lower the bottom leg'),
    ],
  },

  ex_stab_side_lying_abduction: {
    view: { yaw: 0, elev: 16 },
    props: [{ kind: 'wall', touch: { against: ['glutes', 'chest', 'head', 'footR'] }, face: 'back' }],
    free: ['legR'],
    focus: [{ at: sp('pelvis', 0.45, 90), len: 10, wid: 7 }],
    keys: [
      key(sideLyingL({ armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, abd: -6, dorsi: 0 }, legL: { flex: 40, kn: 70 } }), 1.2, 0.5, 'Back and top heel against the wall'),
      key(sideLyingL({ armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, abd: 30, dorsi: 0 }, legL: { flex: 40, kn: 70 } }), 1.4, 1.6, 'Slide the heel up the wall · hold 2 s'),
      key(sideLyingL({ armR: { abd: 5, el: 30, flex: 30 }, legR: { flex: -3, kn: 0, abd: -6, dorsi: 0 }, legL: { flex: 40, kn: 70 } }), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_single_leg_bridge: {
    view: { yaw: -90, elev: 8 },
    support: ['chest'],
    rest: ['footR', 'hands'],
    pin: ['chest'],
    lock: ['legR', 'armR', 'armL'],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }],
    keys: [
      key(hooklying({ legL: { flex: 88, kn: 30, dorsi: 0 } }), 1.2, 0.5, 'One foot planted, the other leg up'),
      key(hipsUp({ legL: { flex: 44, kn: 24, dorsi: 0 } }), 1.4, 1.6, 'Drive through the heel · hips up · hold 2 s'),
      key(hooklying({ legL: { flex: 88, kn: 30, dorsi: 0 } }), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_tibialis_raise: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    props: [{ kind: 'wall', touch: { against: ['chest', 'glutes', 'head'] }, face: 'back' }],
    focus: [{ at: sp('shankR', 0.3, 30), len: 12, wid: 5 }],
    keys: [
      key(stand({ pitch: -9, neck: { flex: 6 } }, legs({ dorsi: flatDorsi(0, 0, -9) })), 1, 0.4, 'Back on the wall, heels 30–40 cm out'),
      key(stand({ pitch: -9, neck: { flex: 6 } }, legs({ dorsi: flatDorsi(0, 0, -9) + 28 })), 0.9, 1, 'Lift the toes high · hold 1 s'),
      key(stand({ pitch: -9, neck: { flex: 6 } }, legs({ dorsi: flatDorsi(0, 0, -9) })), 1.2, 0.3, 'Lower slowly'),
    ],
  },
};
