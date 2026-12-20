/**
 * Parametric mannequin: 180 cm athletic male in anatomical position (palms forward, arms slightly
 * abducted), facing +z, y up, units = cm. The body's RIGHT side is −x.
 *
 * Every segment is a loft along a straight axis with a four-quadrant elliptical cross-section
 * (front / back / lateral / medial radii). That gives every point on the body an address
 * (segment, s, deg) — which is how muscles, trigger points and pain zones are authored.
 * Radii describe the BASE body under the muscles; muscle forms add their thickness on top.
 */
import type { SegmentId, SurfaceAnchor } from '../domain/schema';
import {
  add,
  angleDelta,
  clamp,
  cross,
  DEG,
  dot,
  madd,
  normalize,
  scale,
  sub,
  type Vec3,
} from './vec';

interface Knot {
  s: number;
  /** front, back, lateral (right side / limb outer side), medial (left side / limb inner side) */
  f: number;
  b: number;
  l: number;
  m: number;
}

interface SegmentDef {
  from: Vec3;
  to: Vec3;
  /** Direction that counts as "front" (deg 0). Default +z; the foot uses +y (dorsal). */
  ref?: Vec3;
  knots: Knot[];
  /** Limb segments exist on both sides (mirrored); central ones span the midline. */
  paired: boolean;
}

const k = (s: number, f: number, b: number, l: number, m = l): Knot => ({ s, f, b, l, m });

