/**
 * Hands, feet and forearms on the floor, a wall or a box. The key poses only bring them close; here a palm
 * or a sole is laid flat, the toes bend when only the ball of the foot is down, a kneeling foot rests on its
 * instep, and the limb is moved so the skin touches the surface exactly — never through it, never above it.
 */
import { add, clamp, lerp, madd, normalize, scale, smoothstep, sub, type Vec3 } from '../anatomy3d/vec';
import { armBones, forgetSkin, legBones, skinOf, softness } from './human/skin';
import { apply, axisAngle, col, cross, dot, length, mul, rotationBetween, rx, slerp, type M3 } from './math';
import { SK, elbowWay, kneeWay, setArm, setArmJoints, setLeg, type Body } from './rig';
import type { Side } from './types';

/** The ends of the limbs that can rest on something. */
export type End = 'handR' | 'handL' | 'footR' | 'footL' | 'forearmR' | 'forearmL' | 'shankR' | 'shankL';
/** Forearms and shins first: their hand or foot follows them. */
export const ENDS: readonly End[] = ['forearmR', 'forearmL', 'shankR', 'shankL', 'handR', 'handL', 'footR', 'footL'];

/** A plane things rest on: a point of it and its normal, toward the body. A box's top ends at its edges. */
export interface Surface {
  p: Vec3;
  n: Vec3;
  top?: { c: Vec3; R: M3; half: Vec3 };
}
/** flat: the palm or sole down · back: the back of the hand · toes: the ball of the foot, heel up · touch: as posed. */
export type ContactKind = 'flat' | 'back' | 'toes' | 'touch';
export interface Contact {
  /** Index into the clip's surfaces. */
  on: number;
  kind: ContactKind;
  /** How squarely the palm or sole faces the surface (1 = flat on it, −1 = turned away). */
  facing: number;
  /** How much a foot's toes point into the surface (−1 = away from it, up on the heel). */
  toward?: number;
}
export type Contacts = Partial<Record<End, Contact>>;
/** A contact at one moment: how firmly it holds, and how much of each kind it is (0 … 1). */
export interface Touch {
  s: Surface;
  hold: number;
  flat: number;
  back: number;
  toes: number;
}
export type Touches = Partial<Record<End, Touch>>;

export const sideOf = (end: string): Side => (end.endsWith('R') ? 'R' : 'L');
const isFoot = (end: End): boolean => end.startsWith('foot');
/** Lies along the surface with its whole length. */
const isLong = (end: End): boolean => end.startsWith('forearm') || end.startsWith('shank');
const jointOf = (end: End) => (isFoot(end) || end.startsWith('shank') ? (`ankle${sideOf(end)}` as const) : (`wrist${sideOf(end)}` as const));
const DEG = 180 / Math.PI;

/** Distance of an end's skin from a surface (negative: through it). */
export function endDistance(b: Body, end: End, s: Surface): number {
  const skin = skinOf(b);
  if (isFoot(end)) return Math.min(skin.distance(end, s.p, s.n), skin.distance(`toes${sideOf(end)}`, s.p, s.n));
  return skin.distance(end.startsWith('shank') ? `knee${sideOf(end)}` : end, s.p, s.n);
}

/** The elbow of a forearm, the knee of a shin. */
const rootOf = (b: Body, end: End): Vec3 => end.startsWith('shank') ? b.p[`knee${sideOf(end)}`] : b.p[`elbow${sideOf(end)}`];

/** The sole's direction (down when standing), or the palm's. */
const face = (b: Body, end: End): Vec3 => (isFoot(end) ? scale(col(b.R[end as 'footR'], 1), -1) : col(b.R[end as 'handR'], 2));

/** Is the point over the box's top (or the surface endless)? */
function over(s: Surface, q: Vec3, margin: number): boolean {
  if (!s.top) return true;
  const d = sub(q, s.top.c);
  return Math.abs(dot(d, col(s.top.R, 0))) < s.top.half[0] + margin && Math.abs(dot(d, col(s.top.R, 2))) < s.top.half[2] + margin;
}

/** Thigh upright, knee bent, shin level: meant to be on that knee. */
function kneeling(b: Body, side: Side): boolean {
  const hip = b.p[`hip${side}`];
  const knee = b.p[`knee${side}`];
  const shin = normalize(sub(b.p[`ankle${side}`], knee));
  const thigh = normalize(sub(knee, hip));
  return thigh[1] < -0.45 && Math.abs(shin[1]) < 0.45 && dot(thigh, shin) < 0.55;
}

