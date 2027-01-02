/** Demos — the Hybrid program: power, dumbbells, the muscle-up and the engine.
 *  Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, flatDorsi, hooklying, key, legs, plank, pose, reach, sp, spine, stand } from '../../../demo/poses';
import type { DemoSpec, Key, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { PUSH_BOTTOM, PUSH_TOP, splitStance } from './common';
import { ON_BAR, chinOver, deadHang } from './train';
import { ABS_FOCUS, DELT_FOCUS, GLUTE_FOCUS, HAM_FOCUS, LAT_FOCUS, LUNGE_BACK, LUNGE_LIFT, QUAD_FOCUS, TRICEPS_FOCUS } from './trainMore';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const BICEPS_FOCUS = { at: sp('upperArmR', 0.55, 0), len: 10, wid: 4 };
const CALF_FOCUS = { at: sp('shankR', 0.3, 180), len: 11, wid: 6 };
const SIDE_ABS_FOCUS = { at: sp('abdomen', 0.4, 60), len: 12, wid: 7 };

// ─── Standing, squatting, jumping ───────────────────────────────────────────────────────

/** Feet flat, `deep` 0 … 1 into a squat with the trunk leaning `lean`° at the bottom; `wide` turns the knees out. */
export const squatTo = (deep: number, lean = 24, wide = 14, ...o: Pose[]): Pose => {
  const pitch = lean * deep;
  const flex = 4 + 112 * deep;
  const kn = 6 + 118 * deep;
  return stand({ pitch }, legs({ flex, kn, dorsi: flatDorsi(kn, flex, pitch), abd: 4 + wide * deep, rot: 6 + wide * deep, inv: -10 * deep }), ...o);
};
/** On the balls of the feet, all but straight: pushing off, or reaching for the floor. */
export const tiptoe = (kn: number, ...o: Pose[]): Pose => stand({ pitch: kn * 0.25 }, legs({ flex: kn * 0.62, kn, dorsi: -26, toe: 34, abd: 5, rot: 6 }), ...o);
/** In the air, legs long and toes pointed. */
export const inAir = (air: number, ...o: Pose[]): Pose => stand({ air }, legs({ flex: 4, kn: 8, dorsi: -34, abd: 5, rot: 6 }), ...o);

export const ARMS_BACK = arms({ flex: -38, abd: 10, el: 14, pron: 80 });
export const ARMS_UP = arms({ flex: 160, abd: 12, el: 14, pron: 80 });

// ─── Dumbbells ──────────────────────────────────────────────────────────────────────────

export const PAIR: PropSpec[] = [
  { kind: 'dumbbell', id: 'dbR', hand: 'R', heavy: true },
  { kind: 'dumbbell', id: 'dbL', hand: 'L', heavy: true },
];
/** Hanging at the sides, palms in. */
export const AT_SIDES = arms({ flex: 2, abd: 10, el: 6, pron: 90, grip: 0.95 });
/** At the shoulders, palms in, the back head of each dumbbell over the shoulder. */
export const AT_SHOULDERS = arms({ flex: 16, abd: 3, rot: 18, el: 149, pron: 74, ext: -8, grip: 0.95 });
/** Halfway up: hands by the forehead over the elbows, palms in, or forward. */
export const HALF_UP = arms({ flex: 84, abd: 40, rot: -12, el: 124, pron: 58, ext: 24, dev: -8, grip: 0.95 });
const HALF_PRESS = arms({ flex: 84, abd: 47, rot: 8, el: 125, pron: 130, ext: -20, dev: -12, grip: 0.95, elev: 2 });
/** At the shoulders, palms forward, elbows under the hands. */
const PRESS_START = arms({ flex: 18.6, abd: 28, rot: 48, el: 142, pron: 124, grip: 0.95 });
/** On the back: over the chest, and down with the elbows on the floor and the forearms upright. */
const FLOOR_PRESS = {
  top: arms({ flex: 86, abd: 1, rot: -2, el: 5, pron: 176, grip: 0.95 }),
  low: arms({ flex: -20.5, abd: 41, rot: 20, el: 112, pron: 135, grip: 0.95 }),
};
/** Overhead, arms straight: palms in, or forward. */
export const OVERHEAD = arms({ flex: 174, abd: 8, rot: 0, el: 4, pron: 90, grip: 0.95 });
const PRESS_TOP = arms({ flex: 176, abd: 0, rot: -2, el: 5, pron: 176, grip: 0.95, elev: 3 });
/** Both palms under the top head of one dumbbell, elbows down. */
export const GOBLET = arms({ flex: 16, abd: -1, rot: -38, el: 150, pron: 2, ext: 75, grip: 0.3 });

