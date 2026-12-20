/**
 * Body-segment frames for an imported atlas. Trigger points and pain zones are authored as
 * (segment, s, deg) addresses on the app's parametric body; to place them on another body we rebuild
 * each segment's axis from that body's bones (humerus → upper arm, femur → thigh, C7 → iliac crest →
 * torso …) and cast the same address onto its meshes. A segment whose bones are missing falls back
 * to the parametric axis, scaled to the atlas height.
 */
import type { SegmentId } from '../../domain/schema';
import { frameOf, SEGMENTS, surfaceAt } from '../body';
import { add, cross, dot, madd, normalize, scale, sub, type Vec3 } from '../vec';

export interface SegFrame {
  o: Vec3;
  d: Vec3;
  /** deg 0 direction (front; dorsum for the foot). */
  f: Vec3;
  /** deg 90 direction (right side / lateral on the right limbs). */
  l: Vec3;
  len: number;
  /** Where it came from — reported by the importer. */
  source: 'bones' | 'scaled';
}

export type FrameSet = Record<SegmentId, SegFrame>;

/** Parametric body height (top of the head). */
export const PARAMETRIC_HEIGHT = 181.5;

function frameFrom(from: Vec3, to: Vec3, ref: Vec3, source: SegFrame['source']): SegFrame {
  const axis = sub(to, from);
  const len = Math.hypot(axis[0], axis[1], axis[2]);
  const d = normalize(axis);
  const f = normalize(madd(ref, d, -dot(ref, d)));
  return { o: from, d, f, l: cross(d, f), len, source };
}

/** The parametric frames, scaled about the origin of the floor plane (x = z = 0, y = 0). */
export function scaledFrames(height: number): FrameSet {
  const k = height / PARAMETRIC_HEIGHT;
  const out = {} as FrameSet;
  for (const [seg, def] of Object.entries(SEGMENTS) as [SegmentId, (typeof SEGMENTS)[SegmentId]][]) {
    out[seg] = frameFrom(scale(def.from, k), scale(def.to, k), def.ref ?? [0, 0, 1], 'scaled');
  }
  return out;
}

export interface PointCloud {
  positions: Float32Array;
}

/** Points of a bone set (right side only when asked) as an array of Vec3. */
function pointsOf(clouds: readonly PointCloud[]): Vec3[] {
  const pts: Vec3[] = [];
  for (const c of clouds) for (let i = 0; i < c.positions.length; i += 3) pts.push([c.positions[i] as number, c.positions[i + 1] as number, c.positions[i + 2] as number]);
  return pts;
}

/** Principal axis (largest spread) of a point set, via power iteration on the covariance. */
type Mut3 = [number, number, number];

export function principalAxis(pts: readonly Vec3[]): { mean: Vec3; axis: Vec3 } {
  const mean: Mut3 = [0, 0, 0];
  for (const p of pts) for (let a = 0; a < 3; a++) mean[a] = (mean[a] as number) + (p[a] as number) / pts.length;
  const c = [0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (const p of pts) {
    const q = sub(p, mean);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c[i * 3 + j] = (c[i * 3 + j] as number) + (q[i] as number) * (q[j] as number);
  }
  let v: Vec3 = [0.3, 0.9, 0.2];
  for (let it = 0; it < 40; it++) {
    v = normalize([
      (c[0] as number) * v[0] + (c[1] as number) * v[1] + (c[2] as number) * v[2],
      (c[3] as number) * v[0] + (c[4] as number) * v[1] + (c[5] as number) * v[2],
      (c[6] as number) * v[0] + (c[7] as number) * v[1] + (c[8] as number) * v[2],
    ]);
  }
  return { mean, axis: v };
}

/** Centroids of the two ends of a long bone along its axis (`frac` = end slice thickness). */
function ends(pts: readonly Vec3[], frac = 0.07): { top: Vec3; bottom: Vec3; axis: Vec3 } | null {
  if (pts.length < 8) return null;
  const { mean, axis } = principalAxis(pts);
  const up = axis[1] >= 0 ? axis : scale(axis, -1);
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of pts) {
    const t = dot(sub(p, mean), up);
    if (t < lo) lo = t;
    if (t > hi) hi = t;
  }
  const span = hi - lo;
  const top: Mut3 = [0, 0, 0];
  const bottom: Mut3 = [0, 0, 0];
  let nt = 0;
  let nb = 0;
  for (const p of pts) {
    const t = dot(sub(p, mean), up);
    if (t > hi - span * frac) {
      for (let a = 0; a < 3; a++) top[a] = (top[a] as number) + (p[a] as number);
      nt++;
    }
    if (t < lo + span * frac) {
      for (let a = 0; a < 3; a++) bottom[a] = (bottom[a] as number) + (p[a] as number);
      nb++;
    }
  }
  return { top: scale(top, 1 / nt), bottom: scale(bottom, 1 / nb), axis: up };
}

