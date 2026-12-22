/**
 * Turns a DemoSpec into a playable clip: interpolates the key poses, then for every frame places
 * the body (balance → floor/hang → pin), plants locked hands/feet with IK, reaches self-massage
 * hands to their spot and attaches the props.
 */
import { add, clamp, lerp, madd, normalize, scale, smoothstep, sub, type Vec3 } from '../anatomy3d/vec';
import { apply, col, cross, dot, fromCols, length, mul, type M3 } from './math';
import {
  bodyPrims,
  extrasOf,
  fk,
  flatten,
  partAxis,
  primCenter,
  primMinY,
  setArm,
  setLeg,
  surfacePoint,
  translateBody,
  type Body,
  type FlatPose,
  type PoseExtras,
  type Prim,
} from './rig';
import type { BodyPart, DemoSpec, JointName, Limb, PartAlias, PointRef, PropSpec, Reach, Side, SurfacePoint } from './types';

// ─── Part groups ────────────────────────────────────────────────────────────────────────
const ALIASES: Record<PartAlias, BodyPart[]> = {
  feet: ['footR', 'footL', 'toesR', 'toesL'],
  toes: ['toesR', 'toesL'],
  heels: ['footR', 'footL'],
  hands: ['handR', 'handL'],
  knees: ['kneeR', 'kneeL', 'shankR', 'shankL'],
  forearms: ['forearmR', 'forearmL'],
  back: ['chest', 'abdomen', 'pelvis', 'glutes'],
  butt: ['glutes', 'pelvis'],
  body: [],
};
/** Expands aliases. Unknown names are kept (they may be prop ids). An empty result = everything. */
export function expandParts(names: readonly string[] | undefined): Set<string> {
  const out = new Set<string>();
  for (const n of names ?? []) {
    if (n === 'body') return new Set();
    const al = ALIASES[n as PartAlias];
    if (al) al.forEach((p) => out.add(p));
    else out.add(n);
  }
  return out;
}

// ─── Props in 3D ────────────────────────────────────────────────────────────────────────
export type PropTone = 'prop' | 'metal' | 'towel' | 'band' | 'bench' | 'wall';
export type PropShape =
  | { k: 'sph'; c: Vec3; r: number; tone: PropTone }
  | { k: 'cap'; a: Vec3; b: Vec3; r: number; tone: PropTone }
  | { k: 'box'; c: Vec3; R: M3; half: Vec3; tone: PropTone }
  | { k: 'line'; pts: Vec3[]; w: number; tone: PropTone; closed?: boolean };

export interface SolvedProp {
  id: string;
  spec: PropSpec;
  shapes: PropShape[];
  /** Lowest point (for floor contact); Infinity when it never rests on the floor. */
  minY: number;
  /** Draw before the body (walls, benches, the floor-side of things). */
  under: boolean;
  /** Table tops: body parts below this height are hidden under the slab. */
  slabTop?: number;
  /** Body-attached props: the part pressed and the outward normal there (drawn behind or in
   *  front of that part depending on which side faces the camera). */
  attach?: { part: BodyPart; n: Vec3 };
}

export interface Frame {
  body: Body;
  props: SolvedProp[];
  extras: PoseExtras;
}

interface Ref {
  pin?: Vec3;
  /** Tilts found on the first key for `once` balances. */
  tilt?: Tilt;
  root: Vec3;
  yawR: M3;
  locks: Partial<Record<Limb, { pos: Vec3; R: M3 }>>;
  fixed: Map<number, SolvedProp>;
}

interface ClipKey {
  flat: FlatPose;
  extras: PoseExtras;
  dur: number;
  hold: number;
  cue?: string;
}

export interface Clip {
  spec: DemoSpec;
  keys: ClipKey[];
  /** Start time of each key's move. */
  starts: number[];
  duration: number;
  ref: Ref;
}

const FIXED_KINDS = new Set<PropSpec['kind']>(['wall', 'bar', 'box']);

