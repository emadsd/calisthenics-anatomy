/** Demos — Train tab (flexibility, isometric holds, strength). Working side = right (nearest the default camera). */
import { arms, flatDorsi, halfKneel, hang, key, legs, plank, pose, quadruped, reach, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { splitStance } from './common';

// ─── Shared positions ───────────────────────────────────────────────────────────────────

/** Hands on a pull-up bar 218 cm up; the bar is drawn through the palms. */
export const ON_BAR: Pick<DemoSpec, 'ground' | 'hang' | 'pin' | 'props'> = {
  ground: 'none',
  hang: { joint: 'palms', y: 218 },
  pin: { joint: 'palms' },
  props: [{ kind: 'bar', at: { joint: 'palms' } }],
};
/** Dead hang (`elev` + shoulders up to the ears, − pulled down). */
export const deadHang = (elev = 5, ...o: Pose[]) => hang(arms({ elev }), ...o);
/** Chin over the bar: upper arms down at the sides, elbows fully bent. */
export const chinOver = (...o: Pose[]) => hang(arms({ flex: 18, abd: 22, el: 148, elev: -2 }), legs({ flex: 14, kn: 38, dorsi: -25 }), { neck: { flex: -6 } }, ...o);

/** Strap from both hands to the sole of the right foot. */
const STRAP: PropSpec = { kind: 'band', from: { joint: 'palms' }, to: sp('footR', 0.68, 180, 0.6) };
/** Lying on the back, right leg raised `leg`°, hands on a strap (`pull` = how far the elbows bend). */
const strapLeg = (leg: number, armFlex: number, pull: number, ...o: Pose[]) =>
  supine({ legR: { flex: leg, kn: 0, dorsi: 4, abd: 2 }, legL: { flex: 0, kn: 0, dorsi: -10 } }, arms({ flex: armFlex, abd: 8, el: pull, pron: 90, grip: 0.9 }), ...o);

/** Long sit folding forward `fold`° from the hips (legs stay flat: hip flexion = 90 + pitch). */
export const seatedFold = (fold: number, round: number, reachFlex: number, ...o: Pose[]) =>
  pose(sitLong({ pitch: fold }), legs({ flex: 90 + fold, kn: 0, dorsi: 2 }), spine({ flex: round }), arms({ flex: reachFlex, abd: 8, el: 0, pron: 90, ext: 10 }), ...o);

/** Standing fold with straight (or `kn`-soft) legs: feet flat, arms hanging. */
export const standFold = (fold: number, round: number, kn = 0, ...o: Pose[]) => {
  const hip = fold + kn / 2;
  return stand(
    { pitch: fold },
    legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip, fold), abd: 2 }),
    spine({ flex: round }),
    { neck: { flex: 10 } },
    arms({ flex: fold + round, abd: 6, el: 4, pron: 80 }),
    ...o,
  );
};

/** Insteps flat on the floor behind flat shins. */
export const PUPPY_FEET = legs({ dorsi: -82, toe: -10 });

/** Frog: on the forearms, knees wide, shins parallel (`back` = how far the hips rock back). */
const frog = (back: number, ...o: Pose[]) =>
  pose({ pitch: 90 }, arms({ flex: 90, abd: 10, el: 90, pron: 90, ext: 10 }), legs({ flex: 90 + back, abd: 58, kn: 90 + back, dorsi: -78, toe: -10, rot: 0 }), ...o);

/** Wall sit: back flat, trunk upright; (hip, knee) chosen so the hips slide straight down the wall
 *  while the feet stay planted (hip→ankle distance stays one thigh length). */
export const wallSit = (hip: number, kn: number, ...o: Pose[]) =>
  stand(legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip), abd: 4 }), arms({ flex: 18, abd: 8, el: 30, pron: 70 }), ...o);