export const SEGMENTS: Record<SegmentId, SegmentDef> = {
  head: {
    from: [0, 181.5, 0.6],
    to: [0, 156, 2.2],
    paired: false,
    knots: [
      k(0, 1, 1, 1),
      k(0.06, 5.6, 6.2, 5.6),
      k(0.18, 8.2, 9.2, 7.4),
      k(0.35, 9, 9.8, 7.8),
      k(0.5, 9.4, 9, 7.6),
      k(0.66, 9.3, 7, 7),
      k(0.8, 8.4, 5.2, 5.8),
      k(0.9, 7.2, 4, 4.6),
      k(0.96, 5.6, 2.8, 3.2),
      k(1, 3.4, 1.8, 1.6),
    ],
  },
  neck: {
    from: [0, 162, -1.2],
    to: [0, 147, -0.4],
    paired: false,
    knots: [k(-0.3, 2.6, 2.6, 2.6), k(-0.12, 4.2, 4.6, 4.8), k(0.05, 4.4, 5, 5.1), k(0.35, 4.3, 4.6, 4.5), k(0.75, 4.5, 4.6, 4.8), k(1, 5.2, 5, 5.8)],
  },
  torso: {
    from: [0, 152, -0.5],
    to: [0, 101, 0.5],
    paired: false,
    knots: [
      k(0, 5.4, 5, 6),
      k(0.06, 7.2, 6.4, 11.4),
      k(0.14, 8.8, 7.9, 16.6),
      k(0.24, 9.9, 9, 16.4),
      k(0.4, 10.4, 9.4, 15.4),
      k(0.56, 10, 9, 14.4),
      k(0.75, 9, 8.2, 12.9),
      k(0.95, 8.8, 8.2, 13.4),
      k(1.12, 8, 7.8, 12.6),
    ],
  },
  pelvis: {
    from: [0, 106, 0.2],
    to: [0, 84, 0.4],
    paired: false,
    knots: [
      k(-0.12, 7.4, 7.2, 11.8),
      k(0.15, 9.1, 8.8, 14.2),
      k(0.3, 9.2, 9.2, 14.9),
      k(0.55, 9, 9.6, 15.2),
      k(0.8, 8, 9, 13.4),
      k(1, 5, 6, 9),
    ],
  },
  upper_arm: {
    from: [-17.6, 144, -0.5],
    to: [-23.3, 113.2, -0.6],
    paired: true,
    knots: [
      k(-0.16, 1.8, 1.8, 1.8, 1.8),
      k(-0.13, 3.4, 3.4, 3.4, 3.4),
      k(-0.08, 4.5, 4.6, 4.4, 4.4),
      k(0.15, 4, 4.2, 4, 3.8),
      k(0.5, 3.5, 3.7, 3.5, 3.4),
      k(0.9, 3.3, 3.4, 3.6, 3.6),
      k(1, 3.1, 3.2, 3.6, 3.6),
      k(1.08, 2.5, 2.5, 2.9, 2.9),
    ],
  },
  forearm: {
    from: [-23.3, 113.2, -0.6],
    to: [-26.9, 87.6, 1.4],
    paired: true,
    knots: [
      k(-0.07, 2.6, 2.6, 3, 2.9),
      k(0.02, 3.3, 3.3, 3.8, 3.6),
      k(0.25, 3.4, 3.3, 3.7, 3.5),
      k(0.7, 2.4, 2.3, 3, 2.8),
      k(1, 1.8, 1.8, 3, 2.6),
      k(1.04, 1.5, 1.5, 2.6, 2.2),
    ],
  },
  hand: {
    from: [-26.9, 87.6, 1.4],
    to: [-28.7, 67.8, 2.4],
    paired: true,
    knots: [
      k(-0.04, 1.5, 1.5, 2.4, 2),
      k(0.05, 1.7, 1.7, 3.2, 2.8),
      k(0.25, 1.6, 1.7, 4.4, 3.6),
      k(0.5, 1.3, 1.4, 4.2, 3.6),
      k(0.8, 1, 1, 3.4, 3),
      k(1, 0.6, 0.6, 2.4, 2.2),
    ],
  },
  thigh: {
    from: [-9.6, 95.5, 0],
    to: [-9, 50.5, 0.8],
    paired: true,
    knots: [
      k(-0.12, 4.4, 4.4, 4.4, 4.4),
      k(-0.04, 7.4, 7.8, 8.2, 6.4),
      k(0.1, 7.4, 7.2, 7.9, 6.8),
      k(0.4, 6.3, 6.2, 6.7, 5.9),
      k(0.8, 5.1, 4.9, 5.3, 5.1),
      k(1, 4.8, 4.6, 5, 5),
      k(1.06, 4, 3.8, 4.2, 4.2),
    ],
  },
  shank: {
    from: [-9, 50.5, 0.8],
    to: [-8.6, 8.5, -0.6],
    paired: true,
    knots: [
      k(-0.05, 4.2, 4, 4.3, 4.3),
      k(0.02, 4.7, 4.4, 4.8, 4.8),
      k(0.15, 4, 4.8, 4.3, 4.5),
      k(0.35, 3.5, 5.1, 4.1, 4.4),
      k(0.75, 2.8, 3.2, 3, 3),
      k(1, 2.8, 2.8, 3.4, 3.4),
      k(1.04, 2.3, 2.3, 2.8, 2.8),
    ],
  },
  foot: {
    from: [-8.6, 5, -5.5],
    to: [-10.4, 2, 19.5],
    ref: [0, 1, 0],
    paired: true,
    knots: [
      k(0, 2.6, 2.6, 2.2, 2.2),
      k(0.06, 3.6, 3.7, 2.9, 2.9),
      k(0.22, 4.6, 3.6, 3, 3.2),
      k(0.55, 3, 2.2, 4, 4.6),
      k(0.85, 1.6, 1.4, 4.2, 4.8),
      k(1, 1, 1, 3.2, 3.6),
    ],
  },
};

export const SEGMENT_IDS = Object.keys(SEGMENTS) as SegmentId[];

// ─── Frames & profiles ────────────────────────────────────────────────────────────────────

interface Frame {
  o: Vec3;
  d: Vec3;
  f: Vec3;
  l: Vec3;
  len: number;
}

const frames = new Map<SegmentId, Frame>();

export function frameOf(seg: SegmentId): Frame {
  const cached = frames.get(seg);
  if (cached) return cached;
  const def = SEGMENTS[seg];
  const axis = sub(def.to, def.from);
  const len = Math.hypot(axis[0], axis[1], axis[2]);
  const d = normalize(axis);
  const ref = def.ref ?? [0, 0, 1];
  const f = normalize(madd(ref, d, -dot(ref, d)));
  const l = cross(d, f); // right-side lateral (−x) for downward / forward axes
  const frame: Frame = { o: def.from, d, f, l, len };
  frames.set(seg, frame);
  return frame;
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}