// ─── Points ─────────────────────────────────────────────────────────────────────────────
/** World position of a named joint (palms and the top of the head included). */
export function jointPoint(b: Body, j: JointName): Vec3 {
  const palm = (s: Side) => add(b.p[`wrist${s}`], apply(b.R[`hand${s}`], [0, -8, 2.6]));
  switch (j) {
    case 'palmR':
      return palm('R');
    case 'palmL':
      return palm('L');
    case 'palms':
      return scale(add(palm('R'), palm('L')), 0.5);
    case 'headTop':
      return add(b.p.headC, apply(b.R.head, [0, 11.5, 0]));
    default:
      return b.p[j];
  }
}

function groupPrims(prims: Prim[], names: readonly string[] | undefined): Prim[] {
  const set = expandParts(names);
  return set.size ? prims.filter((p) => set.has(p.part)) : prims;
}

function lowestUnder(prims: Prim[], names: readonly string[]): Vec3 {
  const sel = groupPrims(prims, names);
  let best: Prim | undefined;
  let y = Infinity;
  for (const p of sel) {
    const m = primMinY(p);
    if (m < y) {
      y = m;
      best = p;
    }
  }
  const c = best ? primCenter(best) : ([0, 0, 0] as Vec3);
  return [c[0], y, c[2]];
}

interface Ctx {
  body: Body;
  prims: Prim[];
  extras: PoseExtras;
  ref?: Ref;
  props?: Map<string, SolvedProp>;
}

function resolvePoint(ctx: Ctx, pr: PointRef): { pos: Vec3; n: Vec3 } {
  if ('part' in pr) return surfacePoint(ctx.body, pr);
  if ('anchor' in pr) {
    const sp = ctx.extras.at[pr.anchor];
    if (!sp) throw new Error(`demo: unknown anchor "${pr.anchor}"`);
    return surfacePoint(ctx.body, sp);
  }
  if ('joint' in pr) return { pos: jointPoint(ctx.body, pr.joint), n: [0, 1, 0] };
  if ('below' in pr) {
    const prop = pr.below.map((n) => ctx.props?.get(n)).find((p) => p);
    if (prop) {
      const s0 = prop.shapes[0];
      const c = s0 && (s0.k === 'sph' || s0.k === 'box') ? s0.c : s0 && s0.k === 'cap' ? scale(add(s0.a, s0.b), 0.5) : ([0, 0, 0] as Vec3);
      return { pos: [c[0], prop.minY, c[2]], n: [0, -1, 0] };
    }
    return { pos: lowestUnder(ctx.prims, pr.below), n: [0, -1, 0] };
  }
  const ref = ctx.ref;
  if (!ref) return { pos: pr.rel, n: [0, 1, 0] };
  return { pos: add(ref.root, apply(ref.yawR, pr.rel)), n: [0, 1, 0] };
}

const horizontal = (v: Vec3): Vec3 => {
  const h: Vec3 = [v[0], 0, v[2]];
  return length(h) < 1e-4 ? [0, 0, 1] : normalize(h);
};
/** Walls stand square to the body: the horizontal body axis (front/back/left/right) closest to `v`. */
function snapToBody(b: Body, v: Vec3): Vec3 {
  const Y = yawFrame(b);
  const h = horizontal(v);
  let best: Vec3 = h;
  let bestDot = -Infinity;
  for (const i of [0, 2] as const)
    for (const sg of [-1, 1]) {
      const axis = scale(col(Y, i), sg);
      const d = dot(axis, h);
      if (d > bestDot) {
        bestDot = d;
        best = axis;
      }
    }
  return best;
}
/** The body's heading on the floor: x = its left, z = its front (or, lying down, toward the feet/head). */
const yawFrame = (b: Body): M3 => {
  const z = col(b.R.pelvis, 2);
  if (Math.abs(z[1]) < 0.7) {
    const zh = horizontal(z);
    return fromCols(cross([0, 1, 0], zh), [0, 1, 0], zh);
  }
  const x = horizontal(col(b.R.pelvis, 0));
  return fromCols(x, [0, 1, 0], cross(x, [0, 1, 0]));
};

