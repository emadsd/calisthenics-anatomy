/**
 * The demo mannequin: a 180 cm skeleton driven by anatomical angles (forward kinematics), drawn
 * as spheres, capsules and ellipsoids. Pure TypeScript — runs in Hermes and Node.
 */
import { add, clamp, distance, dot, length, lerp, madd, normalize, scale, smoothstep, sub, type Vec3 } from '../anatomy3d/vec';
import { armBones, forgetSkin, legBones, moveSkin, skinOf } from './human/skin';
import { apply, chain, col, cross, fromCols, mul, rx, ry, rz, type M3 } from './math';
import type { BodyPart, Pose, Reach, Side, SurfacePoint } from './types';

// ─── Skeleton (cm) ─────────────────────────────────────────────────────────────────────
export const SK = {
  hipHalf: 9.2,
  thigh: 44,
  shank: 43.5,
  upperArm: 29.5,
  forearm: 26,
  lumbar: [0, 9, -2.5] as Vec3, // pelvis root → lumbar joint
  abdomen: [0, 16, 1] as Vec3, // lumbar → thoracic joint
  chestTop: [0, 29.5, -3.5] as Vec3, // thoracic joint → C7
  shoulder: [17.5, 23.5, -2] as Vec3, // thoracic joint → shoulder (x mirrored)
  neck: 12,
  neckTilt: 10,
  headCenter: [0, 7.5, 2] as Vec3, // head pivot → centre of the skull
};

// ─── Flat poses (interpolation works on plain numbers) ──────────────────────────────────
export type FlatPose = Record<string, number>;
export interface PoseExtras {
  reachR?: Reach;
  reachL?: Reach;
  at: Record<string, SurfacePoint>;
}

/** `grip`: the fingers of a hand that holds nothing are a little curled. */
const ARM_DEFAULTS = { pron: 75, el: 8, grip: 0.2 };

export function flatten(p: Pose): FlatPose {
  const out: FlatPose = {};
  const put = (prefix: string, o: object | undefined, defaults: Record<string, number> = {}) => {
    const merged = { ...defaults, ...(o ?? {}) } as Record<string, unknown>;
    for (const [k, v] of Object.entries(merged)) if (typeof v === 'number') out[prefix + k] = v;
  };
  for (const k of ['yaw', 'pitch', 'roll', 'twist', 'nod', 'jaw', 'breath', 'air', 'lift'] as const) {
    const v = p[k];
    if (typeof v === 'number') out[k] = v;
  }
  put('lumbar.', p.lumbar);
  put('thorax.', p.thorax);
  put('neck.', p.neck);
  put('armR.', p.armR, ARM_DEFAULTS);
  put('armL.', p.armL, ARM_DEFAULTS);
  put('legR.', p.legR);
  put('legL.', p.legL);
  return out;
}

export const extrasOf = (p: Pose): PoseExtras => ({ reachR: p.reachR, reachL: p.reachL, at: p.at ?? {} });

// ─── Forward kinematics ─────────────────────────────────────────────────────────────────
export type JointKey =
  | 'root' | 'lumbar' | 'thor' | 'c7' | 'pivot' | 'headC'
  | 'hipR' | 'kneeR' | 'ankleR' | 'hipL' | 'kneeL' | 'ankleL'
  | 'ghR' | 'elbowR' | 'wristR' | 'ghL' | 'elbowL' | 'wristL';
export type FrameKey =
  | 'pelvis' | 'lumbar' | 'thorax' | 'neck' | 'head' | 'jaw'
  | 'upperArmR' | 'forearmR' | 'handR' | 'thighR' | 'shankR' | 'footR'
  | 'upperArmL' | 'forearmL' | 'handL' | 'thighL' | 'shankL' | 'footL';

export interface Body {
  p: Record<JointKey, Vec3>;
  R: Record<FrameKey, M3>;
  pose: FlatPose;
}