/** Sitting on the floor, leaning back, one dumbbell held level by its ends, the ribs turned `rot`° to the right. */
const leanBack = (rot: number): Pose =>
  stand({ pitch: -36 }, spine({ flex: 16, rot }), legs({ flex: 101, kn: 99, dorsi: 0, abd: 6 }), arms({ flex: 8, abd: 14, rot: -14, el: 110, pron: 80, ext: 15, grip: 0.5 }), { neck: { rot: rot * -0.3 } });

// ─── On the bar ─────────────────────────────────────────────────────────────────────────

/** Over the bar on straight arms, the bar across the top of the thighs. */
const SUPPORT: Pose = stand({ pitch: 10 }, legs({ flex: 0, kn: 4, dorsi: -30 }), arms({ flex: 9, abd: 1, rot: -1, el: 3, pron: 176, ext: 52, grip: 0.8, elev: -3 }));
/** The bottom of a straight-bar dip: leaning over the bar, the lower chest at it, elbows back. */
const OVER_BAR: Pose = stand({ pitch: 40 }, legs({ flex: 30, kn: 14, dorsi: -30 }), arms({ flex: -36, abd: 16, rot: -2, el: 126, pron: 173, ext: 29, grip: 0.8 }), { neck: { flex: -14 } });

// ─── Running on the spot, planks ────────────────────────────────────────────────────────

export const RUN_ARM = { fwd: { flex: 48, abd: 6, el: 92, pron: 80 }, back: { flex: -38, abd: 8, el: 84, pron: 80 } };
/** One knee high, the other leg long under the body. */
export const highKnee = (up: 'R' | 'L', ...o: Pose[]): Pose => {
  const lifted = { flex: 94, kn: 98, dorsi: 4, abd: 2 };
  const standing = { flex: 3, kn: 8, dorsi: -14, toe: 20, abd: 2 };
  return stand({ pitch: 3 }, up === 'R' ? { legR: lifted, legL: standing, armR: RUN_ARM.back, armL: RUN_ARM.fwd } : { legL: lifted, legR: standing, armL: RUN_ARM.back, armR: RUN_ARM.fwd }, ...o);
};
/** On straight arms, hips a little higher than in a plank, one knee drawn to the chest. */
export const climb = (up: 'R' | 'L'): Pose => {
  const drawn = { flex: 128, kn: 132, dorsi: -30, toe: 0, abd: 2 };
  const long = { flex: 16.5, kn: 3, dorsi: 9, abd: 2 };
  return plank(PUSH_TOP, { pitch: 82 }, arms({ flex: 74 }), up === 'R' ? { legR: drawn, legL: long } : { legL: drawn, legR: long });
};
/** `n` times the same moves, for quick ones that a single round would show too briefly. */
export const times = (n: number, round: (i: number) => Key[]): Key[] => Array.from({ length: n }, (_, i) => round(i)).flat();

// ─── Burpee ─────────────────────────────────────────────────────────────────────────────

/** Crouched, hands on the floor in front of the feet. */
const CROUCH: Pose = stand({ pitch: 62 }, spine({ flex: 30 }), legs({ flex: 142, kn: 118, dorsi: 30, toe: 20, abd: 8, rot: 8 }), arms({ ...PALM_DOWN, flex: 96, abd: 6, el: 8, ext: 80 }), { neck: { flex: -20 } });