// ─── Props ──────────────────────────────────────────────────────────────────────────────
function attachOf(ctx: Ctx, at: PointRef, n: Vec3): SolvedProp['attach'] {
  const part = 'part' in at ? at.part : 'anchor' in at ? ctx.extras.at[at.anchor]?.part : undefined;
  return part ? { part, n } : undefined;
}

function solveProp(ctx: Ctx, spec: PropSpec, index: number): SolvedProp {
  const sp = solvePropShapes(ctx, spec, index);
  if (spec.kind === 'ball' || spec.kind === 'roller' || spec.kind === 'towel') {
    const { n } = resolvePoint(ctx, spec.at);
    return { ...sp, attach: attachOf(ctx, spec.at, n) };
  }
  return sp;
}

function solvePropShapes(ctx: Ctx, spec: PropSpec, index: number): SolvedProp {
  const id = ('id' in spec && spec.id) || `prop${index}`;
  const mk = (shapes: PropShape[], under: boolean, rests = true): SolvedProp => ({
    id,
    spec,
    shapes,
    under,
    minY: rests ? Math.min(...shapes.map(shapeMinY)) : Infinity,
  });
  switch (spec.kind) {
    case 'ball': {
      const r = spec.r ?? 3.2;
      const { pos, n } = resolvePoint(ctx, spec.at);
      const c = madd(pos, n, r * 0.92);
      if (!spec.pair) return mk([{ k: 'sph', c, r, tone: 'prop' }], false);
      const part = 'part' in spec.at ? spec.at.part : 'anchor' in spec.at ? ctx.extras.at[spec.at.anchor]?.part : undefined;
      const across = part ? normalize(cross(partAxis(ctx.body, part), n)) : ([1, 0, 0] as Vec3);
      return mk(
        [
          { k: 'sph', c: madd(c, across, spec.pair), r, tone: 'prop' },
          { k: 'sph', c: madd(c, across, -spec.pair), r, tone: 'prop' },
        ],
        false,
      );
    }
    case 'roller':
    case 'towel': {
      const r = spec.r ?? (spec.kind === 'roller' ? 7.5 : 3.2);
      const len = spec.len ?? (spec.kind === 'roller' ? 45 : 32);
      const { pos, n } = resolvePoint(ctx, spec.at);
      const part = 'part' in spec.at ? spec.at.part : 'anchor' in spec.at ? ctx.extras.at[spec.at.anchor]?.part : undefined;
      const axisP = part ? partAxis(ctx.body, part) : ([0, 0, 1] as Vec3);
      const dir = spec.along === 'along' ? axisP : normalize(cross(axisP, n));
      const c = madd(pos, n, r * 0.9);
      return mk([{ k: 'cap', a: madd(c, dir, -len / 2 + r), b: madd(c, dir, len / 2 - r), r, tone: spec.kind === 'roller' ? 'prop' : 'towel' }], false);
    }
    case 'wall': {
      let pos: Vec3;
      let n: Vec3;
      if ('prop' in spec.touch) {
        const other = ctx.props?.get(spec.touch.prop);
        const ball = other?.shapes[0];
        if (!other || !ball || ball.k === 'box' || ball.k === 'line') throw new Error(`demo: wall needs prop "${spec.touch.prop}" first`);
        const c = ball.k === 'sph' ? ball.c : scale(add(ball.a, ball.b), 0.5);
        n = snapToBody(ctx.body, sub(c, ctx.body.p.thor));
        pos = madd(c, n, ball.r);
      } else {
        const r = resolvePoint(ctx, spec.touch);
        pos = r.pos;
        n = snapToBody(ctx.body, r.n);
      }
      if (spec.face) {
        const Y = yawFrame(ctx.body);
        n = { front: col(Y, 2), back: scale(col(Y, 2), -1), left: col(Y, 0), right: scale(col(Y, 0), -1) }[spec.face];
      }
      if (spec.gap) pos = madd(pos, n, spec.gap);
      const t = cross([0, 1, 0], n);
      const R = fromCols(t, [0, 1, 0], n);
      const c: Vec3 = [pos[0] + n[0] * 5, 115, pos[2] + n[2] * 5];
      return mk([{ k: 'box', c, R, half: [95, 115, 5], tone: 'wall' }], true, false);
    }
    case 'bar': {
      const { pos } = resolvePoint(ctx, spec.at);
      const x = horizontal(col(ctx.body.R.pelvis, 0));
      const half = (spec.len ?? 110) / 2;
      return mk([{ k: 'cap', a: madd(pos, x, -half), b: madd(pos, x, half), r: 1.7, tone: 'metal' }], false, false);
    }
    case 'box': {
      const { pos } = resolvePoint(ctx, spec.top);
      const R = spec.turn ? mul(yawFrame(ctx.body), rotY(spec.turn)) : yawFrame(ctx.body);
      const [w, d] = spec.size;
      if (spec.height) {
        const slab: PropShape = { k: 'box', c: [pos[0], pos[1] - spec.height / 2, pos[2]], R, half: [w / 2, spec.height / 2, d / 2], tone: 'bench' };
        const legH = Math.max(0, pos[1] - spec.height);
        const leg: PropShape = { k: 'box', c: [pos[0], legH / 2, pos[2]], R, half: [3, legH / 2, 3], tone: 'bench' };
        return { ...mk(legH > 1 ? [leg, slab] : [slab], false, false), slabTop: pos[1] };
      }
      const h = Math.max(1, pos[1]);
      return mk([{ k: 'box', c: [pos[0], h / 2, pos[2]], R, half: [w / 2, h / 2, d / 2], tone: 'bench' }], true, false);
    }
    case 'band': {
      const a = resolvePoint(ctx, spec.from).pos;
      const b = resolvePoint(ctx, spec.to).pos;
      const mid = madd(scale(add(a, b), 0.5), [0, -1, 0], 0.03 * length(sub(b, a)));
      const pts: Vec3[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        // Quadratic Bézier a → mid → b.
        pts.push(add(add(scale(a, (1 - t) * (1 - t)), scale(mid, 2 * t * (1 - t))), scale(b, t * t)));
      }
      return mk([{ k: 'line', pts, w: 1.1, tone: 'band' }], false, false);
    }
    case 'loop': {
      const s = spec.hand;
      const R = ctx.body.R[`hand${s}`];
      const w = ctx.body.p[`wrist${s}`];
      const spread = clamp(ctx.body.pose[`arm${s}.spread`] ?? 0, 0, 1);
      const c = add(w, apply(R, [0, -13.5, 0.2]));
      const ax = scale(col(R, 0), 4.6 + 2.2 * spread);
      const az = scale(col(R, 2), 1.7);
      const pts: Vec3[] = [];
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2;
        pts.push(add(add(c, scale(ax, Math.cos(t))), scale(az, Math.sin(t))));
      }
      return mk([{ k: 'line', pts, w: 0.9, tone: 'band', closed: true }], false, false);
    }
    case 'dumbbell': {
      const s = spec.hand;
      const R = ctx.body.R[`hand${s}`];
      const grip = jointPoint(ctx.body, s === 'R' ? 'palmR' : 'palmL');
      const thumbSide = scale(col(R, 0), s === 'R' ? -1 : 1);
      if (spec.lever) {
        const end = madd(grip, thumbSide, 24);
        return mk(
          [
            { k: 'cap', a: madd(grip, thumbSide, -3), b: end, r: 1.3, tone: 'metal' },
            { k: 'sph', c: end, r: 4.2, tone: 'metal' },
          ],
          false,
        );
      }
      return mk(
        [
          { k: 'cap', a: madd(grip, thumbSide, -8), b: madd(grip, thumbSide, 8), r: 1.3, tone: 'metal' },
          { k: 'sph', c: madd(grip, thumbSide, -9.5), r: 4.2, tone: 'metal' },
          { k: 'sph', c: madd(grip, thumbSide, 9.5), r: 4.2, tone: 'metal' },
        ],
        false,
      );
    }
  }
}