export function radiiAt(seg: SegmentId, s: number): Omit<Knot, 's'> {
  const knots = SEGMENTS[seg].knots;
  const first = knots[0] as Knot;
  const last = knots[knots.length - 1] as Knot;
  if (s <= first.s) return first;
  if (s >= last.s) return last;
  let i = 0;
  while (i < knots.length - 2 && s > (knots[i + 1] as Knot).s) i++;
  const k1 = knots[i] as Knot;
  const k2 = knots[i + 1] as Knot;
  const k0 = knots[Math.max(0, i - 1)] as Knot;
  const k3 = knots[Math.min(knots.length - 1, i + 2)] as Knot;
  const t = (s - k1.s) / (k2.s - k1.s);
  const pick = (key: 'f' | 'b' | 'l' | 'm') =>
    Math.max(0.3, Math.min(Math.max(k1[key], k2[key]) * 1.06, catmull(k0[key], k1[key], k2[key], k3[key], t)));
  return { f: pick('f'), b: pick('b'), l: pick('l'), m: pick('m') };
}

/** Raw point on the base surface (no normal). */
function rawPoint(seg: SegmentId, s: number, deg: number): Vec3 {
  const fr = frameOf(seg);
  const r = radiiAt(seg, s);
  const phi = deg * DEG;
  const c = Math.cos(phi);
  const sn = Math.sin(phi);
  const along = madd(fr.o, fr.d, s * fr.len);
  return add(add(along, scale(fr.f, (c >= 0 ? r.f : r.b) * c)), scale(fr.l, (sn >= 0 ? r.l : r.m) * sn));
}

export interface SurfaceSample {
  p: Vec3;
  n: Vec3;
}

/** Point + outward normal on the base surface, lifted by `offset` cm along the normal. */
export function surfaceAt(seg: SegmentId, s: number, deg: number, offset = 0): SurfaceSample {
  const fr = frameOf(seg);
  const r = radiiAt(seg, s);
  const eps = 0.004;
  const r2 = radiiAt(seg, s + eps);
  const phi = deg * DEG;
  const c = Math.cos(phi);
  const sn = Math.sin(phi);
  const front = c >= 0;
  const right = sn >= 0;
  const ra = front ? r.f : r.b;
  const rb = right ? r.l : r.m;
  const dra = ((front ? r2.f : r2.b) - ra) / eps;
  const drb = ((right ? r2.l : r2.m) - rb) / eps;
  const along = madd(fr.o, fr.d, s * fr.len);
  const radial = add(scale(fr.f, ra * c), scale(fr.l, rb * sn));
  const p = add(along, radial);
  // The quadrant ellipse is G1-continuous, so this analytic normal is continuous too.
  const dPhi = add(scale(fr.f, -ra * sn), scale(fr.l, rb * c));
  const dS = add(scale(fr.d, fr.len), add(scale(fr.f, dra * c), scale(fr.l, drb * sn)));
  let n = normalize(cross(dPhi, dS));
  if (dot(n, radial) < 0) n = scale(n, -1);
  return { p: offset ? madd(p, n, offset) : p, n };
}

export const anchorSample = (a: SurfaceAnchor, extraOffset = 0): SurfaceSample =>
  surfaceAt(a.seg, a.s, a.deg, (a.depth ?? 0) + extraOffset);

/** Inverse mapping: the (s, deg) address whose surface point lies on the ray from the axis through X. */
export function addressOf(seg: SegmentId, X: Vec3): { s: number; deg: number } {
  const fr = frameOf(seg);
  const s = dot(sub(X, fr.o), fr.d) / fr.len;
  const along = madd(fr.o, fr.d, s * fr.len);
  const w = sub(X, along);
  const a = dot(w, fr.f);
  const b = dot(w, fr.l);
  const r = radiiAt(seg, s);
  const ra = a >= 0 ? r.f : r.b;
  const rb = b >= 0 ? r.l : r.m;
  let deg = Math.atan2(b / rb, a / ra) / DEG;
  if (deg < 0) deg += 360;
  return { s, deg };
}

/** Project a point onto a segment's surface (radially from the axis). */
export function projectTo(seg: SegmentId, X: Vec3, offset = 0): SurfaceSample & { s: number; deg: number } {
  const { s, deg } = addressOf(seg, X);
  return { ...surfaceAt(seg, s, deg, offset), s, deg };
}

/** Interpolate two anchors on the SAME segment through (s, deg) space (shortest way around). */
export function lerpAnchor(a: SurfaceAnchor, b: SurfaceAnchor, t: number): SurfaceAnchor {
  return {
    seg: a.seg,
    s: a.s + (b.s - a.s) * t,
    deg: (((a.deg + angleDelta(a.deg, b.deg) * t) % 360) + 360) % 360,
    depth: (a.depth ?? 0) + ((b.depth ?? 0) - (a.depth ?? 0)) * t,
  };
}