/** What an end rests on in a key pose, if anything. `named`: the demo says it does, so it may be farther off. `onToes`: it
 *  says that leg stands on its foot, so a knee held just off the floor (a bear crawl) isn't kneeling. */
export function classify(b: Body, end: End, surfaces: readonly Surface[], named: boolean, onToes = false): Contact | undefined {
  let on = -1;
  const side = sideOf(end);
  let best = named || (end.startsWith('shank') && !onToes && kneeling(b, side)) ? 9 : isLong(end) ? 2.5 : 3.5;
  const joint = b.p[jointOf(end)];
  const centre = isFoot(end) ? add(joint, apply(b.R[end as 'footR'], [0, -4, 7])) : end.startsWith('hand') ? add(joint, apply(b.R[end as 'handR'], [0, -8, 0])) : scale(add(joint, rootOf(b, end)), 0.5);
  surfaces.forEach((s, i) => {
    if (!over(s, centre, 5) || (end.startsWith('shank') && s.n[1] < 0.9)) return;
    const d = endDistance(b, end, s);
    // Well below the top of a box means beside it, not on it.
    if (d < (named || !s.top ? -14 : -6)) return;
    if (Math.abs(d) < best - 0.3) {
      best = Math.abs(d);
      on = i;
    }
  });
  const s = surfaces[on];
  if (!s) return undefined;
  if (isLong(end)) {
    const slope = Math.abs(dot(normalize(sub(joint, rootOf(b, end))), s.n));
    return slope < (named ? 0.5 : end.startsWith('shank') ? 0.45 : 0.3) ? { on, kind: 'flat', facing: 1 } : undefined;
  }
  const facing = -dot(face(b, end), s.n);
  if (isFoot(end)) {
    const toward = -dot(col(b.R[end as 'footR'], 2), s.n);
    if (facing > 0.9) return { on, kind: 'flat', facing, toward };
    return { on, kind: facing > -0.35 && toward > 0.25 ? 'toes' : 'touch', facing, toward };
  }
  if ((b.pose[`arm${side}.grip`] ?? 0) > 0.6) return { on, kind: 'touch', facing: 0 };
  return { on, kind: facing > 0.68 ? 'flat' : facing < -0.75 ? 'back' : 'touch', facing };
}

/** The contacts part-way (`u`, eased) from one key to the next: a limb lifts off in the first half and lands in the second. */
export function mixContacts(from: Contacts, to: Contacts, u: number, surfaces: readonly Surface[]): Touches {
  const out: Touches = {};
  const is = (c: Contact, k: ContactKind) => (c.kind === k ? 1 : 0);
  for (const end of ENDS) {
    const a = from[end];
    const b = to[end];
    if (a && b && a.on === b.on) {
      const s = surfaces[a.on];
      if (s) out[end] = { s, hold: 1, flat: lerp(is(a, 'flat'), is(b, 'flat'), u), back: lerp(is(a, 'back'), is(b, 'back'), u), toes: lerp(is(a, 'toes'), is(b, 'toes'), u) };
      continue;
    }
    const c = u < 0.5 ? a : b;
    const s = c && surfaces[c.on];
    if (!c || !s) continue;
    const hold = u < 0.5 ? 1 - smoothstep(0, 0.5, u) : smoothstep(0.5, 1, u);
    out[end] = { s, hold, flat: is(c, 'flat') * hold, back: is(c, 'back') * hold, toes: is(c, 'toes') * hold };
  }
  return out;
}

const setPose = (b: Body, k: string, v: number): void => {
  b.pose = { ...b.pose, [k]: v };
};