function rotY(deg: number): M3 {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
}

function shapeMinY(s: PropShape): number {
  switch (s.k) {
    case 'sph':
      return s.c[1] - s.r;
    case 'cap':
      return Math.min(s.a[1], s.b[1]) - s.r;
    case 'box': {
      const ext = Math.abs(s.R[3] * s.half[0]) + Math.abs(s.R[4] * s.half[1]) + Math.abs(s.R[5] * s.half[2]);
      return s.c[1] - ext;
    }
    case 'line':
      return Math.min(...s.pts.map((p) => p[1]));
  }
}

function translateProp(p: SolvedProp, d: Vec3): SolvedProp {
  const shapes = p.shapes.map((s): PropShape => {
    switch (s.k) {
      case 'sph':
        return { ...s, c: add(s.c, d) };
      case 'cap':
        return { ...s, a: add(s.a, d), b: add(s.b, d) };
      case 'box':
        return { ...s, c: add(s.c, d) };
      case 'line':
        return { ...s, pts: s.pts.map((q) => add(q, d)) };
    }
  });
  return { ...p, shapes, minY: p.minY + d[1] };
}

/** Body-attached props (balls, rollers…) — needed while placing the body. */
function attachedProps(ctx: Ctx, spec: DemoSpec): SolvedProp[] {
  const out: SolvedProp[] = [];
  (spec.props ?? []).forEach((p, i) => {
    if (p.kind === 'ball' || p.kind === 'roller' || p.kind === 'towel') out.push(solveProp(ctx, p, i));
  });
  return out;
}

