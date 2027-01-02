/**
 * A solved demo frame as a 3D scene for the GL renderer (src/demo/gl): the same body, props, back
 * details, arrows, gauges and ghost the SVG drawing shows, as lit primitives — ellipsoids, tapered
 * capsules, boxes and a few triangle shapes — plus the glowing target areas, the floor's contact
 * shadows and the camera. Pure (no GL): scripts/check-demo3d.ts runs it for every demo in Node.
 */
import { add, clamp, dot, madd, normalize, scale, sub, type Vec3 } from '../anatomy3d/vec';
import { DEMO_COLORS, arrowEnds, bladeShape, cameraFor, gaugeDirection, ghostPrims, spineDots, type Cam, type CamView } from './draw';
import { skinOf } from './human/skin';
import { cross } from './math';
import { bodyPrims, partAxis, primCenter, primMinY, surfacePoint, type Body, type Prim } from './rig';
import { frameAt, keyAt, keyTimes, type Clip, type Frame, type PropShape } from './solve';
import type { Tone } from './types';

/** sRGB colour, 0…1 per channel. */
export type RGB = readonly [number, number, number];

interface Look {
  color: RGB;
  alpha?: number;
  /** Takes part in the target-area glow (the body). */
  glow?: boolean;
  /** Flat colour, no lighting (gauges, arrows). */
  unlit?: boolean;
  /** Drawn on top of everything, no depth test (arrows). */
  over?: boolean;
  /** Painted on the body: shows through up to a couple of cm of skin (shoulder blades, spine). */
  decal?: boolean;
}
export type Shape3D =
  | (Look & { k: 'ell'; c: Vec3; ax: readonly [Vec3, Vec3, Vec3] })
  | (Look & { k: 'cap'; a: Vec3; b: Vec3; ra: number; rb: number })
  | (Look & { k: 'box'; c: Vec3; ax: readonly [Vec3, Vec3, Vec3] })
  /** Triangle list: every three points make a triangle; `n` (optional) gives a normal per point. */
  | (Look & { k: 'tri'; pts: Vec3[]; n?: Vec3[] });

/** A glowing target area on the body: centre on the skin, axes along / across the part and out of it. */
export interface Glow {
  c: Vec3;
  u: Vec3;
  v: Vec3;
  n: Vec3;
  /** Half length along u, half width along v (cm). */
  len: number;
  wid: number;
  color: RGB;
}
/** A contact shadow on the floor: a capsule's footprint (a → b, radius r) whose lowest point is `h` cm up. */
export interface Shadow {
  a: Vec3;
  b: Vec3;
  r: number;
  h: number;
}
/** The skinned human body: one 3×4 matrix per segment (src/demo/human), and the ghost pose's. */
export interface HumanPose {
  bones: Float32Array;
  ghost: Float32Array | null;
}
export interface Scene3D {
  cam: Cam;
  /** The body as a skinned human (else the body is among `shapes`, as the mannequin's primitives). */
  human: HumanPose | null;
  shapes: Shape3D[];
  glows: Glow[];
  shadows: Shadow[];
  /** Floor under the body (null when hanging free). */
  floor: { center: Vec3 } | null;
  /** 0…1, for the glow's breathing. */
  pulse: number;
}

export const MAX_GLOWS = 4;
export const MAX_SHADOWS = 24;

