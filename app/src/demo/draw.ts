/**
 * Draws a solved frame as SVG paths: orthographic camera, painter's order, soft volume shading on
 * every limb (a lit side and a shaded side, as gradients), near limbs lighter than far ones, a floor
 * grid with contact shadows, props, the shoulder blades and spine on the back, angle gauges, push
 * arrows, an optional ghost of the start pose and the glowing target area.
 */
import { add, clamp, dot, madd, normalize, scale, sub, type Vec3 } from '../anatomy3d/vec';
import { apply, chain, col, cross, length, ry, rz, type M3 } from './math';
import { bodyPrims, partAxis, primCenter, primMinY, surfacePoint, type Body, type Prim } from './rig';
import { expandParts, frameAt, jointPoint, keyAt, keyTimes, type Clip, type Frame, type PropShape, type SolvedProp } from './solve';
import type { DemoArrow, DemoView, Focus, Gauge, GaugeTone, Side, Tone } from './types';

export interface ViewBox {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** A fill gradient in view coordinates (userSpaceOnUse). `fill` stays as the flat fallback. */
export type Gradient =
  | { kind: 'linear'; x1: number; y1: number; x2: number; y2: number; stops: readonly (readonly [number, string])[] }
  | { kind: 'radial'; cx: number; cy: number; r: number; fx: number; fy: number; transform?: string; stops: readonly (readonly [number, string])[] };
export interface DrawItem {
  d: string;
  fill: string;
  stroke?: string;
  sw?: number;
  op?: number;
  grad?: Gradient;
  dash?: string;
}
/** A camera override (degrees), e.g. while the user drags the demo round. */
export interface CamView {
  yaw: number;
  elev: number;
}

export const DEMO_COLORS = {
  near: '#CBD4E0',
  far: '#78859A',
  trunk: '#A9B5C5',
  line: '#05070B',
  prop: '#D8C299',
  metal: '#8E9AAE',
  iron: '#4A5568',
  ironTop: '#5F6C82',
  towel: '#B9C3A2',
  band: '#E9B965',
  belt: '#7C5A44',
  benchTop: '#344157',
  benchSide: '#232D3C',
  wall: '#141B26',
  wallEdge: '#2A3546',
  floor: '#0E131B',
  floorEdge: '#222C3A',
  tone: { pain: '#FF3B5C', mob: '#34E0A1', stab: '#22D3EE' } as Record<Tone, string>,
  gauge: { pain: '#FF3B5C', mob: '#34E0A1', stab: '#22D3EE', warn: '#F5A524' } as Record<GaugeTone, string>,
  gaugeGuide: '#5B677A',
  grid: '#1A2230',
  scapula: '#E3E9F1',
  scapulaEdge: '#2B3646',
  spine: '#4A5669',
  ghost: '#8A97AC',
  arrowEdge: '#05070B',
};

// ─── Camera ─────────────────────────────────────────────────────────────────────────────
export interface Cam {
  r: Vec3;
  u: Vec3;
  d: Vec3;
}
export function camera(view: DemoView | undefined): Cam {
  const yaw = ((view?.yaw ?? -90) * Math.PI) / 180;
  const elev = ((view?.elev ?? 8) * Math.PI) / 180;
  const d: Vec3 = [Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev)];
  const f = scale(d, -1);
  const r = normalize(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  return { r, u, d };
}
type P2 = readonly [number, number];
const proj = (c: Cam, p: Vec3): P2 => [dot(p, c.r), -dot(p, c.u)];
const depth = (c: Cam, p: Vec3): number => dot(p, c.d);

// ─── 2D paths ───────────────────────────────────────────────────────────────────────────
const f2 = (v: number) => (Math.round(v * 100) / 100).toString();
const pt = (p: P2) => `${f2(p[0])} ${f2(p[1])}`;

function circlePath(c: P2, r: number): string {
  return `M${f2(c[0] - r)} ${f2(c[1])}A${f2(r)} ${f2(r)} 0 1 0 ${f2(c[0] + r)} ${f2(c[1])}A${f2(r)} ${f2(r)} 0 1 0 ${f2(c[0] - r)} ${f2(c[1])}Z`;
}

/** Outline of two circles and their outer tangents (the silhouette of a tapered capsule). */
function capsulePath(c1: P2, r1: number, c2: P2, r2: number): string {
  const dx = c2[0] - c1[0];
  const dy = c2[1] - c1[1];
  const d = Math.hypot(dx, dy);
  if (d + Math.min(r1, r2) <= Math.max(r1, r2) + 1e-6) return r1 >= r2 ? circlePath(c1, r1) : circlePath(c2, r2);
  const base = Math.atan2(dy, dx);
  const a = Math.acos(clamp((r1 - r2) / d, -1, 1));
  const at = (c: P2, r: number, ang: number): P2 => [c[0] + r * Math.cos(ang), c[1] + r * Math.sin(ang)];
  const p1a = at(c1, r1, base + a);
  const p2a = at(c2, r2, base + a);
  const p2b = at(c2, r2, base - a);
  const p1b = at(c1, r1, base - a);
  const large2 = 2 * a > Math.PI ? 1 : 0;
  const large1 = 2 * Math.PI - 2 * a > Math.PI ? 1 : 0;
  return `M${pt(p1a)}L${pt(p2a)}A${f2(r2)} ${f2(r2)} 0 ${large2} 0 ${pt(p2b)}L${pt(p1b)}A${f2(r1)} ${f2(r1)} 0 ${large1} 0 ${pt(p1a)}Z`;
}

/** Ellipse from 2D conjugate semi-axes (projection of an ellipsoid or a disk). */
function ellipseFromAxes(c: P2, axes: P2[]): { d: string; rx: number; ry: number; th: number } {
  let a = 0;
  let b = 0;
  let cc = 0;
  for (const q of axes) {
    a += q[0] * q[0];
    b += q[0] * q[1];
    cc += q[1] * q[1];
  }
  const mid = (a + cc) / 2;
  const rad = Math.sqrt(((a - cc) / 2) ** 2 + b * b);
  const l1 = Math.max(1e-6, mid + rad);
  const l2 = Math.max(1e-6, mid - rad);
  const th = 0.5 * Math.atan2(2 * b, a - cc);
  const rx = Math.sqrt(l1);
  const ry = Math.sqrt(l2);
  const e: P2 = [Math.cos(th) * rx, Math.sin(th) * rx];
  const p0: P2 = [c[0] + e[0], c[1] + e[1]];
  const p1: P2 = [c[0] - e[0], c[1] - e[1]];
  const deg = f2((th * 180) / Math.PI);
  const r = `${f2(rx)} ${f2(Math.max(ry, 0.01))} ${deg}`;
  return { d: `M${pt(p0)}A${r} 0 1 ${pt(p1)}A${r} 0 1 ${pt(p0)}Z`, rx, ry, th };
}

function polyPath(ps: P2[], closed = true): string {
  return ps.map((p, i) => `${i ? 'L' : 'M'}${pt(p)}`).join('') + (closed ? 'Z' : '');
}

function hull(points: P2[]): P2[] {
  const ps = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (ps.length < 3) return ps;
  const crossZ = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower: P2[] = [];
  for (const p of ps) {
    while (lower.length >= 2 && crossZ(lower[lower.length - 2] as P2, lower[lower.length - 1] as P2, p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: P2[] = [];
  for (let i = ps.length - 1; i >= 0; i--) {
    const p = ps[i] as P2;
    while (upper.length >= 2 && crossZ(upper[upper.length - 2] as P2, upper[upper.length - 1] as P2, p) <= 0) upper.pop();
    upper.push(p);
  }
  return lower.slice(0, -1).concat(upper.slice(0, -1));
}

// ─── Colours ────────────────────────────────────────────────────────────────────────────
const hexToRgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
];
const NEAR = hexToRgb(DEMO_COLORS.near);
const FAR = hexToRgb(DEMO_COLORS.far);
function mix(t: number): string {
  const c = NEAR.map((n, i) => Math.round((FAR[i] as number) + (n - (FAR[i] as number)) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}
const MIDLINE = new Set(['pelvis', 'abdomen', 'chest', 'neck', 'head', 'jaw']);

// ─── Volume shading ─────────────────────────────────────────────────────────────────────
// Light from the upper left, slightly toward the viewer: in screen space (y down) it comes from LIGHT.
const LIGHT: P2 = [-0.5, -0.866];
/** Brightness k: < 1 darkens, > 1 blends toward white. */
function tint(hex: string, k: number): string {
  const c = hexToRgb(hex);
  const out = k <= 1 ? c.map((v) => v * k) : c.map((v) => v + (255 - v) * Math.min(1, (k - 1) * 1.6));
  return `#${out.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0')).join('')}`;
}
/** Lambert across a cylinder (shadow side → lit side) with a soft highlight and rim falloff. */
const CYLINDER: readonly (readonly [number, number])[] = [
  [0, 0.5],
  [0.18, 0.62],
  [0.42, 0.9],
  [0.66, 1.08],
  [0.84, 1.03],
  [1, 0.8],
];
const SPHERE: readonly (readonly [number, number])[] = [
  [0, 1.14],
  [0.38, 1],
  [0.78, 0.7],
  [1, 0.52],
];
const stopsOf = (base: string, profile: readonly (readonly [number, number])[]) => profile.map(([o, k]) => [o, tint(base, k)] as const);

function sphereGrad(c: P2, r: number, base: string): Gradient {
  return { kind: 'radial', cx: c[0], cy: c[1], r: r * 1.02, fx: c[0] + LIGHT[0] * r * 0.42, fy: c[1] + LIGHT[1] * r * 0.42, stops: stopsOf(base, SPHERE) };
}
function capsuleGrad(c1: P2, r1: number, c2: P2, r2: number, base: string): Gradient {
  const dx = c2[0] - c1[0];
  const dy = c2[1] - c1[1];
  const len = Math.hypot(dx, dy);
  const rm = (r1 + r2) / 2;
  // Seen end-on, a capsule is a ball.
  if (len < rm * 0.6) return sphereGrad([(c1[0] + c2[0]) / 2, (c1[1] + c2[1]) / 2], Math.max(r1, r2), base);
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * LIGHT[0] + ny * LIGHT[1] < 0) {
    nx = -nx;
    ny = -ny;
  }
  const mx = (c1[0] + c2[0]) / 2;
  const my = (c1[1] + c2[1]) / 2;
  return { kind: 'linear', x1: mx - nx * rm, y1: my - ny * rm, x2: mx + nx * rm, y2: my + ny * rm, stops: stopsOf(base, CYLINDER) };
}
function ellipseGrad(c: P2, rx: number, ry: number, th: number, base: string): Gradient {
  // Unit circle → ellipse; the highlight is offset toward the light in the ellipse's own frame.
  const cs = Math.cos(th);
  const sn = Math.sin(th);
  const lx = (LIGHT[0] * cs + LIGHT[1] * sn) * 0.42;
  const ly = (-LIGHT[0] * sn + LIGHT[1] * cs) * 0.42;
  const m = [cs * rx, sn * rx, -sn * Math.max(ry, 0.01), cs * Math.max(ry, 0.01), c[0], c[1]].map(f2).join(' ');
  return { kind: 'radial', cx: 0, cy: 0, r: 1.02, fx: lx, fy: ly, transform: `matrix(${m})`, stops: stopsOf(base, SPHERE) };
}

// ─── Items ──────────────────────────────────────────────────────────────────────────────
interface Sorted {
  z: number;
  item: DrawItem;
}

function primItem(cam: Cam, pr: Prim, fill: string, sw: number, shade: boolean): Sorted {
  const stroke = DEMO_COLORS.line;
  if (pr.k === 'sph') {
    const c = proj(cam, pr.c);
    return { z: depth(cam, pr.c) + (pr.bias ?? 0), item: { d: circlePath(c, pr.r), fill, stroke, sw, ...(shade ? { grad: sphereGrad(c, pr.r, fill) } : {}) } };
  }
  if (pr.k === 'cap') {
    const z = depth(cam, primCenter(pr)) + (pr.bias ?? 0);
    const a = proj(cam, pr.a);
    const b = proj(cam, pr.b);
    return { z, item: { d: capsulePath(a, pr.ra, b, pr.rb), fill, stroke, sw, ...(shade ? { grad: capsuleGrad(a, pr.ra, b, pr.rb, fill) } : {}) } };
  }
  const axes = pr.ax.map((a): P2 => [dot(a, cam.r), -dot(a, cam.u)]);
  const c = proj(cam, pr.c);
  const e = ellipseFromAxes(c, axes);
  return { z: depth(cam, pr.c) + (pr.bias ?? 0), item: { d: e.d, fill, stroke, sw, ...(shade ? { grad: ellipseGrad(c, e.rx, e.ry, e.th, fill) } : {}) } };
}

const PROP_FILL: Record<string, string> = {
  prop: DEMO_COLORS.prop,
  metal: DEMO_COLORS.metal,
  iron: DEMO_COLORS.iron,
  towel: DEMO_COLORS.towel,
  band: DEMO_COLORS.band,
  belt: DEMO_COLORS.belt,
  bench: DEMO_COLORS.benchSide,
  wall: DEMO_COLORS.wall,
};

function boxFaces(cam: Cam, s: Extract<PropShape, { k: 'box' }>, sw: number): DrawItem[] {
  const ax = [0, 1, 2].map((i) => scale([s.R[i] as number, s.R[3 + i] as number, s.R[6 + i] as number], s.half[i] as number));
  const corner = (sx: number, sy: number, sz: number): Vec3 =>
    add(add(add(s.c, scale(ax[0] as Vec3, sx)), scale(ax[1] as Vec3, sy)), scale(ax[2] as Vec3, sz));
  const faces: { n: Vec3; pts: Vec3[] }[] = [];
  for (let i = 0; i < 3; i++) {
    for (const sg of [-1, 1]) {
      const n = scale(normalize(ax[i] as Vec3), sg);
      const pts: Vec3[] = [];
      const others = [0, 1, 2].filter((j) => j !== i);
      const [j, k] = others as [number, number];
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
        const v = [0, 0, 0];
        v[i] = sg;
        v[j] = a;
        v[k] = b;
        pts.push(corner(v[0] as number, v[1] as number, v[2] as number));
      }
      faces.push({ n, pts });
    }
  }
  const out: DrawItem[] = [];
  const isWall = s.tone === 'wall';
  for (const f of faces) {
    const facing = dot(f.n, cam.d);
    if (facing <= 0.02) continue;
    const top = f.n[1] > 0.7;
    const fill = isWall ? DEMO_COLORS.wall : s.tone === 'iron' ? (top ? DEMO_COLORS.ironTop : DEMO_COLORS.iron) : top ? DEMO_COLORS.benchTop : DEMO_COLORS.benchSide;
    out.push({ d: polyPath(f.pts.map((p) => proj(cam, p))), fill, stroke: isWall ? DEMO_COLORS.wallEdge : '#3B4A5F', sw: sw * 0.8 });
  }
  return out;
}

function propItems(cam: Cam, prop: SolvedProp, sw: number, partZ?: Map<string, number>): Sorted[] {
  const out: Sorted[] = [];
  // A prop pressed into a body part sits just behind or just in front of that part.
  const pz = prop.attach ? partZ?.get(prop.attach.part) : undefined;
  const zOverride = pz !== undefined && prop.attach ? pz + (dot(prop.attach.n, cam.d) < 0 ? -0.6 : 0.6) : undefined;
  for (const s of prop.shapes) {
    const fill = PROP_FILL[s.tone] ?? DEMO_COLORS.prop;
    switch (s.k) {
      case 'sph': {
        const c = proj(cam, s.c);
        out.push({ z: zOverride ?? depth(cam, s.c), item: { d: circlePath(c, s.r), fill, stroke: DEMO_COLORS.line, sw, grad: sphereGrad(c, s.r, fill) } });
        break;
      }
      case 'cap': {
        const a = proj(cam, s.a);
        const b = proj(cam, s.b);
        out.push({
          z: zOverride ?? depth(cam, scale(add(s.a, s.b), 0.5)),
          item: { d: capsulePath(a, s.r, b, s.r), fill, stroke: DEMO_COLORS.line, sw, grad: capsuleGrad(a, s.r, b, s.r, fill) },
        });
        break;
      }
      case 'box':
        for (const item of boxFaces(cam, s, sw)) out.push({ z: depth(cam, s.c), item });
        break;
      case 'disc': {
        // Its edge, and the face that is seen.
        const u = normalize(cross(s.n, Math.abs(s.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
        const v = cross(s.n, u);
        const face = (side: number) =>
          Array.from({ length: 24 }, (_, i) => {
            const t = (i / 24) * Math.PI * 2;
            return proj(cam, madd(madd(madd(s.c, s.n, side * s.h), u, Math.cos(t) * s.r), v, Math.sin(t) * s.r));
          });
        const z = depth(cam, s.c);
        out.push({ z, item: { d: polyPath(hull([...face(-1), ...face(1)])), fill, stroke: DEMO_COLORS.line, sw } });
        out.push({ z: z + 0.01, item: { d: polyPath(face(dot(s.n, cam.d) < 0 ? -1 : 1)), fill: s.tone === 'iron' ? DEMO_COLORS.ironTop : fill, stroke: DEMO_COLORS.line, sw: sw * 0.6 } });
        break;
      }
      case 'line': {
        const mid = s.pts[Math.floor(s.pts.length / 2)] as Vec3;
        out.push({ z: depth(cam, mid) + 1, item: { d: polyPath(s.pts.map((p) => proj(cam, p)), !!s.closed), fill: 'none', stroke: fill, sw: s.w } });
        break;
      }
      case 'strip': {
        // The side toward the viewer alone: the far one is behind what it is wrapped round.
        const n = s.pts.length;
        for (let i = 0; i < (s.closed ? n : n - 1); i++) {
          const j = (i + 1) % n;
          if (dot(add(s.out[i] as Vec3, s.out[j] as Vec3), cam.d) <= 0) continue;
          const edge = (k: number, side: number) => proj(cam, madd(s.pts[k] as Vec3, s.across[k] as Vec3, side));
          out.push({ z: depth(cam, s.pts[i] as Vec3) + 8, item: { d: polyPath([edge(i, 1), edge(j, 1), edge(j, -1), edge(i, -1)]), fill, stroke: fill, sw: sw * 0.5 } });
        }
        break;
      }
    }
  }
  return out;
}

function focusItems(cam: Cam, frame: Frame, focus: Focus[], tone: Tone, pulse: number): Sorted[] {
  const out: Sorted[] = [];
  for (const f of focus) {
    const sp = 'anchor' in f.at ? frame.extras.at[f.at.anchor] : f.at;
    if (!sp) continue;
    const { pos, n } = surfacePoint(frame.body, sp);
    const facing = dot(n, cam.d);
    if (facing < -0.35) continue;
    const along = partAxis(frame.body, sp.part);
    const u = normalize(sub(along, scale(n, dot(along, n))));
    const v = normalize(cross(n, u));
    const len = (f.len ?? 9) / 2;
    const wid = (f.wid ?? 6) / 2;
    const c = madd(pos, n, 0.4);
    const color = DEMO_COLORS.tone[f.tone ?? tone];
    const mk = (k: number, op: number): DrawItem => ({
      d: ellipseFromAxes(proj(cam, c), [
        [dot(scale(u, len * k), cam.r), -dot(scale(u, len * k), cam.u)],
        [dot(scale(v, wid * k), cam.r), -dot(scale(v, wid * k), cam.u)],
      ]).d,
      fill: color,
      op,
    });
    const vis = clamp((facing + 0.35) / 0.5, 0, 1);
    const z = depth(cam, c) + 2;
    out.push({ z, item: mk(1.7, 0.22 * vis * (0.6 + 0.4 * pulse)) });
    out.push({ z: z + 0.01, item: mk(1, (0.55 + 0.35 * pulse) * vis) });
  }
  return out;
}

/** Direction of a limb at `deg` (0 = hanging, 180 = straight up) in the gauge's plane — the same
 *  rotation the rig applies to an arm with that abduction in that plane. */
export function gaugeDirection(frame: Frame, g: Gauge, deg: number): Vec3 {
  const right = g.joint.endsWith('R');
  const k = right ? 1 : -1;
  const base = g.joint.startsWith('shoulder') ? frame.body.R.thorax : frame.body.R.pelvis;
  return apply(chain(base, ry(k * (g.plane ?? 0)), rz(-k * deg)), [0, -1, 0]);
}

function gaugeItems(cam: Cam, frame: Frame, gauges: readonly Gauge[], sw: number): DrawItem[] {
  const out: DrawItem[] = [];
  for (const g of gauges) {
    const shoulder = g.joint.startsWith('shoulder');
    const right = g.joint.endsWith('R');
    const c = shoulder ? frame.body.p[right ? 'ghR' : 'ghL'] : frame.body.p[right ? 'hipR' : 'hipL'];
    const r = g.r ?? (shoulder ? 40 : 55);
    const at = (deg: number, rr: number): P2 => proj(cam, madd(c, gaugeDirection(frame, g, deg), rr));
    const arc = (from: number, to: number, rr: number): P2[] => {
      const n = Math.max(2, Math.ceil(Math.abs(to - from) / 3));
      return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, rr));
    };
    out.push({ d: polyPath(arc(0, 180, r), false), fill: 'none', stroke: DEMO_COLORS.gaugeGuide, sw: sw * 0.9, op: 0.55 });
    for (const t of g.ticks ?? []) out.push({ d: polyPath([at(t, r * 0.86), at(t, r * 1.08)], false), fill: 'none', stroke: DEMO_COLORS.gaugeGuide, sw: sw * 1.4, op: 0.9 });
    for (const b of g.bands) {
      const color = DEMO_COLORS.gauge[b.tone ?? 'pain'];
      const band = [...arc(b.from, b.to, r), ...arc(b.to, b.from, r * 0.62)];
      out.push({ d: polyPath(band), fill: color, op: 0.3 });
      out.push({ d: polyPath(band), fill: 'none', stroke: color, sw: sw * 1.1, op: 0.85 });
    }
  }
  return out;
}

// ─── Shoulder blades & spine ─────────────────────────────────────────────────────────────
// The right blade at rest, as points on the chest surface (s down the chest, deg round it: 90 right
// side · 180 spine). Its outline runs superior angle → acromion side → inferior angle; the ridge is
// the spine of the scapula. The left blade mirrors (deg → 360 − deg).
const BLADE = {
  outline: [
    { s: 0.2, deg: 157 },
    { s: 0.17, deg: 144 },
    { s: 0.16, deg: 128 },
    { s: 0.2, deg: 115 },
    { s: 0.29, deg: 117 },
    { s: 0.41, deg: 127 },
    { s: 0.54, deg: 141 },
    { s: 0.66, deg: 152 },
    { s: 0.6, deg: 156 },
    { s: 0.44, deg: 158 },
    { s: 0.3, deg: 158 },
  ],
  /** How far each outline point lifts when the blade wings (inner border and lower tip most). */
  lift: [0.55, 0.25, 0, 0, 0, 0.15, 0.45, 1, 0.95, 0.8, 0.65],
  ridge: [
    { s: 0.29, deg: 158 },
    { s: 0.22, deg: 136 },
    { s: 0.15, deg: 113 },
  ],
  pivot: { s: 0.36, deg: 141 },
};
const CHEST_CM_PER_S = 33;
const CHEST_CM_PER_DEG = 0.22;
const BACK_OUT = 0.35;

/** Arm elevation from hanging (0) to overhead (180), relative to the trunk. */
function armElevation(b: Body, side: Side): number {
  const up = col(b.R.thorax, 1);
  const arm = normalize(sub(b.p[`elbow${side}`], b.p[`gh${side}`]));
  return (Math.acos(clamp(-dot(arm, up), -1, 1)) * 180) / Math.PI;
}

/** Where a rest point of the blade sits now: upward rotation with the arm (≈ 1° per 2.5° of
 *  elevation past 25°), protraction round the ribs, elevation, and winging. */
function bladePoint(b: Body, side: Side, p0: { s: number; deg: number }, lift: number) {
  const elev = armElevation(b, side);
  const up = clamp((elev - 25) * 0.4, 0, 58) * (Math.PI / 180);
  const pro = b.pose[`arm${side}.pro`] ?? 0;
  const raise = b.pose[`arm${side}.elev`] ?? 0;
  const wing = Math.max(0, b.pose[`arm${side}.wing`] ?? 0);
  // Local cm around the pivot: u toward the spine, v downward.
  const u = (p0.deg - BLADE.pivot.deg) * CHEST_CM_PER_DEG;
  const v = (p0.s - BLADE.pivot.s) * CHEST_CM_PER_S;
  const u2 = u * Math.cos(up) - v * Math.sin(up) - pro;
  const v2 = u * Math.sin(up) + v * Math.cos(up) - raise;
  const deg = BLADE.pivot.deg + u2 / CHEST_CM_PER_DEG;
  return surfacePoint(b, {
    part: 'chest',
    s: clamp(BLADE.pivot.s + v2 / CHEST_CM_PER_S, 0.02, 0.98),
    deg: side === 'R' ? deg : 360 - deg,
    out: BACK_OUT + wing * lift,
  });
}

type SurfaceHit = ReturnType<typeof surfacePoint>;

/** One shoulder blade on the back now: outline, the ridge of its spine, rings between its pivot and
 *  the outline (`rings[k][i]` sits fraction (k+1)/(n+1) of the way from the pivot to outline point i —
 *  for a fill that follows the curve of the back), and whether it wings (a fault). */
export function bladeShape(b: Body, side: Side, rings = 0): { outline: SurfaceHit[]; ridge: SurfaceHit[]; pivot: SurfaceHit; rings: SurfaceHit[][]; fault: boolean } {
  const outline = BLADE.outline.map((p0, i) => bladePoint(b, side, p0, BLADE.lift[i] ?? 0));
  const ridge = BLADE.ridge.map((p0, i) => bladePoint(b, side, p0, i === 0 ? 0.65 : 0.2));
  const pivot = bladePoint(b, side, BLADE.pivot, 0);
  const inner: SurfaceHit[][] = [];
  for (let k = 1; k <= rings; k++) {
    const t = k / (rings + 1);
    inner.push(
      BLADE.outline.map((p0, i) =>
        bladePoint(b, side, { s: BLADE.pivot.s + (p0.s - BLADE.pivot.s) * t, deg: BLADE.pivot.deg + (p0.deg - BLADE.pivot.deg) * t }, (BLADE.lift[i] ?? 0) * t),
      ),
    );
  }
  return { outline, ridge, pivot, rings: inner, fault: Math.max(0, b.pose[`arm${side}.wing`] ?? 0) > 0.4 };
}

/** Points down the middle of the back (the spine), chest then lower back. */
export function spineDots(b: Body): SurfaceHit[] {
  return [
    ...[0.02, 0.2, 0.4, 0.6, 0.8, 0.97].map((s) => surfacePoint(b, { part: 'chest', s, deg: 180, out: 0.3 })),
    ...[0.25, 0.5, 0.75, 0.96].map((s) => surfacePoint(b, { part: 'abdomen', s, deg: 180, out: 0.3 })),
  ];
}

function backItems(cam: Cam, b: Body, sw: number): Sorted[] {
  const out: Sorted[] = [];
  for (const side of ['R', 'L'] as const) {
    const { outline: pts, ridge, fault } = bladeShape(b, side);
    const facing = pts.reduce((sum, q) => sum + dot(q.n, cam.d), 0) / pts.length;
    if (facing < 0.08) continue;
    const vis = clamp((facing - 0.08) / 0.3, 0, 1);
    const c = scale(pts.reduce((acc, q) => add(acc, q.pos), [0, 0, 0] as Vec3), 1 / pts.length);
    const z = depth(cam, c) + 1;
    const edge = fault ? DEMO_COLORS.gauge.warn : DEMO_COLORS.scapulaEdge;
    out.push({ z, item: { d: polyPath(pts.map((q) => proj(cam, q.pos))), fill: fault ? DEMO_COLORS.gauge.warn : DEMO_COLORS.scapula, op: (fault ? 0.45 : 0.5) * vis } });
    out.push({ z: z + 0.01, item: { d: polyPath(pts.map((q) => proj(cam, q.pos))), fill: 'none', stroke: edge, sw: sw * (fault ? 1.8 : 1.3), op: 0.95 * vis } });
    out.push({ z: z + 0.02, item: { d: polyPath(ridge.map((q) => proj(cam, q.pos)), false), fill: 'none', stroke: edge, sw: sw * 1.5, op: 0.85 * vis } });
  }
  // The spine: a dotted line down the middle of the back.
  const spinePts = spineDots(b);
  let run: typeof spinePts = [];
  const flush = () => {
    if (run.length > 1) {
      const mid = run[Math.floor(run.length / 2)]!.pos;
      out.push({
        z: depth(cam, mid) + 1,
        item: { d: polyPath(run.map((q) => proj(cam, q.pos)), false), fill: 'none', stroke: DEMO_COLORS.spine, sw: sw * 2.2, op: 0.75, dash: `0 ${f2(sw * 4.2)}` },
      });
    }
    run = [];
  };
  for (const q of spinePts) {
    if (dot(q.n, cam.d) > 0.15) run.push(q);
    else flush();
  }
  flush();
  return out;
}

// ─── Arrows ─────────────────────────────────────────────────────────────────────────────
const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** Tail and tip of a push / pull arrow in this frame. */
export function arrowEnds(frame: Frame, a: DemoArrow): [Vec3, Vec3] {
  const b = frame.body;
  const p = 'part' in a.at ? surfacePoint(b, a.at).pos : jointPoint(b, a.at.joint);
  const R = a.frame === 'thorax' ? b.R.thorax : a.frame === 'pelvis' ? b.R.pelvis : a.frame === 'head' ? b.R.head : I3;
  const dir = normalize(apply(R, a.dir));
  const len = a.len ?? 22;
  return a.style === 'pull' ? [madd(p, dir, 1.5), madd(p, dir, 1.5 + len)] : [madd(p, dir, -(len + 1.5)), madd(p, dir, -1.5)];
}

function arrowItems(cam: Cam, frame: Frame, arrows: readonly DemoArrow[], keyIndex: number, sw: number): DrawItem[] {
  const out: DrawItem[] = [];
  for (const a of arrows) {
    if (a.keys && !a.keys.includes(keyIndex)) continue;
    const [tail3, tip3] = arrowEnds(frame, a);
    const tail = proj(cam, tail3);
    const tip = proj(cam, tip3);
    const dx = tip[0] - tail[0];
    const dy = tip[1] - tail[1];
    const L = Math.hypot(dx, dy);
    const color = DEMO_COLORS.gauge[a.tone ?? 'warn'];
    const head = Math.min(L * 0.5, sw * 13);
    if (L < sw * 3) {
      // Pointing straight at (or away from) the camera: a target ring instead.
      out.push({ d: circlePath(tip, sw * 4), fill: 'none', stroke: color, sw: sw * 2, op: 0.95 });
      continue;
    }
    const ux = dx / L;
    const uy = dy / L;
    const base: P2 = [tip[0] - ux * head, tip[1] - uy * head];
    const wing: P2 = [-uy * head * 0.6, ux * head * 0.6];
    const shaft = `M${pt(tail)}L${pt(base)}`;
    const tri = polyPath([tip, [base[0] + wing[0], base[1] + wing[1]], [base[0] - wing[0], base[1] - wing[1]]]);
    out.push({ d: shaft, fill: 'none', stroke: DEMO_COLORS.arrowEdge, sw: sw * 6.6, op: 0.85 });
    out.push({ d: shaft, fill: 'none', stroke: color, sw: sw * 4 });
    out.push({ d: tri, fill: color, stroke: DEMO_COLORS.arrowEdge, sw: sw * 1.1 });
  }
  return out;
}

// ─── Ghost of a key pose ────────────────────────────────────────────────────────────────
const ghostCache = new WeakMap<Clip, Prim[]>();
/** The body at a key pose (solved once per clip) — drawn faintly as the ghost. */
export function ghostPrims(clip: Clip, key: number): Prim[] {
  let g = ghostCache.get(clip);
  if (!g) {
    const t = keyTimes(clip)[key] ?? 0;
    g = bodyPrims(frameAt(clip, t).body);
    ghostCache.set(clip, g);
  }
  return g;
}

function floorItems(cam: Cam, frame: Frame, prims: Prim[]): DrawItem[] {
  const rh = normalize([cam.r[0], 0, cam.r[2]]);
  const dh = normalize([cam.d[0], 0, cam.d[2]]);
  const c: Vec3 = [frame.body.p.root[0], 0, frame.body.p.root[2]];
  // Far edge 260 cm behind (a soft horizon line); near edge far enough to leave the picture.
  const corners = [
    madd(madd(c, rh, -900), dh, -260),
    madd(madd(c, rh, 900), dh, -260),
    madd(madd(c, rh, 900), dh, 1200),
    madd(madd(c, rh, -900), dh, 1200),
  ].map((p) => proj(cam, p));
  const items: DrawItem[] = [{ d: polyPath(corners), fill: DEMO_COLORS.floor, stroke: DEMO_COLORS.floorEdge, sw: 0.6 }];
  // A floor grid (30 cm) around the body: depth and direction stay readable from any angle.
  const g0x = Math.round(c[0] / 30) * 30;
  const g0z = Math.round(c[2] / 30) * 30;
  const grid: string[] = [];
  for (let i = -5; i <= 5; i++) {
    grid.push(`M${pt(proj(cam, [g0x + i * 30, 0, g0z - 150]))}L${pt(proj(cam, [g0x + i * 30, 0, g0z + 150]))}`);
    grid.push(`M${pt(proj(cam, [g0x - 150, 0, g0z + i * 30]))}L${pt(proj(cam, [g0x + 150, 0, g0z + i * 30]))}`);
  }
  items.push({ d: grid.join(''), fill: 'none', stroke: DEMO_COLORS.grid, sw: 0.7 });
  // Soft contact shadows under whatever is close to the floor.
  const ring = (center: Vec3, r: number): P2[] => {
    const out: P2[] = [];
    for (let i = 0; i < 10; i++) {
      const t = (i / 10) * Math.PI * 2;
      out.push(proj(cam, [center[0] + Math.cos(t) * r, 0, center[2] + Math.sin(t) * r]));
    }
    return out;
  };
  const parts: string[] = [];
  for (const pr of prims) {
    if (primMinY(pr) > 4) continue;
    let pts: P2[];
    if (pr.k === 'sph') pts = ring(pr.c, pr.r * 1.1);
    else if (pr.k === 'cap') pts = [...ring(pr.a, pr.ra * 1.1), ...ring(pr.b, pr.rb * 1.1)];
    else {
      const rx = Math.hypot(pr.ax[0][0], pr.ax[1][0], pr.ax[2][0]);
      const rz = Math.hypot(pr.ax[0][2], pr.ax[1][2], pr.ax[2][2]);
      pts = [];
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * Math.PI * 2;
        pts.push(proj(cam, [pr.c[0] + Math.cos(t) * rx, 0, pr.c[2] + Math.sin(t) * rz]));
      }
    }
    parts.push(polyPath(hull(pts)));
  }
  for (const prop of frame.props) {
    if (prop.under || prop.minY > 4) continue;
    for (const s of prop.shapes) {
      if (s.k === 'sph') parts.push(polyPath(hull(ring(s.c, s.r))));
      if (s.k === 'cap') parts.push(polyPath(hull([...ring(s.a, s.r), ...ring(s.b, s.r)])));
    }
  }
  if (parts.length) items.push({ d: parts.join(''), fill: '#000000', op: 0.38 });
  return items;
}

export interface DrawOptions {
  /** Look from here instead of the demo's own camera (degrees). */
  cam?: CamView;
  /** Volume shading as gradients (default true). */
  shade?: boolean;
}

/** The demo's camera, or an override (e.g. while the user drags it round). */
export const cameraFor = (clip: Clip, cv?: CamView): Cam => camera(cv ? { ...clip.spec.view, yaw: cv.yaw, elev: cv.elev } : clip.spec.view);

/** Everything to draw for one frame, back to front. */
export function drawFrame(clip: Clip, frame: Frame, view: ViewBox, time: number, tone: Tone, opts: DrawOptions = {}): DrawItem[] {
  const cam = cameraFor(clip, opts.cam);
  const shade = opts.shade ?? true;
  const sw = view.h / 260;
  const prims = bodyPrims(frame.body, { detailHands: view.h < 95 });
  const items: DrawItem[] = [];
  if (clip.spec.ground !== 'none') items.push(...floorItems(cam, frame, prims));
  // Supports (walls, benches) first; then body, small props, focus glow in depth order. A table
  // top hides whatever sits below it (thighs under the table), so that part is drawn first.
  for (const p of frame.props) if (p.under) for (const s of propItems(cam, p, sw)) items.push(s.item);
  if (clip.spec.gauges?.length) items.push(...gaugeItems(cam, frame, clip.spec.gauges, sw));
  const keyIndex = keyAt(clip, time).index;
  if (clip.spec.ghost !== undefined && clip.spec.ghost !== keyIndex) {
    for (const pr of ghostPrims(clip, clip.spec.ghost)) {
      const g = primItem(cam, pr, 'none', sw, false).item;
      items.push({ d: g.d, fill: 'none', stroke: DEMO_COLORS.ghost, sw: sw * 0.9, op: 0.45, dash: `${f2(sw * 2.4)} ${f2(sw * 2)}` });
    }
  }
  const slabs = frame.props.filter((p) => p.slabTop !== undefined);
  const slabTop = slabs.length ? Math.min(...slabs.map((p) => p.slabTop as number)) : Infinity;
  const trunkZ = depth(cam, frame.body.p.thor);
  const below: Sorted[] = [];
  const sorted: Sorted[] = [];
  for (const pr of prims) {
    const z = depth(cam, primCenter(pr));
    const fill = pr.fill ?? (MIDLINE.has(pr.part) ? DEMO_COLORS.trunk : mix(clamp((z - trunkZ + 13) / 20, 0, 1)));
    (primMaxY(pr) < slabTop - 0.5 ? below : sorted).push(primItem(cam, pr, fill, sw, shade));
  }
  const partZ = new Map<string, number>();
  for (const pr of prims) if (!partZ.has(pr.part) && pr.k === 'cap') partZ.set(pr.part, depth(cam, primCenter(pr)));
  for (const pr of prims) if (!partZ.has(pr.part)) partZ.set(pr.part, depth(cam, primCenter(pr)));
  for (const p of frame.props)
    if (!p.under && p.slabTop === undefined)
      for (const it of propItems(cam, p, sw, partZ)) (primTopBelow(p, slabTop) ? below : sorted).push(it);
  const pulse = 0.5 + 0.5 * Math.sin((time * Math.PI * 2) / 1.6);
  sorted.push(...backItems(cam, frame.body, sw));
  sorted.push(...focusItems(cam, frame, clip.spec.focus, tone, pulse));
  below.sort((a, b) => a.z - b.z);
  sorted.sort((a, b) => a.z - b.z);
  for (const s of below) items.push(s.item);
  for (const p of slabs) for (const s of propItems(cam, p, sw)) items.push(s.item);
  for (const s of sorted) items.push(s.item);
  if (clip.spec.arrows?.length) items.push(...arrowItems(cam, frame, clip.spec.arrows, keyIndex, sw));
  return items;
}

/** Small props entirely below a table top are hidden under it too. */
function primTopBelow(p: SolvedProp, slabTop: number): boolean {
  if (!Number.isFinite(slabTop)) return false;
  let top = -Infinity;
  for (const s of p.shapes) {
    if (s.k === 'sph') top = Math.max(top, s.c[1] + s.r);
    else if (s.k === 'cap') top = Math.max(top, s.a[1] + s.r, s.b[1] + s.r);
    else return false;
  }
  return top < slabTop - 0.5;
}

function primMaxY(pr: Prim): number {
  if (pr.k === 'sph') return pr.c[1] + pr.r;
  if (pr.k === 'cap') return Math.max(pr.a[1] + pr.ra, pr.b[1] + pr.rb);
  return pr.c[1] + Math.hypot(pr.ax[0][1], pr.ax[1][1], pr.ax[2][1]);
}

// ─── Framing ────────────────────────────────────────────────────────────────────────────
function primBounds(cam: Cam, pr: Prim, acc: number[]) {
  const grow = (p: P2, r: number) => {
    acc[0] = Math.min(acc[0] as number, p[0] - r);
    acc[1] = Math.min(acc[1] as number, p[1] - r);
    acc[2] = Math.max(acc[2] as number, p[0] + r);
    acc[3] = Math.max(acc[3] as number, p[1] + r);
  };
  if (pr.k === 'sph') grow(proj(cam, pr.c), pr.r);
  else if (pr.k === 'cap') {
    grow(proj(cam, pr.a), pr.ra);
    grow(proj(cam, pr.b), pr.rb);
  } else {
    const e = ellipseFromAxes(proj(cam, pr.c), pr.ax.map((a): P2 => [dot(a, cam.r), -dot(a, cam.u)]));
    grow(proj(cam, pr.c), e.rx);
  }
}

interface Samples {
  prims: Prim[][];
  props: SolvedProp[][];
  arrows: Vec3[];
}
const sampleCache = new WeakMap<Clip, Samples>();
/** The body (and props, and arrow ends) at the key poses and through the loop — solved once per
 *  clip, so framing from a new camera angle is only a projection. */
function samplesOf(clip: Clip): Samples {
  let s = sampleCache.get(clip);
  if (s) return s;
  const times = [...keyTimes(clip)];
  for (let i = 0; i < 10; i++) times.push((clip.duration * (i + 0.5)) / 10);
  s = samplesAt(clip, times);
  sampleCache.set(clip, s);
  return s;
}
function samplesAt(clip: Clip, times: readonly number[]): Samples {
  const frames = times.map((t) => ({ t, fr: frameAt(clip, t) }));
  const arrows: Vec3[] = [];
  for (const { t, fr } of frames)
    for (const a of clip.spec.arrows ?? []) if (!a.keys || a.keys.includes(keyAt(clip, t).index)) arrows.push(...arrowEnds(fr, a));
  return { prims: frames.map(({ fr }) => bodyPrims(fr.body)), props: frames.map(({ fr }) => fr.props), arrows };
}

/** A fixed view box for the whole loop (no camera jitter), fitted to `aspect` = width / height.
 *  `only`: close round the pose at that time instead (thumbnails). */
export function frameView(clip: Clip, aspect: number, cv?: CamView, only?: number): ViewBox {
  const cam = cameraFor(clip, cv);
  const crop = expandParts(clip.spec.view?.crop as string[] | undefined);
  const acc = [Infinity, Infinity, -Infinity, -Infinity];
  const smp = only === undefined ? samplesOf(clip) : samplesAt(clip, [only]);
  smp.prims.forEach((prims, i) => {
    for (const pr of prims) if (!crop.size || crop.has(pr.part)) primBounds(cam, pr, acc);
    if (!crop.size)
      for (const p of smp.props[i] ?? [])
        for (const s of p.shapes) {
          if (s.k === 'sph') primBounds(cam, { k: 'sph', part: 'chest', c: s.c, r: s.r }, acc);
          if (s.k === 'cap' && p.spec.kind !== 'bar' && p.spec.kind !== 'post') primBounds(cam, { k: 'cap', part: 'chest', a: s.a, ra: s.r, b: s.b, rb: s.r }, acc);
          if (s.k === 'box' && s.tone === 'iron' && p.spec.kind !== 'post') primBounds(cam, { k: 'sph', part: 'chest', c: s.c, r: s.half[1] }, acc);
          if (s.k === 'disc') primBounds(cam, { k: 'sph', part: 'chest', c: s.c, r: s.r }, acc);
          // Where a long band is hooked on; a thumbnail stays close to the body.
          if (s.k === 'line' && only === undefined && p.spec.kind === 'band' && (p.spec.via || p.spec.wide)) for (const c of s.pts) primBounds(cam, { k: 'sph', part: 'chest', c, r: 4 }, acc);
        }
  });
  for (const a of smp.arrows) primBounds(cam, { k: 'sph', part: 'chest', c: a, r: 2 }, acc);
  const [x0, y0, x1, y1] = acc as [number, number, number, number];
  const pad = only === undefined ? (clip.spec.view?.pad ?? 0.1) : 0.05;
  let w = (x1 - x0) * (1 + 2 * pad);
  let h = (y1 - y0) * (1 + 2 * pad);
  // Room under the feet for the floor line.
  const cx = (x0 + x1) / 2;
  let cy = (y0 + y1) / 2;
  if (w / h > aspect) h = w / aspect;
  else w = h * aspect;
  if (clip.spec.ground !== 'none' && !crop.size) cy += h * 0.03;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** A complete SVG document (used by checks and screenshots). */
/** SVG markup for drawn items: gradient defs (ids prefixed with `idPrefix`) and paths. */
export function svgItems(items: DrawItem[], idPrefix = 'g'): string {
  const defs: string[] = [];
  const paths = items.map((i, k) => {
    let fill = i.fill;
    if (i.grad) {
      const id = `${idPrefix}${k}`;
      const stops = i.grad.stops.map(([o, c]) => `<stop offset="${f2(o)}" stop-color="${c}"/>`).join('');
      defs.push(
        i.grad.kind === 'linear'
          ? `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${f2(i.grad.x1)}" y1="${f2(i.grad.y1)}" x2="${f2(i.grad.x2)}" y2="${f2(i.grad.y2)}">${stops}</linearGradient>`
          : `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${f2(i.grad.cx)}" cy="${f2(i.grad.cy)}" r="${f2(i.grad.r)}" fx="${f2(i.grad.fx)}" fy="${f2(i.grad.fy)}"${
              i.grad.transform ? ` gradientTransform="${i.grad.transform}"` : ''
            }>${stops}</radialGradient>`,
      );
      fill = `url(#${id})`;
    }
    const stroke = i.stroke ? ` stroke="${i.stroke}" stroke-width="${f2(i.sw ?? 1)}" stroke-linejoin="round" stroke-linecap="round"` : '';
    const dash = i.dash ? ` stroke-dasharray="${i.dash}"` : '';
    return `<path d="${i.d}" fill="${fill}"${stroke}${dash}${i.op !== undefined ? ` opacity="${f2(i.op)}"` : ''}/>`;
  });
  return `${defs.length ? `<defs>${defs.join('')}</defs>` : ''}${paths.join('')}`;
}

/** A complete SVG document (used by checks and screenshots). */
export function svgDocument(items: DrawItem[], view: ViewBox, px: [number, number], background = '#0A0E15'): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px[0]}" height="${px[1]}" viewBox="${f2(view.x)} ${f2(view.y)} ${f2(view.w)} ${f2(view.h)}"><rect x="${f2(view.x)}" y="${f2(view.y)}" width="${f2(view.w)}" height="${f2(view.h)}" fill="${background}"/>${svgItems(items)}</svg>`;
}

export const _test = { capsulePath, ellipseFromAxes, length };
