/** Demos — exercises that train two or three things at once (the Exercises tab finds them by what they combine).
 *  Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, flatDorsi, halfKneel, hooklying, key, legs, plank, pose, prone, quadruped, reach, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { ArmPose, BodyPart, DemoSpec, Key, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { PUSH_TOP } from './common';
import { AT_SHOULDERS, HALF_UP, squatTo } from './hybrid';
import { ON_BAR, chinOver, deadHang } from './train';
import { ABS_FOCUS, DELT_FOCUS, GLUTE_FOCUS, HAM_FOCUS, LAT_FOCUS, QUAD_FOCUS, inverted } from './trainMore';
import { TABLE_DOWN, TABLE_UP } from './trainShoulder';
import { sidePlank } from './trunk';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const UPPER_BACK_FOCUS = { at: sp('chest', 0.3, 180), len: 12, wid: 12 };
const LOW_BACK_FOCUS = { at: sp('abdomen', 0.5, 180), len: 14, wid: 8 };
const SIDE_ABS_FOCUS = { at: sp('abdomen', 0.4, 60), len: 12, wid: 7 };
const SIDE_HIP_FOCUS = { at: sp('pelvis', 0.45, 90), len: 9, wid: 7 };
const CALF_FOCUS = { at: sp('shankR', 0.3, 180), len: 11, wid: 6 };

export const PAIR: PropSpec[] = [
  { kind: 'dumbbell', id: 'dbR', hand: 'R', heavy: true },
  { kind: 'dumbbell', id: 'dbL', hand: 'L', heavy: true },
];
export const ONE: PropSpec[] = [{ kind: 'dumbbell', id: 'dbR', hand: 'R', heavy: true }];

// ─── Hindu push-up: hands and toes 126 cm apart all the way ─────────────────────────────
export const PIKE_START = plank({ pitch: 130.5 }, arms({ flex: 157, el: 2, ext: 60 }), legs({ flex: 93.6, kn: 2, dorsi: 3, toe: 30 }), { neck: { flex: -6 } });
const SWOOP = plank({ pitch: 101.3, lumbar: { flex: -6 }, neck: { flex: -22 } }, arms({ flex: -19.1, abd: 31.1, rot: 4.4, el: 127.2, ext: 90 }), legs({ flex: 11, dorsi: 6, toe: 45 }));
const UP_DOG = plank({ pitch: 62.9, lumbar: { flex: -30 }, thorax: { flex: -25 }, neck: { flex: -8 } }, arms({ flex: 21.7, ext: 90 }), legs({ flex: -30.6, dorsi: -4, toe: 40 }));

// ─── Rolling down one vertebra at a time, dumbbells hanging ─────────────────────────────
const rollDown = (neck: number, ribs: number, low: number, hips: number, off = 0): Pose => {
  const hip = hips * 1.1;
  return stand({ pitch: hips, lumbar: { flex: low }, thorax: { flex: ribs }, neck: { flex: neck } }, legs({ flex: hip, kn: 2, dorsi: flatDorsi(2, hip, hips), abd: 2 }), arms({ flex: hips + low + ribs + off, abd: 5, el: 4, pron: 165, grip: 0.95 }));
};

// ─── Overhead and deep ──────────────────────────────────────────────────────────────────
/** Straight up over a trunk that leans `lean`°. */
const upright = (lean: number, o: ArmPose = {}): Pose => arms({ flex: 176 + lean, abd: 8, el: 3, pron: 90, grip: 0.95, elev: 4, ...o });

/** One leg, the other long in front: `deep` 0 standing … 1 hamstring on the calf. */
const pistol = (deep: number): Pose => {
  const pitch = 22 * deep;
  const round = 32 * deep;
  const flex = 6 + 124 * deep;
  const kn = 8 + 136 * deep;
  return stand({ pitch }, spine({ flex: round }), { legR: { flex, kn, dorsi: flatDorsi(kn, flex, pitch), abd: 1 }, legL: { flex: 34 + 48 * deep + pitch, kn: 6, dorsi: 2, abd: 3 } }, arms({ flex: 62 + 28 * deep + pitch + round, abd: 6, el: 6, pron: 85 }), { neck: { flex: -14 * deep } });
};

/** Front foot flat, the knee far over the toes, the back leg long: `SPLIT_DEEP` is the bottom. */
const SPLIT_HIGH = stand({ pitch: 4, lumbar: { flex: -4 } }, { legR: { flex: 44.1, kn: 22.6, dorsi: -16.3, abd: 4 }, legL: { flex: -30.4, kn: 5.8, dorsi: 14.5, toe: 45, abd: 4 } });
const SPLIT_DEEP = stand({ pitch: 10, lumbar: { flex: -12 } }, { legR: { flex: 106.5, kn: 132.6, dorsi: 36.5, abd: 4 }, legL: { flex: -39.9, kn: 53.2, dorsi: 9.2, toe: 50, abd: 4 } });

/** One dumbbell on end, held to the chest with both hands. */
const HUG = arms({ flex: 16, abd: -1, rot: -38, el: 150, pron: 2, ext: 75, grip: 0.3 });
/** One dumbbell straight up. */
const UP_ONE: ArmPose = { flex: 176, abd: 6, rot: 0, el: 3, pron: 90, grip: 0.95, elev: 4 };
/** On the right leg with the knee soft, and hinged over it with the other leg long behind. */
const ROW_TALL = stand({ legR: { flex: 8, kn: 12, dorsi: flatDorsi(12, 8), abd: 3 }, legL: { flex: 2, kn: 48, dorsi: -20, abd: 3 } });
const ROW_HINGE = stand({ pitch: 76 }, { legR: { flex: 83, kn: 18, dorsi: flatDorsi(18, 83, 76), abd: 3 }, legL: { flex: 0, kn: 4, dorsi: 0, abd: 3 } }, { neck: { flex: -16 } });

// ─── One leg ────────────────────────────────────────────────────────────────────────────
const ON_HIPS: Pose = { reachR: reach('pelvis', 0.2, 62, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.2, 298, { tool: 'palm', elbow: 'out' }) };
const ONE_LEG = stand({ legR: { flex: 12, kn: 14, dorsi: 2, abd: -3, inv: -3 }, legL: { flex: 36, kn: 64, dorsi: -8, abd: 4 } }, ON_HIPS);

/** Hinged over the right leg, the other long behind; the pelvis turned `t`° (− opens it, + closes it). */
export const airplane = (t: number): Pose => stand({ pitch: 78, twist: t }, { legR: { flex: 85.5, kn: 16, abd: -t, rot: 0, dorsi: 8.1 }, legL: { flex: 0, kn: 4, dorsi: 0, abd: 3 } }, arms({ flex: 8, abd: 74, el: 4, pron: 80 }), { neck: { flex: -10 } });

/** Chest to the wall on straight arms, leaning on it with the toes; `shift` 1 = the weight over the left hand. */
const upsideDown = (shift: number, ...o: Pose[]): Pose => inverted(175, 0, 4, { roll: 3 * shift, lumbar: { flex: 5 } }, legs({ abd: 10 }), ...o);
/** The other hand beside the face, elbow out (there is little room before the wall), then on the far shoulder with the
 *  forearm across the chest. */
const TAP_LIFT: ArmPose = { flex: 122.1, abd: 37.9, rot: -39.1, el: 111.6, pron: 129.5, ext: 15.5, dev: 7.1 };
const TAP: ArmPose = { flex: 26, abd: -18.5, rot: -69.9, el: 113.5, pron: 63.5, ext: -2.8, dev: -12.6 };

