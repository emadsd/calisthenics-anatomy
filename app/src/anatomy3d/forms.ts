/**
 * Form3D → triangle mesh.
 *
 * Straps and sheets are lofted from closed "lens" cross-sections: the top bulges by the muscle's
 * thickness, the underside sinks just below the base surface, so a form always reads as lying ON
 * the body (or on deeper forms, via the drape map). Where anchors are sunk below the surface
 * (negative depth) the form floats free inside the body (psoas, subscapularis…) and only shows in
 * X-ray layers; partially sunk forms (serratus diving under the scapula) blend between the two.
 */
import type { BlobForm, ColumnForm, Form3D, SegmentId, SheetForm, StrapForm, SurfaceAnchor } from '../domain/schema';
import { frameOf, projectRadial, projectToBody, surfaceAt, type BodyProjection } from './body';
import type { DrapeMap } from './drape';
import { ellipsoidMesh, loftRings, mergeMeshes, type MeshData, type RingVertex } from './mesh';
import {
  clamp,
  cross,
  distance,
  dot,
  lerp,
  lerp3,
  madd,
  normalize,
  sampleProfile,
  smoothstep,
  sub,
  type Vec3,
} from './vec';

export interface BuildContext {
  drape: DrapeMap;
}

/** A form plus the height stamps it leaves for more superficial layers. */
export interface BuiltForm {
  mesh: MeshData;
  stamps: Stamp[];
}

export interface Stamp {
  seg: SegmentId;
  s: number;
  deg: number;
  h: number;
}

const UNDERSIDE = 0.3;

/** 0 = lies on the surface, 1 = fully buried; anchors between −0.3 and −1.2 cm blend the two. */
const burialOf = (depth: number): number => smoothstep(-0.3, -1.2, depth);

/**
 * How tendinous the form is at `t` (0 belly … 1 tendon): where it thins to under ~a third of its
 * thickest point near either end, as fusiform muscles do before they insert (biceps, hamstrings) and
 * sheets do at their aponeuroses (trapezius at C7, latissimus at the thoracolumbar fascia).
 * Stored in uv.y and baked with the occlusion (see shading.ts).
 */
function tendonProfile(thickness: number | readonly number[]): (t: number) => number {
  let max = 0;
  for (let i = 0; i <= 32; i++) max = Math.max(max, sampleProfile(thickness, i / 32));
  return (t) => {
    if (max <= 0) return 0;
    const ratio = sampleProfile(thickness, t) / max;
    const nearEnd = 1 - smoothstep(0.16, 0.3, Math.min(t, 1 - t));
    return nearEnd * (1 - smoothstep(0.24, 0.46, ratio));
  };
}
const TOP_ARC = 9;

export function buildForm(form: Form3D, ctx: BuildContext): BuiltForm {
  switch (form.kind) {
    case 'strap':
      return buildStrap(form, ctx);
    case 'sheet':
      return buildSheet(form, ctx);
    case 'blob':
      return buildBlob(form, ctx);
    case 'column':
      return { mesh: buildColumn(form), stamps: [] };
  }
}

// ─── Path utilities ───────────────────────────────────────────────────────────────────────

interface Resolved {
  base: BodyProjection;
  depth: number;
}

const resolve = (a: SurfaceAnchor): Resolved => {
  const smp = surfaceAt(a.seg, a.s, a.deg);
  return { base: { ...smp, seg: a.seg, s: a.s, deg: a.deg }, depth: a.depth ?? 0 };
};

/** Centripetal Catmull–Rom (Barry–Goldman), alpha = 0.5. */
function catmull3(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number): Vec3 {
  const knot = (a: Vec3, b: Vec3) => Math.max(1e-4, Math.sqrt(distance(a, b)));
  const t0 = 0;
  const t1 = t0 + knot(p0, p1);
  const t2 = t1 + knot(p1, p2);
  const t3 = t2 + knot(p2, p3);
  const t = t1 + (t2 - t1) * u;
  const L = (a: Vec3, b: Vec3, ta: number, tb: number): Vec3 => lerp3(a, b, (t - ta) / (tb - ta));
  const a1 = L(p0, p1, t0, t1);
  const a2 = L(p1, p2, t1, t2);
  const a3 = L(p2, p3, t2, t3);
  const b1 = L(a1, a2, t0, t2);
  const b2 = L(a2, a3, t1, t3);
  return L(b1, b2, t1, t2);
}

interface PathSample {
  p: Vec3;
  /** Continuous anchor index (2.4 = 40 % of the way from anchor 2 to anchor 3). */
  q: number;
}