/** Lays palms, soles and forearms along the surfaces they rest on (turns them; `plant` then moves them there). */
export function settle(b: Body, touches: Touches): void {
  let changed = 0;
  for (const end of ENDS) {
    const t = touches[end];
    if (!t) continue;
    const side = sideOf(end);
    const down = scale(t.s.n, -1);
    if (end.startsWith('shank')) {
      settleShin(b, side, t, touches[`foot${side}`]);
      changed |= legBones(side);
      continue;
    }
    if (end.startsWith('forearm')) {
      // Along the surface, turning about the elbow; the hand goes with it.
      const elbow = b.p[`elbow${side}`];
      const a = normalize(sub(b.p[`wrist${side}`], elbow));
      const flat = normalize(sub(a, scale(t.s.n, dot(a, t.s.n))));
      const D = slerp([1, 0, 0, 0, 1, 0, 0, 0, 1], rotationBetween(a, flat), t.hold);
      b.p[`wrist${side}`] = madd(elbow, apply(D, a), SK.forearm);
      b.R[`forearm${side}`] = mul(D, b.R[`forearm${side}`]);
      b.R[`hand${side}`] = mul(D, b.R[`hand${side}`]);
      changed |= armBones(side);
      continue;
    }
    const w = t.flat + t.back;
    if (w > 0) {
      const key = end as 'handR' | 'footR';
      const f = face(b, end);
      const D = rotationBetween(t.back > t.flat ? scale(f, -1) : f, down);
      b.R[key] = mul(slerp([1, 0, 0, 0, 1, 0, 0, 0, 1], D, Math.min(1, w)), b.R[key]);
      if (!isFoot(end)) setPose(b, `arm${side}.grip`, lerp(b.pose[`arm${side}.grip`] ?? 0, t.back > t.flat ? 0.12 : 0, Math.min(1, w)));
      changed |= isFoot(end) ? legBones(side) : armBones(side);
    }
    if (isFoot(end) && t.toes > 0) {
      bendToes(b, side, t);
      changed |= legBones(side);
    }
  }
  if (changed) forgetSkin(b, changed);
}

/** The turn (degrees, within ±`max`) of points about `axis` through `at` that brings the lowest of them to `height` over it. */
function turnTo(b: Body, parts: readonly string[], at: Vec3, axis: Vec3, n: Vec3, height: number, max: number): number {
  const skin = skinOf(b);
  const off = (deg: number): number => {
    // The surface's normal turned the other way, rather than every point.
    const m = apply(axisAngle(axis, -deg / DEG), n);
    let min = Infinity;
    for (const part of parts) {
      const pts = skin.points(part);
      const soft = softness(part);
      for (let k = 0; k < pts.length; k += 3) {
        const d = m[0] * ((pts[k] as number) - at[0]) + m[1] * ((pts[k + 1] as number) - at[1]) + m[2] * ((pts[k + 2] as number) - at[2]) + soft;
        if (d < min) min = d;
      }
    }
    return min - height;
  };
  const start = off(0);
  if (Math.abs(start) < 0.05) return 0;
  let nearest = { deg: 0, v: Math.abs(start) };
  for (let d = 3; d <= max; d += 3)
    for (const sg of [1, -1]) {
      const v = off(sg * d);
      if (Math.abs(v) < nearest.v) nearest = { deg: sg * d, v: Math.abs(v) };
      if (Math.sign(v) === Math.sign(start)) continue;
      let lo = sg * (d - 3);
      let hi = sg * d;
      for (let i = 0; i < 7; i++) {
        const m = (lo + hi) / 2;
        if (Math.sign(off(m)) === Math.sign(start)) lo = m;
        else hi = m;
      }
      return (lo + hi) / 2;
    }
  return nearest.deg;
}

/** The same for a foot: with its toes, or without them when they are tucked under (`tucked` 0 … 1). */
function turnFoot(b: Body, side: Side, tucked: number, at: Vec3, axis: Vec3, n: Vec3, height: number, max: number): number {
  const whole = tucked < 1 ? turnTo(b, [`foot${side}`, `toes${side}`], at, axis, n, height, max) : 0;
  const ball = tucked > 0 ? turnTo(b, [`foot${side}`], at, axis, n, height, max) : 0;
  return lerp(whole, ball, tucked);
}

/** Kneeling: the foot points back on its instep (unless the toes are tucked), and the shin turns about the knee
 *  until the foot rests as low as the knee. */
function settleShin(b: Body, side: Side, t: Touch, foot: Touch | undefined): void {
  const knee = b.p[`knee${side}`];
  const { n } = t.s;
  const tucked = foot?.toes ?? 0;
  const sole = -dot(col(b.R[`foot${side}`], 1), scale(n, -1)); // 1 = facing up
  const lies = smoothstep(0.05, 0.45, sole) * (1 - tucked);
  if (lies > 0) {
    const R = b.R[`shank${side}`];
    const back = mul(R, rx(58));
    const point = Math.asin(clamp(dot(col(b.R[`foot${side}`], 2), col(R, 1)), -1, 1)) * DEG;
    // Only ever points it more.
    if (point > -58) b.R[`foot${side}`] = slerp(b.R[`foot${side}`], back, t.hold * lies);
    forgetSkin(b, legBones(side));
  }
  const dir = normalize(sub(b.p[`ankle${side}`], knee));
  const axis = normalize(cross(n, dir));
  const skin = skinOf(b);
  const kneeLow = skin.distance(`knee${side}`, knee, n);
  const deg = turnFoot(b, side, tucked, knee, axis, n, kneeLow, 33) * t.hold;
  const D = axisAngle(axis, deg / DEG);
  b.p[`ankle${side}`] = add(knee, apply(D, sub(b.p[`ankle${side}`], knee)));
  b.R[`shank${side}`] = mul(D, b.R[`shank${side}`]);
  b.R[`foot${side}`] = mul(D, b.R[`foot${side}`]);
}

