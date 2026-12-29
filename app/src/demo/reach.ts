/**
 * Hands on the body: self-massage, hands on the hips, a hand holding a knee. The arm comes from the elbow's
 * side, the hand lies or presses on the skin, and going there or leaving, it swings round the body.
 */
import { add, clamp, lerp, madd, normalize, scale, sub, type Vec3 } from '../anatomy3d/vec';
import { armBones, forgetSkin, skinOf } from './human/skin';
import { apply, col, cross, dot, fromCols, length, mul, slerp, transpose, type M3 } from './math';
import { SK, elbowWay, partAxis, setArm, surfacePoint, twoBone, type Body } from './rig';
import type { Reach, Side } from './types';

/** A reach at one moment: the spot itself, or on the way between two (`u` 0 … 1; none = the arm's own pose). */
export type Reaching = { at: Reach } | { from?: Reach; to?: Reach; u: number };

interface Aim {
  wrist: Vec3;
  R: M3;
  way: Vec3;
  grip: number;
  thumb: number;
}

const WAYS: Record<NonNullable<Reach['elbow']>, Vec3> = {
  down: [0, -1, 0.2],
  out: [1, -0.4, 0],
  back: [0, -0.4, -1],
  up: [0, 1, 0],
  front: [0, -0.3, 1],
};
/** How the hand meets the skin: where on it (in the hand's frame; x toward the little finger on the right hand),
 *  the angle between the fingers and the inward normal, and the curl of the fingers. */
const TOOLS: Record<NonNullable<Reach['tool']>, { at: Vec3; lean: number; grip: number; thumb: number }> = {
  fingers: { at: [0, -17, 1.4], lean: 42, grip: 0.16, thumb: 0 },
  thumb: { at: [0, 0, 0], lean: 35, grip: 0.62, thumb: 0.45 },
  palm: { at: [0, -9, 2], lean: 90, grip: 0.1, thumb: 0 },
  back: { at: [0, -9, -1.6], lean: 90, grip: 0.22, thumb: 0 },
  fist: { at: [0, -10, 0], lean: 8, grip: 1, thumb: 0 },
};

const unitAcross = (v: Vec3, n: Vec3): Vec3 | null => {
  const q = sub(v, scale(n, dot(v, n)));
  const l = length(q);
  return l > 1e-3 ? scale(q, 1 / l) : null;
};

function aimAt(b: Body, side: Side, reach: Reach): Aim {
  const { pos, n } = surfacePoint(b, reach);
  const kind = reach.tool ?? 'fingers';
  const tool = TOOLS[kind];
  const sx = side === 'R' ? -1 : 1;
  const w = WAYS[reach.elbow ?? 'down'];
  const way = normalize(apply(b.R.thorax, [w[0] * sx, w[1], w[2]]));
  const gh = b.p[`gh${side}`];
  // The hand carries on from the forearm: which way that comes in along the skin.
  const elbow = twoBone(gh, madd(pos, n, 7), SK.upperArm, SK.forearm, madd(gh, way, 30)).mid;
  const fore = normalize(sub(pos, elbow));
  const part = partAxis(b, reach.part);
  const slant = sub(fore, scale(n, dot(fore, n)));
  const along = unitAcross(madd(slant, part, clamp(0.35 - length(slant), 0, 0.35)), n) ?? unitAcross(part, n) ?? unitAcross([0, 1, 0.3], n) ?? [1, 0, 0];
  const inward = scale(n, -1);
  let lean = (tool.lean * Math.PI) / 180;
  if (kind === 'fingers') {
    // A wrist bends about 60°: with the forearm coming in low, or from round the body, the fingers lie flatter on the skin.
    const low = Math.atan2(dot(fore, along), dot(fore, inward));
    const spare = Math.acos(clamp(0.5 / Math.max(0.5, Math.hypot(dot(fore, along), dot(fore, inward))), 0, 1));
    lean = clamp(low - spare, lean, 1.5);
  }
  // The direction that presses: the fingers', or the thumb's.
  const press = normalize(madd(scale(inward, Math.cos(lean)), along, Math.sin(lean)));
  let R: M3;
  let at = tool.at;
  if (kind === 'thumb') {
    // The thumb goes in, the fist lies along the skin beside it.
    const t: Vec3 = normalize([sx * 0.8, -0.5, 0.2]);
    const f = unitAcross([0, -1, 0], t) as Vec3;
    const F = unitAcross(along, press) ?? along;
    R = mul(fromCols(press, F, cross(press, F)), transpose(fromCols(t, f, cross(t, f))));
    at = [sx * 7.6, -7, 1.8];
  } else {
    const Y = scale(press, -1);
    const Z = unitAcross(kind === 'back' ? n : inward, Y) ?? unitAcross(part, Y) ?? [0, 0, 1];
    R = fromCols(cross(Y, Z), Y, Z);
  }
  return { wrist: sub(pos, apply(R, at)), R, way, grip: reach.grip ?? tool.grip, thumb: tool.thumb };
}