/** Squat to a box: `drop` 0 = standing … 1 = sitting on the box. One leg (`single`): the left leg reaches forward. */
export const boxSquat = (drop: number, single = false, ...o: Pose[]) => {
  const pitch = 34 * drop;
  const thigh = 85 * drop; // thigh angle from vertical, forward
  const shank = -24 * drop; // shank angle from vertical (knee ahead of the ankle)
  const hip = thigh + pitch;
  const kn = thigh - shank;
  const legR = { flex: hip, kn, dorsi: flatDorsi(kn, hip, pitch), abd: single ? 2 : 8, rot: single ? 0 : 8 };
  const legL = single ? { flex: 38 + 44 * drop + pitch, kn: 8, dorsi: 0, abd: 4 } : { ...legR, rot: 8 };
  return stand({ pitch }, { legR, legL }, arms({ flex: 48 + 62 * drop, abd: 8, el: 6, pron: 85 }), ...o);
};

/** Supported on parallettes, trunk upright, knees bent `hip`/`kn` (`elev` − pushes the shoulders down). */
export const tuckSit = (hip: number, kn: number, elev: number, ...o: Pose[]) =>
  stand({ lumbar: { flex: 6 } }, legs({ flex: hip, kn, dorsi: 2, abd: 4 }), arms({ flex: 6, abd: 8, el: 0, pron: 90, grip: 0.9, elev }), ...o);

/** Push-up arms: top (hands under the shoulders) and bottom (chest near the support). */
export const PUSH_TOP = arms({ flex: 74, abd: 8, el: 4 });
export const PUSH_BOTTOM = arms({ flex: -12, abd: 36, el: 112, ext: 70 });

/** Low lunge → supported front split, right foot forward (`slide` 0 … 1). The hip height drops from a
 *  back-knee-down lunge (48 cm) toward a deep split; both legs are solved so the back knee and the front
 *  heel stay on the floor: back shin flat, front leg straightening as it slides. */
export const splitSlide = (slide: number, ...o: Pose[]) => {
  const pitch = 66 - 41 * slide;
  const h = 46 - 22 * slide; // hip height above the floor, cm
  const backThigh = -Math.acos(Math.min(1, (h - 5) / 43)) * (180 / Math.PI); // back knee on the floor
  const frontKn = 112 - 100 * slide;
  // Front thigh angle so the heel reaches the floor: 43·cos(t) + 42·cos(t − kn) ≈ h − 6.
  let frontThigh = 60;
  for (let t = 60; t <= 130; t += 0.5) {
    const drop = 43 * Math.cos((t * Math.PI) / 180) + 42 * Math.cos(((t - frontKn) * Math.PI) / 180);
    if (drop <= h - 6) {
      frontThigh = t;
      break;
    }
  }
  return pose(
    { pitch },
    {
      legR: { flex: frontThigh + pitch, kn: frontKn, dorsi: Math.max(0, frontKn - frontThigh) * 0.4 + 6, abd: 3 },
      legL: { flex: backThigh + pitch, kn: 90 + backThigh, dorsi: -78, toe: -10, abd: 3 },
    },
    arms({ flex: 30 + pitch, abd: 16, el: 32, pron: 90, ext: 52 }),
    ...o,
  );
};