// ─── Two-handed swing ───────────────────────────────────────────────────────────────────
const TWO_HANDS: ArmPose = { abd: -6.8, rot: -5.5, el: 6.9, pron: 85, grip: 0.45 };
const swing = (pitch: number, hip: number, kn: number, flex: number): Pose => stand({ pitch }, legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip, pitch), abd: 18, rot: 14, inv: -14 }), arms({ ...TWO_HANDS, flex }), { neck: { flex: pitch * -0.25 } });

/** The same pose, left and right changed over. */
export const mirror = (p: Pose): Pose => {
  const turn = (s: Pose['lumbar']) => s && { ...s, ...(s.side !== undefined ? { side: -s.side } : {}), ...(s.rot !== undefined ? { rot: -s.rot } : {}) };
  const other = (part: BodyPart): BodyPart => (/[RL]$/.test(part) ? `${part.slice(0, -1)}${part.endsWith('R') ? 'L' : 'R'}` : part) as BodyPart;
  const reached = (r: Pose['reachR']) => r && { ...r, part: other(r.part), deg: (360 - r.deg) % 360 };
  const { reachR, reachL, ...rest } = p;
  return {
    ...rest, yaw: -(p.yaw ?? 0), roll: -(p.roll ?? 0), twist: -(p.twist ?? 0), lumbar: turn(p.lumbar), thorax: turn(p.thorax), neck: turn(p.neck), armR: p.armL, armL: p.armR, legR: p.legL, legL: p.legR,
    ...(reachL ? { reachR: reached(reachL) } : {}), ...(reachR ? { reachL: reached(reachR) } : {}),
  };
};

// ─── On the floor ───────────────────────────────────────────────────────────────────────
/** On the back, arms out and palms down: the legs straight up, then over to the right. Ribs, head and hips stay on the floor. */
const WIPER = {
  up: supine({ pitch: -90.8, lumbar: { flex: 8.8 }, thorax: { flex: 1.4 }, neck: { flex: -17.8 } }, arms({ plane: -6, abd: 82, rot: -20.2, el: 4, pron: 150.3, ext: 4.5 }), legs({ flex: 93.1, kn: 8, dorsi: -10, abd: -3.5 })),
  over: supine(
    { pitch: -92.1, twist: 56, lumbar: { flex: 5, side: 1.2, rot: -16.8 }, thorax: { flex: 6.5, side: 2.2, rot: -41.7 }, neck: { flex: -8.3 } },
    { armR: { plane: -9.4, abd: 82, rot: -23, el: 4, pron: 153.1, ext: 5.3 }, armL: { plane: -3.2, abd: 82, rot: -26.1, el: 4, pron: 150.2, ext: 3.6 } },
    { legR: { flex: 96.2, kn: 8, dorsi: -10, abd: 18.9 }, legL: { flex: 90, kn: 8, dorsi: -10, abd: -25.9 } },
  ),
};

/** On the front, forehead just off the floor, both arms at the same place on their way round. */
const swim = (a: ArmPose): Pose => prone({ thorax: { flex: -9 } }, arms({ el: 6, ...a }));

/** Long lunge on the front foot and both hands inside it, the trunk level over the front thigh. */
export const LOW_LUNGE = stand(
  { pitch: 60, lumbar: { flex: 17.4 }, thorax: { flex: 24 }, neck: { flex: -16 } },
  { legR: { flex: 143.2, kn: 95.9, dorsi: 13.3, abd: 15, rot: -9.1, inv: 9.3 }, legL: { flex: -1.7, kn: 4, dorsi: 26.2, toe: 50, abd: 3 } },
  arms({ ...PALM_DOWN, flex: 89.7, abd: -6.5, el: 4, ext: 92.3 }),
);

/** The right arm on its way to the ceiling: past the front of the knee, which is right beside that shoulder. */
const LUNGE_REACHING = pose(LOW_LUNGE, { pitch: 58.5, lumbar: { flex: 14 }, thorax: { flex: 19, rot: 20 }, neck: { rot: 10 }, armR: { flex: 138, plane: -25, abd: 0, rot: 0, el: 12, pron: 120, ext: 0 } });

/** Palm down with the crease of the elbow forward: when the arm bends to lift it, the hand goes straight up. */
const STEPPING: ArmPose = { rot: 0, pron: 175 };

/** A walk-out, hand over hand: how far in front of the ankles each palm is (right/left, cm), feet where they are. */
export const WORM = {
  '36/36': { pitch: 117, hip: 124, kn: 19.4, dorsi: 15, low: 15.4, ribs: 17.8, R: [137.9, 95.9], L: [137.9, 95.9], toe: 0 },
  '60/36': { pitch: 109.5, hip: 120.5, kn: 28.3, dorsi: 21.9, low: 25.9, ribs: 10.8, R: [156.8, 72.5], L: [132.4, 96.1], toe: 6 },
  '60/84': { pitch: 110.9, hip: 89.7, kn: 2.1, dorsi: 10.4, low: 25.9, ribs: 8.2, R: [127.1, 96.2], L: [151, 79.9], toe: 19 },
  '108/84': { pitch: 94.5, hip: 58.4, kn: 2.2, dorsi: 14.7, low: 26, ribs: 14, R: [138.9, 82.4], L: [115.1, 96.2], toe: 32 },
  '108/130': { pitch: 81.9, hip: 27.4, kn: 2.1, dorsi: 21.6, low: 15.2, ribs: 9.7, R: [85.5, 96.2], L: [106.9, 88.1], toe: 44 },
  '130/130': { pitch: 75.7, hip: 7.9, kn: 2, dorsi: 25.2, low: 2.5, ribs: 2.7, R: [72, 94.4], L: [72, 94.4], toe: 50 },
} as const;
type Worm = { [K in Exclude<keyof (typeof WORM)['36/36'], 'R' | 'L'>]: number } & { R: readonly [flex: number, ext: number]; L: readonly [flex: number, ext: number] };
type WormAt = keyof typeof WORM;
export const worm = (w: Worm, ...o: Pose[]): Pose =>
  pose(
    { pitch: w.pitch, lumbar: { flex: w.low }, thorax: { flex: w.ribs }, neck: { flex: -6 } },
    { armR: { ...STEPPING, abd: 3, el: 5, flex: w.R[0], ext: w.R[1] }, armL: { ...STEPPING, abd: 3, el: 5, flex: w.L[0], ext: w.L[1] } },
    legs({ flex: w.hip, kn: w.kn, dorsi: w.dorsi, toe: w.toe }),
    ...o,
  );
/** One hand walks from one place to the next: half-way it is off the floor. */
export const wormStep = (from: WormAt, to: WormAt, hand: 'R' | 'L', cue: string, hold = 0.04): Key[] => {
  const [a, b]: [Worm, Worm] = [WORM[from], WORM[to]];
  const mid = (x: number, y: number) => (x + y) / 2;
  const both = (k: 'R' | 'L') => [mid(a[k][0], b[k][0]), mid(a[k][1], b[k][1])] as const;
  const num = (k: Exclude<keyof Worm, 'R' | 'L'>) => mid(a[k], b[k]);
  const half: Worm = { pitch: num('pitch'), hip: num('hip'), kn: num('kn'), dorsi: num('dorsi'), low: num('low'), ribs: num('ribs'), toe: num('toe'), R: both('R'), L: both('L') };
  const up = { flex: half[hand][0] - 22, el: 50, ext: 52 };
  return [{ ...key(worm(half, { [`arm${hand}`]: up }), 0.26, 0, cue), off: [`hand${hand}`] }, key(worm(b), 0.26, hold, cue)];
};