/** A shoulder lets the elbow go far behind the chest only while the arm hangs: the sine of that angle, low and raised. */
const BEHIND_LOW = 0.88;
const BEHIND_RAISED = 0.6;
const SWIVEL_STEP = Math.PI / 36;

/** `way`, swung round the line from the shoulder to the wrist until the elbow is where a shoulder can take it. */
function shoulderWay(b: Body, side: Side, wrist: Vec3, way: Vec3): Vec3 {
  const gh = b.p[`gh${side}`];
  const axis = normalize(sub(wrist, gh));
  const u = unitAcross(way, axis);
  if (!u) return way;
  const v = cross(axis, u);
  const reachTo = Math.min(length(sub(wrist, gh)), SK.upperArm + SK.forearm - 0.01);
  const along = (reachTo * reachTo + SK.upperArm ** 2 - SK.forearm ** 2) / (2 * reachTo);
  const out = Math.sqrt(Math.max(0, SK.upperArm ** 2 - along * along));
  const front = col(b.R.thorax, 2);
  const up = col(b.R.thorax, 1);
  const at = (turn: number): Vec3 => add(scale(axis, along / SK.upperArm), scale(add(scale(u, Math.cos(turn)), scale(v, Math.sin(turn))), out / SK.upperArm));
  /** How far past the limit, in sines. */
  const over = (turn: number): number => {
    const d = at(turn);
    const low = clamp((-dot(d, up) - 0.1) / 0.5, 0, 1);
    return -dot(d, front) - (BEHIND_RAISED + (BEHIND_LOW - BEHIND_RAISED) * low * low * (3 - 2 * low));
  };
  if (over(0) <= 0) return way;
  const dir = dot(v, front) >= 0 ? 1 : -1;
  let a = 0;
  while (a < Math.PI && over(dir * (a + SWIVEL_STEP)) > 0) a += SWIVEL_STEP;
  let z = Math.min(Math.PI, a + SWIVEL_STEP);
  for (let i = 0; i < 8; i++) {
    const m = (a + z) / 2;
    if (over(dir * m) > 0) a = m;
    else z = m;
  }
  return add(scale(u, Math.cos(z)), scale(v, dir * Math.sin(z)));
}

/** Moves the arm to `aim`; with `on`, then slides the hand along the normal until its skin meets the spot. */
function pose(b: Body, side: Side, aim: Aim, on?: { pos: Vec3; n: Vec3 }): void {
  b.pose = { ...b.pose, [`arm${side}.grip`]: aim.grip, [`arm${side}.thumb`]: aim.thumb };
  forgetSkin(b, armBones(side));
  const way = shoulderWay(b, side, aim.wrist, aim.way);
  setArm(b, side, aim.wrist, aim.R, way);
  if (!on) return;
  const d = skinOf(b).distance(`hand${side}`, on.pos, on.n);
  if (Math.abs(d) > 0.05 && Math.abs(d) < 8) setArm(b, side, madd(aim.wrist, on.n, -d), aim.R, way);
}

/** Lays an arm's hand where its reach says. */
export function reachArm(b: Body, side: Side, r: Reaching): void {
  if ('at' in r) {
    pose(b, side, aimAt(b, side, r.at), surfacePoint(b, r.at));
    return;
  }
  const { from, to, u } = r;
  if (!from && !to) return;
  const own: Aim = {
    wrist: b.p[`wrist${side}`],
    R: b.R[`hand${side}`],
    way: elbowWay(b, side),
    grip: b.pose[`arm${side}.grip`] ?? 0,
    thumb: b.pose[`arm${side}.thumb`] ?? 0,
  };
  const settled = (x: Reach | undefined): Aim => {
    if (!x) return own;
    // As it lies there, contact included.
    const aim = aimAt(b, side, x);
    const c: Body = { p: { ...b.p }, R: { ...b.R }, pose: b.pose };
    pose(c, side, aim, surfacePoint(b, x));
    return { ...aim, wrist: c.p[`wrist${side}`] };
  };
  const A = settled(from);
  const B = settled(to);
  // Round the body rather than through it: outward from the spine at mid-way.
  const mid = scale(add(A.wrist, B.wrist), 0.5);
  const axis = normalize(sub(b.p.c7, b.p.root));
  const foot = madd(b.p.root, axis, dot(sub(mid, b.p.root), axis));
  const outward = unitAcross(sub(mid, foot), axis) ?? col(b.R.thorax, 2);
  const swing = Math.min(16, 0.24 * length(sub(B.wrist, A.wrist))) * Math.sin(Math.PI * u);
  const way = add(scale(A.way, 1 - u), scale(B.way, u));
  pose(b, side, {
    wrist: madd(add(scale(A.wrist, 1 - u), scale(B.wrist, u)), outward, swing),
    R: slerp(A.R, B.R, u),
    way: length(way) > 0.05 ? normalize(way) : B.way,
    grip: lerp(A.grip, B.grip, u),
    thumb: lerp(A.thumb, B.thumb, u),
  });
}