// ─── Placing the body ───────────────────────────────────────────────────────────────────
function supportMinY(prims: Prim[], props: SolvedProp[], names: readonly string[] | undefined): number {
  const set = expandParts(names);
  let m = Infinity;
  for (const p of prims) if (!set.size || set.has(p.part)) m = Math.min(m, primMinY(p));
  for (const p of props) if (!set.size || set.has(p.id)) m = Math.min(m, p.minY);
  return m;
}

type Tilt = { pitch?: number; roll?: number; twist?: number };

function placeBody(spec: DemoSpec, flat: FlatPose, extras: PoseExtras, ref?: Ref): { body: Body; attached: SolvedProp[]; tilt: Tilt } {
  const build = (extra: Tilt) => {
    const body = fk(flat, extra);
    const prims = bodyPrims(body);
    const attached = attachedProps({ body, prims, extras }, spec);
    return { body, prims, attached };
  };
  const all = spec.balance ? (Array.isArray(spec.balance) ? spec.balance : [spec.balance]) : [];
  // `once` balances reuse the tilt found on the first key.
  const tilt: Tilt = {};
  if (ref?.tilt) for (const b of all) if (b.once) tilt[b.axis ?? 'pitch'] = ref.tilt[b.axis ?? 'pitch'];
  const balances = ref?.tilt ? all.filter((b) => !b.once) : all;
  let cur = build(tilt);
  // One balance: a 1-D root solve. Several: a few rounds of coordinate descent.
  for (let round = 0; round < (balances.length > 1 ? 2 : 1); round++) {
    for (const bal of balances) {
      const axis = bal.axis ?? 'pitch';
      const range = bal.range ?? 30;
      const offset = bal.offset ?? 0;
      const base = tilt[axis] ?? 0;
      const f = (d: number) => {
        const t = build({ ...tilt, [axis]: d });
        return { d, v: supportMinY(t.prims, t.attached, bal.a) - supportMinY(t.prims, t.attached, bal.b) - offset, t };
      };
      // Illinois (regula falsi) — converges in a handful of evaluations.
      let lo = base - range;
      let hi = base + range;
      const A = f(lo);
      const B = f(hi);
      let best = Math.abs(A.v) < Math.abs(B.v) ? A : B;
      if (Math.sign(A.v) !== Math.sign(B.v)) {
        let fa = A.v;
        let fb = B.v;
        let side = 0;
        for (let i = 0; i < 12 && Math.abs(best.v) > 0.05; i++) {
          const x = (lo * fb - hi * fa) / (fb - fa);
          const C = f(x);
          if (Math.abs(C.v) < Math.abs(best.v)) best = C;
          if (Math.sign(C.v) === Math.sign(fb)) {
            hi = x;
            fb = C.v;
            if (side === -1) fa /= 2;
            side = -1;
          } else {
            lo = x;
            fa = C.v;
            if (side === 1) fb /= 2;
            side = 1;
          }
        }
      }
      tilt[axis] = best.d;
      cur = best.t;
    }
  }
  let dy = 0;
  if (spec.hang) dy = spec.hang.y - jointPoint(cur.body, spec.hang.joint)[1];
  else if (spec.ground !== 'none') dy = (spec.supportY ?? 0) - supportMinY(cur.prims, cur.attached, spec.support);
  const d: Vec3 = [0, dy, 0];
  return { body: translateBody(cur.body, d), attached: cur.attached.map((p) => translateProp(p, d)), tilt };
}

