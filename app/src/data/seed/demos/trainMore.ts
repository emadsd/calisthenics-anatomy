/** Demos — the Train tab's second wave: push, pull, dips and support, hanging core, handstand, core
 *  holds, legs, the posterior chain, wrists, the upper back, hip rotation and more stretches.
 *  Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, flatDorsi, hang, hipsUp, hooklying, key, legs, plank, pose, prone, quadruped, reach, sideLyingL, sitChair, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, benchUnder, splitStance } from './common';
import { KNEE_LIFTED, sit9090 } from './lower';
import { ON_BAR, chinOver, deadHang, tuckSit } from './train';

// ─── Geometry helpers ──────────────────────────────────────────────────────────────────

const RAD = Math.PI / 180;
const THIGH = 44;
const SHANK = 43.5;
/** Ankle height above the floor with the foot flat (cm). */
export const ANKLE_Y = 7.3;

/** Thigh angle (from straight down, + forward) and knee bend that put the ankle `fwd` cm in front of the
 *  hip and `down` cm below it, the knee bending forward. */
export function legReach(fwd: number, down: number): { thigh: number; kn: number } {
  const d = Math.min(THIGH + SHANK - 0.05, Math.hypot(fwd, down));
  const line = Math.atan2(fwd, down) / RAD;
  const a = Math.acos((THIGH * THIGH + d * d - SHANK * SHANK) / (2 * THIGH * d)) / RAD;
  const inner = Math.acos((THIGH * THIGH + SHANK * SHANK - d * d) / (2 * THIGH * SHANK)) / RAD;
  return { thigh: line + a, kn: 180 - inner };
}

/** A leg (sagittal) reaching a flat foot `fwd` cm ahead and `down` cm below the hip, trunk pitched `pitch`. */
export function flatLeg(fwd: number, down: number, pitch: number, extra: Record<string, number> = {}) {
  const { thigh, kn } = legReach(fwd, down);
  const flex = thigh + pitch;
  return { flex, kn, dorsi: flatDorsi(kn, flex, pitch), ...extra };
}

// ─── Shared positions ──────────────────────────────────────────────────────────────────

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
export const TRICEPS_FOCUS = { at: sp('upperArmR', 0.45, 180), len: 10, wid: 4 };
export const DELT_FOCUS = { at: sp('upperArmR', 0.12, 20), len: 8, wid: 6 };
export const LAT_FOCUS = { at: sp('chest', 0.42, 125), len: 12, wid: 7 };
export const ABS_FOCUS = { at: sp('abdomen', 0.45, 0), len: 14, wid: 9 };
export const QUAD_FOCUS = { at: sp('thighR', 0.4, 0), len: 16, wid: 7 };
export const GLUTE_FOCUS = { at: sp('glutes', 0.5, 150), len: 9, wid: 7 };
export const HAM_FOCUS = { at: sp('thighR', 0.55, 180), len: 16, wid: 6 };

/** Knee push-up: knees down, shins up; top and bottom. */
const KNEE_LEGS = legs({ kn: 100, dorsi: -35, toe: 0 });
const KNEE_TOP: Pose = { pitch: 53.7, ...pose(arms({ flex: 45, abd: 8.8, el: 3, ext: 88 }), KNEE_LEGS) };
const KNEE_BOTTOM: Pose = { pitch: 83.2, ...pose(arms({ flex: -34.8, abd: 30.9, rot: -3, el: 114.4, ext: 98 }), KNEE_LEGS) };
/** Pseudo planche push-up: hands by the waist, the lean kept on the way down. */
const PLANCHE_TOP: Pose = { pitch: 74.8, ...pose(arms({ flex: 50.5, abd: 6, el: 2, rot: 5, ext: 98 }), legs({ dorsi: -6, toe: 45 })) };
const PLANCHE_BOTTOM: Pose = { pitch: 92.7, ...pose(arms({ flex: -27.3, abd: 13, rot: 6, el: 117.5, ext: 98 }), legs({ dorsi: 0, toe: 45 })) };

/** Dip bars: a bar along each hand, the hands resting on them. */
const DIP_BARS: PropSpec[] = [
  { kind: 'box', top: { below: ['handR'] }, size: [5, 58], height: 4 },
  { kind: 'box', top: { below: ['handL'] }, size: [5, 58], height: 4 },
];
/** Step-up: right foot on a box `BOX_H` cm high, the left foot on the floor behind it. */
const BOX_H = 44;
const STEP_LOW = stand({ pitch: 16 }, { legR: { flex: 100, kn: 108, dorsi: 24.4, abd: 3 }, legL: { flex: 18.9, kn: 16.4, dorsi: 7.9, abd: 3 } }, arms({ flex: 20, el: 30 }));

/** Reverse lunge, on the way back: the back foot lifts first (so the toes never scrape), then steps back. */
export const LUNGE_LIFT = stand({ pitch: 2 }, { legR: { flex: 6, kn: 6, dorsi: flatDorsi(6, 6, 2), abd: 3 }, legL: { flex: 22, kn: 46, dorsi: 8, abd: 3 } });
export const LUNGE_BACK = stand({ pitch: 3 }, { legR: { flex: 12, kn: 14, dorsi: flatDorsi(14, 12, 3), abd: 3 }, legL: { flex: -28, kn: 95, dorsi: 12, toe: 0, abd: 3 } });

/** Elephant walk: folded, fingertips on the floor, the knees bent by `knR` and `knL`. */
const walkFold = (knR: number, knL: number) => {
  const pitch = 101.5 - 4.7 * (Math.min(knR, knL) / 24);
  const leg = (kn: number) => ({ flex: 104 + kn / 2, kn, dorsi: flatDorsi(kn, 104 + kn / 2, pitch), abd: 2 });
  return stand({ pitch, lumbar: { flex: 13.4 }, thorax: { flex: 20 }, neck: { flex: 14 } }, { legR: leg(knR), legL: leg(knL) }, arms({ flex: 122, abd: 6, el: 4, pron: 80 }));
};

/** Diamond push-up: hands together under the breastbone, and the chest down to them. */
const DIAMOND_TOP: Pose = { pitch: 73.4, ...pose(arms({ flex: 63.7, abd: -11.4, el: 3, rot: -45, pron: 165, ext: 92 }), legs({ dorsi: 12 })) };
const DIAMOND_BOTTOM: Pose = { pitch: 91.8, ...pose(arms({ flex: -23, abd: 14, rot: -40, el: 122, ext: 98 }), legs({ dorsi: -6 })) };

/** Butterfly: soles together, knees out; and folded over the feet. */
const BUTTERFLY_LEGS = legs({ flex: 105, abd: 60.6, rot: 77.4, kn: 139.5, dorsi: -10.6, inv: 6 });
const BUTTERFLY_FOLD = legs({ flex: 129.4, abd: 60.4, rot: 77.8, kn: 139.4, dorsi: -11, inv: 3.6 });
const HOLD_FEET: Pose = { reachR: reach('footR', 0.55, 40, { tool: 'fingers', elbow: 'out' }), reachL: reach('footL', 0.55, 320, { tool: 'fingers', elbow: 'out' }) };