export const isPaired = (seg: SegmentId): boolean => SEGMENTS[seg].paired;

// ─── Union-of-segments helpers ────────────────────────────────────────────────────────────

const NEIGHBORS: Record<SegmentId, readonly SegmentId[]> = {
  head: ['neck'],
  neck: ['head', 'torso'],
  torso: ['neck', 'pelvis', 'upper_arm'],
  pelvis: ['torso', 'thigh'],
  upper_arm: ['torso', 'forearm'],
  forearm: ['upper_arm', 'hand'],
  hand: ['forearm'],
  thigh: ['pelvis', 'shank'],
  shank: ['thigh', 'foot'],
  foot: ['shank'],
};

/** The s-range the segment is drawn over (first → last knot). */
export function segmentRange(seg: SegmentId): readonly [number, number] {
  const knots = SEGMENTS[seg].knots;
  return [(knots[0] as Knot).s, (knots[knots.length - 1] as Knot).s];
}

/** Is X inside the segment's base surface by at least `margin` cm? */
export function insideSegment(seg: SegmentId, X: Vec3, margin = 0): boolean {
  const { s, deg } = addressOf(seg, X);
  const [s0, s1] = segmentRange(seg);
  if (s < s0 || s > s1) return false;
  const fr = frameOf(seg);
  const along = madd(fr.o, fr.d, s * fr.len);
  const w = sub(X, along);
  const surf = sub(rawPoint(seg, s, deg), along);
  return Math.hypot(w[0], w[1], w[2]) < Math.hypot(surf[0], surf[1], surf[2]) - margin;
}

export interface BodyProjection extends SurfaceSample {
  seg: SegmentId;
  s: number;
  deg: number;
}

/**
 * Nearest visible point of the body (union of segments) to X, searching the hinted segments and
 * their neighbours. Candidate points buried inside another segment are skipped, so points near a
 * junction land on the outer envelope (e.g. the deltoid region resolves to the arm or the trunk,
 * whichever surface is actually showing).
 */
export function projectToBody(X: Vec3, hint: readonly SegmentId[]): BodyProjection {
  const cands: SegmentId[] = [];
  for (const h of hint) {
    if (!cands.includes(h)) cands.push(h);
    for (const nb of NEIGHBORS[h]) if (!cands.includes(nb)) cands.push(nb);
  }
  let best: BodyProjection | null = null;
  let bestD = Infinity;
  let fallback: BodyProjection | null = null;
  let fallbackD = Infinity;
  for (const c of cands) {
    const { s, deg } = addressOf(c, X);
    const [s0, s1] = segmentRange(c);
    if (s < s0 - 0.04 || s > s1 + 0.04) continue;
    const sc = clamp(s, s0, s1);
    const smp = surfaceAt(c, sc, deg);
    const d = Math.hypot(smp.p[0] - X[0], smp.p[1] - X[1], smp.p[2] - X[2]);
    const cand: BodyProjection = { ...smp, seg: c, s: sc, deg };
    if (d < fallbackD) {
      fallback = cand;
      fallbackD = d;
    }
    if (d >= bestD) continue;
    let hidden = false;
    for (const o of cands) {
      if (o !== c && insideSegment(o, smp.p, 0.2)) {
        hidden = true;
        break;
      }
    }
    if (!hidden) {
      best = cand;
      bestD = d;
    }
  }
  if (best) return best;
  if (fallback) return fallback;
  const h0 = hint[0] ?? 'torso';
  const { s, deg } = addressOf(h0, X);
  const [s0, s1] = segmentRange(h0);
  const sc = clamp(s, s0, s1);
  return { ...surfaceAt(h0, sc, deg), seg: h0, s: sc, deg };
}

/** Radial projection onto one segment (cheap; used for points close to a known home segment). */
export function projectRadial(seg: SegmentId, X: Vec3): BodyProjection {
  const { s, deg } = addressOf(seg, X);
  const [s0, s1] = segmentRange(seg);
  const sc = clamp(s, s0, s1);
  return { ...surfaceAt(seg, sc, deg), seg, s: sc, deg };
}