function pinPoint(spec: DemoSpec, body: Body, extras: PoseExtras): Vec3 | undefined {
  const pin = spec.pin;
  if (!pin) return undefined;
  if (Array.isArray(pin)) {
    const sel = groupPrims(bodyPrims(body), pin as string[]);
    if (!sel.length) return undefined;
    let acc: Vec3 = [0, 0, 0];
    for (const p of sel) acc = add(acc, primCenter(p));
    return scale(acc, 1 / sel.length);
  }
  return resolvePoint({ body, prims: [], extras }, pin as PointRef).pos;
}

const POLE: Record<NonNullable<Reach['elbow']>, Vec3> = {
  down: [0, -1, 0.2],
  out: [1, -0.4, 0],
  back: [0, -0.4, -1],
  up: [0, 1, 0],
  front: [0, -0.3, 1],
};

function reachArm(body: Body, side: Side, reach: Reach): void {
  const { pos, n } = surfacePoint(body, reach);
  const tool = reach.tool ?? 'fingers';
  const stand = tool === 'fingers' ? 14.5 : tool === 'thumb' ? 9 : tool === 'fist' ? 9.5 : 4;
  // Fingers/thumb/fist press straight in; a flat palm lies along the part.
  const axisIn = scale(n, -1);
  const along = partAxis(body, reach.part);
  const handDir = tool === 'palm' ? normalize(sub(along, scale(n, dot(along, n)))) : axisIn;
  const wrist = tool === 'palm' ? madd(madd(pos, n, stand), handDir, -7) : madd(pos, n, stand);
  // Hand frame: fingers along −Y, palm normal = Z, X = Y × Z (right-handed for both hands).
  const Y = scale(handDir, -1);
  let Z: Vec3 = tool === 'palm' ? axisIn : cross(handDir, along);
  Z = sub(Z, scale(Y, dot(Z, Y)));
  if (length(Z) < 1e-3) Z = normalize(cross(Y, [0, 1, 0.3]));
  Z = normalize(Z);
  const R = fromCols(cross(Y, Z), Y, Z);
  const poleLocal = POLE[reach.elbow ?? 'down'];
  const sideFlip: Vec3 = [poleLocal[0] * (side === 'R' ? -1 : 1), poleLocal[1], poleLocal[2]];
  const pole = add(body.p[`gh${side}`], scale(apply(body.R.thorax, sideFlip), 30));
  setArm(body, side, wrist, R, pole);
}