/** Smooth curve through the anchor base points, resampled evenly by arc length. */
function smoothPath(points: readonly Vec3[], count: number): { samples: PathSample[]; length: number } {
  const n = points.length;
  const P = (i: number): Vec3 => {
    if (i < 0) return madd(points[0] as Vec3, sub(points[0] as Vec3, points[Math.min(1, n - 1)] as Vec3), 1);
    if (i >= n) return madd(points[n - 1] as Vec3, sub(points[n - 1] as Vec3, points[Math.max(0, n - 2)] as Vec3), 1);
    return points[i] as Vec3;
  };
  const dense: PathSample[] = [];
  const SUB = 12;
  if (n === 1) dense.push({ p: points[0] as Vec3, q: 0 });
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < SUB; j++) {
      const u = j / SUB;
      dense.push({ p: catmull3(P(i - 1), P(i), P(i + 1), P(i + 2), u), q: i + u });
    }
  }
  if (n > 1) dense.push({ p: points[n - 1] as Vec3, q: n - 1 });
  const cum = [0];
  for (let i = 1; i < dense.length; i++) {
    cum.push((cum[i - 1] as number) + distance((dense[i - 1] as PathSample).p, (dense[i] as PathSample).p));
  }
  const total = cum[cum.length - 1] as number;
  const samples: PathSample[] = [];
  let k = 0;
  for (let i = 0; i < count; i++) {
    const target = count === 1 ? 0 : (total * i) / (count - 1);
    while (k < dense.length - 2 && (cum[k + 1] as number) < target) k++;
    const a = dense[k] as PathSample;
    const b = dense[Math.min(k + 1, dense.length - 1)] as PathSample;
    const span = (cum[Math.min(k + 1, cum.length - 1)] as number) - (cum[k] as number);
    const f = span > 1e-9 ? clamp((target - (cum[k] as number)) / span, 0, 1) : 0;
    samples.push({ p: lerp3(a.p, b.p, f), q: lerp(a.q, b.q, f) });
  }
  return { samples, length: total };
}

const between = <T,>(list: readonly T[], q: number): [T, T, number] => {
  const i = clamp(Math.floor(q), 0, list.length - 1);
  const j = Math.min(i + 1, list.length - 1);
  return [list[i] as T, list[j] as T, q - i];
};

const tangentFrame = (n: Vec3, along: Vec3): { t: Vec3; w: Vec3 } => {
  const t = normalize(madd(along, n, -dot(along, n)));
  return { t, w: normalize(cross(n, t)) };
};

/** Half-lens profile across a form: 0 at the edges, 1 in the middle (slightly full-bellied). */
const lens = (theta: number): number => Math.pow(Math.max(0, Math.sin(theta)), 0.7);

// ─── Strap ────────────────────────────────────────────────────────────────────────────────

function buildStrap(f: StrapForm, ctx: BuildContext): BuiltForm {
  const anchors = f.path.map(resolve);
  const rough = anchors.reduce(
    (acc, a, i) => (i === 0 ? 0 : acc + distance((anchors[i - 1] as Resolved).base.p, a.base.p)),
    0,
  );
  const count = clamp(Math.round(rough / 1.1), 10, 56);
  const { samples } = smoothPath(
    anchors.map((a) => a.base.p),
    count,
  );

  const centers = samples.map((smp) => {
    const [a, b, frac] = between(anchors, smp.q);
    const proj = projectToBody(smp.p, a.base.seg === b.base.seg ? [a.base.seg] : [a.base.seg, b.base.seg]);
    return { proj, depth: lerp(a.depth, b.depth, frac) };
  });

  const rings: RingVertex[][] = [];
  const stamps: Stamp[] = [];
  const tendonAt = tendonProfile(f.thickness);
  centers.forEach((c, i) => {
    const t = count === 1 ? 0 : i / (count - 1);
    const tendon = tendonAt(t);
    const prev = (centers[Math.max(0, i - 1)] as (typeof centers)[number]).proj.p;
    const next = (centers[Math.min(count - 1, i + 1)] as (typeof centers)[number]).proj.p;
    const { w } = tangentFrame(c.proj.n, sub(next, prev));
    const halfW = Math.max(0.05, sampleProfile(f.width, t) / 2);
    const thick = Math.max(0.02, sampleProfile(f.thickness, t));
    const burial = burialOf(c.depth);

    const top: RingVertex[] = [];
    const bottom: RingVertex[] = [];
    for (let j = 0; j < TOP_ARC; j++) {
      const theta = (Math.PI * j) / (TOP_ARC - 1);
      const u = -Math.cos(theta);
      const prof = lens(theta);
      const uv: [number, number] = [u * halfW, tendon];
      const inner = j > 0 && j < TOP_ARC - 1;
      // Buried variant: a free lens around the sunken centre line.
      const center = madd(madd(c.proj.p, c.proj.n, c.depth), w, u * halfW);
      const topB = madd(center, c.proj.n, 0.5 * thick * prof);
      const botB = madd(center, c.proj.n, -0.5 * thick * prof);
      if (burial >= 1) {
        top.push({ p: topB, uv });
        if (inner) bottom.push({ p: botB, uv });
        continue;
      }
      // Surface variant: hug the body (and deeper layers) under this point.
      const pr = projectRadial(c.proj.seg, madd(c.proj.p, w, u * halfW));
      const lift = ctx.drape.sample(pr.seg, pr.s, pr.deg) + Math.max(0, c.depth);
      const h = lift + thick * prof;
      top.push({ p: lerp3(madd(pr.p, pr.n, h), topB, burial), uv });
      if (inner) bottom.push({ p: lerp3(madd(pr.p, pr.n, -UNDERSIDE * prof), botB, burial), uv });
      if (burial < 0.5) stamps.push({ seg: pr.seg, s: pr.s, deg: pr.deg, h: h * (1 - burial) });
    }
    rings.push([...top, ...bottom.reverse()]);
  });
  return { mesh: loftRings(rings, true), stamps };
}