/** On the ball of the foot: the toes bend until they lie on the surface. */
function bendToes(b: Body, side: Side, t: Touch): void {
  const pitch = Math.asin(clamp(-dot(col(b.R[`foot${side}`], 2), t.s.n), -1, 1)) * DEG;
  setPose(b, `leg${side}.toe`, lerp(b.pose[`leg${side}.toe`] ?? 0, clamp(pitch, 0, 74), t.toes));
}

/** A foot whose knee is down turns at the ankle until it rests on the surface (its instep, or the tucked toes). */
function hingeFoot(b: Body, side: Side, t: Touch, share: number): void {
  const key = `foot${side}` as const;
  const ankle = b.p[`ankle${side}`];
  const axis = col(b.R[key], 0);
  const deg = turnFoot(b, side, t.toes, ankle, axis, t.s.n, -dot(sub(ankle, t.s.p), t.s.n), 42) * share;
  if (!deg) return;
  b.R[key] = mul(axisAngle(axis, deg / DEG), b.R[key]);
  if (t.toes > 0) bendToes(b, side, t);
  forgetSkin(b, legBones(side));
}

/** The point at distance `len` from `root`, `dist` off the surface, nearest to `q`. */
function onSurface(root: Vec3, len: number, q: Vec3, s: Surface, dist: number): Vec3 {
  const h = dot(sub(root, s.p), s.n) - dist;
  const r2 = len * len - h * h;
  if (r2 <= 0) return madd(root, s.n, -Math.sign(h) * len);
  const foot = madd(root, s.n, -h);
  const v = sub(q, foot);
  const along = sub(v, scale(s.n, dot(v, s.n)));
  return madd(foot, length(along) < 1e-4 ? [1, 0, 0] : normalize(along), Math.sqrt(r2));
}

/** Where a planted end belongs along its surface: the spot `local` (in the end's own frame) stays at `at`. */
export interface Spot {
  local: Vec3;
  at: Vec3;
}

/** A straight arm or leg lying along the surface swings up or down whole: brought `to` there directly, its knee or
 *  elbow would pop up centimetres to make up for a few millimetres. */
function keepStraight(b: Body, end: End, to: Vec3, s: Surface): Vec3 {
  const side = sideOf(end);
  const root = isFoot(end) ? b.p[`hip${side}`] : b.p[`gh${side}`];
  const full = isFoot(end) ? SK.thigh + SK.shank : SK.upperArm + SK.forearm;
  const size = length(sub(b.p[jointOf(end)], root));
  const q = sub(to, root);
  const h = dot(q, s.n);
  const lying = (1 - smoothstep(0.5, 2, full - size)) * (1 - smoothstep(0.45, 0.65, Math.abs(h) / size));
  if (lying <= 0) return to;
  const along = sub(q, scale(s.n, h));
  const straight = madd(madd(root, s.n, h), normalize(along), Math.sqrt(size * size - h * h));
  return add(scale(to, 1 - lying), scale(straight, lying));
}