/** Shrimp squat: standing on the right leg, the left foot held behind. */
const HOLD_BACK_FOOT = reach('footL', 0.45, 0, { tool: 'fingers', elbow: 'back' });
const SHRIMP_TALL = stand({ pitch: 8 }, { legR: { flex: 14, kn: 10, dorsi: 6, abd: 2 }, legL: { flex: -10, kn: 138, dorsi: -30, abd: 2 } }, { armR: { flex: 70, el: 10 }, reachL: HOLD_BACK_FOOT });

/** Hip thrust: the upper back on a bench 40 cm high, hips down. */
const THRUST_ARMS = arms({ flex: 0, abd: 62, el: 12, pron: 90 });
export const THRUST_LOW = supine({ pitch: -47.8, neck: { flex: 26 } }, legs({ flex: 86.9, kn: 117.5, dorsi: -15.5, abd: 5 }), THRUST_ARMS);
/** Sliding leg curl: hips up, the heels on their towels under the knees; half way out; and long. */
const LEG_CURL_IN = hipsUp({ pitch: -110.1, neck: { flex: 34.2 } }, arms({ flex: -33.3 }), legs({ flex: 5.6, kn: 96, dorsi: 2 }));
const LEG_CURL_HALF = hipsUp({ pitch: -104.8, neck: { flex: 26.5 } }, arms({ flex: -28.2 }), legs({ flex: 0.8, kn: 58, dorsi: 2 }));
const LEG_CURL_OUT = hipsUp({ pitch: -97.1, neck: { flex: 15.7 } }, arms({ flex: -20.8 }), legs({ flex: -5.4, kn: 20, dorsi: 2 }));

/** Open book: on the left side, knees stacked in front, both arms forward at shoulder height. */
const BOOK_CLOSED = sideLyingL(
  { neck: { side: 4 } },
  { legL: { flex: 90, kn: 90, abd: 1, rot: 4 }, legR: { flex: 90, kn: 90, abd: -11, rot: 0 } },
  { armL: { flex: 90, abd: 0, rot: 0, el: 2, pron: 90 }, armR: { plane: 90, flex: 0, abd: 90, el: 2, pron: 0 } },
);

/** Back bridge: on the back with the hands by the ears. */
const BRIDGE_ARMS = { abd: 8, pron: 165, rot: -10 };
const BRIDGE_START = hooklying(legs({ flex: 64.6, kn: 138, dorsi: -12.1 }), arms({ ...BRIDGE_ARMS, flex: 140.1, el: 132.8, ext: 90 }));

/** Half split: kneeling on the left knee, right leg straight in front on its heel, toes up, hands on blocks. */
const HALF_SPLIT_UP = pose({ pitch: 34 }, { legL: { flex: 36.9, kn: 93.5, dorsi: -58, toe: -8, abd: 3 }, legR: { flex: 97, kn: 0, dorsi: 8, abd: 3 } }, spine({ flex: 24 }), arms({ ...PALM_DOWN, flex: 58.9, abd: 12, el: 21.7, ext: 73 }));
const HALF_SPLIT_DOWN = pose({ pitch: 50 }, { legL: { flex: 57.8, kn: 98.4, dorsi: -58, toe: -8, abd: 3 }, legR: { flex: 113.2, kn: 0, dorsi: 8, abd: 3 } }, spine({ flex: 4 }), arms({ ...PALM_DOWN, flex: 53.9, abd: 12, el: 27.8, ext: 73 }));

/** Doorway stretch: left foot a step ahead; leaning in, the front knee bends. */
export const DOOR_STANCE: Pose = { legR: { flex: -6, kn: 2, dorsi: flatDorsi(2, -6), abd: 3 }, legL: { flex: 16, kn: 6, dorsi: flatDorsi(6, 16), abd: 3 } };
const DOOR_STANCE_LEAN: Pose = { legR: { flex: 0, kn: 2, dorsi: flatDorsi(2, 0, 10), abd: 3 }, legL: { flex: 34, kn: 24, dorsi: flatDorsi(24, 34, 10), abd: 3 } };

/** Calf stretch at the wall: right foot forward, left leg back with the heel down (hip, knee, ankle of each leg),
 *  palms on the wall. */
const calfStretch = (pitch: number, el: number, armFlex: number, front: [number, number, number], back: [number, number, number]) =>
  stand({ pitch }, { legR: { flex: front[0], kn: front[1], dorsi: front[2], abd: 3 }, legL: { flex: back[0], kn: back[1], dorsi: back[2], abd: 3 } }, arms({ ...PALM_DOWN, flex: armFlex, abd: 6, el, ext: 84 }));
const CALF_TALL = calfStretch(8, 8, 89.3, [48.4, 48.8, 8.3], [-20.7, 0, 29.6]);

/** Pigeon: right shin across in front, left leg long behind; chest up on straight arms, or down on the forearms. */
const PIGEON_UP = pose(
  { pitch: 42.8, lumbar: { flex: -14 }, thorax: { flex: -10 }, neck: { flex: -6 } },
  { legR: { flex: 127.4, abd: 19.5, rot: 87.4, kn: 104, dorsi: -20, inv: 12 }, legL: { flex: -42, abd: 2, kn: 4, dorsi: -58 } },
  arms({ ...PALM_DOWN, flex: 31.6, abd: 12, el: 24.2, ext: 70 }),
);
const PIGEON_DOWN = pose(
  { pitch: 64, lumbar: { flex: 6 }, thorax: { flex: 8 }, neck: { flex: 4 } },
  { legR: { flex: 145.1, abd: 20.6, rot: 89.2, kn: 104, dorsi: -20, inv: 12 }, legL: { flex: -19.4, abd: 2, kn: 4, dorsi: -58 } },
  arms({ flex: 93, abd: 12, el: 79, pron: 165, ext: 10 }),
);

export const ON_DIP_BARS: Pick<DemoSpec, 'support' | 'supportY' | 'pin' | 'lock' | 'props'> = {
  support: ['hands'],
  supportY: 108,
  pin: ['hands'],
  lock: ['armR', 'armL'],
  props: DIP_BARS,
};
/** On the dip bars: `sink` 0 = straight arms … 1 = shoulders at elbow height; `elev` + shrugged, − pushed down. */
export const dip = (sink: number, elev = -4, ...o: Pose[]) =>
  stand(
    { pitch: 4 + 20 * sink },
    legs({ flex: 12 + 6 * sink, kn: 85, dorsi: -30 }),
    arms({ flex: 4 - 58 * sink, abd: 10, el: 4 + 92 * sink, pron: 85, ext: 62 - 10 * sink, grip: 0.55, elev }),
    ...o,
  );

/** Hanging-core shapes: `hip` flexion, `kn` bend, the body tilting back `tilt`° as the legs rise. */
const hangRaise = (hip: number, kn: number, tilt: number, ...o: Pose[]) =>
  hang({ pitch: -tilt, lumbar: { flex: Math.min(18, hip / 8) } }, arms({ flex: 178 - tilt, elev: -3, pro: -1 }), legs({ flex: hip, kn, dorsi: -30 }), ...o);