const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
const mixRGB = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Colours of the 3D mannequin and its world (sRGB). */
export const COLORS3D = {
  near: hex('#CCD5E1'),
  far: hex('#96A2B4'),
  trunk: hex('#B5C0CE'),
  bench: hex('#3C4A60'),
  wall: hex('#1B2432'),
  glass: hex('#7F93B2'),
  prop: hex(DEMO_COLORS.prop),
  metal: hex('#B4BECC'),
  iron: hex('#566176'),
  towel: hex(DEMO_COLORS.towel),
  band: hex(DEMO_COLORS.band),
  belt: hex(DEMO_COLORS.belt),
  scapula: hex(DEMO_COLORS.scapula),
  scapulaEdge: hex('#6F7B8E'),
  spine: hex('#56627A'),
  ghost: hex(DEMO_COLORS.ghost),
  gaugeGuide: hex(DEMO_COLORS.gaugeGuide),
  arrowEdge: hex(DEMO_COLORS.arrowEdge),
  tone: { pain: hex(DEMO_COLORS.tone.pain), mob: hex(DEMO_COLORS.tone.mob), stab: hex(DEMO_COLORS.tone.stab) } as Record<Tone, RGB>,
  gauge: {
    pain: hex(DEMO_COLORS.gauge.pain),
    mob: hex(DEMO_COLORS.gauge.mob),
    stab: hex(DEMO_COLORS.gauge.stab),
    warn: hex(DEMO_COLORS.gauge.warn),
  } as Record<string, RGB>,
};

const MIDLINE = new Set(['pelvis', 'abdomen', 'chest', 'neck', 'head', 'jaw']);

function primShape(pr: Prim, look: Look): Shape3D {
  if (pr.k === 'sph') {
    const r = pr.r;
    return { k: 'ell', c: pr.c, ax: [[r, 0, 0], [0, r, 0], [0, 0, r]], ...look };
  }
  if (pr.k === 'cap') return { k: 'cap', a: pr.a, b: pr.b, ra: pr.ra, rb: pr.rb, ...look };
  return { k: 'ell', c: pr.c, ax: pr.ax, ...look };
}

function primShadow(pr: Prim): Shadow {
  const h = Math.max(0, primMinY(pr));
  if (pr.k === 'sph') return { a: pr.c, b: pr.c, r: pr.r, h };
  if (pr.k === 'cap') return { a: pr.a, b: pr.b, r: Math.max(pr.ra, pr.rb), h };
  // Ellipsoid: a capsule along its longer horizontal extent.
  const rx = Math.hypot(pr.ax[0][0], pr.ax[1][0], pr.ax[2][0]);
  const rz = Math.hypot(pr.ax[0][2], pr.ax[1][2], pr.ax[2][2]);
  const long = Math.abs(rx - rz);
  const dir: Vec3 = rx > rz ? [long, 0, 0] : [0, 0, long];
  return { a: sub(pr.c, dir), b: add(pr.c, dir), r: Math.min(rx, rz), h };
}

/** Thin tube along a polyline. */
function polyline(out: Shape3D[], pts: Vec3[], r: number, look: Look, closed = false): void {
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) out.push({ k: 'cap', a: pts[i] as Vec3, b: pts[(i + 1) % pts.length] as Vec3, ra: r, rb: r, ...look });
}