const sideSign = (side: Side) => (side === 'R' ? -1 : 1);

/** Shoulder / hip: flexion, then abduction about the floating axis, then axial rotation. */
function limbRot(side: Side, flex: number, abd: number, rot: number): M3 {
  const k = -sideSign(side); // R: +1 · L: −1  (mirror y/z rotations for the left side)
  return chain(rx(-flex), rz(-k * abd), ry(-k * rot));
}
const spineRot = (flex: number, side: number, rot: number): M3 => chain(rx(flex), rz(side), ry(-rot));

export function fk(pose: FlatPose, extra: { pitch?: number; roll?: number; twist?: number } = {}): Body {
  const g = (k: string) => pose[k] ?? 0;
  const p = {} as Record<JointKey, Vec3>;
  const R = {} as Record<FrameKey, M3>;

  R.pelvis = chain(
    ry(g('yaw')),
    rx(g('pitch') + (extra.pitch ?? 0)),
    rz(g('roll') + (extra.roll ?? 0)),
    ry(-(g('twist') + (extra.twist ?? 0))),
  );
  p.root = [0, 0, 0];

  // Spine, neck, head
  R.lumbar = mul(R.pelvis, spineRot(g('lumbar.flex'), g('lumbar.side'), g('lumbar.rot')));
  p.lumbar = add(p.root, apply(R.pelvis, SK.lumbar));
  R.thorax = mul(R.lumbar, spineRot(g('thorax.flex'), g('thorax.side'), g('thorax.rot')));
  p.thor = add(p.lumbar, apply(R.lumbar, SK.abdomen));
  p.c7 = add(p.thor, apply(R.thorax, SK.chestTop));
  R.neck = chain(R.thorax, rx(SK.neckTilt), spineRot(g('neck.flex'), g('neck.side'), g('neck.rot')));
  p.pivot = add(p.c7, apply(R.neck, [0, SK.neck, 0]));
  R.head = chain(R.neck, rx(-SK.neckTilt + g('nod')));
  p.headC = add(p.pivot, apply(R.head, SK.headCenter));
  R.jaw = mul(R.head, rx(g('jaw')));

  // Arms
  for (const side of ['R', 'L'] as const) {
    const sx = sideSign(side);
    const k = -sx;
    const a = (n: string) => g(`arm${side}.${n}`);
    const gh = add(p.thor, apply(R.thorax, [sx * SK.shoulder[0], SK.shoulder[1] + a('elev'), SK.shoulder[2] + a('pro')]));
    const Rua = chain(R.thorax, ry(k * a('plane')), limbRot(side, a('flex'), a('abd'), a('rot')));
    const elbow = add(gh, apply(Rua, [0, -SK.upperArm, 0]));
    const Rfa = chain(Rua, rx(-a('el')), ry(k * a('pron')));
    const wrist = add(elbow, apply(Rfa, [0, -SK.forearm, 0]));
    const Rh = chain(Rfa, rx(a('ext')), rz(-k * a('dev')));
    p[`gh${side}`] = gh;
    p[`elbow${side}`] = elbow;
    p[`wrist${side}`] = wrist;
    R[`upperArm${side}`] = Rua;
    R[`forearm${side}`] = Rfa;
    R[`hand${side}`] = Rh;
  }

  // Legs
  for (const side of ['R', 'L'] as const) {
    const sx = sideSign(side);
    const k = -sx;
    const l = (n: string) => g(`leg${side}.${n}`);
    const hip = add(p.root, apply(R.pelvis, [sx * SK.hipHalf, 0, 0]));
    const Rth = mul(R.pelvis, limbRot(side, l('flex'), l('abd'), l('rot')));
    const knee = add(hip, apply(Rth, [0, -SK.thigh, 0]));
    const Rsh = mul(Rth, rx(l('kn')));
    const ankle = add(knee, apply(Rsh, [0, -SK.shank, 0]));
    const Rft = chain(Rsh, rx(-l('dorsi')), rz(k * l('inv')));
    p[`hip${side}`] = hip;
    p[`knee${side}`] = knee;
    p[`ankle${side}`] = ankle;
    R[`thigh${side}`] = Rth;
    R[`shank${side}`] = Rsh;
    R[`foot${side}`] = Rft;
  }
  return { p, R, pose };
}