// ─── Sheet ────────────────────────────────────────────────────────────────────────────────

interface LinePoint {
  proj: BodyProjection;
  depth: number;
}

/** Resample an anchor polyline evenly along the body surface. */
function resampleLine(anchors: readonly SurfaceAnchor[], n: number): { pts: LinePoint[]; length: number } {
  const res = anchors.map(resolve);
  if (res.length === 1) {
    const only = res[0] as Resolved;
    return { pts: Array.from({ length: n }, () => ({ proj: only.base, depth: only.depth })), length: 0 };
  }
  const dense: LinePoint[] = [];
  const SUB = 10;
  for (let i = 0; i < res.length - 1; i++) {
    const a = res[i] as Resolved;
    const b = res[i + 1] as Resolved;
    const hint = a.base.seg === b.base.seg ? [a.base.seg] : [a.base.seg, b.base.seg];
    for (let j = 0; j < SUB; j++) {
      const u = j / SUB;
      dense.push({ proj: projectToBody(lerp3(a.base.p, b.base.p, u), hint), depth: lerp(a.depth, b.depth, u) });
    }
  }
  const last = res[res.length - 1] as Resolved;
  dense.push({ proj: last.base, depth: last.depth });
  const cum = [0];
  for (let i = 1; i < dense.length; i++) {
    cum.push((cum[i - 1] as number) + distance((dense[i - 1] as LinePoint).proj.p, (dense[i] as LinePoint).proj.p));
  }
  const total = cum[cum.length - 1] as number;
  const pts: LinePoint[] = [];
  let k = 0;
  for (let i = 0; i < n; i++) {
    const target = (total * i) / (n - 1);
    while (k < dense.length - 2 && (cum[k + 1] as number) < target) k++;
    const a = dense[k] as LinePoint;
    const b = dense[k + 1] as LinePoint;
    const span = (cum[k + 1] as number) - (cum[k] as number);
    const fr = span > 1e-9 ? clamp((target - (cum[k] as number)) / span, 0, 1) : 0;
    const p = lerp3(a.proj.p, b.proj.p, fr);
    pts.push({
      proj: { ...(fr < 0.5 ? a.proj : b.proj), p, n: normalize(lerp3(a.proj.n, b.proj.n, fr)) },
      depth: lerp(a.depth, b.depth, fr),
    });
  }
  return { pts, length: total };
}