export const trainDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ FLEXIBILITY ═════════════════════════════════════════════════════════════════════
  ex_flex_strap_hamstring: {
    view: { yaw: -90, elev: 10 },
    props: [STRAP],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(strapLeg(52, 38, 10), 1.2, 0.6, 'Strap round the foot, the other leg long'),
      key(strapLeg(78, 50, 34), 1.8, 2, 'Pull to an even stretch · hold'),
      key(strapLeg(76, 50, 32), 0.6, 1.8, 'Press the heel into the strap 5 s'),
      key(strapLeg(88, 56, 52), 1.4, 1.8, 'Relax · take up the slack'),
    ],
  },

  ex_flex_seated_pike: {
    view: { yaw: -90, elev: 8 },
    support: ['butt', 'thighR', 'thighL', 'shankR', 'shankL', 'footR', 'footL'],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(seatedFold(4, 0, 42), 1.2, 0.6, 'Sit tall, legs together, toes up'),
      key(seatedFold(40, 14, 116), 2, 1.4, 'Fold from the hips, hands down the legs'),
      key(seatedFold(38, 14, 114), 0.6, 1.8, 'Press the heels down 5 s'),
      key(seatedFold(48, 18, 133), 1.4, 2, 'Relax · fold a little further'),
    ],
  },

  ex_flex_elevated_pike: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    supportY: 40,
    pin: ['feet'],
    props: [{ kind: 'box', top: sp('footR', 0.4, 180), size: [52, 28] }],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(standFold(70, 12, 24), 1.4, 0.6, 'Soft knees, fold and let the arms hang'),
      key(standFold(112, 30), 2, 2, 'Straighten the knees · hands past the edge'),
      key(standFold(116, 32, 0, { breath: 0.7 }), 1.2, 1.8, 'Quads on · long breaths out'),
    ],
  },

  ex_flex_frog_stretch: {
    view: { yaw: -132, elev: 34 },
    balance: { a: ['forearms'], b: ['knees'], range: 40 },
    support: ['forearmR', 'forearmL', 'knees', 'shankR', 'shankL'],
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 14, wid: 6 }],
    keys: [
      key(frog(0), 1.2, 0.6, 'Knees wide, ankles in line with the knees'),
      key(frog(34), 1.6, 0.3, 'Rock the hips back slowly…'),
      key(frog(0), 1.4, 0.3, '…and forward'),
      key(frog(24), 1.4, 2.4, 'Settle where it’s deepest · hold'),
    ],
  },

  ex_flex_pancake_good_morning: {
    view: { yaw: -68, elev: 12 },
    pin: ['feet'],
    focus: [{ at: sp('thighR', 0.35, 270), len: 14, wid: 6 }, { at: sp('thighR', 0.55, 180), len: 12, wid: 5 }],
    keys: [
      key(stand(legs({ abd: 24, rot: 18, kn: 8, flex: 4, dorsi: flatDorsi(8, 4) }), { reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }), 1, 0.6, 'Wide stance, hands behind the head'),
      key(
        stand({ pitch: 58 }, legs({ abd: 24, rot: 18, kn: 10, flex: 63, dorsi: flatDorsi(10, 63, 58) }), { neck: { flex: -10 }, reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }),
        3,
        1,
        'Hips back, flat back · lower for 3 s',
      ),
      key(stand(legs({ abd: 24, rot: 18, kn: 8, flex: 4, dorsi: flatDorsi(8, 4) }), { reachR: reach('head', 0.42, 160, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.42, 200, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.4, 'Squeeze the glutes and rise'),
    ],
  },

  ex_flex_half_kneeling_hip_flexor: {
    view: { yaw: -90, elev: 6 },
    support: ['kneeL', 'shankL', 'footR'],
    pin: ['kneeL'],
    focus: [{ at: sp('thighL', 0.15, 0), len: 12, wid: 6 }, { at: sp('pelvis', 0.55, 75), len: 7, wid: 5 }],
    keys: [
      key(halfKneel({ legR: { flex: 90, kn: 90, dorsi: 0 }, legL: { flex: -6, kn: 84, dorsi: -78, toe: -10 } }), 1, 0.6, 'Kneel tall, both knees at 90°'),
      key(halfKneel({ pitch: -7, lumbar: { flex: 7 }, legR: { flex: 83, kn: 90, dorsi: flatDorsi(90, 83, -7) }, legL: { flex: -13, kn: 84, dorsi: -78, toe: -10 } }), 1.2, 0.8, 'Tuck the tailbone · squeeze the back glute'),
      key(
        halfKneel({ pitch: -7, lumbar: { flex: 7 }, thorax: { side: 8 }, legR: { flex: 64, kn: 110, dorsi: flatDorsi(110, 64, -7) }, legL: { flex: -30, kn: 66, dorsi: -78, toe: -10 }, armL: { flex: 168, abd: 12, el: 6, pron: 80 } }),
        1.8,
        2.4,
        'Shift forward, reach up · hold',
      ),
    ],
  },

  ex_flex_split_slides: {
    view: { yaw: -90, elev: 8 },
    support: ['kneeL', 'shankL', 'footR'],
    pin: ['kneeL'],
    lock: ['armR', 'armL'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [11, 22] },
      { kind: 'box', top: { below: ['handL'] }, size: [11, 22] },
    ],
    focus: [{ at: sp('thighR', 0.55, 180), len: 16, wid: 6 }, { at: sp('thighL', 0.15, 0), len: 12, wid: 6 }],
    keys: [
      key(splitSlide(0), 1.2, 0.6, 'Low lunge, hands on blocks, hips square'),
      key(splitSlide(0.35), 1.2, 0, 'Slide the front heel forward slowly'),
      key(splitSlide(0.7), 1.2, 0, 'Hips square — the blocks hold you'),
      key(splitSlide(1), 1, 2.2, 'Weight in the hands · hold the stretch'),
      key(splitSlide(0.5), 1.4, 0, 'Bend the front knee to come out'),
    ],
  },

  ex_flex_puppy_stretch: {
    view: { yaw: -90, elev: 8 },
    // Pitches solved so the hands and knees both reach the floor with the thighs vertical.
    support: ['hands', 'knees', 'shankR', 'shankL'],
    pin: ['knees'],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('chest', 0.42, 235), len: 12, wid: 7 }],
    keys: [
      key(quadruped(PUPPY_FEET), 1, 0.5, 'Hands and knees'),
      key(quadruped({ pitch: 98.5 }, PUPPY_FEET, legs({ flex: 98.5 }), arms({ flex: 150, el: 0, ext: 40 })), 1.6, 0.4, 'Walk the hands forward, hips over the knees'),
      key(quadruped({ pitch: 124.5, thorax: { flex: -14 } }, PUPPY_FEET, legs({ flex: 124.5 }), arms({ flex: 178, el: 0, ext: 22 })), 1.8, 2.6, 'Let the chest sink · hold'),
    ],
  },

  ex_flex_bench_lat_stretch: {
    view: { yaw: -90, elev: 8, pad: 0.2 },
    support: ['knees', 'shankR', 'shankL'],
    pin: ['knees'],
    props: [{ kind: 'box', top: { rel: [0, -8, 90] }, size: [62, 30] }],
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.4, 180), len: 10, wid: 4 }],
    keys: [
      key(pose({ pitch: 90 }, legs({ flex: 90, kn: 90, dorsi: -60, toe: -25, abd: 4 }), arms({ flex: 165, abd: 14, el: 150, pron: 90 })), 1.2, 0.6, 'Elbows on the bench, hands behind the head'),
      key(pose({ pitch: 104, thorax: { flex: -16 } }, legs({ flex: 104, kn: 90, dorsi: -60, toe: -25, abd: 4 }), arms({ flex: 172, abd: 14, el: 150, pron: 90 })), 1.8, 2.6, 'Chest sinks below the bench · hold'),
      key(pose({ pitch: 90 }, legs({ flex: 90, kn: 90, dorsi: -60, toe: -25, abd: 4 }), arms({ flex: 165, abd: 14, el: 150, pron: 90 })), 1.4, 0.4, 'Ribs down — breathe out'),
    ],
  },

  // ═══ ISOMETRICS ══════════════════════════════════════════════════════════════════════
  ex_iso_forearm_plank: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['forearms'], b: ['toes'] },
    support: ['forearmR', 'forearmL', 'toes'],
    pin: ['toes'],
    focus: [{ at: sp('abdomen', 0.45, 0), len: 14, wid: 9 }],
    keys: [
      key(pose({ pitch: 90 }, arms({ flex: 90, abd: 8, el: 90, pron: 90, ext: 10 }), legs({ dorsi: 10, toe: 50 })), 1.2, 0.8, 'Elbows under the shoulders, body straight'),
      key(pose({ pitch: 90, lumbar: { flex: 5 } }, arms({ flex: 90, abd: 8, el: 90, pron: 90, ext: 10 }), legs({ dorsi: 10, toe: 50 })), 0.8, 2.4, 'Ribs down, glutes squeezed · hold'),
      key(pose({ pitch: 90, lumbar: { flex: 5 }, breath: 0.8 }, arms({ flex: 90, abd: 8, el: 90, pron: 90, ext: 10 }), legs({ dorsi: 10, toe: 50 })), 1.2, 1, 'Keep breathing — no sagging hips'),
    ],
  },

  ex_iso_tuck_l_sit: {
    view: { yaw: -36, elev: 14 },
    support: ['hands'],
    supportY: 12,
    pin: ['hands'],
    props: [
      { kind: 'box', top: { below: ['handR'] }, size: [7, 34] },
      { kind: 'box', top: { below: ['handL'] }, size: [7, 34] },
    ],
    focus: [{ at: sp('abdomen', 0.45, 0), len: 14, wid: 9 }, { at: sp('chest', 0.42, 125), len: 10, wid: 6, tone: 'stab' }],
    keys: [
      key(tuckSit(118, 130, 0), 1.2, 0.6, 'Hands on the parallettes, feet resting'),
      key(tuckSit(146, 152, -5), 1, 2.6, 'Push tall, knees up · hold'),
      key(tuckSit(150, 156, -5, { breath: 0.7 }), 0.8, 1.2, 'Elbows locked, shoulders down'),
    ],
  },

  ex_iso_dead_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('forearmR', 0.3, 0), len: 10, wid: 4, tone: 'stab' }],
    keys: [
      key(deadHang(5), 1, 1.2, 'Hang with straight arms'),
      key(deadHang(6, { breath: 0.9 }), 1.6, 1, 'Relax the shoulders · breathe in'),
      key(deadHang(5, { breath: 0.1 }), 2, 1, 'Long breath out — stay long'),
    ],
  },

  ex_iso_active_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 160), len: 12, wid: 8 }],
    keys: [
      key(deadHang(5), 1, 0.6, 'Dead hang, arms straight'),
      key(deadHang(-4, arms({ pro: -2 }), { thorax: { flex: -6 } }), 1.2, 2.8, 'Shoulders down — body rises · hold'),
      key(deadHang(5), 1.6, 0.3, 'Lower back to the dead hang'),
    ],
  },

  ex_iso_flexed_arm_hang: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(chinOver(), 1.2, 2.6, 'Chin over the bar, elbows tight · hold'),
      key(chinOver({ breath: 0.6 }), 0.8, 0.8, 'Shoulders down — keep breathing'),
      key(deadHang(5), 3, 0.6, 'Sinking? Lower slowly for 3 s'),
    ],
  },

  ex_iso_wall_sit: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    props: [{ kind: 'wall', touch: sp('chest', 0.5, 180), face: 'back' }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }],
    keys: [
      key(wallSit(45, 28), 1, 0.4, 'Back flat on the wall, feet out'),
      key(wallSit(88, 88), 2, 2.8, 'Slide down — thighs level · hold'),
      key(wallSit(88, 88, { breath: 0.7 }), 1, 1, 'Knees over the ankles · breathe'),
      key(wallSit(45, 28), 1.6, 0.4, 'Slide back up'),
    ],
  },

  ex_iso_split_squat_hold: {
    view: { yaw: -90, elev: 6 },
    support: ['footR', 'toesL'],
    lock: ['legR', 'legL'],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    keys: [
      key(stand(splitStance(26, 6, -22, 12, -28)), 1.2, 0.4, 'Long split stance, back heel up'),
      key(stand(splitStance(86, 104, 2, 98, -10), { pitch: 4 }), 2, 2.6, 'Back knee just off the floor · hold'),
      key(stand(splitStance(86, 104, 2, 98, -10), { pitch: 4, breath: 0.7 }), 1, 1, 'Tall torso, weight in the front heel'),
      key(stand(splitStance(26, 6, -22, 12, -28)), 1.2, 0.4, 'Drive up through the front foot'),
    ],
  },

  // ═══ STRENGTH ════════════════════════════════════════════════════════════════════════
  ex_str_incline_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], offset: 44, range: 70 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['hands'] }, size: [64, 34] }],
    focus: [{ at: sp('chest', 0.3, 20), len: 12, wid: 10 }, { at: sp('upperArmR', 0.45, 180), len: 10, wid: 4 }],
    keys: [
      key(plank(PUSH_TOP), 1.2, 0.5, 'Hands on the bench, body straight'),
      key(plank(PUSH_BOTTOM), 2, 0.4, 'Chest to the bench edge · 2 s'),
      key(plank(PUSH_TOP), 1, 0.4, 'Push the bench away'),
    ],
  },

  ex_str_decline_pushup: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], offset: -44, range: 70 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'box', top: { below: ['toes'] }, size: [44, 30] }],
    focus: [{ at: sp('chest', 0.15, 20), len: 12, wid: 10 }, { at: sp('upperArmR', 0.1, 30), len: 9, wid: 5 }],
    keys: [
      key(plank(PUSH_TOP), 1.2, 0.5, 'Feet on the bench, body straight'),
      key(plank(PUSH_BOTTOM), 3, 0.4, 'Lower for 3 s — hips stay up'),
      key(plank(PUSH_TOP), 1, 0.4, 'Press up, push the floor away'),
    ],
  },

  ex_str_incline_row: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['heels'], offset: 96, range: 50 },
    support: ['heels'],
    pin: ['heels'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'bar', at: { joint: 'palms' } }],
    focus: [{ at: sp('chest', 0.42, 160), len: 12, wid: 8 }, { at: sp('chest', 0.45, 125), len: 10, wid: 6 }],
    keys: [
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ flex: 92, abd: 12, el: 0, pron: 90, grip: 0.85 })), 1.2, 0.5, 'Under the bar, arms straight, body straight'),
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ flex: 8, abd: 30, el: 108, pron: 90, grip: 0.85, pro: -2 })), 1.2, 1, 'Pull the chest to the bar · pause'),
      key(supine({ pitch: -62 }, legs({ flex: 0, kn: 0, dorsi: 6, abd: 3 }), arms({ flex: 92, abd: 12, el: 0, pron: 90, grip: 0.85 })), 2, 0.4, 'Lower for 2 s to straight arms'),
    ],
  },

  ex_str_negative_pullup: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(chinOver(), 1.2, 0.8, 'Start with the chin over the bar'),
      key(deadHang(4), 5, 0.6, 'Lower for 5 s — fight the drop'),
      key(chinOver(), 1.4, 0.4, 'Step back up · repeat'),
    ],
  },

  ex_str_pullup: {
    view: { yaw: -68, elev: 6 },
    ...ON_BAR,
    focus: [{ at: sp('chest', 0.42, 125), len: 12, wid: 7 }, { at: sp('upperArmR', 0.5, 0), len: 10, wid: 4 }],
    keys: [
      key(deadHang(5), 1, 0.4, 'Dead hang, grip a little wider'),
      key(deadHang(-4, arms({ pro: -2 })), 0.6, 0.2, 'Shoulders down first'),
      key(chinOver(), 1.2, 0.5, 'Elbows to the ribs — chin over'),
      key(deadHang(5), 3, 0.4, 'Lower for 3 s to straight arms'),
    ],
  },

  ex_str_box_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['feet'],
    pin: ['feet'],
    props: [{ kind: 'box', top: { below: ['butt'] }, size: [42, 34] }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    keys: [
      key(boxSquat(1), 2, 0.3, 'Hips back — sit to a light touch'),
      key(boxSquat(0), 1.2, 0.6, 'Stand straight back up, knees out'),
    ],
  },

  ex_str_box_pistol: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    props: [{ kind: 'box', top: { below: ['butt'] }, size: [42, 34] }],
    focus: [{ at: sp('thighR', 0.4, 0), len: 16, wid: 7 }, { at: sp('glutes', 0.5, 150), len: 9, wid: 7 }],
    keys: [
      key(boxSquat(1, true), 3, 0.3, 'On one leg, sit back for 3 s'),
      key(boxSquat(0, true), 1.2, 0.6, 'Stand up — knee over the middle toes'),
    ],
  },
};