/** On hands and toes, knees just off the floor; `step` moves the right hand and left foot forward of the others (cm). */
const bear = (step: -9 | 0 | 9): Pose => {
  const even = { arm: [78.6, 87.2], leg: [86.5, 105.3, 33.6] } as const;
  const fwd = { arm: [87.2, 80.7], leg: [97.7, 116.7, 34.1] } as const;
  const aft = { arm: [68.9, 92], leg: [74, 94.3, 32.6] } as const;
  const [r, l] = step === 0 ? [even, even] : step > 0 ? [fwd, aft] : [aft, fwd];
  const arm = (a: readonly [number, number]): ArmPose => ({ ...STEPPING, flex: a[0], abd: 4, el: 0, ext: a[1] });
  const leg = (a: readonly [number, number, number]) => ({ flex: a[0], kn: a[1], dorsi: a[2], toe: 50, abd: 4 });
  return pose({ pitch: 84.5 }, { armR: arm(r.arm), armL: arm(l.arm), legL: leg(r.leg), legR: leg(l.leg) });
};

/** Passing each other: `A` = the right hand and the left foot in the air, `B` the other two. */
const bearStep = (up: 'A' | 'B'): Pose => {
  const arm: ArmPose = { flex: 56.8, el: 56.6, ext: 57.6 };
  const leg = { flex: 84.4, kn: 112.6, dorsi: 8.5, toe: 20 };
  return pose(bear(0), up === 'A' ? { armR: arm, legL: leg } : { armL: arm, legR: leg });
};
/** A move of the crawl: the hand and foot that stay on the floor carry the body. */
const crawl = (p: Pose, moving: 'A' | 'B', dur: number, hold: number, cue: string): Key => ({ ...key(p, dur, hold, cue), pin: moving === 'A' ? ['handL', 'toesR'] : ['handR', 'toesL'] });
/** The first half of it, the other hand and foot in the air. */
const crawlOver = (moving: 'A' | 'B', cue: string): Key => ({ ...crawl(bearStep(moving), moving, 0.26, 0, cue), off: moving === 'A' ? ['handR', 'footL'] : ['handL', 'footR'] });

// ─── Jumps ──────────────────────────────────────────────────────────────────────────────
const SKATE = {
  low: stand({ pitch: 34, roll: 6 }, spine({ flex: 8 }), { legR: { flex: 64.3, kn: 54.2, dorsi: 23.1, abd: -1.3, inv: -4.9 }, legL: { flex: 31.9, kn: 55.8, abd: -29.7, dorsi: -20 }, armR: { flex: 10, abd: 34, el: 30, pron: 80 }, armL: { flex: 54, abd: -8, el: 50, pron: 80 } }, { neck: { flex: -14 } }),
  off: stand({ pitch: 22 }, spine({ flex: 6 }), { legR: { flex: 28.1, kn: 14.3, dorsi: -33.6, toe: 20, abd: 22.4, inv: -11.8 }, legL: { flex: 30, kn: 34, abd: 26, dorsi: -10 }, armR: { flex: 30, abd: 20, el: 40, pron: 80 }, armL: { flex: 20, abd: 40, el: 34, pron: 80 } }),
  air: stand({ pitch: 20, air: 13 }, spine({ flex: 6 }), { legR: { flex: 10, kn: 26, dorsi: -30, abd: 26 }, legL: { flex: 30, kn: 28, abd: 26, dorsi: -14 }, armR: { flex: 30, abd: 30, el: 40, pron: 80 }, armL: { flex: 20, abd: 40, el: 34, pron: 80 } }),
  land: stand({ pitch: 24 }, spine({ flex: 6 }), { legL: { flex: 37.9, kn: 21.3, dorsi: -5.9, abd: 18.5, inv: -9.6 }, legR: { flex: 4, kn: 30, abd: 10, dorsi: -20 }, armL: { flex: 12, abd: 36, el: 32, pron: 80 }, armR: { flex: 44, abd: 6, el: 46, pron: 80 } }),
};
/** One leap from the right foot to the left. */
const leap = (m: (p: Pose) => Pose, from: 'footR' | 'footL', to: 'footR' | 'footL'): Key[] => [
  { ...key(m(SKATE.low), 0.34, 0.4, 'Stick it: knee over the toes, hips low'), pin: [from] },
  { ...key(m(SKATE.off), 0.28, 0, 'Push sideways, as far as you can land'), pin: [from] },
  { ...key(m(SKATE.air), 0.2, 0, 'Push sideways, as far as you can land'), pin: [from] },
  { ...key(m(SKATE.land), 0.2, 0, 'Land softly on one foot…'), pin: [to] },
];
/** Deep and wide, the feet outside the hands. */
export const FROG_DOWN = stand({ pitch: 24.2, lumbar: { flex: 21.5 }, thorax: { flex: 23.5 } }, legs({ flex: 147.9, kn: 107.5, dorsi: -5.4, abd: 45.8, rot: -1.4, inv: -21.8 }), arms({ ...PALM_DOWN, flex: 77.5, abd: 1.1, el: 4, ext: 78.8 }), { neck: { flex: -30 } });
export const FROG_HOP = stand({ pitch: 85.6 }, spine({ flex: 22 }), legs({ flex: 129.9, kn: 124.2, dorsi: -21.1, abd: 21.7, rot: 10 }), arms({ ...PALM_DOWN, flex: 101.6, abd: 4, el: 4, ext: 93.4 }), { neck: { flex: -16 } });
const onHands = (p: Pose, dur: number, hold: number, cue: string): Key => ({ ...key(p, dur, hold, cue), pin: ['hands'] });

// ─── Windmill and get-up: one dumbbell upright over the right shoulder ──────────────────
const MILL_HAND: ArmPose = { rot: -20, el: 2, pron: 176, grip: 0.95 };
const MILL = {
  up: stand({ yaw: 8.2 }, { legR: { flex: -3.6, abd: 14.1, rot: -24.7, kn: 0, dorsi: 9, inv: 10.5 }, legL: { flex: 4.9, abd: 15.5, rot: 25.9, kn: 5.5, dorsi: -5.7, inv: 10.9 } }, { armR: { ...MILL_HAND, flex: 0, abd: 174 }, armL: { flex: 0, abd: 8, el: 6, pron: 80 } }),
  mid: stand({ yaw: 6.4, pitch: 54.7, roll: -10.3 }, spine({ rot: 26, side: -6, flex: 4 }), { neck: { rot: 24 } }, { legR: { flex: 41.2, abd: 2.4, rot: -20.3, kn: 0, dorsi: 15.1, inv: 2.8 }, legL: { flex: 52.3, abd: 25.8, rot: 21.8, kn: 2, dorsi: -2.5, inv: 18.4 } }, { armR: { ...MILL_HAND, flex: 60.1, abd: 142 }, armL: { flex: 53.7, abd: 29.3, el: 4, pron: 90 } }),
  low: stand({ yaw: 3.8, pitch: 59.3, roll: -29.1 }, spine({ rot: 46, side: -12, flex: 4 }), { neck: { rot: 40 } }, { legR: { flex: 64.2, abd: -2.4, rot: -6.8, kn: 0, dorsi: 3.5, inv: 9.9 }, legL: { flex: 88.2, abd: 25.2, rot: 0.2, kn: 2, dorsi: -25.4, inv: 6.5 } }, { armR: { ...MILL_HAND, flex: 65.2, abd: 114.6 }, armL: { flex: 41.8, abd: 59.1, el: 4, pron: 90 } }),
};