/** Weight on the hands, the feet in the air on their way back to a plank or in again. */
const HOP: Pose = stand({ pitch: 80 }, spine({ flex: 20 }), legs({ flex: 96, kn: 118, dorsi: -20, abd: 5, rot: 4 }), arms({ ...PALM_DOWN, flex: 92, abd: 6, el: 4, ext: 84 }), { neck: { flex: -14 } });
/** From the crouch, one foot lifted past the hands, then where the plank needs it. */
const FOOT_UP = { flex: 80, kn: 122, dorsi: -30, toe: 0, abd: 3, rot: 2 };
const FOOT_BACK = { flex: 25.8, kn: 60, dorsi: 5, toe: 50, abd: 2, rot: 0 };
/** One foot back, the other in the air on its way. */
const passing = (up: 'R' | 'L'): Pose => {
  const air = { flex: 80, kn: 118, dorsi: -25, toe: 0, abd: 3 };
  const back = { flex: 14, kn: 30, dorsi: 7, toe: 50, abd: 2 };
  return stand({ pitch: 68 }, spine({ flex: 16 }), up === 'R' ? { legR: air, legL: back } : { legL: air, legR: back }, arms({ ...PALM_DOWN, flex: 76, abd: 7, el: 4, ext: 84 }), { neck: { flex: -14 } });
};
/** A move that keeps the hands (or the toes) where they are. */
export const on = (parts: 'hands' | 'toes', p: Pose, dur: number, hold: number, cue: string): Key => ({ ...key(p, dur, hold, cue), pin: [parts] });

const BURPEE: Key[] = [
  key(squatTo(0), 0.45, 0.25, 'Stand tall'),
  key(CROUCH, 0.65, 0.05, 'Hands to the floor'),
  on('hands', HOP, 0.24, 0, 'Jump the feet back to a plank'),
  on('hands', plank(PUSH_TOP), 0.24, 0.05, 'Jump the feet back to a plank'),
  on('toes', plank(PUSH_BOTTOM), 0.5, 0.05, 'Chest to the floor'),
  on('toes', plank(PUSH_TOP), 0.45, 0, 'Push up'),
  on('hands', HOP, 0.24, 0, 'Jump the feet back in'),
  on('hands', CROUCH, 0.24, 0, 'Jump the feet back in'),
  key(tiptoe(14, arms({ flex: 100, abd: 12, el: 34, pron: 80 })), 0.5, 0, 'Jump…'),
  key(inAir(18, arms({ flex: 150, abd: 12, el: 20, pron: 80 })), 0.19, 0, '…reach up'),
  key(tiptoe(20, arms({ flex: 110, abd: 12, el: 30, pron: 80 })), 0.19, 0, 'Land soft'),
];

