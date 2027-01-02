/** Demos — strength pack. Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, key, kneel, legs, plank, prone, quadruped, reach, sitChair, sitLong, sp, stand } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, HAND_ON_WALL, PUSH_BOTTOM, PUSH_TOP, SPLIT_LOW, SPLIT_TALL, UPPER, benchUnder } from './common';

/** Seated, right forearm along the thigh, wrist just past the knee (`pron`: 90 thumb up, 175 palm down). */
const forearmOnThigh = (pron: number, ...o: Pose[]) => sitChair({ armR: { flex: 18, abd: 10, el: 86, pron } }, ...o);

/** Elbow pinned at the side, bent 90°, hand gripping a band (`rot` + turns the forearm out). */
export const elbowAtSide = (rot: number): Pose => ({ armR: { abd: 11, flex: 4, el: 90, rot, pron: 90, grip: 0.9 } });

/** Tall kneeling leaning `lean` degrees (+ forward, − back) about the knees; shins stay flat. */
export const kneelLean = (lean: number, ...o: Pose[]) => kneel({ pitch: lean }, legs({ kn: 90 - lean }), ...o);

/** Reach/hold positions for the 4-direction neck isometrics. */
const PALM_FOREHEAD: Pose = { reachR: reach('head', 0.34, 0, { tool: 'palm', elbow: 'down' }) };
const PALM_RIGHT: Pose = { reachR: reach('head', 0.4, 90, { tool: 'palm', elbow: 'out' }) };
const PALM_LEFT: Pose = { reachL: reach('head', 0.4, 270, { tool: 'palm', elbow: 'out' }) };
const PALMS_BACK: Pose = {
  reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }),
  reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }),
};