function solveFrame(clip: { spec: DemoSpec; ref?: Ref }, flat: FlatPose, extras: PoseExtras, recording?: Ref): Frame {
  const { spec } = clip;
  const ref = recording ?? clip.ref;
  const placed = placeBody(spec, flat, extras, recording ? undefined : ref);
  if (recording) recording.tilt = placed.tilt;
  let body = placed.body;

  // Pin horizontally to where the first key put it.
  const pp = pinPoint(spec, body, extras);
  if (pp && ref) {
    if (recording) recording.pin = pp;
    else if (ref.pin) body = translateBody(body, [ref.pin[0] - pp[0], 0, ref.pin[2] - pp[2]]);
  }
  body = { p: { ...body.p }, R: { ...body.R }, pose: body.pose };

  // Planted limbs.
  for (const limb of spec.lock ?? []) {
    const side: Side = limb.endsWith('R') ? 'R' : 'L';
    const isArm = limb.startsWith('arm');
    const endKey = isArm ? (`wrist${side}` as const) : (`ankle${side}` as const);
    const frameKey = isArm ? (`hand${side}` as const) : (`foot${side}` as const);
    if (recording) {
      recording.locks[limb] = { pos: body.p[endKey], R: body.R[frameKey] };
      continue;
    }
    const target = ref?.locks[limb];
    if (!target) continue;
    const midKey = isArm ? (`elbow${side}` as const) : (`knee${side}` as const);
    const rootKey = isArm ? (`gh${side}` as const) : (`hip${side}` as const);
    const pole = add(body.p[midKey], scale(sub(body.p[midKey], scale(add(body.p[rootKey], body.p[endKey]), 0.5)), 2));
    if (isArm) setArm(body, side, target.pos, target.R, pole);
    else setLeg(body, side, target.pos, target.R, pole);
  }

  // Self-massage reaches.
  if (extras.reachR) reachArm(body, 'R', extras.reachR);
  if (extras.reachL) reachArm(body, 'L', extras.reachL);

  // Props: body-attached ones are re-solved on the final body; fixed ones come from the first key.
  const prims = bodyPrims(body);
  const props = new Map<string, SolvedProp>();
  const ctx: Ctx = { body, prims, extras, ref, props };
  const solved: SolvedProp[] = [];
  (spec.props ?? []).forEach((p, i) => {
    let sp: SolvedProp;
    if (FIXED_KINDS.has(p.kind) && !recording && ref?.fixed.has(i)) sp = ref.fixed.get(i) as SolvedProp;
    else sp = solveProp(ctx, p, i);
    if (recording && FIXED_KINDS.has(p.kind)) recording.fixed.set(i, sp);
    props.set(sp.id, sp);
    solved.push(sp);
  });
  return { body, props: solved, extras };
}

// ─── Clips ──────────────────────────────────────────────────────────────────────────────
export function prepareClip(spec: DemoSpec): Clip {
  if (!spec.keys.length) throw new Error('demo: no keys');
  const keys: ClipKey[] = spec.keys.map((k) => ({
    flat: flatten(k.pose),
    extras: extrasOf(k.pose),
    dur: Math.max(0.05, k.dur),
    hold: Math.max(0, k.hold ?? 0),
    cue: k.cue,
  }));
  const starts: number[] = [];
  let t = 0;
  for (const k of keys) {
    starts.push(t);
    t += k.dur + k.hold;
  }
  const first = keys[0] as ClipKey;
  // Reference solve of the first key: pin target, planted limbs, fixed props.
  const probe = fk(first.flat);
  const ref: Ref = { root: [0, 0, 0], yawR: yawFrame(probe), locks: {}, fixed: new Map() };
  const placed = placeBody(spec, first.flat, first.extras);
  ref.root = placed.body.p.root;
  solveFrame({ spec }, first.flat, first.extras, ref);
  return { spec, keys, starts, duration: t, ref };
}

function lerpPoint<T extends SurfacePoint>(a: T | undefined, b: T | undefined, u: number): T | undefined {
  if (!a || !b) return u < 0.5 ? a : b;
  if (a.part !== b.part) return u < 0.5 ? a : b;
  let dd = (b.deg - a.deg) % 360;
  if (dd > 180) dd -= 360;
  if (dd < -180) dd += 360;
  return { ...b, s: lerp(a.s, b.s, u), deg: a.deg + dd * u, out: lerp(a.out ?? 0, b.out ?? 0, u) };
}