/** Farthest-point centroid along a direction (e.g. the fingertips along the forearm). */
function extreme(pts: readonly Vec3[], dir: Vec3, frac = 0.04): Vec3 | null {
  if (!pts.length) return null;
  let hi = -Infinity;
  let lo = Infinity;
  for (const p of pts) {
    const t = dot(p, dir);
    hi = Math.max(hi, t);
    lo = Math.min(lo, t);
  }
  const cut = hi - (hi - lo) * frac;
  const acc: Mut3 = [0, 0, 0];
  let n = 0;
  for (const p of pts) {
    if (dot(p, dir) < cut) continue;
    for (let a = 0; a < 3; a++) acc[a] = (acc[a] as number) + (p[a] as number);
    n++;
  }
  return scale(acc, 1 / Math.max(1, n));
}

/** Middle of the body (front–back) at a height, from every surface point within a thin slab. */
function centreZ(all: readonly Vec3[], y: number, halfWidth = 7): number | null {
  let zmin = Infinity;
  let zmax = -Infinity;
  for (const p of all) {
    if (Math.abs(p[1] - y) > 1.5 || Math.abs(p[0]) > halfWidth) continue;
    zmin = Math.min(zmin, p[2]);
    zmax = Math.max(zmax, p[2]);
  }
  return Number.isFinite(zmin) ? (zmin + zmax) / 2 : null;
}

export interface BoneClouds {
  /** Right-side bones (x < 0) and the midline ones, by role (see names.ts BONE_RULES). */
  [role: string]: PointCloud[] | undefined;
}

/**
 * Segment frames for the right side of an atlas body (the left side is mirrored at run time, like
 * the parametric body). `all` = every surface point of the body (for the trunk's front–back centre).
 */