export const strengthDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_stab_tempo_pushup: {
    view: { yaw: -90, elev: 6 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.3, 20), len: 12, wid: 10 }],
    keys: [
      key(plank(PUSH_TOP), 1.2, 0.5, 'Plank: ribs down, glutes on'),
      key(plank(PUSH_BOTTOM), 3, 1, 'Lower for 3 s · pause'),
      key(plank(PUSH_TOP), 1.2, 0.4, 'Press up and push the floor away'),
    ],
  },

  ex_stab_bench_triceps_extension: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], offset: 44, range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['hands'] }, size: [64, 34], shift: [0, 13] }],
    focus: [{ at: sp('upperArmR', 0.45, 180), len: 12, wid: 5 }],
    keys: [
      key(plank(arms({ flex: 105, abd: 6, el: 4 })), 1.2, 0.5, 'Hands on the bench, body straight'),
      key(plank(arms({ flex: 118, abd: 8, el: 96, ext: 70 })), 3, 0.6, 'Forehead toward the bench edge · 3 s'),
      key(plank(arms({ flex: 105, abd: 6, el: 4 })), 1.2, 0.4, 'Straighten the elbows'),
    ],
  },

  ex_stab_prone_t_raise: {
    view: { yaw: -30, elev: 52 },
    focus: [{ at: sp('chest', 0.3, 180), len: 10, wid: 12 }],
    keys: [
      key(prone(arms({ plane: 0, abd: 90, el: 0, pron: 5, rot: 85 })), 1, 0.5, 'Arms out in a T, thumbs up'),
      key(prone(arms({ plane: 0, abd: 90, el: 0, pron: 5, rot: 85, pro: -3 })), 0.7, 0.2, 'Squeeze the blades together'),
      key(prone(arms({ plane: -16, abd: 90, el: 0, pron: 5, rot: 85, pro: -3 })), 1, 2, 'Lift 3–5 cm · hold 2 s'),
      key(prone(arms({ plane: 0, abd: 90, el: 0, pron: 5, rot: 85 })), 1.6, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_wall_abduction_isometric: {
    view: { yaw: -14, elev: 38, crop: [...UPPER] },
    props: [
      { kind: 'wall', touch: sp('upperArmR', 0.92, 90, 2.5), face: 'right' },
      { kind: 'towel', at: sp('upperArmR', 0.92, 90), along: 'along', len: 12, r: 1.8 },
    ],
    focus: [{ at: sp('chest', 0.04, 125), len: 8, wid: 5 }],
    keys: [
      key(stand({ armR: { abd: 6, el: 90, pron: 90 } }), 1, 0.6, 'Elbow bent, towel against the wall'),
      key(stand({ armR: { abd: 9, el: 90, pron: 90, elev: -0.5 } }), 0.8, 2.6, 'Press out into the wall · hold 30–45 s'),
      key(stand({ armR: { abd: 6, el: 90, pron: 90 } }), 1, 0.6, 'Relax'),
    ],
  },

  ex_stab_band_internal_rotation: {
    view: { yaw: -18, elev: 34, crop: [...UPPER] },
    props: [
      { kind: 'post', at: [-80, 120, 24] },
      { kind: 'band', from: { joint: 'palmR' }, via: [], to: { spot: [-78, 107, 24] } },
      { kind: 'towel', at: sp('chest', 0.86, 92), along: 'across', len: 20, r: 2.8 },
    ],
    focus: [{ at: sp('chest', 0.25, 120), len: 9, wid: 6 }],
    keys: [
      key(stand(elbowAtSide(40)), 1, 0.4, 'Elbow on the towel, forearm out'),
      key(stand(elbowAtSide(-48)), 1.2, 1, 'Turn in across the belly · pause'),
      key(stand(elbowAtSide(40)), 3, 0.3, 'Let it back out over 3 s'),
    ],
  },

  ex_stab_wrist_extension_eccentric: {
    view: { yaw: -62, elev: 22, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder(), { kind: 'dumbbell', hand: 'R' }],
    focus: [{ at: sp('forearmR', 0.25, 180), len: 9, wid: 4 }],
    keys: [
      key(forearmOnThigh(175, { armR: { ext: 35, grip: 0.9 } }), 1, 0.5, 'Help the wrist up with the other hand'),
      key(forearmOnThigh(175, { armR: { ext: -45, grip: 0.9 } }), 4, 0.4, 'Lower slowly for 4 s'),
    ],
  },

  ex_stab_bird_dog: {
    view: { yaw: -90, elev: 10 },
    support: ['kneeL', 'shankL'],
    rest: ['handR'],
    lock: ['armR', 'legL'],
    focus: [{ at: sp('abdomen', 0.6, 180), len: 14, wid: 6 }],
    keys: [
      key(quadruped(), 1, 0.4, 'Hands and knees, spine neutral'),
      key(quadruped({ armL: { flex: 172, abd: 6, el: 0, rot: 0, pron: 90, ext: 0 }, legR: { flex: -11, kn: 0, dorsi: -20, toe: 0 } }), 1.6, 2.2, 'Reach long — hips level · hold 5 s'),
      key(quadruped(), 1.4, 0.4, 'Return slowly, then switch sides'),
    ],
  },

  ex_stab_split_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    rest: ['toesL'],
    lock: ['legR', 'legL'],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }],
    keys: [
      key(SPLIT_TALL, 1.2, 0.4, 'Long split stance, back heel up'),
      key(SPLIT_LOW, 3, 0.8, 'Lower 3 s · back knee just off the floor'),
      key(SPLIT_TALL, 1.2, 0.4, 'Drive up through the front foot'),
    ],
  },

  ex_stab_reverse_nordic: {
    view: { yaw: -90, elev: 6 },
    support: ['knees', 'shankR', 'shankL', 'feet'],
    pin: ['knees'],
    focus: [{ at: sp('thighR', 0.4, 0), len: 18, wid: 7 }],
    keys: [
      key(kneelLean(0), 1, 0.6, 'Kneel tall, glutes squeezed'),
      key(kneelLean(-34, arms({ flex: 40, el: 20 })), 3.4, 0.5, 'Lean back slowly — knees to head straight'),
      key(kneelLean(0), 1.4, 0.4, 'Pull back up with the thighs'),
    ],
  },

  ex_stab_nordic_curl: {
    view: { yaw: -90, elev: 8 },
    support: ['knees'],
    pin: ['knees'],
    props: [{ kind: 'bar', at: sp('shankR', 0.86, 180, 2.5) }],
    focus: [{ at: sp('thighR', 0.45, 180), len: 18, wid: 7 }],
    keys: [
      key(kneelLean(0, arms({ flex: 20, el: 30 })), 1, 0.6, 'Heels anchored, body straight'),
      key(kneelLean(48, arms({ rot: -20, pron: 130, flex: 62, el: 40, ext: 50 })), 4, 0.2, 'Lower as slowly as you can'),
      key(kneelLean(66, arms({ ...PALM_DOWN, flex: 41, abd: 32, el: 55, ext: 62 })), 0.8, 0.6, 'Catch with the hands'),
      key(kneelLean(0, arms({ flex: 20, el: 30 })), 1.6, 0.4, 'Push off lightly and curl back up'),
    ],
  },

  ex_stab_calf_raise_straight: {
    view: { yaw: -90, elev: 6 },
    support: ['toesR'],
    supportY: 8,
    pin: ['toesR'],
    lock: ['armL'],
    free: ['legR'],
    props: [
      { kind: 'box', top: { below: ['toesR'] }, size: [24, 16] },
      { kind: 'wall', touch: { against: ['handL'] }, face: 'front' },
    ],
    focus: [{ at: sp('shankR', 0.25, 180), len: 14, wid: 7 }],
    keys: [
      key(stand({ armL: HAND_ON_WALL, legL: { flex: 20, kn: 60 }, legR: { dorsi: 16, toe: -12 } }), 1.4, 0.4, 'Heel below the step, knee straight'),
      key(stand({ armL: HAND_ON_WALL, legL: { flex: 20, kn: 60 }, legR: { dorsi: -40, toe: 38 } }), 1, 1, 'Rise as high as you can · pause'),
      key(stand({ armL: HAND_ON_WALL, legL: { flex: 20, kn: 60 }, legR: { dorsi: 16, toe: -12 } }), 3, 0.3, 'Lower for 3 s'),
    ],
  },

  ex_stab_band_eversion: {
    view: { yaw: -6, elev: 24, crop: ['thighR', 'shankR', 'footR', 'toesR', 'thighL', 'shankL', 'footL', 'toesL'] },
    props: [{ kind: 'band', from: sp('footR', 0.72, 95, 0.5), to: sp('footL', 0.72, 265, 0.5) }],
    focus: [{ at: sp('shankR', 0.55, 90), len: 12, wid: 4 }],
    keys: [
      key(sitLong({ legR: { inv: 12 } }), 1, 0.4, 'Band round the outside of the forefoot'),
      key(sitLong({ legR: { inv: -30 } }), 1, 1, 'Turn the sole out · hold 1 s'),
      key(sitLong({ legR: { inv: 12 } }), 3, 0.3, 'Return over 3 s'),
    ],
  },

  ex_stab_seated_hip_er: {
    view: { yaw: -20, elev: 24 },
    ...BENCH_SEAT,
    props: [benchUnder(), { kind: 'anchor', at: [-74, 44] }, { kind: 'band', from: sp('shankR', 0.9, 90, 0.5), to: { spot: [-74, 6, 44] }, wide: [[0, 0, 6], [0, 0, 3]] }],
    free: ['legR'],
    focus: [{ at: sp('glutes', 0.55, 150), len: 9, wid: 7 }],
    keys: [
      key(sitChair({ legR: { rot: -4 } }), 1, 0.4, 'Band round the ankle, anchored outside'),
      key(sitChair({ legR: { rot: 32 } }), 1.2, 1, 'Swing the foot in · knee stays put'),
      key(sitChair({ legR: { rot: -4 } }), 3, 0.3, 'Let it drift back over 3 s'),
    ],
  },

  ex_stab_toe_lifts: {
    view: { yaw: -48, elev: 18, crop: ['shankR', 'footR', 'toesR', 'shankL', 'footL', 'toesL'] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [{ at: sp('footR', 0.55, 0), len: 7, wid: 5 }],
    keys: [
      key(sitChair(), 1, 0.4, 'Heels and balls of the feet down'),
      key(sitChair(legs({ toe: 50 })), 1, 2, 'Lift all the toes · hold 2 s'),
      key(sitChair(), 2, 0.4, 'Lower them slowly'),
    ],
  },

  ex_stab_neck_isometrics: {
    view: { yaw: -40, elev: 10, crop: [...UPPER] },
    ...BENCH_SEAT,
    props: [benchUnder()],
    focus: [
      { at: sp('neck', 0.5, 30), len: 7, wid: 4 },
      { at: sp('neck', 0.5, 180), len: 7, wid: 5 },
    ],
    keys: [
      key(sitChair(PALM_FOREHEAD), 1.2, 1.8, 'Forehead into the palm · no movement'),
      key(sitChair(PALM_RIGHT), 1.2, 1.8, 'Side of the head into the hand'),
      key(sitChair(PALM_LEFT), 1.4, 1.8, 'Other side'),
      key(sitChair(PALMS_BACK), 1.4, 1.8, 'Back of the head into the hands'),
    ],
  },
};