function lerpExtras(a: PoseExtras, b: PoseExtras, u: number): PoseExtras {
  const at: Record<string, SurfacePoint> = {};
  for (const k of new Set([...Object.keys(a.at), ...Object.keys(b.at)])) {
    const v = lerpPoint(a.at[k], b.at[k], u);
    if (v) at[k] = v;
  }
  return { reachR: lerpPoint(a.reachR, b.reachR, u), reachL: lerpPoint(a.reachL, b.reachL, u), at };
}

/** Index of the key being moved into / held at time t, and the eased progress of that move. */
export function keyAt(clip: Clip, time: number): { index: number; u: number } {
  const t = ((time % clip.duration) + clip.duration) % clip.duration;
  let i = clip.starts.length - 1;
  while (i > 0 && (clip.starts[i] as number) > t) i--;
  const k = clip.keys[i] as ClipKey;
  const local = t - (clip.starts[i] as number);
  return { index: i, u: local >= k.dur ? 1 : smoothstep(0, 1, local / k.dur) };
}

/**
 * Motion between keys: a cubic (Hermite) curve per pose value. A key with a hold is a stop — the
 * curve arrives and leaves at rest (exactly the eased move it always was). A key without a hold is
 * passed through at speed, with the velocity of the neighbouring keys (Catmull–Rom), so a slide
 * split into several keys flows instead of stopping at each one.
 */
function hermitePose(clip: Clip, index: number, s: number): FlatPose {
  const n = clip.keys.length;
  const at = (i: number) => clip.keys[((i % n) + n) % n] as ClipKey;
  const from = at(index - 1);
  const to = at(index);
  const D = to.dur;
  // Velocity (units / s) through key i: zero at a stop, else from its neighbours.
  const vel = (i: number, k: string): number => {
    const key = at(i);
    if (key.hold > 0 || n < 3) return 0;
    const prev = at(i - 1).flat[k] ?? 0;
    const next = at(i + 1).flat[k] ?? 0;
    const span = key.dur + at(i + 1).dur;
    return span > 1e-6 ? (next - prev) / span : 0;
  };
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const out: FlatPose = {};
  for (const k of new Set([...Object.keys(from.flat), ...Object.keys(to.flat)])) {
    const p0 = from.flat[k] ?? 0;
    const p1 = to.flat[k] ?? 0;
    out[k] = h00 * p0 + h01 * p1 + (h10 * vel(index - 1, k) + h11 * vel(index, k)) * D;
  }
  return out;
}

export function frameAt(clip: Clip, time: number): Frame {
  const { index } = keyAt(clip, time);
  const to = clip.keys[index] as ClipKey;
  const from = clip.keys[(index - 1 + clip.keys.length) % clip.keys.length] as ClipKey;
  // Linear progress through the move (keyAt's u is eased).
  const t = ((time % clip.duration) + clip.duration) % clip.duration;
  const local = t - (clip.starts[index] as number);
  const s = to.dur > 0 ? clamp(local / to.dur, 0, 1) : 1;
  const flat = hermitePose(clip, index, s);
  // Hand and contact points ride the same timing: rest at a stop, unit speed through a passing key.
  const n = clip.keys.length;
  const m0 = from.hold > 0 || n < 3 ? 0 : 1;
  const m1 = to.hold > 0 || n < 3 ? 0 : 1;
  const s2 = s * s;
  const s3 = s2 * s;
  const f = (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) + (s3 - s2) * m1;
  const extras = lerpExtras(from.extras, to.extras, f);
  return solveFrame(clip, flat, extras);
}

export const cueAt = (clip: Clip, time: number): string | undefined => clip.keys[keyAt(clip, time).index]?.cue;

/** Time at the end of each key's move — handy for still frames. */
export const keyTimes = (clip: Clip): number[] => clip.keys.map((k, i) => (clip.starts[i] as number) + k.dur + k.hold * 0.5);