export function translateBody(b: Body, d: Vec3): Body {
  const p = {} as Record<JointKey, Vec3>;
  for (const k of Object.keys(b.p) as JointKey[]) p[k] = add(b.p[k], d);
  const out: Body = { p, R: b.R, pose: b.pose };
  moveSkin(b, out, d);
  return out;
}

// ─── Two-bone IK (planted hands/feet, self-massage reaches) ─────────────────────────────
/** How far (cm) an almost straight limb may stretch to reach its target; the skin hides it. */
const STRETCH = 1;
/** Near full length the joint eases straight instead of snapping (cm). */
const EASE = 0.5;
/** How much shorter than the straight limb (`L`) the chain is made to span `to`. */
const slack = (L: number, to: number): number => (to < L - EASE ? L - to : EASE * Math.exp(-(to - (L - EASE)) / EASE));

/** Elbow/knee position for a chain root → mid → end of lengths a, b reaching `target`, bending
 *  toward `pole`. Returns the reached end point too (clamped when out of reach). `from`: where the end was. A
 *  straight limb moved by a hair stays straight — it would take a bend of centimetres to make up a millimetre. */
export function twoBone(root: Vec3, target: Vec3, a: number, b: number, pole: Vec3, from?: Vec3): { mid: Vec3; end: Vec3 } {
  const span = sub(target, root);
  const dir = normalize(span);
  const L = a + b;
  const to = clamp(length(span), Math.abs(a - b) + 0.05, L + STRETCH);
  let q = slack(L, to);
  if (from) {
    const q0 = Math.max(0, L - distance(from, root));
    const moved = smoothstep(0, 2, distance(from, target));
    q = lerp(q, q0, (1 - smoothstep(0, 3, q0)) * (1 - moved));
  }
  const d = L - q;
  const x = (a * a - b * b + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  let pv = sub(pole, root);
  pv = sub(pv, scale(dir, dot(pv, dir)));
  const pl = length(pv);
  if (pl < 1e-4) {
    const ref: Vec3 = Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    pv = normalize(cross(dir, ref));
  } else pv = scale(pv, 1 / pl);
  return { mid: madd(madd(root, dir, x), pv, h), end: madd(root, dir, to) };
}

/** `v` without its part along the unit vector `u`, at unit length (`fallback` when nothing is left). */
function across(v: Vec3, u: Vec3, fallback: Vec3): Vec3 {
  const q = sub(v, scale(u, dot(v, u)));
  const l = length(q);
  if (l > 1e-4) return scale(q, 1 / l);
  const f = sub(fallback, scale(u, dot(fallback, u)));
  return normalize(f);
}

/** Where the elbow points when the arm bends (the back of the upper arm), and the knee (the front of the thigh). */
export const elbowWay = (b: Body, side: Side): Vec3 => scale(col(b.R[`upperArm${side}`], 2), -1);
export const kneeWay = (b: Body, side: Side): Vec3 => col(b.R[`thigh${side}`], 2);

/** Re-pose an arm so its wrist sits at `wrist` (hand frame given), the elbow pointing `way`. The upper arm's
 *  frame follows the elbow's hinge and the forearm turns with the hand, so the skin twists as a real arm's does. */
export function setArm(b: Body, side: Side, wrist: Vec3, handR: M3, way: Vec3): void {
  const gh = b.p[`gh${side}`];
  const { mid, end } = twoBone(gh, wrist, SK.upperArm, SK.forearm, madd(gh, way, 30), b.p[`wrist${side}`]);
  setArmJoints(b, side, mid, end, handR, way);
}

/** The same with both joints given: `mid` the elbow, `end` the wrist. */
export function setArmJoints(b: Body, side: Side, mid: Vec3, end: Vec3, handR: M3, way: Vec3): void {
  const gh = b.p[`gh${side}`];
  b.p[`elbow${side}`] = mid;
  b.p[`wrist${side}`] = end;
  const yU = normalize(sub(gh, mid));
  // The forearm bends toward the front of the upper arm; on a straight arm `way` says where that is.
  const fore = normalize(sub(end, mid));
  const zU = across(madd(fore, across(way, yU, fore), -0.08), yU, col(b.R[`upperArm${side}`], 2));
  const x = cross(yU, zU);
  b.R[`upperArm${side}`] = fromCols(x, yU, zU);
  // The forearm about its own axis: as far as its hinge frame and the hand allow (pronation −15 … 185°).
  const yF = normalize(sub(mid, end));
  const x0 = across(x, yF, col(b.R[`forearm${side}`], 0));
  const z0 = cross(x0, yF);
  const xh = across(col(handR, 0), yF, x0);
  const k = side === 'R' ? 1 : -1;
  let pron = (k * Math.atan2(-dot(xh, z0), dot(xh, x0)) * 180) / Math.PI;
  if (pron < -85) pron += 360;
  pron = clamp(pron, -15, 185);
  b.R[`forearm${side}`] = mul(fromCols(x0, yF, z0), ry(k * pron));
  b.R[`hand${side}`] = handR;
  forgetSkin(b, armBones(side));
}

/** Re-pose a leg so its ankle sits at `ankle` (foot frame given), the knee pointing `way`. */
export function setLeg(b: Body, side: Side, ankle: Vec3, footR: M3, way: Vec3): void {
  const hip = b.p[`hip${side}`];
  const { mid, end } = twoBone(hip, ankle, SK.thigh, SK.shank, madd(hip, way, 40), b.p[`ankle${side}`]);
  b.p[`knee${side}`] = mid;
  b.p[`ankle${side}`] = end;
  const yT = normalize(sub(hip, mid));
  // The shank bends toward the back of the thigh.
  const shin = normalize(sub(end, mid));
  const zT = across(madd(scale(shin, -1), across(way, yT, shin), 0.08), yT, col(b.R[`thigh${side}`], 2));
  const x = cross(yT, zT);
  b.R[`thigh${side}`] = fromCols(x, yT, zT);
  const yS = normalize(sub(mid, end));
  const xS = across(x, yS, col(b.R[`shank${side}`], 0));
  b.R[`shank${side}`] = fromCols(xS, yS, cross(xS, yS));
  b.R[`foot${side}`] = footR;
  forgetSkin(b, legBones(side));
}

// ─── Primitives ─────────────────────────────────────────────────────────────────────────
export type Prim =
  | { k: 'cap'; part: BodyPart; a: Vec3; ra: number; b: Vec3; rb: number; bias?: number; fill?: string }
  | { k: 'sph'; part: BodyPart; c: Vec3; r: number; bias?: number; fill?: string }
  | { k: 'ell'; part: BodyPart; c: Vec3; ax: readonly [Vec3, Vec3, Vec3]; bias?: number; fill?: string };

const HAIR = '#2E3440';
const EYE = '#121822';

const ell = (part: BodyPart, R: M3, origin: Vec3, center: Vec3, semi: Vec3, bias?: number): Prim => ({
  k: 'ell',
  part,
  c: add(origin, apply(R, center)),
  ax: [scale(col(R, 0), semi[0]), scale(col(R, 1), semi[1]), scale(col(R, 2), semi[2])],
  ...(bias ? { bias } : {}),
});
const cap = (part: BodyPart, a: Vec3, ra: number, b: Vec3, rb: number, bias?: number): Prim => ({
  k: 'cap', part, a, ra, b, rb, ...(bias ? { bias } : {}),
});
const sph = (part: BodyPart, c: Vec3, r: number, bias?: number): Prim => ({ k: 'sph', part, c, r, ...(bias ? { bias } : {}) });

/** Hand primitives: a mitten for small views, jointed fingers for close-ups. */
function handPrims(b: Body, side: Side, detail: boolean): Prim[] {
  const R = b.R[`hand${side}`];
  const w = b.p[`wrist${side}`];
  const part: BodyPart = `hand${side}`;
  const sx = sideSign(side); // thumb is lateral: R → −x, L → +x
  const grip = clamp(b.pose[`arm${side}.grip`] ?? 0, -0.6, 1);
  const curl = Math.max(0, grip);
  const spread = clamp(b.pose[`arm${side}.spread`] ?? 0, 0, 1);
  const out: Prim[] = [ell(part, R, w, [0, -5, 0.3], [4.2, 5.2, 1.7])];
  const at = (v: Vec3) => add(w, apply(R, v));
  // Thumb from the base of the palm, pointing down, out and forward; folds across the palm with grip.
  const tBase: Vec3 = [sx * 3.1, -2.6, 1.1];
  const lift = clamp(b.pose[`arm${side}.thumb`] ?? 0, 0, 1);
  const tDir = normalize([sx * (0.62 - 0.5 * curl + 0.5 * lift), -0.62 + 0.25 * lift, 0.45 + 0.4 * curl - 0.45 * lift]);
  const tMid: Vec3 = add(tBase, scale(tDir, 4.4));
  const tTip: Vec3 = add(tMid, scale(normalize([sx * (0.35 - 0.7 * curl + 0.5 * lift), -0.75 + 0.2 * lift, 0.55 + 0.3 * curl - 0.5 * lift]), 3.4));
  out.push(cap(part, at(tBase), 1.35, at(tMid), 1.15), cap(part, at(tMid), 1.15, at(tTip), 0.95));
  if (!detail) {
    // Four fingers as one flat block that curls toward the palm.
    const Rc = mul(R, rx(-80 * grip));
    const k = [0, -9.8, 0.2] as Vec3;
    out.push(ell(part, Rc, at(k), [0, -4.2, 0], [3.9, 4.6, 1.2]));
    return out;
  }
  const fingers = [
    { x: 2.9, len: 9 },
    { x: 1.0, len: 10 },
    { x: -0.9, len: 9.5 },
    { x: -2.6, len: 7.5 },
  ];
  fingers.forEach((f, i) => {
    const fan = (i - 1.5) * 7 * spread;
    const Rf = chain(R, rz(sx * -fan), rx(-70 * grip));
    const base = at([sx * f.x, -9.6, 0.2]);
    const mid = add(base, apply(Rf, [0, -f.len * 0.55, 0]));
    const Rd = mul(Rf, rx(-85 * curl));
    const tip = add(mid, apply(Rd, [0, -f.len * 0.45, 0]));
    out.push(cap(part, base, 0.95, mid, 0.9), cap(part, mid, 0.9, tip, 0.75));
  });
  return out;
}

export function bodyPrims(b: Body, opts: { detailHands?: boolean } = {}): Prim[] {
  const { p, R, pose } = b;
  const breath = clamp(pose.breath ?? 0, 0, 1);
  const out: Prim[] = [];

  // Trunk
  out.push(ell('pelvis', R.pelvis, p.root, [0, 3, -0.5], [16.5, 11, 11]));
  out.push(ell('glutes', R.pelvis, p.root, [-7.2, -1.5, -6.2], [7.6, 9, 6.6]));
  out.push(ell('glutes', R.pelvis, p.root, [7.2, -1.5, -6.2], [7.6, 9, 6.6]));
  out.push(ell('abdomen', R.lumbar, p.lumbar, [0, 8, 1.5 + 0.6 * breath], [14, 10.5, 10 + 0.9 * breath]));
  out.push(ell('chest', R.thorax, p.thor, [0, 14, 0.5 + 0.3 * breath], [15.5 + 0.5 * breath, 16.5, 11 + 0.7 * breath]));
  for (const side of ['R', 'L'] as const) {
    const gh = p[`gh${side}`];
    const acromion = add(gh, apply(R.thorax, [0, 4.5, -1]));
    out.push(cap('chest', add(p.c7, apply(R.thorax, [0, -2, 1.5])), 5.2, acromion, 3.6));
    out.push(sph(`upperArm${side}`, add(gh, apply(R.thorax, [sideSign(side) * 1.2, 0.8, 0])), 5.9));
  }
  out.push(cap('neck', add(p.c7, apply(R.neck, [0, -2, 1.5])), 5.6, p.pivot, 5));
  // Head: skull, hair, ears, eyes and nose — enough to read at a glance which way the head turns,
  // tilts and nods (the neck tests depend on it). Hair sits behind and above the skull, so the
  // painter's order shows it as a hairline from the front and as the back of the head from behind.
  out.push(ell('head', R.head, p.headC, [0, 1.5, 0], [7.6, 10, 9.8]));
  out.push({ ...ell('head', R.head, p.headC, [0, 3.6, -2.4], [8.1, 9.7, 9.5]), fill: HAIR });
  for (const sx of [-1, 1]) {
    out.push(ell('head', R.head, p.headC, [sx * 7.5, 0.4, -0.6], [1.1, 2.7, 1.9]));
    out.push({ ...sph('head', add(p.headC, apply(R.head, [sx * 2.7, 2.6, 8.55])), 0.85), fill: EYE });
  }
  const tmj = add(p.headC, apply(R.head, [0, -1.5, -1]));
  // Lower jaw and chin, tucked under the face (not a muzzle).
  out.push(cap('jaw', add(tmj, apply(R.jaw, [0, -3.6, 3.8])), 4.4, add(tmj, apply(R.jaw, [0, -8.4, 6.6])), 3));
  out.push(sph('head', add(p.headC, apply(R.head, [0, -1, 9.6])), 1.5));
  // Open mouth: a dark gap between the upper jaw and the opened lower jaw.
  const open = clamp((pose.jaw ?? 0) / 30, 0, 1);
  if (open > 0.08) {
    const Rm = mul(R.head, rx((pose.jaw ?? 0) * 0.5));
    out.push({ ...ell('jaw', Rm, tmj, [0, -5.3, 8], [2.4, 0.3 + 1.9 * open, 0.9], 1.2), fill: '#1A0F14' });
  }

  // Arms
  for (const side of ['R', 'L'] as const) {
    const gh = p[`gh${side}`];
    const el = p[`elbow${side}`];
    const wr = p[`wrist${side}`];
    out.push(cap(`upperArm${side}`, gh, 5, el, 3.9));
    out.push(cap(`forearm${side}`, el, 4, wr, 2.6));
    out.push(ell(`forearm${side}`, R[`forearm${side}`], el, [0, -7, 0], [3.9, 8, 3.5]));
    out.push(...handPrims(b, side, !!opts.detailHands));
  }

  // Legs
  for (const side of ['R', 'L'] as const) {
    const hip = p[`hip${side}`];
    const kn = p[`knee${side}`];
    const an = p[`ankle${side}`];
    const Rf = R[`foot${side}`];
    out.push(cap(`thigh${side}`, hip, 8, kn, 5.6));
    out.push(sph(`knee${side}`, kn, 5.4));
    out.push(cap(`shank${side}`, kn, 5, an, 3));
    out.push(ell(`shank${side}`, R[`shank${side}`], kn, [0, -13, -2.4], [4.8, 10.5, 4.6]));
    const arch = clamp(pose[`leg${side}.arch`] ?? 0, 0, 1);
    const at = (v: Vec3) => add(an, apply(Rf, v));
    const heel = at([0, -4.4, -4.2]);
    const mid = at([0, -4 + 1.4 * arch, 5.5 - 0.6 * arch]);
    const ball: Vec3 = at([0, -5.3, 14.5 - 0.8 * arch]);
    out.push(sph(`foot${side}`, an, 3));
    out.push(cap(`foot${side}`, heel, 2.8, mid, 3));
    out.push(cap(`foot${side}`, mid, 3, ball, 2.1));
    out.push(ell(`foot${side}`, Rf, an, [0, -4.9 + 0.7 * arch, 10.5 - 0.6 * arch], [4.4, 2.2, 5.5]));
    const Rt = mul(Rf, rx(-(pose[`leg${side}.toe`] ?? 0)));
    out.push(cap(`toes${side}`, ball, 1.9, add(ball, apply(Rt, [0, -0.5, 5])), 1.3));
  }
  return out;
}

/** Lowest point of a primitive (y). */
export function primMinY(pr: Prim): number {
  if (pr.k === 'sph') return pr.c[1] - pr.r;
  if (pr.k === 'cap') return Math.min(pr.a[1] - pr.ra, pr.b[1] - pr.rb);
  return pr.c[1] - Math.hypot(pr.ax[0][1], pr.ax[1][1], pr.ax[2][1]);
}
export const primCenter = (pr: Prim): Vec3 => (pr.k === 'cap' ? scale(add(pr.a, pr.b), 0.5) : pr.c);

// ─── Surface points ─────────────────────────────────────────────────────────────────────
interface Shape {
  kind: 'cap' | 'ell';
  R: M3;
  a: Vec3;
  b: Vec3;
  ra: number;
  rb: number;
  center: Vec3;
  semi: Vec3;
  /** Which local x direction is "deg 90" (right / lateral): −1 or +1. */
  lat: number;
}

function partShape(b: Body, part: BodyPart): Shape {
  const { p, R } = b;
  const capShape = (Rm: M3, a: Vec3, bb: Vec3, ra: number, rb: number, lat: number): Shape => ({
    kind: 'cap', R: Rm, a, b: bb, ra, rb, center: a, semi: [0, 0, 0], lat,
  });
  const ellShape = (Rm: M3, origin: Vec3, c: Vec3, semi: Vec3): Shape => ({
    kind: 'ell', R: Rm, a: origin, b: origin, ra: 0, rb: 0, center: add(origin, apply(Rm, c)), semi, lat: -1,
  });
  const side: Side = part.endsWith('L') ? 'L' : 'R';
  const lat = sideSign(side);
  switch (part) {
    case 'pelvis':
      return ellShape(R.pelvis, p.root, [0, 3, -0.5], [16.5, 11, 11]);
    case 'glutes':
      return ellShape(R.pelvis, p.root, [-7.2, -1.5, -6.2], [7.6, 9, 6.6]);
    case 'abdomen':
      return ellShape(R.lumbar, p.lumbar, [0, 8, 1.5], [14, 10.5, 10]);
    case 'chest':
      return ellShape(R.thorax, p.thor, [0, 14, 0.5], [15.5, 16.5, 11]);
    case 'head':
    case 'jaw':
      return ellShape(R.head, p.headC, [0, 0.5, 0.5], [7.6, 11.5, 9.8]);
    case 'neck':
      return capShape(R.neck, p.pivot, p.c7, 5, 5.6, -1);
    case 'upperArmR':
    case 'upperArmL':
      return capShape(R[`upperArm${side}`], p[`gh${side}`], p[`elbow${side}`], 5, 3.9, lat);
    case 'forearmR':
    case 'forearmL':
      return capShape(R[`forearm${side}`], p[`elbow${side}`], p[`wrist${side}`], 4, 2.6, lat);
    case 'handR':
    case 'handL':
      return capShape(R[`hand${side}`], p[`wrist${side}`], add(p[`wrist${side}`], apply(R[`hand${side}`], [0, -17, 0])), 2.2, 1.2, lat);
    case 'thighR':
    case 'thighL':
      return capShape(R[`thigh${side}`], p[`hip${side}`], p[`knee${side}`], 8, 5.6, lat);
    case 'kneeR':
    case 'kneeL':
    case 'shankR':
    case 'shankL':
      return capShape(R[`shank${side}`], p[`knee${side}`], p[`ankle${side}`], 5, 3, lat);
    case 'footR':
    case 'footL':
    case 'toesR':
    case 'toesL': {
      // Foot: axis heel → toes, "front" (deg 0) = top of the foot.
      const Rf = R[`foot${side}`];
      const fr = fromCols(col(Rf, 0), col(Rf, 2), scale(col(Rf, 1), -1)); // local y = toes dir, z = −up
      const heel = add(p[`ankle${side}`], apply(Rf, [0, -4.4, -4.2]));
      const toes = add(p[`ankle${side}`], apply(Rf, [0, -5.3, 19.5]));
      return capShape(mul(fr, rx(180)), heel, toes, 3, 1.6, lat);
    }
  }
}

/** World position (on the human's skin) and outward normal of a surface point. */
export function surfacePoint(b: Body, sp: SurfacePoint): { pos: Vec3; n: Vec3 } {
  const { pos, n } = rigSurfacePoint(b, sp);
  const skin = skinOf(b).spot(sp.part, sp.s, sp.deg);
  return { pos: skin ? madd(skin, n, sp.out ?? 0) : pos, n };
}

/** The same point on the mannequin's own shape; `depth` = how far inside it the part's axis lies. */
export function rigSurfacePoint(b: Body, sp: SurfacePoint): { pos: Vec3; n: Vec3; depth: number } {
  const sh = partShape(b, sp.part);
  const s = clamp(sp.s, 0, 1);
  const rad = (sp.deg * Math.PI) / 180;
  const out = sp.out ?? 0;
  if (sh.kind === 'ell') {
    const [ax, ay, az] = sh.semi;
    const y = ay * (1 - 2 * clamp(s, 0.04, 0.96));
    const k = Math.sqrt(Math.max(0, 1 - (y / ay) ** 2));
    const local: Vec3 = [sh.lat * Math.sin(rad) * ax * k, y, Math.cos(rad) * az * k];
    const nLocal = normalize([local[0] / (ax * ax), local[1] / (ay * ay), local[2] / (az * az)]);
    const n = apply(sh.R, nLocal);
    return { pos: madd(add(sh.center, apply(sh.R, local)), n, out), n, depth: Math.min(ax, ay, az) * 0.75 };
  }
  const axis = normalize(sub(sh.b, sh.a));
  const front = normalize(sub(col(sh.R, 2), scale(axis, dot(col(sh.R, 2), axis))));
  const lateral = normalize(scale(cross(axis, front), -sh.lat)); // right-handed: axis × front = local +x for a down-pointing axis
  const n = normalize(add(scale(front, Math.cos(rad)), scale(lateral, Math.sin(rad))));
  const r = sh.ra + (sh.rb - sh.ra) * s;
  const onAxis = madd(sh.a, sub(sh.b, sh.a), s);
  return { pos: madd(onAxis, n, r + out), n, depth: r };
}

/** Tangent along the part's axis at a surface point (for drawing focus patches). */
export function partAxis(b: Body, part: BodyPart): Vec3 {
  const sh = partShape(b, part);
  return sh.kind === 'ell' ? normalize(apply(sh.R, [0, -1, 0])) : normalize(sub(sh.b, sh.a));
}

export const jointDistance = (b: Body, a: JointKey, c: JointKey): number => distance(b.p[a], b.p[c]);
export { fromCols };