/** A weight plate. */
function disc(s: Extract<PropShape, { k: 'disc' }>, color: RGB): Shape3D {
  const u = normalize(cross(s.n, Math.abs(s.n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const v = cross(s.n, u);
  const SIDES = 24;
  const way = Array.from({ length: SIDES }, (_, i): Vec3 => add(scale(u, Math.cos((i / SIDES) * Math.PI * 2)), scale(v, Math.sin((i / SIDES) * Math.PI * 2))));
  const pts: Vec3[] = [];
  const n: Vec3[] = [];
  const faces = [-1, 1].map((side) => ({ c: madd(s.c, s.n, side * s.h), n: scale(s.n, side) }));
  for (let i = 0; i < SIDES; i++) {
    const a = way[i] as Vec3;
    const b = way[(i + 1) % SIDES] as Vec3;
    const [near, far] = faces.map((f) => [madd(f.c, a, s.r), madd(f.c, b, s.r)]) as [[Vec3, Vec3], [Vec3, Vec3]];
    for (const [f, edge] of [[faces[0]!, near], [faces[1]!, far]] as const) {
      pts.push(f.c, ...edge);
      n.push(f.n, f.n, f.n);
    }
    pts.push(near[0], near[1], far[1], near[0], far[1], far[0]);
    n.push(a, b, b, a, b, a);
  }
  return { k: 'tri', pts, n, color };
}

/** How thick a flat band is (cm): enough to be seen edge-on. */
const THICK = 0.9;
/** A flat band: its outer and inner side and both edges. */
function strip(s: Extract<PropShape, { k: 'strip' }>, color: RGB): Shape3D {
  const pts: Vec3[] = [];
  const n: Vec3[] = [];
  const at = s.pts.map((p, i) => {
    const w = s.across[i] as Vec3;
    const out = s.out[i] as Vec3;
    const far = madd(p, out, THICK);
    return { in: [sub(p, w), add(p, w)], far: [sub(far, w), add(far, w)], out, way: normalize(w) } as const;
  });
  const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, na: Vec3, nb: Vec3) => {
    pts.push(a, b, c, a, c, d);
    n.push(na, na, nb, na, nb, nb);
  };
  for (let i = 0; i < (s.closed ? at.length : at.length - 1); i++) {
    const a = at[i]!;
    const b = at[(i + 1) % at.length]!;
    quad(a.far[0], a.far[1], b.far[1], b.far[0], a.out, b.out);
    quad(a.in[0], a.in[1], b.in[1], b.in[0], scale(a.out, -1), scale(b.out, -1));
    quad(a.in[1], a.far[1], b.far[1], b.in[1], a.way, b.way);
    quad(a.in[0], a.far[0], b.far[0], b.in[0], scale(a.way, -1), scale(b.way, -1));
  }
  return { k: 'tri', pts, n, color };
}

/** A wall between the viewer and the body is drawn as glass, with an outline: 1 = solid … GLASS. */
const GLASS = 0.14;
function wallAlpha(s: PropShape, cam: Cam): number {
  if (s.k !== 'box' || s.tone !== 'wall') return 1;
  // The wall's local z points away from the body.
  return clamp(1 - 7 * (s.R[2] * cam.d[0] + s.R[5] * cam.d[1] + s.R[8] * cam.d[2]), GLASS, 1);
}

function propShapes(out: Shape3D[], s: PropShape, cam: Cam): void {
  const color = s.tone === 'metal' ? COLORS3D.metal : s.tone === 'iron' ? COLORS3D.iron : s.tone === 'towel' ? COLORS3D.towel : s.tone === 'band' ? COLORS3D.band : s.tone === 'belt' ? COLORS3D.belt : s.tone === 'bench' ? COLORS3D.bench : s.tone === 'wall' ? COLORS3D.wall : COLORS3D.prop;
  switch (s.k) {
    case 'sph':
      out.push({ k: 'ell', c: s.c, ax: [[s.r, 0, 0], [0, s.r, 0], [0, 0, s.r]], color });
      break;
    case 'cap':
      out.push({ k: 'cap', a: s.a, b: s.b, ra: s.r, rb: s.r, color });
      break;
    case 'box': {
      const ax = [0, 1, 2].map((i) => scale([s.R[i] as number, s.R[3 + i] as number, s.R[6 + i] as number], s.half[i] as number)) as [Vec3, Vec3, Vec3];
      const alpha = wallAlpha(s, cam);
      // From solid to glass as the camera goes behind it.
      const glass = (1 - alpha) / (1 - GLASS);
      out.push({ k: 'box', c: s.c, ax, color: glass > 0 ? mixRGB(color, COLORS3D.glass, glass) : color, ...(alpha < 1 ? { alpha } : {}) });
      if (alpha < 1) {
        // The edges of its face toward the body.
        const face = sub(s.c, ax[2]);
        const corner = (i: number, j: number): Vec3 => madd(madd(face, ax[0], i), ax[1], j);
        polyline(out, [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], 0.45, { color: COLORS3D.glass, unlit: true, alpha: 0.5 * glass }, true);
      }
      break;
    }
    case 'disc':
      out.push(disc(s, color));
      break;
    case 'line':
      // Bands and straps: a tube about as thick as the SVG stroke.
      polyline(out, s.pts, Math.max(0.35, s.w * 0.28), { color }, !!s.closed);
      break;
    case 'strip':
      out.push(strip(s, color));
      break;
  }
}

function propShadow(s: PropShape): Shadow | null {
  switch (s.k) {
    case 'sph':
      return { a: s.c, b: s.c, r: s.r, h: Math.max(0, s.c[1] - s.r) };
    case 'cap':
      return { a: s.a, b: s.b, r: s.r, h: Math.max(0, Math.min(s.a[1], s.b[1]) - s.r) };
    case 'disc': {
      const flat = scale(normalize(cross(s.n, [0, 1, 0])), s.r * 0.7);
      return { a: sub(s.c, flat), b: add(s.c, flat), r: 3, h: Math.max(0, s.c[1] - s.r) };
    }
    case 'box': {
      const ax = [0, 1, 2].map((i) => scale([s.R[i] as number, s.R[3 + i] as number, s.R[6 + i] as number], s.half[i] as number));
      const bottom = s.c[1] - ax.reduce((m, v) => m + Math.abs(v[1]), 0);
      if (s.tone === 'wall') return null;
      // The box's footprint as a capsule along its longer horizontal axis.
      const horiz = ax.map((v): Vec3 => [v[0], 0, v[2]]).sort((p, q) => Math.hypot(q[0], q[2]) - Math.hypot(p[0], p[2]));
      const long = horiz[0] as Vec3;
      const short = Math.hypot((horiz[1] as Vec3)[0], (horiz[1] as Vec3)[2]);
      const L = Math.hypot(long[0], long[2]);
      const k = L > short ? (L - short) / L : 0;
      return { a: madd(s.c, long, -k), b: madd(s.c, long, k), r: short, h: Math.max(0, bottom) };
    }
    default:
      return null;
  }
}

export interface Scene3DOptions {
  cam?: CamView;
  /** Fingers (close-up crops). */
  detailHands?: boolean;
  /** Draw the body as the skinned human (default) rather than the mannequin. */
  mannequin?: boolean;
}

/** Does the demo move the shoulder blades (elevate, protract or wing them)? On the human body the blades
 *  are drawn only then — elsewhere the skin says enough. */
const scapularClips = new WeakMap<Clip, boolean>();
function movesBlades(clip: Clip): boolean {
  let v = scapularClips.get(clip);
  if (v === undefined) {
    v = clip.keys.some((k) =>
      (['R', 'L'] as const).some((s) => Math.abs(k.flat[`arm${s}.pro`] ?? 0) >= 2 || Math.abs(k.flat[`arm${s}.elev`] ?? 0) >= 3 || (k.flat[`arm${s}.wing`] ?? 0) > 0),
    );
    scapularClips.set(clip, v);
  }
  return v;
}

/** The ghost key's pose, solved once per clip. */
const ghostBodies = new WeakMap<Clip, Body>();
function ghostBody(clip: Clip, key: number): Body {
  let b = ghostBodies.get(clip);
  if (!b) {
    b = frameAt(clip, keyTimes(clip)[key] ?? 0).body;
    ghostBodies.set(clip, b);
  }
  return b;
}

/** Everything the GL renderer draws for one frame. */
export function scene3d(clip: Clip, frame: Frame, time: number, tone: Tone, opts: Scene3DOptions = {}): Scene3D {
  const cam = cameraFor(clip, opts.cam);
  const shapes: Shape3D[] = [];
  const shadows: Shadow[] = [];
  const body = frame.body;
  const prims = bodyPrims(body, { detailHands: !!opts.detailHands });
  const trunkZ = dot(body.p.thor, cam.d);
  const human = !opts.mannequin;

  // The body: the skinned human, or the mannequin — near limbs lighter than far ones (as in the
  // drawing), the face's own colours. Either way the mannequin's primitives cast the contact shadows.
  for (const pr of prims) {
    if (!human) {
      const z = dot(primCenter(pr), cam.d);
      const color = pr.fill ? hex(pr.fill) : MIDLINE.has(pr.part) ? COLORS3D.trunk : mixRGB(COLORS3D.far, COLORS3D.near, clamp((z - trunkZ + 13) / 20, 0, 1));
      shapes.push(primShape(pr, { color, glow: !pr.fill }));
    }
    if (primMinY(pr) < 30) shadows.push(primShadow(pr));
  }

  // Props.
  for (const p of frame.props)
    for (const s of p.shapes) {
      propShapes(shapes, s, cam);
      if (p.minY < 30) {
        const sh = propShadow(s);
        if (sh) shadows.push(sh);
      }
    }

  // Shoulder blades and the spine on the back: a fill that follows the back, an edge, the ridge. On the
  // human, only the blades and only in demos that move them, faint, as if seen through the skin.
  const blades = !human || movesBlades(clip);
  for (const side of blades ? (['R', 'L'] as const) : []) {
    const blade = bladeShape(body, side, 2);
    const rings = [blade.rings[0], blade.rings[1], blade.outline].filter((r): r is NonNullable<typeof r> => !!r);
    const pts: Vec3[] = [];
    const ns: Vec3[] = [];
    const tri = (p: { pos: Vec3; n: Vec3 }, q: { pos: Vec3; n: Vec3 }, r: { pos: Vec3; n: Vec3 }) => {
      pts.push(p.pos, q.pos, r.pos);
      ns.push(p.n, q.n, r.n);
    };
    const m = blade.outline.length;
    const first = rings[0] as NonNullable<(typeof rings)[number]>;
    for (let i = 0; i < m; i++) tri(blade.pivot, first[i] as (typeof first)[number], first[(i + 1) % m] as (typeof first)[number]);
    for (let k = 0; k + 1 < rings.length; k++) {
      const a = rings[k] as NonNullable<(typeof rings)[number]>;
      const b = rings[k + 1] as NonNullable<(typeof rings)[number]>;
      for (let i = 0; i < m; i++) {
        const j = (i + 1) % m;
        tri(a[i] as (typeof a)[number], b[i] as (typeof b)[number], b[j] as (typeof b)[number]);
        tri(a[i] as (typeof a)[number], b[j] as (typeof b)[number], a[j] as (typeof a)[number]);
      }
    }
    const fill = blade.fault ? COLORS3D.gauge.warn! : COLORS3D.scapula;
    const edge = blade.fault ? COLORS3D.gauge.warn! : COLORS3D.scapulaEdge;
    shapes.push({ k: 'tri', pts, n: ns, color: fill, alpha: blade.fault ? 0.55 : human ? 0.4 : 0.6, decal: human });
    polyline(shapes, blade.outline.map((q) => madd(q.pos, q.n, 0.15)), blade.fault ? 0.4 : 0.22, { color: edge, decal: human, ...(human && !blade.fault ? { alpha: 0.75 } : {}) }, true);
    polyline(shapes, blade.ridge.map((q) => madd(q.pos, q.n, 0.2)), 0.3, { color: edge, decal: human, ...(human && !blade.fault ? { alpha: 0.75 } : {}) });
  }
  if (!human)
    for (const q of spineDots(body)) shapes.push({ k: 'ell', c: madd(q.pos, q.n, 0.1), ax: [[0.6, 0, 0], [0, 0.6, 0], [0, 0, 0.6]], color: COLORS3D.spine });

  // Angle gauges at the shoulder or hip: a guide arc, ticks and the bands (behind the body, unlit).
  for (const g of clip.spec.gauges ?? []) {
    const shoulder = g.joint.startsWith('shoulder');
    const right = g.joint.endsWith('R');
    const c = shoulder ? body.p[right ? 'ghR' : 'ghL'] : body.p[right ? 'hipR' : 'hipL'];
    const r = g.r ?? (shoulder ? 40 : 55);
    const at = (deg: number, rr: number): Vec3 => madd(c, gaugeDirection(frame, g, deg), rr);
    const arc = (from: number, to: number, rr: number): Vec3[] => {
      const n = Math.max(2, Math.ceil(Math.abs(to - from) / 4));
      return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, rr));
    };
    polyline(shapes, arc(0, 180, r), 0.35, { color: COLORS3D.gaugeGuide, unlit: true, alpha: 0.6 });
    for (const t of g.ticks ?? []) shapes.push({ k: 'cap', a: at(t, r * 0.86), b: at(t, r * 1.08), ra: 0.45, rb: 0.45, color: COLORS3D.gaugeGuide, unlit: true });
    for (const b of g.bands) {
      const color = COLORS3D.gauge[b.tone ?? 'pain'] ?? COLORS3D.gauge.pain!;
      const outer = arc(b.from, b.to, r);
      const inner = arc(b.from, b.to, r * 0.62);
      const pts: Vec3[] = [];
      for (let i = 0; i + 1 < outer.length; i++) {
        pts.push(outer[i] as Vec3, outer[i + 1] as Vec3, inner[i + 1] as Vec3);
        pts.push(outer[i] as Vec3, inner[i + 1] as Vec3, inner[i] as Vec3);
      }
      shapes.push({ k: 'tri', pts, color, alpha: 0.32, unlit: true });
      polyline(shapes, [...outer, ...[...inner].reverse()], 0.3, { color, unlit: true, alpha: 0.9 }, true);
    }
  }

  // Ghost of a key pose: the same primitives, faint.
  const keyIndex = keyAt(clip, time).index;
  const showGhost = clip.spec.ghost !== undefined && clip.spec.ghost !== keyIndex;
  if (showGhost && !human)
    for (const pr of ghostPrims(clip, clip.spec.ghost as number)) shapes.push(primShape(pr, { color: COLORS3D.ghost, alpha: 0.2 }));

  // Push / pull arrows, on top of everything.
  for (const a of clip.spec.arrows ?? []) {
    if (a.keys && !a.keys.includes(keyIndex)) continue;
    const [tail, tip] = arrowEnds(frame, a);
    const dir = sub(tip, tail);
    const L = Math.hypot(dir[0], dir[1], dir[2]);
    if (L < 1e-3) continue;
    const head = Math.min(L * 0.45, 7);
    const base = madd(tip, scale(dir, 1 / L), -head);
    const color = COLORS3D.gauge[a.tone ?? 'warn'] ?? COLORS3D.gauge.warn!;
    shapes.push({ k: 'cap', a: tail, b: base, ra: 1.35, rb: 1.35, color: COLORS3D.arrowEdge, unlit: true, over: true });
    shapes.push({ k: 'cap', a: base, b: tip, ra: 3.4, rb: 0.5, color: COLORS3D.arrowEdge, unlit: true, over: true });
    shapes.push({ k: 'cap', a: tail, b: base, ra: 0.9, rb: 0.9, color, unlit: true, over: true });
    shapes.push({ k: 'cap', a: base, b: madd(tip, scale(dir, 1 / L), -0.6), ra: 2.8, rb: 0.2, color, unlit: true, over: true });
  }

  // Target areas.
  const glows: Glow[] = [];
  for (const f of clip.spec.focus) {
    if (glows.length >= MAX_GLOWS) break;
    const sp = 'anchor' in f.at ? frame.extras.at[f.at.anchor] : f.at;
    if (!sp) continue;
    const { pos, n } = surfacePoint(body, sp);
    const along = partAxis(body, sp.part);
    const u = normalize(sub(along, scale(n, dot(along, n))));
    const v = normalize(cross(n, u));
    glows.push({ c: pos, u, v, n, len: (f.len ?? 9) / 2, wid: (f.wid ?? 6) / 2, color: COLORS3D.tone[f.tone ?? tone] });
  }

  // The contact shadows nearest the floor matter most.
  shadows.sort((p, q) => p.h - q.h);
  return {
    cam,
    human: human
      ? { bones: skinOf(body).all(), ghost: showGhost ? skinOf(ghostBody(clip, clip.spec.ghost as number)).all() : null }
      : null,
    shapes,
    glows,
    shadows: shadows.slice(0, MAX_SHADOWS),
    floor: clip.spec.ground === 'none' ? null : { center: [body.p.root[0], 0, body.p.root[2]] },
    pulse: 0.5 + 0.5 * Math.sin((time * Math.PI * 2) / 1.6),
  };
}