export function framesFromBones(bones: BoneClouds, all: readonly Vec3[], height: number): { frames: FrameSet; missing: SegmentId[] } {
  const frames = scaledFrames(height);
  const missing = new Set<SegmentId>();
  const k = height / PARAMETRIC_HEIGHT;
  const set = (seg: SegmentId, from: Vec3 | null, to: Vec3 | null) => {
    if (!from || !to) {
      missing.add(seg);
      return;
    }
    frames[seg] = frameFrom(from, to, SEGMENTS[seg].ref ?? [0, 0, 1], 'bones');
  };
  const P = (role: string) => pointsOf(bones[role] ?? []);

  // Limbs: joint centres from the ends of the long bones.
  const humerus = ends(P('humerus'));
  const forearm = ends([...P('radius'), ...P('ulna')]);
  const femur = ends(P('femur'));
  const shank = ends([...P('tibia'), ...P('fibula')]);
  set('upper_arm', humerus?.top ?? null, humerus?.bottom ?? null);
  const elbow = humerus?.bottom ?? forearm?.top ?? null;
  set('forearm', elbow, forearm?.bottom ?? null);
  if (forearm) {
    const dir = normalize(sub(forearm.bottom, forearm.top));
    set('hand', forearm.bottom, extreme(P('handBones'), dir));
  } else missing.add('hand');
  set('thigh', femur?.top ?? null, femur?.bottom ?? null);
  const knee = femur?.bottom ?? shank?.top ?? null;
  set('shank', knee, shank?.bottom ?? null);
  // Foot: heel (back of the calcaneus) → toes (front of the foot bones), raised like the parametric foot.
  const footPts = P('footBones');
  const heel = extreme(P('calcaneus'), [0, 0, -1], 0.08);
  const toes = extreme(footPts, [0, 0, 1], 0.04);
  set('foot', heel ? add(heel, [0, 2 * k, 0]) : null, toes);

  // Trunk: C7 → top of the iliac crest, through the middle of the body front-to-back.
  const c7pts = P('c7');
  const hip = P('hipBone');
  const skull = P('skull');
  const jaw = P('mandible');
  const c7 = c7pts.length ? c7pts.reduce((a, p) => add(a, scale(p, 1 / c7pts.length)), [0, 0, 0] as Vec3) : null;
  const crestY = hip.length ? Math.max(...hip.map((p) => p[1])) : null;
  const seatY = hip.length ? Math.min(...hip.map((p) => p[1])) : null;
  const headTop = skull.length ? Math.max(...skull.map((p) => p[1])) : null;
  const chinY = jaw.length ? Math.min(...jaw.map((p) => p[1])) : null;
  const zAt = (y: number) => centreZ(all, y) ?? 0;
  if (c7 && crestY !== null) {
    // Parametric: torso from y 152 (C7 level) to 101 (crest). Our C7 point is the vertebra itself.
    const topY = c7[1] + 3 * k;
    set('torso', [0, topY, zAt(topY)], [0, crestY - 5 * k, zAt(crestY - 5 * k)]);
  } else missing.add('torso');
  if (crestY !== null && seatY !== null) set('pelvis', [0, crestY, zAt(crestY)], [0, seatY + 2 * k, zAt(seatY + 2 * k)]);
  else missing.add('pelvis');
  if (c7 && headTop !== null) {
    // Neck from the skull base to C7; head from the vertex to the chin (parametric proportions).
    const span = headTop - c7[1];
    const yAtParam = (py: number) => c7[1] + ((py - 147) / (181.5 - 147)) * span;
    set('neck', [0, yAtParam(162), zAt(yAtParam(162)) - 1.2 * k], [0, c7[1], zAt(c7[1])]);
    set('head', [0, headTop, (frames.head.o[2] as number)], [0, chinY ?? yAtParam(156), zAt(chinY ?? yAtParam(156)) + 2 * k]);
  } else {
    missing.add('neck');
    missing.add('head');
  }
  return { frames, missing: [...missing] };
}

/**
 * The parametric body's surface point and normal for an address, carried into an atlas frame:
 * same offset from the segment axis (in that segment's front / side / along coordinates), scaled.
 * On the parametric body itself this reproduces surfaceAt() exactly.
 */
export function addressSample(frames: FrameSet, seg: SegmentId, s: number, deg: number, k: number, offset = 0): { p: Vec3; n: Vec3 } {
  const src = frameOf(seg);
  const base = surfaceAt(seg, s, deg, offset);
  const v = sub(base.p, madd(src.o, src.d, s * src.len));
  const fr = frames[seg];
  const axis = madd(fr.o, fr.d, s * fr.len);
  const into = (w: Vec3): Vec3 => add(add(scale(fr.f, dot(w, src.f)), scale(fr.l, dot(w, src.l))), scale(fr.d, dot(w, src.d)));
  return { p: add(axis, scale(into(v), k)), n: normalize(into(base.n)) };
}

/** Axis point and outward direction for a (segment, s, deg) address in an atlas frame set. */
export function addressRay(frames: FrameSet, seg: SegmentId, s: number, deg: number): { axis: Vec3; dir: Vec3 } {
  const fr = frames[seg];
  const phi = (deg * Math.PI) / 180;
  return { axis: madd(fr.o, fr.d, s * fr.len), dir: normalize(add(scale(fr.f, Math.cos(phi)), scale(fr.l, Math.sin(phi)))) };
}
