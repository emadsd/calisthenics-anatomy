/** Demos — the Train tab's second wave: push, pull, dips and support, hanging core, handstand, core
 *  holds, legs, the posterior chain, wrists, the upper back, hip rotation and more stretches.
 *  Working side = right (nearest the default camera). */
import { arms, flatDorsi, hang, hooklying, key, legs, plank, pose, prone, quadruped, reach, sideLyingL, sitChair, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { BENCH_SEAT, benchUnder, splitStance, tableUnder } from './common';
import { BACK_90, FRONT_90, sitBack } from './lower';
import { ON_BAR, PUSH_BOTTOM, PUSH_TOP, chinOver, deadHang, standFold, tuckSit } from './train';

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
const TRICEPS_FOCUS = { at: sp('upperArmR', 0.45, 180), len: 10, wid: 4 };
const DELT_FOCUS = { at: sp('upperArmR', 0.12, 20), len: 8, wid: 6 };
const LAT_FOCUS = { at: sp('chest', 0.42, 125), len: 12, wid: 7 };
const ABS_FOCUS = { at: sp('abdomen', 0.45, 0), len: 14, wid: 9 };
const QUAD_FOCUS = { at: sp('thighR', 0.4, 0), len: 16, wid: 7 };
const GLUTE_FOCUS = { at: sp('glutes', 0.5, 150), len: 9, wid: 7 };
const HAM_FOCUS = { at: sp('thighR', 0.55, 180), len: 16, wid: 6 };

/** Knees down, shins up. */
const KNEE_LEGS = legs({ kn: 100, dorsi: -35, toe: 0 });

/** Dip bars: a bar along each hand, the hands resting on them. */
const DIP_BARS: PropSpec[] = [
  { kind: 'box', top: { below: ['handR'] }, size: [5, 58], height: 4 },
  { kind: 'box', top: { below: ['handL'] }, size: [5, 58], height: 4 },
];
/** Step-up: right foot on a box `BOX_H` cm high, `fwd` cm ahead of the hip; the left leg straight down to
 *  the floor, so the hip sits one leg length above the floor. */
const BOX_H = 44;
const stepUpLeg = (pitch: number) => flatLeg(30, ANKLE_Y + THIGH + SHANK - (BOX_H + ANKLE_Y), pitch, { abd: 3 });

/** Reverse lunge, on the way back: the back foot lifts first (so the toes never scrape), then steps back. */
const LUNGE_LIFT = stand({ pitch: 2 }, { legR: { flex: 6, kn: 6, dorsi: flatDorsi(6, 6, 2), abd: 3 }, legL: { flex: 22, kn: 46, dorsi: 8, abd: 3 } });
const LUNGE_BACK = stand({ pitch: 3 }, { legR: { flex: 12, kn: 14, dorsi: flatDorsi(14, 12, 3), abd: 3 }, legL: { flex: -28, kn: 95, dorsi: 12, toe: 0, abd: 3 } });

/** Elephant walk: folded, one knee straight and its heel down, the other bent (`knR`, `knL`). */
const walkFold = (knR: number, knL: number) => {
  const pitch = 98;
  const leg = (kn: number) => ({ flex: pitch + kn / 2, kn, dorsi: flatDorsi(kn, pitch + kn / 2, pitch), abd: 2 });
  return stand({ pitch }, { legR: leg(knR), legL: leg(knL) }, spine({ flex: 24 }), { neck: { flex: 10 } }, arms({ flex: pitch + 24, abd: 6, el: 4, pron: 80 }));
};

/** Butterfly: soles together, knees out. */
const BUTTERFLY_LEGS = legs({ flex: 92, abd: 44, rot: 80, kn: 122, dorsi: -58, inv: 40 });
const BUTTERFLY_FOLD = legs({ flex: 122, abd: 44, rot: 80, kn: 122, dorsi: -58, inv: 40 });

/** Half split: kneeling on the left knee (thigh vertical), right leg straight forward, toes up; trunk
 *  folded `fold`° with a `round`-ed back. The front heel reaches the floor: hip ~48 cm up. */
const halfSplit = (fold: number, round: number, ...o: Pose[]) =>
  pose(
    { pitch: fold },
    { legL: { flex: fold, kn: 90, dorsi: -78, toe: -10, abd: 3 }, legR: { flex: fold + 60, kn: 0, dorsi: 14, abd: 3 } },
    spine({ flex: round / 2 }),
    arms({ flex: 40 + fold, abd: 14, el: 12, pron: 90, ext: 50 }),
    ...o,
  );

/** Doorway stretch: left foot a step ahead; leaning in, the front knee bends. */
export const DOOR_STANCE: Pose = { legR: { flex: -6, kn: 2, dorsi: flatDorsi(2, -6), abd: 3 }, legL: { flex: 16, kn: 6, dorsi: flatDorsi(6, 16), abd: 3 } };
const DOOR_STANCE_LEAN: Pose = { legR: { flex: 0, kn: 2, dorsi: flatDorsi(2, 0, 10), abd: 3 }, legL: { flex: 34, kn: 24, dorsi: flatDorsi(24, 34, 10), abd: 3 } };

/** Calf stretch at the wall: right foot forward (knee bending as you lean), left leg back with the heel
 *  down; `kn` bends the back knee for the lower calf. */
const calfStance = (pitch: number, kn: number): Pose => ({
  legR: { flex: 22 + pitch, kn: 26, dorsi: flatDorsi(26, 22 + pitch, pitch), abd: 3 },
  legL: { flex: -24 + pitch + kn / 2, kn, dorsi: flatDorsi(kn, -24 + pitch + kn / 2, pitch), abd: 3 },
});

/** Pigeon: the pelvis tips forward over the front shin (right) while the back leg (left) lies long
 *  behind; `fold` 0 = chest up on straight arms … 1 = down on the forearms. */
const pigeon = (fold: number) =>
  pose(
    { pitch: 66 + 6 * fold, lumbar: { flex: -30 + 36 * fold }, thorax: { flex: -20 + 30 * fold }, neck: { flex: -10 + 16 * fold } },
    { legR: { flex: 150 + 6 * fold, abd: 36, rot: 62, kn: 112, dorsi: -10, inv: 20 }, legL: { flex: -20 + 6 * fold, abd: 4, kn: 2, dorsi: -92, toe: -12 } },
    fold > 0.5 ? arms({ flex: 104, abd: 14, el: 96, pron: 90, ext: 10 }) : arms({ flex: 52, abd: 12, el: 4, pron: 90, ext: 80 }),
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
const inverted = (pitch: number, hip: number, elev: number, ...o: Pose[]) =>
  pose({ pitch }, arms({ flex: 178, abd: 6, el: 0, pron: 90, ext: 90, elev }), legs({ flex: hip, kn: 0, dorsi: -38 }), ...o);

/** Pike push-up: hips high over straight legs; `bend` 0 top … 1 head near the floor. */
const pikePush = (bend: number, ...o: Pose[]) =>
  pose(
    { pitch: 132 + 10 * bend, neck: { flex: -8 } },
    legs({ flex: 92 + 4 * bend, kn: 0, dorsi: 18, toe: 35 }),
    arms({ flex: 136 - 40 * bend, abd: 10, el: 4 + 96 * bend, pron: 90, ext: 86, elev: 4 - 6 * bend }),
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
      key(plank(PUSH_TOP, KNEE_LEGS), 1.2, 0.5, 'Knees down · knees to head in one line'),
      key(plank(PUSH_BOTTOM, KNEE_LEGS), 2, 0.3, 'Chest to a fist above the floor · 2 s'),
      key(plank(PUSH_TOP, KNEE_LEGS), 1, 0.4, 'Push the floor away'),
    ],
  },

  ex_str_diamond_pushup: {
    view: { yaw: -60, elev: 14 },
    balance: { a: ['hands'], b: ['toes'], range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [TRICEPS_FOCUS, { at: sp('chest', 0.3, 5), len: 10, wid: 8 }],
    keys: [
      key(plank(arms({ flex: 76, abd: -15, el: 4, rot: -6 })), 1.2, 0.5, 'Hands together under the chest'),
      key(plank(arms({ flex: -8, abd: 6, el: 116, ext: 72, rot: -6 })), 2, 0.3, 'Elbows brush the ribs on the way down'),
      key(plank(arms({ flex: 76, abd: -15, el: 4, rot: -6 })), 1, 0.4, 'Press to straight arms'),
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
      key(plank(arms({ flex: 82, abd: 36, el: 4, ext: 82 })), 1.2, 0.5, 'Hands far apart, body straight'),
      key(plank({ yaw: -2, roll: 3 }, { armR: { flex: -4, abd: 38, el: 100, ext: 74 }, armL: { flex: 88, abd: 56, el: 0, ext: 62 } }), 2, 0.4, 'Bend the right arm · left arm stays straight'),
      key(plank(arms({ flex: 82, abd: 36, el: 4, ext: 82 })), 1.2, 0.4, 'Press back to the middle'),
    ],
  },

  ex_str_pseudo_planche_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [DELT_FOCUS, { at: sp('chest', 0.45, 95), len: 11, wid: 6 }],
    keys: [
      key(plank(arms({ flex: 56, abd: 10, el: 2, pro: 4, rot: 25, ext: 104 }), spine({ flex: 10 }), legs({ dorsi: -22, toe: 40 })), 1.2, 0.6, 'Hands by the waist, shoulders past the wrists'),
      key(plank(arms({ flex: -6, abd: 18, el: 104, pro: 0, rot: 25, ext: 96 }), legs({ dorsi: -22, toe: 40 })), 2, 0.3, 'Keep the lean · lower, elbows back'),
      key(plank(arms({ flex: 56, abd: 10, el: 2, pro: 5, rot: 25, ext: 104 }), spine({ flex: 12 }), legs({ dorsi: -22, toe: 40 })), 1.2, 0.5, 'Press up · round the upper back'),
    ],
  },

  // ═══ PULL ════════════════════════════════════════════════════════════════════════════
  ex_str_chin_up: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(deadHang(5, arms({ pron: -70, abd: 6 })), 1, 0.4, 'Dead hang, palms toward you'),
      key(deadHang(-4, arms({ pron: -70, abd: 6, pro: -2 })), 0.6, 0.2, 'Shoulders down first'),
      key(chinOver(arms({ flex: 34, abd: 8, el: 150, pron: -70 })), 1.2, 0.5, 'Elbows down in front · chin over'),
      key(deadHang(5, arms({ pron: -70, abd: 6 })), 3, 0.4, 'Lower for 3 s to straight arms'),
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
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['hands'] }, size: [64, 34] }],
    focus: [TRICEPS_FOCUS, { at: sp('chest', 0.3, 35), len: 9, wid: 6 }],
    keys: [
      key(stand({ pitch: 4 }, { legR: flatLeg(36, 42, 4), legL: flatLeg(36, 42, 4) }, arms({ flex: -34, abd: 12, el: 0, pron: 0, ext: 85 })), 1.2, 0.4, 'Hands on the bench behind, hips just off it'),
      key(stand({ pitch: 6 }, { legR: flatLeg(36, 18, 6), legL: flatLeg(36, 18, 6) }, arms({ flex: -72, abd: 14, el: 92, pron: 0, ext: 80 })), 2, 0.3, 'Elbows straight back · lower for 2 s'),
      key(stand({ pitch: 4 }, { legR: flatLeg(36, 42, 4), legL: flatLeg(36, 42, 4) }, arms({ flex: -34, abd: 12, el: 0, pron: 0, ext: 85 })), 1, 0.4, 'Press to straight arms'),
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
      key(supine({ lumbar: { flex: 6 } }, arms({ abd: 10, el: 4, pron: 90 }), legs({ flex: 6, kn: 0, dorsi: -20 })), 1, 0.4, 'Back flat, legs long'),
      key(supine({ lumbar: { flex: 8 } }, arms({ abd: 10, el: 4, pron: 90 }), legs({ flex: 88, kn: 0, dorsi: -20 })), 1.2, 0.4, 'Legs up to vertical'),
      key(supine({ lumbar: { flex: 6 } }, arms({ abd: 10, el: 4, pron: 90 }), legs({ flex: 10, kn: 0, dorsi: -20 })), 3, 0.3, 'Lower for 3 s — back stays down'),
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
    props: [{ kind: 'box', top: { below: ['feet'] }, size: [44, 36] }],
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
    props: [{ kind: 'wall', touch: { joint: 'ankleR' }, face: 'front', gap: 7.5 }],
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
    props: [{ kind: 'wall', touch: sp('chest', 0.5, 0), face: 'front' }],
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
    props: [{ kind: 'wall', touch: sp('chest', 0.5, 0), face: 'front' }],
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
      key(LUNGE_LIFT, 0.4, 0, 'Lift one foot…'),
      key(LUNGE_BACK, 0.5, 0, '…and step it back'),
      key(stand({ pitch: 4 }, splitStance(86, 104, 6, 100, -15)), 1.1, 0.4, 'Back knee nearly to the floor'),
      key(LUNGE_BACK, 0.8, 0, 'Push through the front heel…'),
      key(LUNGE_LIFT, 0.4, 0, '…and step forward'),
      key(stand(), 0.4, 0.3, 'Stand tall'),
    ],
  },

  ex_str_step_up: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    supportY: BOX_H,
    pin: ['footR'],
    lock: ['legR'],
    props: [{ kind: 'box', top: { below: ['footR'] }, size: [42, 36] }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ pitch: 14 }, { legR: stepUpLeg(14), legL: { flex: 14, kn: 0, dorsi: flatDorsi(0, 14, 14), abd: 3 } }, arms({ flex: 20, el: 30 })), 1, 0.4, 'Whole foot on the box'),
      key(stand({ pitch: 4 }, { legR: { flex: 4, kn: 2, dorsi: flatDorsi(2, 4, 4), abd: 3 }, legL: { flex: 72, kn: 90, dorsi: 0, abd: 3 } }, arms({ flex: 10, el: 20 })), 1.2, 0.5, 'Stand up on it · the back foot only follows'),
      key(stand({ pitch: 14 }, { legR: stepUpLeg(14), legL: { flex: 14, kn: 0, dorsi: flatDorsi(0, 14, 14), abd: 3 } }, arms({ flex: 20, el: 30 })), 2, 0.4, 'Lower slowly with the same leg'),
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
    props: [{ kind: 'box', top: { below: ['footL'] }, size: [42, 34] }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ pitch: 6 }, { legR: { flex: 26, kn: 22, dorsi: flatDorsi(22, 26, 6), abd: 3 }, legL: { flex: -22, kn: 92, dorsi: -70, toe: -10, abd: 3 } }), 1, 0.4, 'Back foot on the bench, front foot forward'),
      key(stand({ pitch: 10 }, { legR: { flex: 92, kn: 100, dorsi: flatDorsi(100, 92, 10), abd: 3 }, legL: { flex: 6, kn: 120, dorsi: -70, toe: -10, abd: 3 } }), 2, 0.4, 'Straight down · back knee near the floor'),
      key(stand({ pitch: 6 }, { legR: { flex: 26, kn: 22, dorsi: flatDorsi(22, 26, 6), abd: 3 }, legL: { flex: -22, kn: 92, dorsi: -70, toe: -10, abd: 3 } }), 1.1, 0.4, 'Drive up through the front heel'),
    ],
  },

  ex_str_shrimp_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ pitch: 6 }, { legR: { flex: 8, kn: 6, dorsi: flatDorsi(6, 8, 6), abd: 3 }, legL: { flex: -6, kn: 118, dorsi: -40, abd: 3 } }, { armR: { flex: 70, el: 10 }, reachL: reach('footL', 0.45, 0, { tool: 'fingers', elbow: 'back' }) }), 1, 0.4, 'On one leg, hold the back foot'),
      key(stand({ pitch: 36 }, { legR: { flex: 101, kn: 123, dorsi: flatDorsi(123, 101, 36), abd: 3 }, legL: { flex: 24, kn: 122, dorsi: -40, abd: 3 } }, { armR: { flex: 100, el: 6 }, reachL: reach('footL', 0.45, 0, { tool: 'fingers', elbow: 'back' }) }), 2, 0.3, 'Lower until the back knee kisses the floor'),
      key(stand({ pitch: 6 }, { legR: { flex: 8, kn: 6, dorsi: flatDorsi(6, 8, 6), abd: 3 }, legL: { flex: -6, kn: 118, dorsi: -40, abd: 3 } }, { armR: { flex: 70, el: 10 }, reachL: reach('footL', 0.45, 0, { tool: 'fingers', elbow: 'back' }) }), 1.2, 0.4, 'Drive up — no bounce'),
    ],
  },

  // ═══ POSTERIOR CHAIN ═════════════════════════════════════════════════════════════════
  ex_str_glute_bridge: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['head', 'chest'], b: ['feet'], range: 40 },
    support: ['head', 'chest', 'feet', 'butt'],
    lock: ['legR', 'legL'],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }, HAM_FOCUS],
    keys: [
      key(hooklying(), 1, 0.4, 'Knees bent, feet flat'),
      key(hooklying(legs({ flex: 6 }), { lumbar: { flex: 4 }, neck: { flex: 16 } }), 1.2, 2, 'Heels push · hips up · squeeze 2 s'),
      key(hooklying(), 1.8, 0.3, 'Lower slowly'),
    ],
  },

  ex_str_hip_hinge: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand(legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) }), { reachR: reach('pelvis', 0.55, 90, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.55, 270, { tool: 'palm', elbow: 'out' }) }), 1, 0.4, 'Hands on the hips, knees soft'),
      key(stand({ pitch: 64 }, legs({ flex: 72, kn: 16, dorsi: flatDorsi(16, 72, 64) }), { neck: { flex: -14 }, reachR: reach('pelvis', 0.55, 90, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.55, 270, { tool: 'palm', elbow: 'out' }) }), 3, 0.4, 'Hips back, flat back · 3 s down'),
      key(stand(legs({ flex: 6, kn: 10, dorsi: flatDorsi(10, 6) }), { reachR: reach('pelvis', 0.55, 90, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.55, 270, { tool: 'palm', elbow: 'out' }) }), 1, 0.4, 'Glutes drive the hips forward'),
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
    balance: { a: ['chest'], b: ['feet'], offset: 40, range: 60 },
    support: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['chest'] }, size: [56, 34] }],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }],
    keys: [
      key(supine({ pitch: -64, neck: { flex: 26 } }, legs({ flex: 80, kn: 84, dorsi: flatDorsi(84, 80, -64) }), arms({ abd: 62, el: 12, pron: 90 })), 1, 0.4, 'Upper back on the bench, hips low'),
      key(supine({ pitch: -90, neck: { flex: 30 } }, legs({ flex: 2, kn: 88, dorsi: flatDorsi(88, 2, -90) }), arms({ abd: 62, el: 12, pron: 90 })), 1.2, 2, 'Drive the heels · flat tabletop · squeeze'),
      key(supine({ pitch: -64, neck: { flex: 26 } }, legs({ flex: 80, kn: 84, dorsi: flatDorsi(84, 80, -64) }), arms({ abd: 62, el: 12, pron: 90 })), 2, 0.3, 'Lower the hips'),
    ],
  },

  ex_str_sliding_leg_curl: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['head', 'chest'], b: ['heels'], range: 40 },
    support: ['head', 'chest', 'heels'],
    props: [
      { kind: 'towel', at: sp('footR', 0.12, 180), along: 'across', len: 14, r: 1.6 },
      { kind: 'towel', at: sp('footL', 0.12, 180), along: 'across', len: 14, r: 1.6 },
    ],
    focus: [HAM_FOCUS, { at: sp('glutes', 0.4, 180), len: 9, wid: 7, tone: 'stab' }],
    keys: [
      key(hooklying(legs({ flex: 8, kn: 96, dorsi: 2 }), { neck: { flex: 16 } }), 1, 0.4, 'Heels on towels, hips up'),
      key(hooklying(legs({ flex: -4, kn: 18, dorsi: -8 }), { neck: { flex: 16 } }), 3, 0.3, 'Slide the heels out — hips stay up'),
      key(hooklying(legs({ flex: 8, kn: 96, dorsi: 2 }), { neck: { flex: 16 } }), 1, 0.4, 'Curl them back in'),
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
    balance: { a: ['hands'], b: ['knees'] },
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('forearmR', 0.75, 180), len: 9, wid: 4 }],
    keys: [
      key(quadruped(arms({ flex: 92, rot: 70, pron: 90, ext: -82, grip: 0.1 })), 1, 0.4, 'Backs of the hands down, fingers forward'),
      key(quadruped(arms({ flex: 112, rot: 70, pron: 90, ext: -100, grip: 0.1 }), { legR: { flex: 108 }, legL: { flex: 108 } }), 1.6, 1.6, 'Rock the shoulders back · gentle stretch · hold 2 s'),
      key(quadruped(arms({ flex: 92, rot: 70, pron: 90, ext: -82, grip: 0.1 })), 1.4, 0.4, 'Rock forward again'),
    ],
  },

  ex_str_wrist_curl: {
    view: { yaw: 8, elev: 16, crop: ['handR', 'forearmR', 'upperArmR', 'chest'] },
    ...BENCH_SEAT,
    props: [{ kind: 'dumbbell', hand: 'R' }, tableUnder(['forearmR']), benchUnder()],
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
    balance: { a: ['hands'], b: ['knees'] },
    pin: ['knees'],
    focus: [{ at: sp('chest', 0.45, 180), len: 14, wid: 9 }, { at: sp('abdomen', 0.5, 180), len: 10, wid: 8 }],
    keys: [
      key(quadruped(), 1, 0.3, 'Hands under the shoulders, knees under the hips'),
      key(quadruped({ lumbar: { flex: 9 }, thorax: { flex: 12 }, neck: { flex: 24 } }, arms({ pro: 5 })), 1.8, 0.6, 'Breathe out · round up, tail tucked'),
      key(quadruped({ lumbar: { flex: -16 }, thorax: { flex: -10 }, neck: { flex: -18 }, breath: 0.8 }, arms({ pro: -3 })), 2, 0.6, 'Breathe in · belly sinks, chest forward'),
      key(quadruped(), 1.2, 0.2, 'Slow wave through the back'),
    ],
  },

  ex_mob_open_book: {
    view: { yaw: 0, elev: 62 },
    support: ['pelvis', 'thighL', 'kneeL', 'chest', 'head', 'upperArmL'],
    focus: [{ at: sp('chest', 0.6, 30), len: 12, wid: 8 }],
    keys: [
      key(sideLyingL(legs({ flex: 90, kn: 90 }), arms({ flex: 90, abd: 0, el: 2, pron: 90 }), { neck: { side: 10 } }), 1, 0.4, 'On your side, knees stacked, arms together'),
      key(sideLyingL(legs({ flex: 90, kn: 90 }), { thorax: { rot: 62 }, lumbar: { rot: 10 }, neck: { rot: 40, side: 10 }, armL: { flex: 90, abd: 0, el: 2, pron: 90 }, armR: { flex: 90, plane: -10, abd: 0, el: 4, pron: 40 } }), 2, 1.6, 'Open the top arm over · chest turns · eyes follow'),
      key(sideLyingL(legs({ flex: 90, kn: 90 }), arms({ flex: 90, abd: 0, el: 2, pron: 90 }), { neck: { side: 10 } }), 1.6, 0.4, 'Close the book'),
    ],
  },

  ex_mob_thread_the_needle: {
    view: { yaw: -30, elev: 26 },
    balance: { a: ['handL'], b: ['knees'], once: true },
    support: ['knees', 'feet'],
    pin: ['knees'],
    lock: ['armL'],
    focus: [{ at: sp('chest', 0.45, 160), len: 12, wid: 8 }],
    keys: [
      key(quadruped(), 1, 0.4, 'Hands and knees'),
      key(quadruped({ pitch: 93, thorax: { rot: -18 }, neck: { rot: -20 }, armR: { flex: 56, plane: 30, el: 68, pron: 40, abd: 0 }, armL: { el: 30 } }), 1.8, 1.4, 'Slide the right arm under · shoulder and ear down'),
      key(quadruped({ thorax: { rot: 48 }, neck: { rot: 24 }, armR: { flex: 90, plane: 185, el: 2, pron: 90 }, armL: { el: 4 } }), 2.2, 1.4, 'Reach it up to the ceiling · chest opens'),
      key(quadruped(), 1.4, 0.3, 'Back to the start'),
    ],
  },

  ex_flex_bridge: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['feet'], range: 90 },
    support: ['hands', 'feet', 'head', 'chest', 'butt'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('chest', 0.3, 20), len: 10, wid: 8 }],
    keys: [
      key(hooklying(arms({ flex: 168, abd: 26, el: 150, pron: 90, ext: 85, rot: 10 })), 1.2, 0.5, 'Hands flat by the ears, fingers to the shoulders'),
      key(hooklying({ pitch: -70, lumbar: { flex: -14 }, thorax: { flex: -10 }, neck: { flex: -22 } }, legs({ flex: 2 }), arms({ flex: 160, abd: 22, el: 70, pron: 90, ext: 85, rot: 10 })), 1.4, 0.3, 'Lift the hips, then push…'),
      key(hooklying({ pitch: -40, lumbar: { flex: -26 }, thorax: { flex: -24 }, neck: { flex: -30 } }, legs({ flex: -14, kn: 78 }), arms({ flex: 172, abd: 16, el: 4, pron: 90, ext: 70, rot: 10 })), 1.6, 2.2, '…to straight arms · chest toward the wall behind'),
      key(hooklying(arms({ flex: 168, abd: 26, el: 150, pron: 90, ext: 85, rot: 10 })), 2, 0.4, 'Chin tucked · lower onto the upper back'),
    ],
  },

  // ═══ HIP ROTATION ════════════════════════════════════════════════════════════════════
  ex_flex_figure_four: {
    view: { yaw: -40, elev: 24 },
    focus: [{ at: sp('glutes', 0.5, 150), len: 9, wid: 7, tone: 'mob' }],
    keys: [
      key(hooklying({ legR: { flex: 70, abd: 38, rot: 62, kn: 98, dorsi: 10 } }), 1.2, 0.4, 'Right ankle crossed over the left knee'),
      key(hooklying({ legL: { flex: 108, kn: 92, dorsi: 0 }, legR: { flex: 112, abd: 34, rot: 64, kn: 98, dorsi: 10 }, reachR: reach('thighL', 0.62, 180, { tool: 'palm', elbow: 'out' }), reachL: reach('thighL', 0.62, 180, { tool: 'palm', elbow: 'out' }), neck: { flex: 8 } }), 1.8, 2.6, 'Pull the left thigh in · right knee opens · hold'),
      key(hooklying({ legR: { flex: 70, abd: 38, rot: 62, kn: 98, dorsi: 10 } }), 1.6, 0.4, 'Release slowly'),
    ],
  },

  ex_flex_pigeon: {
    view: { yaw: -40, elev: 22 },
    support: ['shankR', 'kneeR', 'thighR', 'footR', 'toesR', 'thighL', 'kneeL', 'shankL', 'footL', 'toesL', 'hands', 'forearms'],
    focus: [{ at: sp('glutes', 0.5, 150), len: 9, wid: 7, tone: 'mob' }, { at: sp('thighL', 0.12, 0), len: 10, wid: 6 }],
    keys: [
      key(pigeon(0), 1.2, 1, 'Front shin across, back leg long · hips square'),
      key(pigeon(1), 2.2, 2.6, 'Walk the hands out · down onto the forearms · hold'),
      key(pigeon(0), 1.8, 0.4, 'Come up slowly'),
    ],
  },

  ex_mob_90_90_lift_offs: {
    view: { yaw: -15, elev: 50 },
    focus: [{ at: sp('pelvis', 0.5, 270), len: 10, wid: 7 }],
    keys: [
      key(sitBack({ legR: FRONT_90, legL: BACK_90 }), 1, 0.6, 'Sit tall in the 90/90'),
      key(sitBack({ legR: FRONT_90, legL: { ...BACK_90, abd: 66, rot: -64 } }), 0.9, 2.4, 'Lift the back foot and knee · hold 3–5 s'),
      key(sitBack({ legR: FRONT_90, legL: BACK_90 }), 1.6, 0.6, 'Lower slowly'),
    ],
  },

  // ═══ MORE FLEXIBILITY ════════════════════════════════════════════════════════════════
  ex_flex_elephant_walk: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [HAM_FOCUS, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(standFold(96, 26, 24), 1, 0.4, 'Fold, knees bent enough to reach down'),
      key(walkFold(0, 40), 1.2, 1.2, 'Straighten the right knee · heel down'),
      key(walkFold(40, 0), 1.6, 1.2, 'Switch — like walking in place'),
      key(walkFold(0, 40), 1.6, 1.2, 'Quads on in the straight leg'),
      key(standFold(96, 26, 24), 1.2, 0.3, 'Hips high'),
    ],
  },

  ex_flex_butterfly: {
    view: { yaw: -20, elev: 30 },
    support: ['butt'],
    pin: ['butt'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 13, wid: 6 }],
    keys: [
      key(sitLong({ pitch: 0 }, BUTTERFLY_LEGS, { reachR: reach('footR', 0.55, 270, { tool: 'fingers', elbow: 'out' }), reachL: reach('footL', 0.55, 90, { tool: 'fingers', elbow: 'out' }) }), 1.2, 0.6, 'Soles together, sit tall'),
      key(sitLong({ pitch: 30, thorax: { flex: 10 } }, BUTTERFLY_FOLD, { reachR: reach('footR', 0.55, 270, { tool: 'fingers', elbow: 'out' }), reachL: reach('footL', 0.55, 90, { tool: 'fingers', elbow: 'out' }) }), 2, 2.6, 'Fold forward from the hips · hold'),
      key(sitLong({ pitch: 0 }, BUTTERFLY_LEGS, { reachR: reach('footR', 0.55, 270, { tool: 'fingers', elbow: 'out' }), reachL: reach('footL', 0.55, 90, { tool: 'fingers', elbow: 'out' }) }), 1.6, 0.4, 'Sit tall again'),
    ],
  },

  ex_flex_half_split: {
    view: { yaw: -90, elev: 8 },
    support: ['kneeL', 'shankL', 'footR'],
    pin: ['kneeL'],
    lock: ['armR', 'armL'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [11, 22] },
      { kind: 'box', top: { below: ['handL'] }, size: [11, 22] },
    ],
    focus: [HAM_FOCUS, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(halfSplit(18, 30), 1.2, 0.6, 'Hips over the back knee, front leg straight, toes up'),
      key(halfSplit(42, 10), 2, 2.4, 'Flat back · fold toward the front thigh · hold'),
      key(halfSplit(42, 10, { breath: 0.6 }), 1, 1, 'Long breaths out'),
      key(halfSplit(18, 30), 1.6, 0.4, 'Come up with a flat back'),
    ],
  },

  ex_flex_doorway_pec: {
    view: { yaw: -30, elev: 18 },
    pin: ['feet'],
    lock: ['armR'],
    props: [{ kind: 'box', top: { rel: [-46, 118, 8] }, size: [10, 9] }],
    focus: [{ at: sp('chest', 0.3, 30), len: 11, wid: 8 }, { at: sp('upperArmR', 0.1, 20), len: 7, wid: 5 }],
    keys: [
      key(stand(DOOR_STANCE, { armR: { abd: 90, el: 90, rot: 80, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 1.2, 0.5, 'Forearm on the frame, elbow at shoulder height'),
      key(stand({ pitch: 10 }, DOOR_STANCE_LEAN, { thorax: { rot: 12 }, armR: { abd: 90, el: 90, rot: 80, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 2, 2.6, 'Step through · lean the chest forward · hold'),
      key(stand(DOOR_STANCE, { armR: { abd: 90, el: 90, rot: 80, pron: 80 }, armL: { abd: 6, el: 10, pron: 80 } }), 1.4, 0.4, 'Step back · relax'),
    ],
  },

  ex_flex_wall_calf_stretch: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['armR', 'armL', 'legR', 'legL'],
    props: [{ kind: 'wall', touch: { joint: 'palmR' }, face: 'front', gap: 1.5 }],
    focus: [{ at: sp('shankL', 0.3, 180), len: 11, wid: 5 }],
    keys: [
      key(stand({ pitch: 6 }, calfStance(6, 0), arms({ flex: 82, abd: 10, el: 8, pron: 90, ext: 80 })), 1.2, 0.4, 'Hands on the wall, back leg long, heel down'),
      key(stand({ pitch: 14 }, calfStance(14, 0), arms({ flex: 84, abd: 10, el: 40, pron: 90, ext: 80 })), 1.6, 2.4, 'Lean the hips toward the wall · hold'),
      key(stand({ pitch: 12 }, calfStance(12, 24), arms({ flex: 84, abd: 10, el: 34, pron: 90, ext: 80 })), 1.4, 2.2, 'Bend the back knee, heel still down — lower calf'),
      key(stand({ pitch: 6 }, calfStance(6, 0), arms({ flex: 82, abd: 10, el: 8, pron: 90, ext: 80 })), 1.2, 0.4, 'Ease off'),
    ],
  },
};