const HELD: ArmPose = { rot: 0, el: 2, pron: 90, grip: 0.95 };
/** The right foot, the left hand and the left heel or knee stay where they are from one to the next (solved together). */
const GET_UP = {
  lying: hooklying({ armR: { ...HELD, plane: 90, abd: 90 }, armL: { flex: -2, abd: 50, el: 4, pron: 150 }, legL: { flex: 0, kn: 1, abd: 24, dorsi: -12 } }),
  elbow: pose({ pitch: -59.8, roll: -2, twist: -13.5, lumbar: { flex: 8.4 }, thorax: { flex: 13, side: 13.9, rot: -21.9 }, neck: { flex: 6, rot: 14 } }, { armR: { ...HELD, plane: 63, abd: 143.5 }, armL: { flex: -34.7, abd: 33.9, rot: 28.4, el: 80.9, pron: 120 }, legR: { flex: 89.1, kn: 115.5, abd: 15.9, dorsi: -32.8 }, legL: { flex: 39.1, abd: 18.1, kn: 1, dorsi: -12 } }),
  hand: pose({ pitch: -30, roll: -6.9, twist: -8.8, lumbar: { flex: 18.3 }, thorax: { flex: 10.8, side: 13.5, rot: -8.5 }, neck: { flex: -4, rot: 16, side: -6 } }, { armR: { ...HELD, plane: 49, abd: 178 }, armL: { flex: -18.4, abd: 24.2, el: 7, ext: 60.9, dev: 13.9, rot: 11.6, pron: 78.9 }, legR: { flex: 117, kn: 115.7, abd: 13, dorsi: -30.1 }, legL: { flex: 66.9, abd: 19.7, kn: 1, dorsi: -12 } }),
  bridge: pose({ pitch: -48.2, roll: -6.6, twist: -2.5, lumbar: { flex: -5.5 }, thorax: { flex: -6.7, side: -7.8, rot: -13.8 }, neck: { flex: 0, rot: 16 } }, { armR: { ...HELD, plane: 63.7, abd: 118.2 }, armL: { flex: -57.6, abd: 31.3, el: 3, ext: 80.2, dev: -8.3, rot: -2.2, pron: 92.9 }, legR: { flex: 50, kn: 94.6, abd: 5.1, dorsi: -3.4 }, legL: { flex: 20.7, abd: 21.8, kn: 2, dorsi: -20 } }),
  sweep: pose({ pitch: -49, roll: 5.6, twist: -7.4, lumbar: { flex: -6.5, side: -9 }, thorax: { flex: -6.3, side: -14.1, rot: -16.8 }, neck: { flex: 0, rot: 18 } }, { armR: { ...HELD, plane: 57.3, abd: 114.7 }, armL: { flex: -40.5, abd: 36.6, el: 2.8, ext: 70.6, dev: -14, rot: -25.5, pron: 110.6 }, legR: { flex: 42.7, kn: 65.6, abd: 22.8, dorsi: -26.6 }, legL: { flex: 34, kn: 148.2, abd: -8.2, dorsi: -46 } }),
  low: pose({ pitch: -19.4, roll: -5.9, twist: -12.1, lumbar: { flex: -10.8, side: -13.1 }, thorax: { flex: -9.4, side: -24.1, rot: -10.4 }, neck: { flex: 0, rot: 19 } }, { armR: { ...HELD, plane: 32.4, abd: 120.6 }, armL: { flex: -36.5, abd: 44, el: 2.9, ext: 86.1, dev: -2.6, rot: -1, pron: 91.9 }, legR: { flex: 73.5, kn: 69.9, abd: 19, dorsi: -25.6 }, legL: { flex: 27.6, kn: 147, abd: -10.1, dorsi: -48 } }),
  knee: pose({ pitch: 0.1, roll: -5.2, twist: -14.3, lumbar: { flex: 4.7, side: -14.9 }, thorax: { flex: 11.3, side: -28, rot: 11 }, neck: { flex: 0, rot: 20 } }, { armR: { ...HELD, plane: -12.6, abd: 128.8 }, armL: { flex: -0.8, abd: 49, el: 6.9, ext: 86.1, dev: 13.5, rot: 13.2, pron: 82.9 }, legR: { flex: 97.2, kn: 60.9, abd: 21.1, dorsi: -34.2 }, legL: { flex: 41.7, kn: 132.3, abd: -15, dorsi: -50 } }),
  tall: halfKneel({ armR: { ...HELD, plane: 0, abd: 172 }, armL: { abd: 14, el: 10, pron: 80 } }),
  rise: stand({ legR: { flex: 26, kn: 6, dorsi: -20, abd: 4 }, legL: { flex: -12, kn: 34, dorsi: -9, toe: 55, abd: 4 }, armR: { ...HELD, plane: 0, abd: 172 } }),
  stand: stand({ armR: { ...HELD, plane: 0, abd: 172 } }),
};

/** A move of the get-up that the right foot and the left hand carry. */
const onHandAndFoot = (p: Pose, dur: number, hold: number, cue: string): Key => ({ ...key(p, dur, hold, cue), pin: ['handL', 'footR'] });