export const hybridDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ POWER ═══════════════════════════════════════════════════════════════════════════
  ex_pow_explosive_pushup: {
    still: 3,
    view: { yaw: -90, elev: 6 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['toes'],
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(plank(PUSH_TOP), 0.5, 0.5, 'Plank, body tight'),
      key(plank(PUSH_BOTTOM), 1, 0.05, 'Lower under control'),
      key(plank(PUSH_TOP), 0.28, 0, 'Push the floor away as fast as you can…'),
      key(plank(PUSH_TOP, { lift: 9 }), 0.14, 0, '…until the hands leave it'),
      key(plank(PUSH_TOP), 0.14, 0, 'Land softly…'),
      key(plank(PUSH_BOTTOM), 0.7, 0.2, '…straight into the next one'),
    ],
  },
  ex_pow_clap_pushup: {
    still: 3,
    view: { yaw: -48, elev: 10 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['toes'],
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(plank(PUSH_TOP), 0.5, 0.5, 'Plank, body tight'),
      key(plank(PUSH_BOTTOM), 0.9, 0.05, 'Lower to the floor'),
      key(plank(PUSH_TOP), 0.24, 0, 'Explode up…'),
      key(plank(PUSH_TOP, { lift: 20 }, arms({ flex: 78, abd: -8, el: 30, ext: 10, pron: 90 })), 0.2, 0, '…clap…'),
      key(plank(PUSH_TOP), 0.2, 0, '…hands back under the shoulders'),
      key(plank(PUSH_BOTTOM), 0.6, 0.2, 'Bend the elbows to land'),
    ],
  },
  ex_pow_high_pullup: {
    view: { yaw: -76, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, BICEPS_FOCUS],
    keys: [
      key(deadHang(-3), 0.9, 0.4, 'Active hang, no swing'),
      key(chinOver({ pitch: -14 }, arms({ flex: -6, abd: 26, el: 142, elev: -4, pro: -3 }), legs({ flex: 24, kn: 30 })), 0.5, 0.25, 'Pull fast and high — bar to the chest'),
      key(deadHang(-3), 1.6, 0.4, 'Lower under control'),
    ],
  },
  ex_pow_knee_drive_swing: {
    view: { yaw: -76, elev: 5 },
    ...ON_BAR,
    focus: [ABS_FOCUS, LAT_FOCUS],
    keys: [
      key(deadHang(-2), 0.8, 0.3, 'Active hang, legs together'),
      key(deadHang(0, { pitch: 14, lumbar: { flex: -10 } }, arms({ flex: 196 }), legs({ flex: -14, kn: 6 })), 0.7, 0, 'Chest through — a long arch'),
      key(deadHang(-3, { pitch: -22, lumbar: { flex: 14 } }, arms({ flex: 146 }), legs({ flex: 40, kn: 30 })), 0.55, 0, 'Swing back…'),
      key(deadHang(-4, { pitch: -38, lumbar: { flex: 18 } }, arms({ flex: 112, el: 14 }), legs({ flex: 118, kn: 122 })), 0.4, 0, '…knees to the chest, push the bar away'),
      key(deadHang(-2, { pitch: -10, lumbar: { flex: 6 } }, arms({ flex: 166 }), legs({ flex: 24, kn: 20 })), 0.6, 0, 'Let the hips swing down again'),
    ],
  },
  ex_pow_muscle_up: {
    still: 3,
    view: { yaw: -76, elev: 5 },
    ...ON_BAR,
    focus: [LAT_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(deadHang(0, { pitch: 14, lumbar: { flex: -10 } }, arms({ flex: 196 }), legs({ flex: -14, kn: 6 })), 1.2, 0, 'Swing into a long arch'),
      key(deadHang(-3, { pitch: -26, lumbar: { flex: 14 } }, arms({ flex: 132, el: 14 }), legs({ flex: 80, kn: 90 })), 0.5, 0, 'Knees to the chest…'),
      key(deadHang(-3, { pitch: -16, lumbar: { flex: 14 } }, arms({ flex: 34, abd: 18, el: 96, rot: -10, pron: 172, ext: 10 }), legs({ flex: 104, kn: 112 })), 0.35, 0, '…push the bar down to the hips'),
      key(pose(OVER_BAR, { pitch: 36 }, legs({ flex: 66, kn: 70 })), 0.45, 0, 'Chest over the bar, elbows up'),
      key(SUPPORT, 0.7, 0.7, 'Press to straight arms'),
      key(OVER_BAR, 1, 0, 'Lower to the chest…'),
      key(chinOver({ pitch: -10 }), 0.8, 0, '…lean back under the bar'),
      key(deadHang(-2), 1.2, 0.2, 'Down to a hang'),
    ],
  },
  ex_str_bar_dip: {
    view: { yaw: -72, elev: 6 },
    ...ON_BAR,
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(SUPPORT, 1, 0.5, 'Over the bar, arms locked, hips on it'),
      key(OVER_BAR, 1.8, 0.3, 'Lean over it · chest down to the bar'),
      key(SUPPORT, 1, 0.4, 'Press back up to straight arms'),
    ],
  },
  ex_pow_jump_squat: {
    view: { yaw: -62, elev: 6 },
    pin: ['feet'],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0), 0.6, 0.4, 'Stand tall, feet hip-width'),
      key(squatTo(0.7, 34, 12, ARMS_BACK), 0.6, 0.05, 'Sit back, arms behind you'),
      key(tiptoe(14, arms({ flex: 56, abd: 12, el: 40, pron: 80 })), 0.34, 0, 'Jump as high as you can'),
      key(inAir(24, arms({ flex: 118, abd: 14, el: 26, pron: 80 })), 0.22, 0, 'Long legs, tight middle'),
      key(tiptoe(24, arms({ flex: 84, abd: 14, el: 34, pron: 80 })), 0.22, 0, 'Land on the balls of the feet…'),
      key(squatTo(0.55, 34, 12, arms({ flex: 40, abd: 14, el: 40, pron: 80 })), 0.32, 0.6, '…and sit into it, knees over the toes'),
    ],
  },
  ex_pow_jump_lunge: {
    still: 4,
    view: { yaw: -90, elev: 6 },
    pin: { joint: 'root' },
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: ((): Key[] => {
      const low = (front: 'R' | 'L'): Pose => {
        const f = { flex: 80, kn: 92, dorsi: flatDorsi(92, 80, 6), abd: 3 };
        const b = { flex: 2, kn: 88, dorsi: 2, toe: 55, abd: 3 };
        return stand({ pitch: 6 }, front === 'R' ? { legR: f, legL: b, armR: RUN_ARM.back, armL: RUN_ARM.fwd } : { legL: f, legR: b, armL: RUN_ARM.back, armR: RUN_ARM.fwd });
      };
      const off = (front: 'R' | 'L'): Pose => {
        const f = { flex: 30, kn: 14, dorsi: -14, toe: 20, abd: 3 };
        const b = { flex: -16, kn: 22, dorsi: -10, toe: 34, abd: 3 };
        return stand({ pitch: 5 }, front === 'R' ? { legR: f, legL: b } : { legL: f, legR: b }, arms({ flex: 10, abd: 8, el: 90, pron: 80 }));
      };
      const mid = stand({ pitch: 4, air: 14 }, legs({ flex: 14, kn: 26, dorsi: -20, abd: 3 }), arms({ flex: 20, abd: 8, el: 96, pron: 80 }));
      return [
        key(low('R'), 0.35, 0.5, 'Lunge, back knee just off the floor'),
        key(off('R'), 0.24, 0, 'Jump…'),
        key(mid, 0.18, 0, '…switch the legs in the air'),
        key(off('L'), 0.18, 0, 'Land softly…'),
        key(low('L'), 0.3, 0.5, '…into the next lunge'),
        key(off('L'), 0.24, 0, 'Jump…'),
        key(mid, 0.18, 0, '…switch the legs in the air'),
        key(off('R'), 0.18, 0, 'Land softly…'),
      ];
    })(),
  },

  // ═══ DUMBBELLS ═══════════════════════════════════════════════════════════════════════
  ex_str_db_floor_press: {
    view: { yaw: -58, elev: 20 },
    pin: ['pelvis'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [{ at: sp('chest', 0.25, 25), len: 12, wid: 10 }, TRICEPS_FOCUS],
    keys: [
      key(hooklying(FLOOR_PRESS.top), 1, 0.4, 'On your back, arms straight over the chest'),
      key(hooklying(FLOOR_PRESS.low), 2, 0.4, 'Lower until the elbows touch the floor'),
      key(hooklying(FLOOR_PRESS.top), 1, 0.3, 'Press back up over the chest'),
    ],
  },
  ex_str_db_press: {
    view: { yaw: -40, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [DELT_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(stand(PRESS_START), 1, 0.4, 'Dumbbells at the shoulders, ribs down'),
      key(stand(HALF_PRESS), 0.55, 0, 'Press straight up, glutes tight'),
      key(stand(PRESS_TOP), 0.6, 0.5, 'Press straight up, glutes tight'),
      key(stand(HALF_PRESS), 1, 0, 'Lower for 2 s'),
    ],
  },
  ex_str_db_row: {
    view: { yaw: -90, elev: 8 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL', 'armL'],
    props: [
      { kind: 'box', top: { joint: 'palmL' }, size: [30, 96], shift: [0, 26] },
      { kind: 'dumbbell', id: 'dbR', hand: 'R', heavy: true },
    ],
    focus: [LAT_FOCUS, { at: sp('chest', 0.3, 160), len: 12, wid: 8 }],
    keys: [
      key(stand({ pitch: 66 }, { legR: { flex: 60, kn: 22, dorsi: 28, abd: 6 }, legL: { flex: 84, kn: 34, dorsi: 16, abd: 4 }, armL: { ...PALM_DOWN, flex: 74, abd: 4, el: 4, ext: 76 }, armR: { flex: 66, abd: 4, el: 4, pron: 90, grip: 0.95 } }, { neck: { flex: -14 } }), 1.6, 0.4, 'Hand on a bench, flat back, arm long'),
      key(stand({ pitch: 66 }, { legR: { flex: 60, kn: 22, dorsi: 28, abd: 6 }, legL: { flex: 84, kn: 34, dorsi: 16, abd: 4 }, armL: { ...PALM_DOWN, flex: 74, abd: 4, el: 4, ext: 76 }, armR: { flex: -18, abd: 8, el: 84, pron: 90, grip: 0.95, pro: -3 } }, { neck: { flex: -14 } }), 0.9, 0.7, 'Elbow back to the hip · squeeze'),
    ],
  },
  ex_str_db_curl: {
    view: { yaw: -40, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [BICEPS_FOCUS],
    keys: [
      key(stand(arms({ flex: 2, abd: 10, el: 6, pron: 84, grip: 0.95 })), 1.8, 0.3, 'Arms long, palms in'),
      key(stand(arms({ flex: 8, abd: 6, el: 138, pron: 10, grip: 0.95 })), 1, 0.4, 'Curl, turning the palms up · elbows still'),
    ],
  },
  ex_str_goblet_squat: {
    view: { yaw: -56, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'goblet', upright: true }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0, 18, 14, GOBLET), 1.2, 0.4, 'Dumbbell under the chin, elbows down'),
      key(squatTo(1, 18, 16, GOBLET), 2, 0.4, 'Sit between the knees, chest up'),
    ],
  },
  ex_str_db_rdl: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand(legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) }), arms({ flex: 12, abd: 6, el: 6, pron: 165, grip: 0.95 })), 1.1, 0.4, 'Dumbbells in front of the thighs'),
      key(stand({ pitch: 66 }, legs({ flex: 76, kn: 20, dorsi: flatDorsi(20, 76, 66) }), arms({ flex: 52, abd: 6, el: 4, pron: 165, grip: 0.95 }), { neck: { flex: -14 } }), 2.6, 0.4, 'Hips back, dumbbells close to the legs'),
    ],
  },
  ex_str_db_lunge: {
    view: { yaw: -76, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    props: PAIR,
    focus: [GLUTE_FOCUS, QUAD_FOCUS],
    keys: [
      key(stand(AT_SIDES), 1, 0.4, 'Stand tall, dumbbells at your sides'),
      key(pose(LUNGE_LIFT, AT_SIDES), 0.7, 0, 'Lift one foot…'),
      key(pose(LUNGE_BACK, AT_SIDES), 0.8, 0, '…and step it back'),
      key(stand({ pitch: 4 }, splitStance(93.5, 100, 8, 103.5, 4), AT_SIDES), 1.2, 0.4, 'Back knee nearly to the floor'),
      key(pose(LUNGE_BACK, AT_SIDES), 1, 0, 'Push through the front heel…'),
      key(pose(LUNGE_LIFT, AT_SIDES), 0.8, 0, '…and step forward'),
      key(stand(AT_SIDES), 0.7, 0.3, 'Stand tall'),
    ],
  },
  ex_str_db_thruster: {
    still: 4,
    view: { yaw: -60, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [QUAD_FOCUS, DELT_FOCUS],
    keys: [
      key(squatTo(0, 14, 12, AT_SHOULDERS), 0.6, 0.3, 'Dumbbells on the shoulders'),
      key(squatTo(1, 14, 14, AT_SHOULDERS), 1.2, 0.1, 'Squat, elbows up'),
      key(squatTo(0.12, 14, 12, AT_SHOULDERS), 0.6, 0, 'Drive up…'),
      key(squatTo(0, 14, 12, HALF_UP), 0.26, 0, '…and let the legs throw them overhead'),
      key(squatTo(0, 14, 12, OVERHEAD), 0.3, 0.4, '…and let the legs throw them overhead'),
      key(squatTo(0, 14, 12, HALF_UP), 0.6, 0, 'Dumbbells on the shoulders'),
    ],
  },
  ex_str_db_clean_press: {
    still: 3,
    view: { yaw: -70, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [GLUTE_FOCUS, DELT_FOCUS],
    keys: [
      key(stand(AT_SIDES), 0.9, 0.3, 'Dumbbells at your sides'),
      key(stand({ pitch: 34 }, legs({ flex: 48, kn: 34, dorsi: flatDorsi(34, 48, 34) }), arms({ flex: 30, abd: 10, el: 6, pron: 90, grip: 0.95 })), 0.8, 0.05, 'Hinge, dumbbells to the knees'),
      key(stand(arms({ flex: 39, abd: 72, rot: -76, el: 124, pron: 52, ext: -12, dev: -14, grip: 0.95, elev: 4 })), 0.35, 0, 'Snap the hips — elbows high…'),
      key(squatTo(0.3, 10, 6, AT_SHOULDERS), 0.35, 0.3, '…and catch them on the shoulders'),
      key(stand(HALF_UP), 0.4, 0, 'Press overhead'),
      key(stand(OVERHEAD), 0.4, 0.4, 'Press overhead'),
      key(stand(HALF_UP), 0.5, 0, 'Back to the shoulders'),
      key(stand(AT_SHOULDERS), 0.5, 0.1, 'Back to the shoulders'),
    ],
  },
  ex_str_renegade_row: {
    view: { yaw: -60, elev: 12 },
    balance: { a: ['dbL'], b: ['toes'] },
    pin: ['toes'],
    props: PAIR,
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(plank({ pitch: 73 }, arms({ flex: 73, abd: 6, el: 2, rot: 0, pron: 90, ext: 0, grip: 0.95 }), legs({ abd: 12, dorsi: 9 })), 1.4, 0.4, 'Plank on two dumbbells, feet wide'),
      key(plank({ pitch: 73 }, arms({ flex: 73, abd: 6, el: 2, rot: 0, pron: 90, ext: 0, grip: 0.95 }), { armR: { flex: -20, abd: 8, el: 88, pro: -3 } }, legs({ abd: 12, dorsi: 9 })), 0.9, 0.7, 'Row to the hip — the hips stay level'),
    ],
  },
  ex_str_db_twist: {
    view: { yaw: -36, elev: 16 },
    support: ['butt'],
    pin: ['butt'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'goblet' }],
    focus: [SIDE_ABS_FOCUS, ABS_FOCUS],
    keys: [
      key(leanBack(0), 0.7, 0.1, 'Lean back, long spine, heels light'),
      key(leanBack(44), 0.8, 0.25, 'Turn the ribs to the right'),
      key(leanBack(0), 0.7, 0, 'Back through the middle…'),
      key(leanBack(-44), 0.8, 0.25, '…and to the left'),
    ],
  },
  ex_str_suitcase_march: {
    view: { yaw: -30, elev: 6 },
    pin: { joint: 'root' },
    props: [{ kind: 'dumbbell', id: 'dbR', hand: 'R', heavy: true }],
    focus: [{ at: sp('abdomen', 0.4, 290), len: 12, wid: 7 }, GLUTE_FOCUS],
    keys: [
      key(stand({ armR: { flex: 2, abd: 10, el: 5, pron: 90, grip: 0.95 } }), 0.7, 0.2, 'One dumbbell, stand tall — don’t lean'),
      key(stand({ armR: { flex: 2, abd: 10, el: 5, pron: 90, grip: 0.95 }, legR: { flex: 88, kn: 92, dorsi: 4 }, legL: { flex: 0, kn: 2, dorsi: 2 } }), 0.8, 0.5, 'Slow march · knee to hip height'),
      key(stand({ armR: { flex: 2, abd: 10, el: 5, pron: 90, grip: 0.95 } }), 0.7, 0.1, 'Foot down without a sound'),
      key(stand({ armR: { flex: 2, abd: 10, el: 5, pron: 90, grip: 0.95 }, legL: { flex: 88, kn: 92, dorsi: 4 }, legR: { flex: 0, kn: 2, dorsi: 2 } }), 0.8, 0.5, 'Other knee · hips level'),
    ],
  },

  // ═══ ENGINE ══════════════════════════════════════════════════════════════════════════
  ex_eng_burpee: {
    still: 9,
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    rest: ['hands', 'toes'],
    focus: [CHEST_FOCUS, QUAD_FOCUS],
    keys: BURPEE,
  },
  ex_eng_step_burpee: {
    still: 3,
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    rest: ['hands', 'toes'],
    focus: [QUAD_FOCUS, ABS_FOCUS],
    keys: [
      key(squatTo(0), 0.7, 0.3, 'Stand tall'),
      key(CROUCH, 1, 0.1, 'Squat, hands to the floor'),
      on('hands', pose(CROUCH, { legR: FOOT_UP }), 0.34, 0, 'Step one foot back…'),
      on('hands', pose(CROUCH, { legR: FOOT_BACK }), 0.34, 0.05, 'Step one foot back…'),
      on('hands', passing('L'), 0.34, 0, '…then the other: a straight plank'),
      on('hands', plank(PUSH_TOP), 0.34, 0.5, '…then the other: a straight plank'),
      on('hands', passing('R'), 0.34, 0, 'Step one foot in…'),
      on('hands', pose(CROUCH, { legL: FOOT_BACK }), 0.34, 0.05, 'Step one foot in…'),
      on('hands', pose(CROUCH, { legL: FOOT_UP }), 0.34, 0, '…then the other'),
      on('hands', CROUCH, 0.34, 0.05, '…then the other'),
      key(tiptoe(6, ARMS_UP), 1.2, 0.4, 'Stand up and reach'),
    ],
  },
  ex_eng_mountain_climber: {
    view: { yaw: -90, elev: 6 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['armR', 'armL'],
    focus: [ABS_FOCUS, { at: sp('thighR', 0.15, 0), len: 9, wid: 6 }],
    keys: times(3, () => [key(climb('R'), 0.44, 0.04, 'Knee to the chest, hips low'), key(climb('L'), 0.44, 0.04, 'Switch — hands stay planted')]),
  },
  ex_eng_high_knees: {
    view: { yaw: -70, elev: 6 },
    pin: { joint: 'root' },
    focus: [{ at: sp('thighR', 0.15, 0), len: 9, wid: 6 }, CALF_FOCUS],
    keys: times(4, () => [key(highKnee('R'), 0.38, 0.03, 'Knee to hip height, arms drive'), key(highKnee('L'), 0.38, 0.03, 'Quick, light feet')]),
  },
  ex_eng_shoulder_taps: {
    view: { yaw: -50, elev: 14 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['toes'],
    focus: [ABS_FOCUS, { at: sp('chest', 0.45, 95), len: 10, wid: 6 }],
    keys: [
      key(plank(PUSH_TOP, legs({ abd: 12 })), 0.5, 0.1, 'Plank, feet wide'),
      key(plank(PUSH_TOP, legs({ abd: 12 }), { reachR: reach('upperArmL', 0.12, 20, { tool: 'palm', elbow: 'down' }) }), 0.6, 0.3, 'Hand to the other shoulder'),
      key(plank(PUSH_TOP, legs({ abd: 12 })), 0.5, 0.1, 'The hips don’t sway'),
      key(plank(PUSH_TOP, legs({ abd: 12 }), { reachL: reach('upperArmR', 0.12, 340, { tool: 'palm', elbow: 'down' }) }), 0.6, 0.3, 'Other hand'),
    ],
  },
};