/** Upside down on the hands: `pitch` 180 = vertical. */
export const inverted = (pitch: number, hip: number, elev: number, ...o: Pose[]) =>
  pose({ pitch }, arms({ flex: 178, abd: 6, el: 0, ...PALM_DOWN, ext: 90, elev }), legs({ flex: hip, kn: 0, dorsi: -38 }), ...o);

/** Pike push-up: hips high over straight legs; `bend` 0 top … 1 head near the floor. */
const pikePush = (bend: number, ...o: Pose[]) =>
  pose(
    { pitch: 132 + 10 * bend, neck: { flex: -8 } },
    legs({ flex: 92 + 4 * bend, kn: 0, dorsi: 18, toe: 35 }),
    arms({ ...PALM_DOWN, flex: 136 - 40 * bend, abd: 10, el: 4 + 96 * bend, ext: 86, elev: 4 - 6 * bend }),
    ...o,
  );

// ─── The demos ─────────────────────────────────────────────────────────────────────────

export const trainMoreDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ PUSH ════════════════════════════════════════════════════════════════════════════
  ex_str_knee_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['knees'], range: 70 },
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(plank(KNEE_TOP), 1.2, 0.5, 'Knees down · knees to head in one line'),
      key(plank(KNEE_BOTTOM), 2, 0.3, 'Chest to a fist above the floor · 2 s'),
      key(plank(KNEE_TOP), 1.2, 0.4, 'Push the floor away'),
    ],
  },

  ex_str_diamond_pushup: {
    view: { yaw: -60, elev: 14 },
    balance: { a: ['hands'], b: ['toes'], range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [TRICEPS_FOCUS, { at: sp('chest', 0.3, 5), len: 10, wid: 8 }],
    keys: [
      key(plank(DIAMOND_TOP), 1.2, 0.5, 'Hands together under the chest'),
      key(plank(DIAMOND_BOTTOM), 2, 0.3, 'Elbows close to the body · lower for 2 s'),
      key(plank(DIAMOND_TOP), 1.3, 0.4, 'Press to straight arms'),
    ],
  },

  ex_str_pike_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], range: 60 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [DELT_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(pikePush(0), 1.2, 0.5, 'Hips high, head between the arms'),
      key(pikePush(1), 2, 0.3, 'Head down in front of the hands · 2 s'),
      key(pikePush(0, { armR: { elev: 6 }, armL: { elev: 6 } }), 1.2, 0.5, 'Press up · push tall'),
    ],
  },

  ex_str_archer_pushup: {
    view: { yaw: -25, elev: 38 },
    balance: { a: ['hands'], b: ['toes'], range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.3, 30), len: 11, wid: 8 }, TRICEPS_FOCUS],
    keys: [
      key(plank(arms({ flex: 78, abd: 33, rot: -18, el: 4, ext: 84 })), 1.2, 0.5, 'Hands far apart, body straight'),
      key(plank({ yaw: -2, roll: 3 }, { armR: { flex: -4, abd: 38, el: 100, ext: 74 }, armL: { flex: 88, abd: 54, rot: -18, el: 0, ext: 62 } }), 2, 0.4, 'Bend the right arm · left arm stays straight'),
      key(plank(arms({ flex: 78, abd: 33, rot: -18, el: 4, ext: 84 })), 1.2, 0.4, 'Press back to the middle'),
    ],
  },

  ex_str_pseudo_planche_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [DELT_FOCUS, { at: sp('chest', 0.45, 95), len: 11, wid: 6 }],
    keys: [
      key(plank(PLANCHE_TOP, arms({ pro: 4 }), spine({ flex: 10 })), 1.2, 0.6, 'Hands by the waist, shoulders past the wrists'),
      key(plank(PLANCHE_BOTTOM), 2, 0.3, 'Keep the lean · lower, elbows back'),
      key(plank(PLANCHE_TOP, arms({ pro: 5 }), spine({ flex: 12 })), 1.3, 0.5, 'Press up · round the upper back'),
    ],
  },

  // ═══ PULL ════════════════════════════════════════════════════════════════════════════
  ex_str_chin_up: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(deadHang(5, arms({ rot: 0, pron: 5, abd: 6 })), 1, 0.4, 'Dead hang, palms toward you'),
      key(deadHang(-4, arms({ rot: 0, pron: 5, abd: 6, pro: -2 })), 0.6, 0.2, 'Shoulders down first'),
      key(chinOver(arms({ flex: 34, abd: 8, el: 150, rot: 0, pron: 5 })), 1.2, 0.5, 'Elbows down in front · chin over'),
      key(deadHang(5, arms({ rot: 0, pron: 5, abd: 6 })), 3, 0.4, 'Lower for 3 s to straight arms'),
    ],
  },

  ex_iso_tuck_front_lever: {
    view: { yaw: -90, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(deadHang(5, legs({ flex: 100, kn: 110, dorsi: -30 })), 1.2, 0.4, 'Hang, knees pulled up'),
      key(hang({ pitch: -84, lumbar: { flex: 8 } }, arms({ flex: 88, abd: 10, el: 0, elev: -3, pro: -3 }), legs({ flex: 128, kn: 138, dorsi: -30 })), 2, 2.4, 'Straight arms press down · back level · hold'),
      key(deadHang(5, legs({ flex: 100, kn: 110, dorsi: -30 })), 2, 0.4, 'Lower slowly to the hang'),
    ],
  },

  // ═══ DIPS & SUPPORT ══════════════════════════════════════════════════════════════════
  ex_iso_support_hold: {
    view: { yaw: -60, elev: 8 },
    ...ON_DIP_BARS,
    focus: [{ at: sp('chest', 0.5, 120), len: 10, wid: 6 }, TRICEPS_FOCUS],
    keys: [
      key(dip(0, 4), 1, 0.4, 'Straight arms on the bars, knees bent'),
      key(dip(0, -6), 1, 2.6, 'Push the bars down · shoulders away from the ears'),
      key(dip(0, -6, { breath: 0.7 }), 1, 1, 'Elbows locked · breathe'),
    ],
  },

  ex_str_support_shrugs: {
    view: { yaw: -60, elev: 8 },
    ...ON_DIP_BARS,
    focus: [{ at: sp('chest', 0.5, 120), len: 10, wid: 6 }, { at: sp('chest', 0.2, 60), len: 9, wid: 6, tone: 'stab' }],
    keys: [
      key(dip(0, -6), 1, 0.3, 'Straight-arm support'),
      key(dip(0, 5), 1.6, 0.3, 'Let the shoulders rise toward the ears'),
      key(dip(0, -7), 1, 1, 'Push the bars down — body rises · hold 1 s'),
    ],
  },

  ex_str_bench_dip: {
    view: { yaw: -90, elev: 8 },
    pin: ['feet'],
    lock: ['armR', 'armL', 'legR', 'legL'],
    props: [{ kind: 'box', top: { joint: 'palms' }, size: [64, 34], shift: [0, -16] }],
    focus: [TRICEPS_FOCUS, { at: sp('chest', 0.3, 35), len: 9, wid: 6 }],
    keys: [
      key(stand({ pitch: 0 }, legs({ flex: 87.7, kn: 91, dorsi: 5, abd: 3 }), arms({ flex: -19.4, abd: 12, el: 6, pron: 175, ext: 84, grip: 0.62 })), 1.2, 0.4, 'Hands on the bench edge, hips just off it'),
      key(stand({ pitch: 5 }, legs({ flex: 130, kn: 116.8, dorsi: -4, abd: 3 }), arms({ flex: -80.4, abd: 12, el: 108, pron: 175, ext: 84, grip: 0.62 })), 2, 0.3, 'Elbows straight back · lower for 2 s'),
      key(stand({ pitch: 0 }, legs({ flex: 87.7, kn: 91, dorsi: 5, abd: 3 }), arms({ flex: -19.4, abd: 12, el: 6, pron: 175, ext: 84, grip: 0.62 })), 1.2, 0.4, 'Press to straight arms'),
    ],
  },

  ex_str_negative_dip: {
    view: { yaw: -60, elev: 8 },
    ...ON_DIP_BARS,
    focus: [TRICEPS_FOCUS, { at: sp('chest', 0.3, 30), len: 10, wid: 7 }],
    keys: [
      key(dip(0, -5), 1, 0.6, 'Start at the top, arms straight'),
      key(dip(1, -2), 4.5, 0.4, 'Lower for 4–5 s — fight the drop'),
      key(dip(0, -5), 1.6, 0.4, 'Step back up · repeat'),
    ],
  },

  ex_str_dip: {
    view: { yaw: -60, elev: 8 },
    ...ON_DIP_BARS,
    focus: [{ at: sp('chest', 0.3, 30), len: 10, wid: 7 }, TRICEPS_FOCUS],
    keys: [
      key(dip(0, -5), 1, 0.4, 'Support, shoulders down'),
      key(dip(1, -2), 2, 0.3, 'Lean slightly · shoulders to elbow height'),
      key(dip(0, -6), 1.1, 0.5, 'Press to locked elbows · push down'),
    ],
  },

  // ═══ HANGING CORE ════════════════════════════════════════════════════════════════════
  ex_str_lying_leg_raise: {
    view: { yaw: -90, elev: 10 },
    focus: [{ at: sp('abdomen', 0.25, 0), len: 12, wid: 9 }],
    keys: [
      key(supine({ lumbar: { flex: 6 } }, arms({ abd: 10, el: 4, pron: 165 }), legs({ flex: 6, kn: 0, dorsi: -20 })), 1, 0.4, 'Back flat, legs long'),
      key(supine({ lumbar: { flex: 8 } }, arms({ abd: 10, el: 4, pron: 165 }), legs({ flex: 88, kn: 0, dorsi: -20 })), 1.2, 0.4, 'Legs up to vertical'),
      key(supine({ lumbar: { flex: 6 } }, arms({ abd: 10, el: 4, pron: 165 }), legs({ flex: 10, kn: 0, dorsi: -20 })), 3, 0.3, 'Lower for 3 s — back stays down'),
    ],
  },

  ex_str_hanging_knee_raise: {
    view: { yaw: -90, elev: 6 },
    ...ON_BAR,
    focus: [ABS_FOCUS, { at: sp('pelvis', 0.6, 30), len: 8, wid: 6, tone: 'stab' }],
    keys: [
      key(deadHang(-3), 1, 0.4, 'Active hang, shoulders down'),
      key(hangRaise(112, 118, 8), 1, 0.6, 'Knees up · curl the pelvis'),
      key(deadHang(-3), 2, 0.6, 'Lower for 2 s · no swing'),
    ],
  },

  ex_str_hanging_leg_raise: {
    view: { yaw: -90, elev: 6 },
    ...ON_BAR,
    focus: [ABS_FOCUS, { at: sp('thighR', 0.15, 0), len: 9, wid: 6, tone: 'stab' }],
    keys: [
      key(deadHang(-3, legs({ dorsi: -40 })), 1, 0.4, 'Active hang, legs straight'),
      key(hangRaise(92, 0, 14, legs({ dorsi: -40 })), 1.2, 1, 'Straight legs up to level · hold'),
      key(deadHang(-3, legs({ dorsi: -40 })), 3, 0.5, 'Lower for 3 s'),
    ],
  },

  ex_str_toes_to_bar: {
    view: { yaw: -90, elev: 6 },
    ...ON_BAR,
    focus: [ABS_FOCUS, LAT_FOCUS],
    keys: [
      key(deadHang(-3, legs({ dorsi: -40 })), 1, 0.4, 'Active hang'),
      key(hangRaise(92, 0, 16, legs({ dorsi: -40 })), 1, 0, 'Legs up, press the bar down…'),
      key(hangRaise(150, 4, 46, legs({ dorsi: -45 })), 1, 0.6, '…toes to the bar'),
      key(deadHang(-3, legs({ dorsi: -40 })), 3, 0.5, 'Lower for 3 s, no swing'),
    ],
  },

  // ═══ HANDSTAND ═══════════════════════════════════════════════════════════════════════
  ex_iso_pike_box_hold: {
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['toes'] }, size: [44, 36], shift: [0, -6] }],
    focus: [DELT_FOCUS, { at: sp('chest', 0.45, 95), len: 10, wid: 6 }],
    keys: [
      key(inverted(180, 124, 0, legs({ dorsi: 10, toe: 40 })), 1.2, 0.6, 'Feet on the box, hips over the hands'),
      key(inverted(180, 124, 6, legs({ dorsi: 10, toe: 40 })), 1, 2.6, 'Push the floor away · shoulders to the ears'),
      key(inverted(180, 124, 6, legs({ dorsi: 10, toe: 40 }), { breath: 0.7 }), 1, 1, 'Look between the hands · breathe'),
    ],
  },

  ex_iso_wall_l_handstand: {
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'wall', touch: { against: ['feet'] }, face: 'front' }],
    focus: [DELT_FOCUS, { at: sp('chest', 0.45, 95), len: 10, wid: 6 }],
    keys: [
      key(inverted(180, 90, 0, legs({ dorsi: 0 })), 1.2, 0.6, 'Feet flat on the wall, legs level'),
      key(inverted(180, 90, 6, legs({ dorsi: 0 })), 1, 2.6, 'Hips over the shoulders · push tall'),
      key(inverted(180, 90, 6, legs({ dorsi: 0 }), { breath: 0.7 }), 1, 1, 'Arms by the ears · breathe'),
    ],
  },

  ex_iso_wall_handstand: {
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    pin: ['hands'],
    props: [{ kind: 'wall', touch: { against: ['toes', 'chest', 'head'] }, face: 'front' }],
    focus: [DELT_FOCUS, ABS_FOCUS],
    keys: [
      key(inverted(180, 0, 0, { lumbar: { flex: 4 } }), 1.2, 0.6, 'Toes on the wall, body straight'),
      key(inverted(180, 0, 6, { lumbar: { flex: 6 } }), 1, 2.6, 'Ribs in, glutes on · push tall'),
      key(inverted(180, 0, 6, { lumbar: { flex: 6 }, breath: 0.6 }), 1, 1, 'One straight line · breathe'),
    ],
  },

  ex_iso_wall_toe_pulls: {
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    pin: ['hands'],
    props: [{ kind: 'wall', touch: { against: ['toes', 'chest', 'head'] }, face: 'front' }],
    focus: [{ at: sp('forearmR', 0.75, 0), len: 8, wid: 4 }, ABS_FOCUS],
    keys: [
      key(inverted(180, 0, 6, { lumbar: { flex: 6 } }), 1, 0.6, 'Chest-to-wall handstand'),
      key(inverted(184, -2, 6, { lumbar: { flex: 8 } }, arms({ ext: 94, grip: -0.2 })), 1, 1.8, 'Fingers press · toes leave the wall · balance'),
      key(inverted(180, 0, 6, { lumbar: { flex: 6 } }), 0.8, 0.6, 'Toes back to the wall'),
    ],
  },

  // ═══ CORE HOLDS ══════════════════════════════════════════════════════════════════════
  ex_iso_arch_hold: {
    view: { yaw: -90, elev: 10 },
    focus: [{ at: sp('abdomen', 0.4, 180), len: 14, wid: 9 }, { at: sp('glutes', 0.4, 180), len: 9, wid: 8 }],
    keys: [
      key(prone(arms({ flex: 165, abd: 14, el: 4, pron: 90 }), legs({ dorsi: -40 })), 1, 0.4, 'Face down, arms overhead'),
      key(prone({ lumbar: { flex: -12 }, thorax: { flex: -10 }, neck: { flex: -4 } }, arms({ flex: 168, abd: 14, el: 0, pron: 90 }), legs({ flex: -14, kn: 0, dorsi: -40 })), 1.2, 2.6, 'Glutes on · lift arms, chest and legs · hold'),
      key(prone({ lumbar: { flex: -12 }, thorax: { flex: -10 }, neck: { flex: -4 }, breath: 0.6 }, arms({ flex: 168, abd: 14, el: 0, pron: 90 }), legs({ flex: -14, kn: 0, dorsi: -40 })), 1, 1, 'Long neck · breathe'),
    ],
  },

  ex_iso_l_sit: {
    view: { yaw: -36, elev: 14 },
    support: ['hands'],
    supportY: 12,
    pin: ['hands'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [7, 34] },
      { kind: 'box', top: { below: ['handL'] }, size: [7, 34] },
    ],
    focus: [{ at: sp('thighR', 0.15, 0), len: 9, wid: 6 }, ABS_FOCUS],
    keys: [
      key(tuckSit(146, 152, -5), 1.2, 0.4, 'Push tall · knees tucked'),
      key(tuckSit(92, 0, -6, legs({ dorsi: -30 })), 1.2, 2.4, 'Straighten the legs level · hold'),
      key(tuckSit(146, 152, -5), 1, 0.4, 'Tuck before you sink'),
    ],
  },

  ex_str_hollow_rock: {
    view: { yaw: -90, elev: 8 },
    focus: [ABS_FOCUS],
    keys: [
      key(supine({ lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 30, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 1, 0.3, 'Hollow shape, lower back down'),
      key(supine({ pitch: -78, lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 30, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 0.6, 0, 'Rock up onto the hips…'),
      key(supine({ pitch: -102, lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 30, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 0.9, 0, '…and back onto the shoulder blades'),
      key(supine({ pitch: -80, lumbar: { flex: 8 }, thorax: { flex: 22 }, neck: { flex: 12 } }, legs({ flex: 30, kn: 0, dorsi: -30 }), arms({ flex: 165, el: 0, pron: 90 })), 0.9, 0, 'The shape never changes'),
    ],
  },

  // ═══ HANG ════════════════════════════════════════════════════════════════════════════
  ex_iso_feet_assisted_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    props: [{ kind: 'bar', at: { joint: 'palms' } }, { kind: 'box', top: { below: ['feet'] }, size: [44, 40] }],
    focus: [{ at: sp('forearmR', 0.3, 0), len: 10, wid: 4 }, LAT_FOCUS],
    keys: [
      key(deadHang(5, legs({ flex: 26, kn: 64, dorsi: 30 })), 1, 1, 'Feet on the box, arms straight'),
      key(deadHang(7, legs({ flex: 26, kn: 64, dorsi: 30 }), { breath: 0.9 }), 1.6, 1, 'Let the arms take some weight · breathe in'),
      key(deadHang(5, legs({ flex: 26, kn: 64, dorsi: 30 }), { breath: 0.1 }), 2, 1, 'Long breath out'),
    ],
  },

  // ═══ LEGS ════════════════════════════════════════════════════════════════════════════
  ex_str_reverse_lunge: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand(), 1, 0.4, 'Stand tall, feet hip-width'),
      key(LUNGE_LIFT, 0.7, 0, 'Lift one foot…'),
      key(LUNGE_BACK, 0.8, 0, '…and step it back'),
      key(stand({ pitch: 4 }, splitStance(93.5, 100, 8, 103.5, 4)), 1.2, 0.4, 'Back knee nearly to the floor'),
      key(LUNGE_BACK, 1, 0, 'Push through the front heel…'),
      key(LUNGE_LIFT, 0.8, 0, '…and step forward'),
      key(stand(), 0.7, 0.3, 'Stand tall'),
    ],
  },

  ex_str_step_up: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    supportY: BOX_H,
    rest: ['toesL'],
    pin: ['footR'],
    lock: ['legR'],
    props: [{ kind: 'box', top: { below: ['footR'] }, size: [42, 36] }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(STEP_LOW, 1, 0.4, 'Whole foot on the box'),
      key(stand({ pitch: 3 }, { legR: { flex: 5, kn: 4, dorsi: 2, abd: 3 }, legL: { flex: 62, kn: 84, dorsi: 0, abd: 3 } }, arms({ flex: 10, el: 20 })), 1.9, 0.5, 'Stand up on it · the back foot only follows'),
      key(STEP_LOW, 2, 0.4, 'Lower slowly with the same leg'),
    ],
  },

  ex_str_cossack_squat: {
    view: { yaw: 0, elev: 12 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR', 'legL'],
    focus: [QUAD_FOCUS, { at: sp('thighL', 0.35, 270), len: 13, wid: 6, tone: 'mob' }],
    keys: [
      key(stand(legs({ abd: 20, rot: 22, kn: 4, flex: 2, dorsi: 2 }), arms({ flex: 40, el: 30 })), 1, 0.4, 'Wide stance, toes slightly out'),
      key(stand({ pitch: 24 }, { legR: { flex: 110, abd: 26, rot: 30, kn: 120, dorsi: 28 }, legL: { flex: 30, abd: 50, rot: -10, kn: 0, dorsi: 0 } }, arms({ flex: 80, el: 20 })), 2, 0.5, 'Sit into the right leg · left leg straight'),
      key(stand(legs({ abd: 20, rot: 22, kn: 4, flex: 2, dorsi: 2 }), arms({ flex: 40, el: 30 })), 1.2, 0.3, 'Push back to the middle'),
    ],
  },

  ex_str_bulgarian_split_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['footL'] }, size: [42, 34], shift: [0, -8] }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ pitch: 5 }, { legR: { flex: 46.4, kn: 48, dorsi: 8, abd: 3 }, legL: { flex: -9.1, kn: 83, dorsi: -61, abd: 3 } }), 1, 0.4, 'Back foot on the bench, front foot forward'),
      key(stand({ pitch: 10 }, { legR: { flex: 99.2, kn: 115.9, dorsi: 27, abd: 3 }, legL: { flex: -24.3, kn: 104.9, dorsi: -70, abd: 3 } }), 2, 0.4, 'Straight down · back knee near the floor'),
      key(stand({ pitch: 5 }, { legR: { flex: 46.4, kn: 48, dorsi: 8, abd: 3 }, legL: { flex: -9.1, kn: 83, dorsi: -61, abd: 3 } }), 1.1, 0.4, 'Drive up through the front heel'),
    ],
  },

  ex_str_shrimp_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(SHRIMP_TALL, 1, 0.4, 'On one leg, hold the back foot'),
      key(stand({ pitch: 35 }, { legR: { flex: 81.1, kn: 78, dorsi: 31.9, abd: 3 }, legL: { flex: 36, kn: 138, dorsi: -30, abd: 3 } }, { armR: { flex: 104, el: 8 }, reachL: HOLD_BACK_FOOT }), 1.1, 0, 'Lower for 2 s, chest forward'),
      key(
        stand({ pitch: 58.4 }, { legR: { flex: 142, kn: 124.5, dorsi: 40.8, abd: 3 }, legL: { flex: 60, kn: 138, dorsi: -30, abd: 3 } }, { armR: { flex: 124, el: 6 }, reachL: HOLD_BACK_FOOT }),
        1,
        0.3,
        'Lower until the back knee kisses the floor',
      ),
      key(SHRIMP_TALL, 1.2, 0.4, 'Drive up — no bounce'),
    ],
  },

  // ═══ POSTERIOR CHAIN ═════════════════════════════════════════════════════════════════
  ex_str_glute_bridge: {
    view: { yaw: -90, elev: 8 },
    support: ['chest'],
    rest: ['feet', 'hands'],
    pin: ['chest'],
    lock: ['legR', 'legL', 'armR', 'armL'],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }, HAM_FOCUS],
    keys: [
      key(hooklying(), 1, 0.4, 'Knees bent, feet flat'),
      key(hipsUp(), 1.2, 2, 'Heels push · hips up · squeeze 2 s'),
      key(hooklying(), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_str_hip_hinge: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand(legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) }), { reachR: reach('pelvis', 0.44, 84, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.44, 276, { tool: 'palm', elbow: 'out' }) }), 1, 0.4, 'Hands on the hips, knees soft'),
      key(stand({ pitch: 64 }, legs({ flex: 72, kn: 16, dorsi: flatDorsi(16, 72, 64) }), { neck: { flex: -14 }, reachR: reach('pelvis', 0.44, 84, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.44, 276, { tool: 'palm', elbow: 'out' }) }), 3, 0.4, 'Hips back, flat back · 3 s down'),
      key(stand(legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) }), { reachR: reach('pelvis', 0.44, 84, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.44, 276, { tool: 'palm', elbow: 'out' }) }), 1, 0.4, 'Glutes drive the hips forward'),
    ],
  },

  ex_str_single_leg_rdl: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ legR: { flex: 8, kn: 12, dorsi: flatDorsi(12, 8), abd: 3 }, legL: { flex: 2, kn: 48, dorsi: -20, abd: 3 } }), 1, 0.4, 'On one leg, knee soft'),
      key(stand({ pitch: 80 }, { legR: { flex: 86, kn: 16, dorsi: flatDorsi(16, 86, 80), abd: 3 }, legL: { flex: 0, kn: 4, dorsi: 0, abd: 3 } }, arms({ flex: 82, abd: 6, el: 6, pron: 80 }), { neck: { flex: -16 } }), 3, 0.5, 'Hinge · the back leg rises in line'),
      key(stand({ legR: { flex: 8, kn: 12, dorsi: flatDorsi(12, 8), abd: 3 }, legL: { flex: 2, kn: 48, dorsi: -20, abd: 3 } }), 1.2, 0.4, 'Drive the hip forward to stand'),
    ],
  },

  ex_str_hip_thrust: {
    view: { yaw: -90, elev: 8 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['chest'] }, size: [90, 34], shift: [0, -8] }],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }],
    keys: [
      key(THRUST_LOW, 1, 0.4, 'Upper back on the bench, hips low'),
      key(supine({ pitch: -84.5, neck: { flex: 34 } }, legs({ flex: 12.7, kn: 103.2, dorsi: 5.7, abd: 5 }), THRUST_ARMS), 1.2, 2, 'Drive the heels · flat tabletop · squeeze'),
      key(THRUST_LOW, 2, 0.3, 'Lower the hips'),
    ],
  },

  ex_str_sliding_leg_curl: {
    view: { yaw: -90, elev: 8 },
    support: ['chest'],
    rest: ['hands'],
    pin: ['chest'],
    lock: ['armR', 'armL'],
    free: ['legR', 'legL'],
    props: [
      { kind: 'towel', at: sp('footR', 0.12, 180), along: 'across', len: 15, r: 1.2 },
      { kind: 'towel', at: sp('footL', 0.12, 180), along: 'across', len: 15, r: 1.2 },
    ],
    focus: [HAM_FOCUS, { at: sp('glutes', 0.4, 180), len: 9, wid: 7, tone: 'stab' }],
    keys: [
      key(LEG_CURL_IN, 0.8, 0.4, 'Heels on towels, hips up'),
      key(LEG_CURL_HALF, 1.5, 0, 'Slide the heels out — hips stay up'),
      key(LEG_CURL_OUT, 1.5, 0.3, 'Slide the heels out — hips stay up'),
      key(LEG_CURL_HALF, 0.8, 0, 'Curl them back in'),
    ],
  },

  // ═══ HOLD ════════════════════════════════════════════════════════════════════════════
  ex_iso_horse_stance: {
    view: { yaw: 0, elev: 10 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [QUAD_FOCUS, { at: sp('thighR', 0.4, 270), len: 12, wid: 6, tone: 'stab' }],
    keys: [
      key(stand(legs({ abd: 26, rot: 28, kn: 4, flex: 2 }), arms({ flex: 70, abd: 4, el: 30, pron: 70 })), 1, 0.4, 'Feet wide, toes out'),
      key(stand(legs({ abd: 34, rot: 30, flex: 78, kn: 92, dorsi: 14 }), arms({ flex: 80, abd: 4, el: 20, pron: 70 })), 1.8, 2.6, 'Sit down, knees out over the toes · hold'),
      key(stand(legs({ abd: 34, rot: 30, flex: 78, kn: 92, dorsi: 14 }), arms({ flex: 80, abd: 4, el: 20, pron: 70 }), { breath: 0.7 }), 1, 0.8, 'Sit tall · breathe'),
      key(stand(legs({ abd: 26, rot: 28, kn: 4, flex: 2 }), arms({ flex: 70, abd: 4, el: 30, pron: 70 })), 1.4, 0.3, 'Stand up slowly'),
    ],
  },

  // ═══ WRISTS ══════════════════════════════════════════════════════════════════════════
  ex_mob_wrist_flexion_rocks: {
    view: { yaw: -60, elev: 14 },
    support: ['kneeR', 'kneeL'],
    rest: ['hands'],
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('forearmR', 0.75, 180), len: 9, wid: 4 }],
    keys: [
      key(quadruped({ pitch: 84.9 }, arms({ flex: 70.3, ext: -76, grip: 0.1 }), legs({ flex: 74.5, kn: 80.3 })), 1, 0.4, 'Backs of the hands down, fingers toward the knees'),
      key(quadruped({ pitch: 83.1 }, arms({ flex: 84, ext: -90, grip: 0.1 }), legs({ flex: 93.2, kn: 100.7 })), 1.6, 1.6, 'Rock the shoulders back · gentle stretch · hold 2 s'),
      key(quadruped({ pitch: 84.9 }, arms({ flex: 70.3, ext: -76, grip: 0.1 }), legs({ flex: 74.5, kn: 80.3 })), 1.4, 0.4, 'Rock forward again'),
    ],
  },

  ex_str_wrist_curl: {
    view: { yaw: 8, elev: 16, crop: ['handR', 'forearmR', 'upperArmR', 'chest'] },
    ...BENCH_SEAT,
    free: ['armR'],
    props: [{ kind: 'dumbbell', hand: 'R' }, { kind: 'box', top: { below: ['forearmR'] }, size: [58, 18], height: 4, shift: [0, -4] }, benchUnder()],
    focus: [{ at: sp('forearmR', 0.3, 0), len: 9, wid: 4 }],
    keys: [
      key(sitChair({ armR: { flex: 30, abd: 6, el: 62, pron: 0, ext: 50, grip: 0.7 } }), 1.2, 0.4, 'Palm up on the table · the weight lowers the hand'),
      key(sitChair({ armR: { flex: 30, abd: 6, el: 62, pron: 0, ext: -60, grip: 0.95 } }), 1, 1, 'Curl the wrist up · squeeze 1 s'),
      key(sitChair({ armR: { flex: 30, abd: 6, el: 62, pron: 0, ext: 50, grip: 0.7 } }), 3, 0.3, 'Lower for 3 s'),
    ],
  },

  // ═══ UPPER BACK ══════════════════════════════════════════════════════════════════════
  ex_mob_cat_cow: {
    view: { yaw: -90, elev: 10 },
    support: ['knees', 'shankR', 'shankL'],
    rest: ['hands'],
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.45, 180), len: 14, wid: 9 }, { at: sp('abdomen', 0.5, 180), len: 10, wid: 8 }],
    keys: [
      key(quadruped(), 1, 0.3, 'Hands under the shoulders, knees under the hips'),
      key(quadruped({ pitch: 59.4, lumbar: { flex: 14 }, thorax: { flex: 16 }, neck: { flex: 22 } }, arms({ flex: 83.5, el: 12, pro: 3 }), legs({ flex: 57.9 })), 1.8, 0.6, 'Breathe out · round up, tail tucked'),
      key(quadruped({ pitch: 92.3, lumbar: { flex: -14 }, thorax: { flex: -10 }, neck: { flex: -18 }, breath: 0.8 }, arms({ flex: 67.1, el: 0, pro: 0 }), legs({ flex: 90.7 })), 2, 0.6, 'Breathe in · belly sinks, chest forward'),
      key(quadruped(), 1.2, 0.2, 'Slow wave through the back'),
    ],
  },

  ex_mob_open_book: {
    view: { yaw: 0, elev: 62 },
    support: ['pelvis', 'thighL', 'kneeL', 'chest', 'upperArmL'],
    rest: ['handL'],
    lock: ['armL'],
    props: [{ kind: 'towel', at: { below: ['head'] }, r: 6.2, len: 30, along: 'across' }],
    focus: [{ at: sp('chest', 0.6, 30), len: 12, wid: 8 }],
    keys: [
      key(BOOK_CLOSED, 1, 0.4, 'On your side, knees stacked, arms together'),
      key(pose(BOOK_CLOSED, { thorax: { rot: 58 }, lumbar: { rot: 10 }, neck: { rot: 40 }, armR: { plane: -16, el: 4 } }), 2.4, 1.6, 'Open the top arm over · chest turns · eyes follow'),
      key(BOOK_CLOSED, 2, 0.4, 'Close the book'),
    ],
  },

  ex_mob_thread_the_needle: {
    view: { yaw: -30, elev: 26 },
    support: ['knees', 'shankR', 'shankL'],
    pin: ['knees'],
    rest: ['handL'],
    lock: ['armL'],
    focus: [{ at: sp('chest', 0.45, 160), len: 12, wid: 8 }],
    keys: [
      key(quadruped(), 1.2, 0.4, 'Hands and knees'),
      key(quadruped({ pitch: 82, armR: { flex: 84, plane: 24, abd: 0, rot: 0, el: 58, pron: 60, ext: 0 }, armL: { el: 8 } }), 0.9, 0, 'Lift the right hand…'),
      key(
        quadruped(
          { pitch: 123.7, roll: -1.2, lumbar: { flex: 4.6, rot: -10.7 }, thorax: { flex: 1.8, rot: -45 }, neck: { side: -27.9, rot: -14.4, flex: -14.2 } },
          { armR: { flex: 79.5, plane: 33.2, abd: 0, rot: 0, el: 6, pron: 0, ext: 0 }, armL: { flex: 69.2, abd: 0.8, el: 72, ext: 80 } },
          legs({ flex: 103.3 }),
        ),
        1.8,
        1.4,
        'Slide the right arm under · shoulder and ear down',
      ),
      key(quadruped({ thorax: { rot: 48 }, neck: { rot: 24 }, armR: { flex: 90, plane: -130, rot: 0, el: 2, pron: 90, ext: 0 }, armL: { el: 4 } }), 2.6, 1.4, 'Reach it up to the ceiling · chest opens'),
      key(quadruped(), 1.6, 0.3, 'Back to the start'),
    ],
  },

  ex_flex_bridge: {
    view: { yaw: -90, elev: 8 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL', 'armR', 'armL'],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('chest', 0.3, 20), len: 10, wid: 8 }],
    keys: [
      key(BRIDGE_START, 1.2, 0.5, 'Hands flat by the ears, fingers to the shoulders'),
      key(hooklying({ pitch: -86.9, lumbar: { flex: 0 }, thorax: { flex: -18.9 }, neck: { flex: -9.2 } }, legs({ flex: 16.7, kn: 98.4, dorsi: -5.9 }), arms({ ...BRIDGE_ARMS, flex: 187.3, el: 114.5, ext: 84.3 })), 1.4, 0.3, 'Lift the hips, then push…'),
      key(hooklying({ pitch: -89, lumbar: { flex: -24 }, thorax: { flex: -20 }, neck: { flex: -26 } }, legs({ flex: -30.6, kn: 67.9, dorsi: 11 }), arms({ ...BRIDGE_ARMS, flex: 190.3, el: 4, ext: 100 })), 1.8, 2.2, '…to straight arms · chest toward the wall behind'),
      key(BRIDGE_START, 2.4, 0.4, 'Chin tucked · lower onto the upper back'),
    ],
  },

  // ═══ HIP ROTATION ════════════════════════════════════════════════════════════════════
  ex_flex_figure_four: {
    view: { yaw: -40, elev: 24 },
    support: ['chest', 'glutes'],
    focus: [{ at: sp('glutes', 0.5, 150), len: 9, wid: 7, tone: 'mob' }],
    keys: [
      key(hooklying({ legR: { flex: 88.8, abd: 19, rot: 70.1, kn: 114.4, dorsi: 0 } }), 1.2, 0.4, 'Right ankle crossed over the left knee'),
      key(
        hooklying({
          legL: { flex: 108, kn: 96, dorsi: 0 },
          legR: { flex: 131, abd: 22, rot: 82.7, kn: 114.5, dorsi: 0 },
          reachR: reach('thighL', 0.62, 200, { tool: 'palm', elbow: 'out' }),
          reachL: reach('thighL', 0.62, 100, { tool: 'palm', elbow: 'out' }),
          neck: { flex: 8 },
        }),
        1.8,
        2.6,
        'Pull the left thigh in · right knee opens · hold',
      ),
      key(hooklying({ legR: { flex: 88.8, abd: 19, rot: 70.1, kn: 114.4, dorsi: 0 } }), 1.6, 0.4, 'Release slowly'),
    ],
  },

  ex_flex_pigeon: {
    view: { yaw: -40, elev: 22 },
    support: ['shankR', 'kneeR', 'thighR', 'thighL', 'kneeL', 'shankL'],
    pin: ['kneeR'],
    focus: [{ at: sp('glutes', 0.5, 150), len: 9, wid: 7, tone: 'mob' }, { at: sp('thighL', 0.12, 0), len: 10, wid: 6 }],
    keys: [
      key(PIGEON_UP, 1.2, 1, 'Front shin across, back leg long · hips square'),
      key(PIGEON_DOWN, 3, 2.6, 'Walk the hands out · down onto the forearms · hold'),
      key(PIGEON_UP, 2.8, 0.4, 'Come up slowly'),
    ],
  },

  ex_mob_90_90_lift_offs: {
    view: { yaw: -15, elev: 50 },
    rest: ['hands'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('pelvis', 0.5, 270), len: 10, wid: 7 }],
    keys: [
      key(sit9090('R'), 1, 0.6, 'Sit tall in the 90/90'),
      key(sit9090('R', { legL: KNEE_LIFTED }), 1, 2.4, 'Lift the back foot and knee · hold 3–5 s'),
      key(sit9090('R'), 1.6, 0.6, 'Lower slowly'),
    ],
  },

  // ═══ MORE FLEXIBILITY ════════════════════════════════════════════════════════════════
  ex_flex_elephant_walk: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [HAM_FOCUS, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(walkFold(24, 24), 1, 0.4, 'Fold, knees bent enough to reach down'),
      key(walkFold(0, 40), 1.2, 1.2, 'Straighten the right knee · heel down'),
      key(walkFold(40, 0), 1.6, 1.2, 'Switch — like walking in place'),
      key(walkFold(0, 40), 1.6, 1.2, 'Quads on in the straight leg'),
      key(walkFold(24, 24), 1.2, 0.3, 'Hips high'),
    ],
  },

  ex_flex_butterfly: {
    view: { yaw: -20, elev: 30 },
    support: ['butt'],
    free: ['legR', 'legL'],
    pin: ['butt'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 13, wid: 6 }],
    keys: [
      key(sitLong({ pitch: 2 }, BUTTERFLY_LEGS, HOLD_FEET), 1.2, 0.6, 'Soles together, sit tall'),
      key(sitLong({ pitch: 26, lumbar: { flex: 10 }, thorax: { flex: 12 } }, BUTTERFLY_FOLD, HOLD_FEET), 2, 2.6, 'Fold forward from the hips · hold'),
      key(sitLong({ pitch: 2 }, BUTTERFLY_LEGS, HOLD_FEET), 1.6, 0.4, 'Sit tall again'),
    ],
  },

  ex_flex_half_split: {
    view: { yaw: -90, elev: 8 },
    support: ['kneeL', 'shankL'],
    pin: ['kneeL'],
    lock: ['armR', 'armL', 'legR'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [11, 22] },
      { kind: 'box', top: { below: ['handL'] }, size: [11, 22] },
    ],
    focus: [HAM_FOCUS, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(HALF_SPLIT_UP, 1.2, 0.6, 'Hips over the back knee, front leg straight, toes up'),
      key(HALF_SPLIT_DOWN, 2, 2.4, 'Flat back · fold toward the front thigh · hold'),
      key(pose(HALF_SPLIT_DOWN, { breath: 0.6 }), 1, 1, 'Long breaths out'),
      key(HALF_SPLIT_UP, 1.6, 0.4, 'Come up with a flat back'),
    ],
  },

  ex_flex_doorway_pec: {
    view: { yaw: -30, elev: 18 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['armR', 'legR', 'legL'],
    props: [{ kind: 'box', top: { rel: [-46, 118, 8] }, size: [10, 9] }],
    focus: [{ at: sp('chest', 0.3, 30), len: 11, wid: 8 }, { at: sp('upperArmR', 0.1, 20), len: 7, wid: 5 }],
    keys: [
      key(stand(DOOR_STANCE, { armR: { flex: 0, abd: 90, el: 90, rot: 89, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 1.2, 0.5, 'Forearm on the frame, elbow at shoulder height'),
      key(stand({ pitch: 10 }, DOOR_STANCE_LEAN, { thorax: { rot: 12 }, armR: { flex: 0, abd: 90, el: 90, rot: 89, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 2, 2.6, 'Step through · lean the chest forward · hold'),
      key(stand(DOOR_STANCE, { armR: { flex: 0, abd: 90, el: 90, rot: 89, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 1.4, 0.4, 'Step back · relax'),
    ],
  },

  ex_flex_wall_calf_stretch: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['armR', 'armL', 'legR', 'legL'],
    props: [{ kind: 'wall', touch: { against: ['hands'] }, face: 'front' }],
    focus: [{ at: sp('shankL', 0.3, 180), len: 11, wid: 5 }],
    keys: [
      key(CALF_TALL, 1.2, 0.4, 'Hands on the wall, back leg long, heel down'),
      key(calfStretch(14, 34, 79.2, [46.3, 30, 0.8], [-11.8, 0, 23.2]), 1.6, 2.4, 'Lean the hips toward the wall · hold'),
      key(calfStretch(12, 34, 80.8, [54, 49.5, 8.2], [-3, 26, 40]), 1.4, 2.2, 'Bend the back knee, heel still down — lower calf'),
      key(CALF_TALL, 1.4, 0.4, 'Ease off'),
    ],
  },
};