export const combinedDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_mix_hindu_pushup: {
    still: 0,
    view: { yaw: -90, elev: 8 },
    balance: { a: ['hands'], b: ['toes'], range: 60 },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [CHEST_FOCUS, DELT_FOCUS],
    keys: [
      key(PIKE_START, 1.2, 0.5, 'Hips high, chest to the thighs'),
      key(SWOOP, 1.2, 0, 'Swoop the chest down between the hands'),
      key(UP_DOG, 1.2, 0.7, '…and up: arms straight, chest open'),
      key(PIKE_START, 1.4, 0.5, 'Push the hips straight back up'),
    ],
  },
  ex_mix_jefferson_curl: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [LOW_BACK_FOCUS, HAM_FOCUS],
    keys: [
      key(rollDown(0, 0, 0, 0, 12), 1.4, 0.5, 'Stand tall, light dumbbells'),
      key(rollDown(30, 28, 6, 4, 9), 1.5, 0, 'Chin down, then the upper back…'),
      key(rollDown(34, 36, 22, 30, 4), 1.5, 0, '…then the lower back…'),
      key(rollDown(34, 36, 26, 72), 1.7, 1.2, '…then the hips. Knees straight, hang heavy'),
      key(rollDown(34, 36, 22, 30, 4), 1.6, 0, 'Roll up the other way round'),
      key(rollDown(30, 28, 6, 4, 9), 1.4, 0, 'The head comes up last'),
    ],
  },
  ex_mix_overhead_squat: {
    view: { yaw: -56, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [QUAD_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(squatTo(0, 16, 16, upright(0)), 1.2, 0.4, 'Dumbbells overhead, arms locked'),
      key(squatTo(0.5, 16, 16, upright(8)), 1, 0, 'Sit down between the heels'),
      key(squatTo(1, 16, 16, upright(16)), 1, 0.9, 'Arms stay over the ears, heels down'),
      key(squatTo(0.5, 16, 16, upright(8)), 0.8, 0, 'Stand up under them'),
    ],
  },
  ex_mix_squat_press: {
    still: 2,
    view: { yaw: -56, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [DELT_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(squatTo(1, 14, 16, AT_SHOULDERS), 0.9, 0.4, 'Sit in the bottom of a squat'),
      key(squatTo(1, 14, 16, HALF_UP), 0.6, 0, 'Press overhead without standing up'),
      key(squatTo(1, 14, 16, upright(14)), 0.7, 0.9, 'Chest tall, heels down, ears through the arms'),
      key(squatTo(1, 14, 16, HALF_UP), 0.9, 0, 'Lower to the shoulders — stay deep'),
    ],
  },
  ex_mix_pullover: {
    view: { yaw: -76, elev: 14 },
    pin: ['pelvis'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'goblet' }],
    focus: [LAT_FOCUS, CHEST_FOCUS],
    keys: [
      key(hooklying(arms({ flex: 90.4, abd: -1, rot: 0, el: 13.3, pron: 90.3, grip: 0.5 })), 1.2, 0.4, 'One dumbbell over the chest, elbows soft'),
      key(hooklying(arms({ flex: 172.8, abd: -1.2, rot: 0, el: 29.8, pron: 90.5, grip: 0.5 })), 2.4, 0.8, 'Lower it behind the head, ribs down'),
    ],
  },
  ex_mix_deep_split_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR', 'toesL'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [QUAD_FOCUS, { at: sp('thighL', 0.15, 0), len: 12, wid: 6 }],
    keys: [
      key(SPLIT_HIGH, 1.4, 0.4, 'Long split stance, front foot flat'),
      key(SPLIT_DEEP, 2.4, 0.9, 'Knee far over the toes, back leg long'),
    ],
  },
  ex_mix_bulgarian_squat: {
    view: { yaw: -84, elev: 7 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['footL'] }, size: [62, 32], shift: [10, -4] }],
    focus: [QUAD_FOCUS, GLUTE_FOCUS, { at: sp('thighL', 0.15, 0), len: 12, wid: 6 }],
    keys: [
      key(pose(stand({ pitch: 4.5 }, { legR: { flex: 42.2, kn: 26.6, dorsi: -6.5, abd: 3 }, legL: { flex: 10.4, kn: 98.2, dorsi: -62, toe: 0, abd: 3 } }), ON_HIPS), 1.1, 0.4, 'Back foot on the bench, laces down'),
      key(pose(stand({ pitch: 11.9 }, { legR: { flex: 98.8, kn: 103.5, dorsi: 20.1, abd: 3 }, legL: { flex: -5.7, kn: 120.1, dorsi: -40, toe: 0, abd: 3 } }), ON_HIPS), 2.6, 0.9, 'Lower for 3 s, front heel heavy'),
    ],
  },
  ex_mix_curtsy_lunge: {
    still: 2,
    view: { yaw: -28, elev: 9 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [SIDE_HIP_FOCUS, GLUTE_FOCUS, QUAD_FOCUS],
    keys: [
      key(stand(ON_HIPS), 0.8, 0.3, 'Stand tall, hands on the hips'),
      key(pose(stand({ pitch: 5 }, { legR: { flex: 14, kn: 16, dorsi: flatDorsi(16, 14, 5), abd: -2 }, legL: { flex: 2, kn: 62, dorsi: -6, abd: -6 } }), ON_HIPS), 0.7, 0, 'Step back and across…'),
      key(pose(stand({ pitch: 15.4, twist: -8.5 }, { legR: { flex: 88.9, kn: 111.9, dorsi: 33.2, abd: -2.5, rot: 4, inv: -3.8 }, legL: { flex: 3, kn: 82.3, dorsi: 8.6, toe: 45, abd: -19 } }), ON_HIPS), 1.5, 0.5, '…and lower, hips to the front'),
      key(pose(stand({ pitch: 5 }, { legR: { flex: 14, kn: 16, dorsi: flatDorsi(16, 14, 5), abd: -2 }, legL: { flex: 2, kn: 62, dorsi: -6, abd: -6 } }), ON_HIPS), 1.1, 0, 'Push through the front heel'),
    ],
  },
  ex_mix_weighted_pancake: {
    view: { yaw: -44, elev: 22 },
    support: ['butt', 'thighR', 'thighL', 'shankR', 'shankL', 'footR', 'footL'],
    props: [{ kind: 'goblet' }],
    focus: [{ at: sp('thighR', 0.4, 270), len: 13, wid: 6 }, { at: sp('thighR', 0.5, 180), len: 12, wid: 5 }],
    keys: [
      key(pose(sitLong({ pitch: 1 }), legs({ flex: 95.5, abd: 46, kn: 0, rot: 10, dorsi: -4 }), HUG), 1.2, 0.5, 'Legs wide, dumbbell to the chest'),
      key(pose(sitLong({ pitch: 34 }), legs({ flex: 127, abd: 46, kn: 0, rot: 10, dorsi: -4 }), { lumbar: { flex: 10 } }, HUG), 2.6, 1.8, 'Tip the pelvis, chest between the legs'),
    ],
  },
  ex_mix_deep_pushup: {
    view: { yaw: -66, elev: 12 },
    balance: { a: ['dbR', 'dbL'], b: ['toes'] },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    props: PAIR,
    focus: [CHEST_FOCUS, DELT_FOCUS],
    keys: [
      key(plank({ pitch: 68.4 }, arms({ flex: 67.7, abd: 10.8, el: 0.2, rot: 0, pron: 90, dev: 0.2, ext: -0.9, grip: 0.95 }), legs({ abd: 10, dorsi: 9 })), 1.2, 0.4, 'Plank, hands on two handles'),
      key(plank({ pitch: 90.1 }, arms({ flex: -52.9, abd: 38, rot: 40, el: 142.1, pron: 80, dev: 3.7, ext: -8.7, grip: 0.95 }), legs({ abd: 10, dorsi: -26.1 })), 2.6, 0.9, 'Sink the chest between the hands'),
    ],
  },
  ex_mix_pistol_squat: {
    view: { yaw: -90, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(pistol(0), 1.3, 0.5, 'On one leg, the other held in front'),
      key(pistol(0.5), 1.3, 0, 'Sit down for 3 s, heel heavy'),
      key(pistol(1), 1.3, 0.4, 'All the way down, arms reach forward'),
      key(pistol(0.5), 0.8, 0, 'Drive up through the whole foot'),
    ],
  },
  ex_mix_star_reach: {
    still: 3,
    view: { yaw: -46, elev: 10 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [SIDE_HIP_FOCUS, CALF_FOCUS],
    keys: [
      key(ONE_LEG, 0.9, 0.3, 'On one leg, hands on the hips'),
      key(stand({ pitch: 18 }, { legR: { flex: 62.5, kn: 81.8, dorsi: 36.2, abd: -6.9, inv: -4.7 }, legL: { flex: 62.8, kn: 2.5, dorsi: 6, abd: -5.5 } }, ON_HIPS), 1.1, 0.4, 'Bend the knee and reach far in front'),
      key(ONE_LEG, 0.9, 0.1, 'Back to the middle, don’t put it down'),
      key(stand({ pitch: 18 }, { legR: { flex: 51.6, kn: 60.9, dorsi: 26, abd: -5.3, inv: -3.8 }, legL: { flex: 28, kn: 2.6, dorsi: -20, abd: 37.7 } }, ON_HIPS), 1.1, 0.4, 'Reach out to the side'),
      key(ONE_LEG, 0.9, 0.1, 'Knee over the toes, hips level'),
      key(stand({ pitch: 34 }, { legR: { flex: 65, kn: 56.2, dorsi: 24, abd: -5.1, inv: -3.7 }, legL: { flex: -8.1, kn: 7.8, dorsi: -20, abd: -3.5 } }, ON_HIPS), 1.1, 0.4, 'Reach back, trunk leaning forward'),
    ],
  },
  ex_mix_beast_plank: {
    still: 1,
    view: { yaw: -80, elev: 8 },
    pin: ['hands', 'toes'],
    rest: ['hands', 'toes'],
    focus: [ABS_FOCUS, LAT_FOCUS],
    keys: [
      key(plank(PUSH_TOP), 1.8, 0.4, 'Plank, shoulders over the hands'),
      key(plank({ pitch: 111.4, neck: { flex: -14 } }, arms({ flex: 158.5, abd: 8, el: 3, ext: 40.2 }), legs({ flex: 122.8, kn: 108.3, dorsi: 26.2, toe: 45, abd: 6 })), 1.9, 0.9, 'Sit back to the heels, knees off the floor'),
    ],
  },
  ex_mix_hip_airplane: {
    still: 1,
    view: { yaw: -58, elev: 10 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [SIDE_HIP_FOCUS, GLUTE_FOCUS],
    keys: [
      key(airplane(0), 1.2, 0.3, 'Hinge on one leg, body in one line'),
      key(airplane(-36), 1.6, 0.8, 'Open: turn the whole pelvis to the ceiling'),
      key(airplane(0), 1.3, 0, 'Slowly back through the middle…'),
      key(airplane(20), 1.1, 0.7, '…and close: that hip toward the floor'),
    ],
  },
  ex_mix_bird_dog_row: {
    still: 2,
    view: { yaw: -90, elev: 10 },
    support: ['kneeR', 'shankR'],
    rest: ['handL'],
    lock: ['armL', 'legR'],
    props: ONE,
    focus: [LAT_FOCUS, LOW_BACK_FOCUS],
    keys: [
      key(quadruped({ armR: { flex: 77, abd: 4, rot: 0, el: 12, pron: 90, ext: 0, grip: 0.95 } }), 1, 0.3, 'Hands and knees, dumbbell under the shoulder'),
      key(quadruped({ armR: { flex: 77, abd: 4, rot: 0, el: 18, pron: 90, ext: 0, grip: 0.95 }, legL: { flex: -11, kn: 0, dorsi: -20, toe: 0 } }), 1.2, 0.4, 'Opposite leg long, hips level'),
      key(quadruped({ armR: { flex: -20, abd: 8, rot: 0, el: 88, pron: 90, ext: 0, grip: 0.95, pro: -3 }, legL: { flex: -11, kn: 0, dorsi: -20, toe: 0 } }), 0.9, 0.8, 'Row to the hip — nothing else moves'),
      key(quadruped({ armR: { flex: 77, abd: 4, rot: 0, el: 18, pron: 90, ext: 0, grip: 0.95 }, legL: { flex: -11, kn: 0, dorsi: -20, toe: 0 } }), 1.4, 0.2, 'Lower slowly, leg stays up'),
    ],
  },
  ex_mix_rdl_row: {
    still: 2,
    view: { yaw: -84, elev: 8 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    props: PAIR,
    focus: [LAT_FOCUS, HAM_FOCUS],
    keys: [
      key(pose(ROW_TALL, arms({ flex: 12, abd: 6, el: 6, pron: 130, grip: 0.95 })), 1, 0.4, 'On one leg, knee soft'),
      key(pose(ROW_HINGE, arms({ flex: 78, abd: 7, el: 5, pron: 100, grip: 0.95 })), 1.9, 0.2, 'Hinge: head to heel in one line'),
      key(pose(ROW_HINGE, arms({ flex: -12, abd: 12, el: 88, pron: 90, grip: 0.95, pro: -4 })), 0.8, 0.5, 'Row both, hips stay level'),
      key(pose(ROW_HINGE, arms({ flex: 78, abd: 7, el: 5, pron: 100, grip: 0.95 })), 0.9, 0.2, 'Lower them, then stand tall'),
    ],
  },
  ex_mix_overhead_march: {
    view: { yaw: -30, elev: 6 },
    pin: { joint: 'root' },
    props: ONE,
    focus: [DELT_FOCUS, { at: sp('abdomen', 0.4, 290), len: 12, wid: 7 }, GLUTE_FOCUS],
    keys: [
      key(stand({ armR: UP_ONE }), 0.7, 0.2, 'Arm by the ear, ribs down'),
      key(stand({ armR: UP_ONE, legR: { flex: 88, kn: 92, dorsi: 4 }, legL: { flex: 0, kn: 2, dorsi: 2 } }), 0.8, 0.5, 'Slow march · knee to hip height'),
      key(stand({ armR: UP_ONE }), 0.7, 0.1, 'Foot down without a sound'),
      key(stand({ armR: UP_ONE, legL: { flex: 88, kn: 92, dorsi: 4 }, legR: { flex: 0, kn: 2, dorsi: 2 } }), 0.8, 0.5, 'Other knee · reach up, don’t lean'),
    ],
  },
  ex_mix_handstand_taps: {
    still: 2,
    view: { yaw: -84, elev: 6, crop: ['hands', 'head', 'chest', 'pelvis', 'thighR', 'thighL'] },
    support: ['handL'],
    pin: ['handL'],
    lock: ['armL'],
    props: [{ kind: 'wall', touch: { against: ['toes', 'chest', 'head'] }, face: 'front' }],
    focus: [DELT_FOCUS, SIDE_ABS_FOCUS],
    keys: [
      key(upsideDown(0), 0.5, 0.4, 'Toes on the wall, feet a little apart'),
      key(upsideDown(1, { armR: TAP_LIFT }), 0.5, 0, 'Shift onto one hand, lift the other'),
      key(upsideDown(1, { armR: TAP }), 0.45, 0.3, 'Tap the other shoulder'),
      key(upsideDown(1, { armR: TAP_LIFT }), 0.45, 0, 'Hand down softly, hips still'),
    ],
  },
  ex_mix_front_lever_row: {
    still: 1,
    view: { yaw: -90, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(pose(deadHang(-3), { pitch: -84, lumbar: { flex: 8 } }, arms({ flex: 88, abd: 10, el: 0, pro: -3 }), legs({ flex: 84, kn: 96, dorsi: -30 })), 1.6, 0.7, 'Tuck front lever: back level, arms straight'),
      key(pose(deadHang(-3), { pitch: -84, lumbar: { flex: 8 } }, arms({ flex: -12, abd: 20, rot: 0, el: 92, pron: 170, pro: -3 }), legs({ flex: 84, kn: 96, dorsi: -30 })), 1, 0.5, 'Row the bar to the waist'),
    ],
  },
  ex_mix_l_sit_pullup: {
    view: { yaw: -76, elev: 6 },
    ...ON_BAR,
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(deadHang(-3, { pitch: -10, lumbar: { flex: 10 } }, arms({ flex: 170 }), legs({ flex: 84, kn: 2, dorsi: -25 })), 1.8, 0.5, 'Hang with the legs level'),
      key(chinOver({ pitch: -12, lumbar: { flex: 10 } }, legs({ flex: 84, kn: 2, dorsi: -25 })), 1.2, 0.4, 'Pull — the feet stay in front of you'),
    ],
  },
  ex_mix_db_swing: {
    still: 2,
    view: { yaw: -84, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'goblet', swing: true }],
    focus: [GLUTE_FOCUS, HAM_FOCUS],
    keys: [
      key(swing(60, 77, 36, 20), 0.55, 0.05, 'Hinge: dumbbell high between the thighs'),
      key(swing(20, 30, 24, 46), 0.22, 0, 'Snap the hips forward…'),
      key(swing(0, 0, 2, 84), 0.34, 0.1, '…the dumbbell floats to chest height'),
      key(swing(16, 24, 18, 52), 0.38, 0, 'Let it fall, then hinge late'),
    ],
  },
  ex_mix_windshield_wipers: {
    still: 1,
    view: { yaw: -22, elev: 30 },
    support: ['chest', 'head'],
    rest: ['hands'],
    pin: ['chest'],
    focus: [SIDE_ABS_FOCUS, ABS_FOCUS],
    keys: [
      key(WIPER.up, 1.2, 0.3, 'Legs up, arms wide, palms down'),
      key(WIPER.over, 1.6, 0.4, 'Lower both legs to one side'),
      key(WIPER.up, 1.4, 0.1, 'Pull them up with the obliques'),
      key(mirror(WIPER.over), 1.6, 0.4, 'Other side · shoulders stay down'),
    ],
  },
  ex_mix_swimmers: {
    still: 1,
    view: { yaw: -38, elev: 40 },
    pin: ['pelvis'],
    free: ['armR', 'armL'],
    focus: [UPPER_BACK_FOCUS, { at: sp('upperArmR', 0.1, 175), len: 8, wid: 6 }],
    keys: [
      key(swim({ plane: 0, abd: 166, flex: 10, rot: 0, pron: 6 }), 1.1, 0.4, 'Arms long in front, hands off the floor'),
      key(swim({ plane: -16, abd: 92, flex: 0, rot: 0, pron: 6, pro: -2 }), 1.2, 0, 'Sweep them wide, never touching down…'),
      key(swim({ plane: 0, abd: 20, flex: -14, rot: -46, pron: 120, pro: -3 }), 1.1, 0.5, '…to the hips, palms turning up'),
      key(swim({ plane: -16, abd: 92, flex: 0, rot: 0, pron: 6, pro: -2 }), 1.2, 0, 'And all the way back'),
    ],
  },
  ex_mix_crab_reach: {
    still: 2,
    view: { yaw: -62, elev: 12 },
    support: ['handL', 'feet'],
    pin: ['feet'],
    lock: ['armL', 'legR', 'legL'],
    focus: [UPPER_BACK_FOCUS, GLUTE_FOCUS],
    keys: [
      key(TABLE_DOWN, 1.1, 0.3, 'Hands behind, hips just off the floor'),
      key(pose(TABLE_UP, { armR: { flex: -4, abd: 34, el: 46, ext: 10 } }), 0.9, 0, 'Lift the hips and one hand…'),
      key(
        pose(
          { pitch: -69.3, roll: -2.1, thorax: { rot: -28.2, side: -13.8 }, neck: { flex: 6, rot: -20 } },
          { armL: { flex: -70.1, abd: 33.2, rot: -4.6, el: 3, pron: 5.3, ext: 88 }, armR: { flex: 160, abd: 20, rot: 0, el: 8, pron: 90 } },
          { legR: { flex: 10.8, kn: 96.7, dorsi: 16.2, abd: 6 }, legL: { flex: 11.2, kn: 98.6, dorsi: 17.2, abd: 6 } },
        ),
        1,
        0.9,
        '…reach up and over · look at the other hand',
      ),
      key(pose(TABLE_UP, { armR: { flex: -4, abd: 34, el: 46, ext: 10 } }), 1, 0, 'Back down softly, then the other side'),
    ],
  },
  ex_mix_side_plank_reach: {
    still: 1,
    view: { yaw: 14, elev: 10 },
    balance: { a: ['forearmL'], b: ['footL'], axis: 'roll', range: 40 },
    support: ['forearmL', 'footL'],
    pin: ['forearmL'],
    focus: [{ at: sp('abdomen', 0.5, 270), len: 12, wid: 8 }, UPPER_BACK_FOCUS],
    keys: [
      key(sidePlank({ reachR: undefined, armR: { plane: 0, abd: 90, rot: 0, el: 2, pron: 90 } }), 1.1, 0.5, 'Side plank, top arm to the ceiling'),
      key(sidePlank({ reachR: undefined, thorax: { rot: -52 }, neck: { rot: -14 }, armL: { plane: 52, abd: 92, rot: 0 }, armR: { plane: 138, abd: 60, rot: 0, el: 48.7, pron: 90 } }), 1.4, 0.7, 'Reach through under the ribs, hips high'),
    ],
  },
  ex_mix_lunge_reach: {
    still: 2,
    view: { yaw: -64, elev: 12 },
    support: ['footR', 'handL', 'toesL'],
    pin: ['footR'],
    lock: ['legR', 'armL'],
    focus: [{ at: sp('thighL', 0.15, 0), len: 12, wid: 6 }, UPPER_BACK_FOCUS],
    keys: [
      key(LOW_LUNGE, 0.9, 0.5, 'Long lunge, both hands inside the front foot'),
      key(LUNGE_REACHING, 0.9, 0, 'Arm by the front knee: reach forward…'),
      key(pose(LOW_LUNGE, { pitch: 57, lumbar: { flex: 10 }, thorax: { flex: 14, rot: 48 }, neck: { rot: 24 }, armR: { flex: 90, plane: -130, abd: 0, rot: 0, el: 2, pron: 90, ext: 0 } }), 1, 1, '…and up to the ceiling as the chest turns'),
      key(LUNGE_REACHING, 0.9, 0, 'Back the same way'),
    ],
  },
  ex_mix_arm_bar: {
    still: 2,
    view: { yaw: -36, elev: 20 },
    pin: ['upperArmL'],
    props: ONE,
    focus: [{ at: sp('chest', 0.25, 120), len: 10, wid: 7 }, UPPER_BACK_FOCUS],
    keys: [
      key(hooklying({ armR: { plane: 90, abd: 90, rot: 0, el: 2, pron: 90, grip: 0.95 }, armL: { flex: 170, abd: 8, el: 4, rot: -40, pron: 120 }, legL: { flex: 2, kn: 2, abd: 4, dorsi: -20 } }), 1.3, 0.4, 'On your back, one dumbbell straight up'),
      key(
        pose({ pitch: -92.3, twist: -78, lumbar: { side: 15.9 }, neck: { flex: -4, side: -24 } }, { armR: { plane: 11.4, abd: 102.6, rot: 0, el: 2, pron: 90, grip: 0.95 }, armL: { flex: 186, abd: 8, el: 4, rot: -40, pron: 120 }, legR: { flex: 39, kn: 80.3, abd: -27.4, rot: -10.5, dorsi: -20 }, legL: { flex: -5, kn: 4, abd: 0, dorsi: -20 } }),
        1.6,
        0.3,
        'Roll over the bottom arm, the weight stays up',
      ),
      key(
        pose({ pitch: -92.3, twist: -112, lumbar: { side: 10.1, rot: 6.6 }, thorax: { rot: 15.4 }, neck: { flex: -4, side: -21 } }, { armR: { plane: -1.3, abd: 96.7, rot: 0, el: 2, pron: 90, grip: 0.95 }, armL: { flex: 181.4, abd: 8, el: 4, rot: -40, pron: 120 }, legR: { flex: 25.7, kn: 26.3, abd: -7.2, rot: 4.5, dorsi: -30 }, legL: { flex: 7.6, kn: 4, abd: 0, dorsi: -20 } }),
        1.4,
        1,
        'Turn the hips to the floor · arm stays upright',
      ),
    ],
  },
  ex_mix_inchworm: {
    still: 7,
    view: { yaw: -90, elev: 8 },
    pin: ['toes'],
    rest: ['hands', 'toes'],
    focus: [HAM_FOCUS, ABS_FOCUS],
    keys: [
      key(stand({ neck: { flex: 2 } }), 1, 0.3, 'Stand tall'),
      key(worm(WORM['36/36']), 1.4, 0.2, 'Fold, hands to the floor, knees soft'),
      ...wormStep('36/36', '60/36', 'R', 'Walk the hands out, hips high'),
      ...wormStep('60/36', '60/84', 'L', 'Walk the hands out, hips high'),
      ...wormStep('60/84', '108/84', 'R', 'Small steps, ribs in'),
      ...wormStep('108/84', '108/130', 'L', 'Small steps, ribs in'),
      ...wormStep('108/130', '130/130', 'R', 'Plank: one straight line', 0.6),
      ...wormStep('130/130', '108/130', 'R', 'Walk them back, legs long'),
      ...wormStep('108/130', '108/84', 'L', 'Walk them back, legs long'),
      ...wormStep('108/84', '60/84', 'R', 'Walk them back, legs long'),
      ...wormStep('60/84', '60/36', 'L', 'Heels back down'),
      ...wormStep('60/36', '36/36', 'R', 'Roll up to stand'),
    ],
  },
  ex_mix_bear_crawl: {
    still: 1,
    view: { yaw: -72, elev: 12 },
    pin: ['hands', 'toes'],
    rest: ['hands', 'toes'],
    focus: [ABS_FOCUS, DELT_FOCUS],
    keys: [
      crawl(bear(0), 'B', 0.3, 0.25, 'Knees a hand’s width off the floor'),
      crawlOver('A', 'Opposite hand and foot step together'),
      crawl(bear(9), 'A', 0.26, 0.04, 'Opposite hand and foot step together'),
      crawlOver('B', 'Back flat as a table'),
      crawl(bear(0), 'B', 0.26, 0.2, 'Back flat as a table'),
      crawlOver('A', 'Two steps forward, two steps back'),
      crawl(bear(-9), 'A', 0.26, 0.04, 'Two steps forward, two steps back'),
      crawlOver('B', 'Two steps forward, two steps back'),
    ],
  },
  ex_mix_skin_the_cat: {
    still: 3,
    view: { yaw: -76, elev: 5 },
    ...ON_BAR,
    focus: [LAT_FOCUS, CHEST_FOCUS],
    keys: [
      key(deadHang(-2), 1, 0.4, 'Active hang'),
      key(pose(deadHang(-3), { pitch: -60, lumbar: { flex: 14 } }, arms({ flex: 120 }), legs({ flex: 122, kn: 128 })), 1.2, 0, 'Knees to the chest, lean back'),
      key(pose(deadHang(0), { pitch: -160, lumbar: { flex: 16 } }, arms({ flex: 20 }), legs({ flex: 126, kn: 128 })), 1.3, 0, 'Roll the knees through the arms'),
      key(pose(deadHang(8), { pitch: -250, lumbar: { flex: 6 }, neck: { flex: -10 } }, arms({ flex: -70 }), legs({ flex: 82, kn: 14 })), 1.6, 1, 'Let the feet sink · chest opens'),
      key(pose(deadHang(0), { pitch: -160, lumbar: { flex: 16 } }, arms({ flex: 20 }), legs({ flex: 126, kn: 128 })), 1.5, 0, 'Pull the hips up again…'),
      key(pose(deadHang(-3), { pitch: -60, lumbar: { flex: 14 } }, arms({ flex: 120 }), legs({ flex: 122, kn: 128 })), 1.2, 0, '…and roll back to the hang'),
    ],
  },
  ex_mix_windmill: {
    still: 2,
    view: { yaw: -14, elev: 8 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: ONE,
    focus: [SIDE_ABS_FOCUS, HAM_FOCUS],
    keys: [
      key(MILL.up, 1.3, 0.5, 'Feet wide, turned away from the dumbbell'),
      key(MILL.mid, 1.5, 0, 'Push that hip out and fold beside it'),
      key(MILL.low, 1.4, 0.8, 'Hand down the inside of the front leg · look up'),
      key(MILL.mid, 1.2, 0, 'Squeeze the glute to come up'),
    ],
  },
  ex_mix_get_up: {
    still: 6,
    view: { yaw: 48, elev: 10 },
    pin: ['footR'],
    lock: ['legR'],
    props: ONE,
    focus: [DELT_FOCUS, ABS_FOCUS],
    keys: [
      key(GET_UP.lying, 1, 0.4, 'One dumbbell straight up, same knee bent'),
      key(GET_UP.elbow, 1.1, 0.2, 'Roll up to the other elbow'),
      key(GET_UP.hand, 0.8, 0.2, '…then to the hand, chest proud'),
      onHandAndFoot(GET_UP.bridge, 0.9, 0.2, 'Lift the hips high'),
      onHandAndFoot(GET_UP.sweep, 0.7, 0, 'Sweep the long leg under, knee down'),
      onHandAndFoot(GET_UP.low, 0.4, 0, 'Sweep the long leg under, knee down'),
      onHandAndFoot(GET_UP.knee, 0.5, 0.3, 'Sweep the long leg under, knee down'),
      key(GET_UP.tall, 1.1, 0.3, 'Take the hand off the floor, sit tall'),
      key(GET_UP.rise, 0.9, 0, 'Stand up, eyes forward'),
      key(GET_UP.stand, 0.7, 0.5, 'Stand up, eyes forward'),
      key(GET_UP.rise, 0.8, 0, 'Step back…'),
      key(GET_UP.tall, 0.9, 0.1, '…and go down the same way'),
      key(GET_UP.knee, 1, 0.1, 'Hand to the floor'),
      onHandAndFoot(GET_UP.low, 0.5, 0, 'Leg through, hips high'),
      onHandAndFoot(GET_UP.sweep, 0.4, 0, 'Leg through, hips high'),
      onHandAndFoot(GET_UP.bridge, 0.7, 0.1, 'Leg through, hips high'),
      onHandAndFoot(GET_UP.hand, 0.8, 0.1, 'Sit down'),
      key(GET_UP.elbow, 0.8, 0.1, 'Elbow, then the shoulders'),
    ],
  },
  ex_mix_skater_jump: {
    still: 0,
    view: { yaw: -14, elev: 8 },
    pin: ['footR'],
    focus: [SIDE_HIP_FOCUS, QUAD_FOCUS],
    keys: [...leap((p) => p, 'footR', 'footL'), ...leap(mirror, 'footL', 'footR')],
  },
  ex_mix_frogger: {
    still: 2,
    view: { yaw: -66, elev: 14 },
    pin: ['hands'],
    rest: ['hands', 'toes'],
    focus: [{ at: sp('thighR', 0.3, 300), len: 14, wid: 6 }, ABS_FOCUS],
    keys: [
      onHands(plank(PUSH_TOP), 0.26, 0.25, 'Plank, body tight'),
      onHands(FROG_HOP, 0.28, 0, 'Jump the feet to the outside of the hands'),
      onHands(FROG_DOWN, 0.28, 0.35, 'Sink the hips, knees wide, heels down'),
      onHands(FROG_HOP, 0.28, 0, 'Jump back to the plank'),
    ],
  },
};