/** Moves the limb so the end's skin rests on its surface (and, with `spot`, stays where it was put). */
export function plant(b: Body, end: End, t: Touch, spot?: Spot): void {
  const side = sideOf(end);
  const { n } = t.s;
  // A shin lies where the body kneels.
  if (end.startsWith('shank')) return;
  if (end.startsWith('forearm')) {
    // Elbow and wrist each at their own height; measured on the skin and corrected once.
    let rE = 4.2;
    let rW = 3.2;
    const gh = b.p[`gh${side}`];
    const elbow0 = b.p[`elbow${side}`];
    const wrist0 = b.p[`wrist${side}`];
    const way = elbowWay(b, side);
    for (let i = 0; i < 2; i++) {
      let elbow = onSurface(gh, SK.upperArm, elbow0, t.s, rE);
      let wrist = onSurface(elbow, SK.forearm, add(elbow, sub(wrist0, elbow0)), t.s, rW);
      if (t.hold < 1) {
        // Coming down or lifting off: part of the way there.
        const lower = normalize(add(scale(normalize(sub(wrist0, elbow0)), 1 - t.hold), scale(normalize(sub(wrist, elbow)), t.hold)));
        elbow = madd(gh, normalize(sub(add(scale(elbow0, 1 - t.hold), scale(elbow, t.hold)), gh)), SK.upperArm);
        wrist = madd(elbow, lower, SK.forearm);
      }
      setArmJoints(b, side, elbow, wrist, b.R[`hand${side}`], way);
      if (i === 0) {
        rE = clamp(rE - skinOf(b).distance(`forearm${side}`, t.s.p, n), 2, 7);
        rW = clamp(rW - skinOf(b).distance(`hand${side}`, t.s.p, n), 1, 9);
      }
    }
    return;
  }
  if (isFoot(end) && t.flat < 1) {
    // Only a kneeling foot: its knee is down, it isn't lying on its side, and its toes point along the floor or into it.
    const F = b.R[end as 'footR'];
    const point = smoothstep(-0.5, -0.1, -dot(col(F, 2), n)) * (1 - smoothstep(0.4, 0.8, Math.abs(dot(col(F, 0), n))));
    const share = t.hold * (1 - t.flat) * point * (1 - smoothstep(1.5, lerp(12, 5, t.toes), skinOf(b).distance(`knee${side}`, t.s.p, n)));
    if (share > 0) hingeFoot(b, side, t, share);
  }
  const joint = jointOf(end);
  const key = end as 'handR' | 'footR';
  const d = endDistance(b, end, t.s);
  let to = madd(b.p[joint], n, -(d < 0 ? d : d * t.hold));
  if (spot) {
    const off = sub(spot.at, add(to, apply(b.R[key], spot.local)));
    to = madd(add(to, scale(off, t.hold)), n, -dot(off, n) * t.hold);
  }
  if (length(sub(to, b.p[joint])) < 0.02) return;
  to = keepStraight(b, end, to, t.s);
  if (isFoot(end)) setLeg(b, side, to, b.R[key], kneeWay(b, side));
  else setArm(b, side, to, b.R[key], elbowWay(b, side));
}

const FLOOR: Surface = { p: [0, 0, 0], n: [0, 1, 0] };
const OVER_FLOOR: Touch = { s: FLOOR, hold: 0, flat: 0, back: 0, toes: 0 };

/** On its way from one place to the next a hand or a foot passes over the floor, never through it. */
export function clearFloor(b: Body, end: 'handR' | 'handL' | 'footR' | 'footL'): void {
  if (b.p[jointOf(end)][1] < 24 && endDistance(b, end, FLOOR) < 0) plant(b, end, OVER_FLOOR);
}

/** How high an elbow's middle lies when it rests on the floor. */
const ELBOW = 4.6;

/** An elbow that would dip into the floor: a loose arm is lifted whole, about the shoulder; with the hand held where
 *  it is (`held`) the elbow swings up round the line from shoulder to wrist. */
export function clearElbow(b: Body, side: Side, held: boolean): void {
  const elbow = b.p[`elbow${side}`];
  if (elbow[1] >= ELBOW) return;
  const gh = b.p[`gh${side}`];
  const wrist = b.p[`wrist${side}`];
  if (!held) {
    const D = rotationBetween(normalize(sub(elbow, gh)), normalize(sub(onSurface(gh, SK.upperArm, elbow, FLOOR, ELBOW), gh)));
    for (const j of [`elbow${side}`, `wrist${side}`] as const) b.p[j] = add(gh, apply(D, sub(b.p[j], gh)));
    for (const f of [`upperArm${side}`, `forearm${side}`, `hand${side}`] as const) b.R[f] = mul(D, b.R[f]);
    forgetSkin(b, armBones(side));
    return;
  }
  const u = normalize(sub(wrist, gh));
  const c = madd(gh, u, dot(sub(elbow, gh), u));
  const r = sub(elbow, c);
  const size = length(r);
  const up = sub([0, 1, 0], scale(u, u[1]));
  const rise = length(up);
  if (size < 1 || rise < 0.05) return;
  const top = scale(up, 1 / rise);
  const aside = cross(u, top);
  const now = Math.atan2(dot(r, aside), dot(r, top));
  const most = Math.acos(clamp((ELBOW - c[1]) / (size * top[1]), -1, 1));
  const to = (Math.sign(now) || 1) * Math.min(Math.abs(now), most);
  const way = add(scale(top, Math.cos(to)), scale(aside, Math.sin(to)));
  setArmJoints(b, side, madd(c, way, size), wrist, b.R[`hand${side}`], way);
}