function buildSheet(f: SheetForm, ctx: BuildContext): BuiltForm {
  const originLen = resampleLine(f.origin, 2).length;
  const insertionLen = resampleLine(f.insertion, 2).length;
  const cols = clamp(Math.round(Math.max(originLen, insertionLen) / 1.6), 6, 26);
  const origin = resampleLine(f.origin, cols).pts;
  const insertion = resampleLine(f.insertion, cols).pts;
  const span = origin.reduce((acc, o, c) => acc + distance(o.proj.p, (insertion[c] as LinePoint).proj.p), 0) / cols;
  const rows = clamp(Math.round(span / 1.2), 8, 40);
  const rings: RingVertex[][] = [];
  const stamps: Stamp[] = [];
  const tendonAt = tendonProfile(f.thickness);
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1);
    const tendon = tendonAt(t);
    const thick = Math.max(0.02, sampleProfile(f.thickness, t));
    const width = lerp(originLen, insertionLen, t);
    const free = f.bridge === undefined ? 0 : smoothstep(f.bridge, Math.min(1, f.bridge + 0.3), t);
    const top: RingVertex[] = [];
    const bottom: RingVertex[] = [];
    for (let c = 0; c < cols; c++) {
      const u = c / (cols - 1);
      const o = origin[c] as LinePoint;
      const ins = insertion[c] as LinePoint;
      const straight = lerp3(o.proj.p, ins.proj.p, t);
      const hint = o.proj.seg === ins.proj.seg ? [o.proj.seg] : [o.proj.seg, ins.proj.seg];
      const pr = projectToBody(straight, hint);
      const depth = lerp(o.depth, ins.depth, t);
      const burial = burialOf(depth);
      const prof = Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.6);
      const th = thick * prof;
      const uv: [number, number] = [(u - 0.5) * width, tendon];
      const edge = c === 0 || c === cols - 1;
      const center = madd(pr.p, pr.n, depth);
      const topB = madd(center, pr.n, 0.5 * th);
      const botB = madd(center, pr.n, -0.5 * th);
      const P = lerp3(pr.p, straight, free);
      const lift = ctx.drape.sample(pr.seg, pr.s, pr.deg) * (1 - free) + Math.max(0, depth);
      const h = lift + th * (1 - 0.5 * free);
      top.push({ p: lerp3(madd(P, pr.n, h), topB, burial), uv });
      if (!edge) {
        const botS = madd(P, pr.n, -UNDERSIDE * prof * (1 - free) - 0.5 * th * free);
        bottom.push({ p: lerp3(botS, botB, burial), uv });
      }
      if (free < 0.5 && burial < 0.5) stamps.push({ seg: pr.seg, s: pr.s, deg: pr.deg, h: h * (1 - burial) });
    }
    rings.push([...top, ...bottom.reverse()]);
  }
  return { mesh: loftRings(rings, true), stamps };
}

// ─── Blob & column ────────────────────────────────────────────────────────────────────────

function localBasis(seg: SegmentId, n: Vec3, along?: Vec3): [Vec3, Vec3, Vec3] {
  const axis = along ?? frameOf(seg).d;
  const a = normalize(madd(axis, n, -dot(axis, n)));
  return [a, normalize(cross(n, a)), n];
}

function buildBlob(f: BlobForm, ctx: BuildContext): BuiltForm {
  const { base, depth } = resolve(f.at);
  const lift = depth >= 0 ? ctx.drape.sample(base.seg, base.s, base.deg) : 0;
  const center = madd(base.p, base.n, depth + lift);
  const mesh = ellipsoidMesh(center, localBasis(base.seg, base.n), f.radii, 10, 16);
  const stamps: Stamp[] = [];
  if (depth + f.radii[2] > 0) {
    // Stamp the dome so forms built later drape over it.
    for (let i = -2; i <= 2; i++) {
      for (let j = -2; j <= 2; j++) {
        const a = i / 2;
        const b = j / 2;
        if (a * a + b * b > 1) continue;
        const [along, around] = localBasis(base.seg, base.n);
        const X = madd(madd(base.p, along, a * f.radii[0]), around, b * f.radii[1]);
        const pr = projectRadial(base.seg, X);
        const h = depth + lift + f.radii[2] * Math.sqrt(Math.max(0, 1 - a * a - b * b));
        if (h > 0) stamps.push({ seg: pr.seg, s: pr.s, deg: pr.deg, h });
      }
    }
  }
  return { mesh, stamps };
}

function buildColumn(f: ColumnForm): MeshData {
  const A = resolve(f.from);
  const B = resolve(f.to);
  const dir = normalize(sub(B.base.p, A.base.p));
  const hint = A.base.seg === B.base.seg ? [A.base.seg] : [A.base.seg, B.base.seg];
  const blocks: MeshData[] = [];
  for (let i = 0; i < f.count; i++) {
    const t = (i + 0.5) / f.count;
    const pr = projectToBody(lerp3(A.base.p, B.base.p, t), hint);
    const center = madd(pr.p, pr.n, lerp(A.depth, B.depth, t));
    blocks.push(
      ellipsoidMesh(center, localBasis(pr.seg, pr.n, dir), [f.size[0] / 2, f.size[1] / 2, f.size[2] / 2], 6, 12),
    );
  }
  return mergeMeshes(blocks);
}
