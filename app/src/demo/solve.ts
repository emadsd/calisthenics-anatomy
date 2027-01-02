/**
 * Turns a DemoSpec into a playable clip: interpolates the key poses, then for every frame places
 * the body (balance → floor/hang → pin) on the human's skin, lays hands, feet and forearms on what
 * they rest on (./contact), keeps planted ones in place with IK, brings hands to the body (./reach)
 * and attaches the props.
 */
import { add, clamp, lerp, madd, normalize, scale, smoothstep, sub, type Vec3 } from '../anatomy3d/vec';
import { ENDS, classify, clearElbow, clearFloor, mixContacts, plant, settle, sideOf, type Contacts, type End, type Spot, type Surface, type Touches } from './contact';
import { SKIN_PARTS, skinOf, softness } from './human/skin';
import { apply, col, cross, dot, fromCols, length, mul, rx, ry, rz, type M3 } from './math';
import { reachArm, type Reaching } from './reach';
import {
  elbowWay,
  extrasOf,
  fk,
  flatten,
  kneeWay,
  partAxis,
  setArm,
  setLeg,
  surfacePoint,
  translateBody,
  type Body,
  type FlatPose,
  type PoseExtras,
} from './rig';
import type { Balance, BodyPart, DemoSpec, JointName, Limb, PartAlias, PointRef, PropSpec, Reach, Side, SurfacePoint } from './types';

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
export type PropTone = 'prop' | 'metal' | 'iron' | 'towel' | 'band' | 'belt' | 'bench' | 'wall';
export type PropShape =
  | { k: 'sph'; c: Vec3; r: number; tone: PropTone }
  | { k: 'cap'; a: Vec3; b: Vec3; r: number; tone: PropTone }
  | { k: 'box'; c: Vec3; R: M3; half: Vec3; tone: PropTone }
  /** A flat cylinder: a weight plate. `n` = the way it faces, `h` = half its thickness. */
  | { k: 'disc'; c: Vec3; n: Vec3; r: number; h: number; tone: PropTone }
  | { k: 'line'; pts: Vec3[]; w: number; tone: PropTone; closed?: boolean }
  /** A flat band through its points, `across` at each (from its middle to its edge), with the way out of the body. */
  | { k: 'strip'; pts: Vec3[]; across: Vec3[]; out: Vec3[]; tone: PropTone; closed?: boolean };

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
  /** A barbell: where its `at` 0 is, and the way `at` grows. */
  axis?: { c: Vec3; dir: Vec3 };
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
  /** The limb ends that rest on something in this key. */
  contacts: Contacts;
}

export interface Clip {
  spec: DemoSpec;
  keys: ClipKey[];
  /** Start time of each key's move. */
  starts: number[];
  duration: number;
  ref: Ref;
  /** What things can rest on: the floor, walls, tops of boxes. */
  surfaces: Surface[];
  /** Ends that rest on one spot through the whole loop, and that spot. */
  spots: Partial<Record<End, Spot>>;
  /** With a `pin` on some key: what each move holds in place, from where to where (the same place, but for the way back
   *  to the first key when the loop doesn't close by itself). */
  pins?: { at: DemoSpec['pin']; from: Vec3 | undefined; to: Vec3 | undefined }[];
  /** And the ends that rest on one spot for the length of a move, with that spot at its start and its end. */
  stays?: Partial<Record<End, { local: Vec3; from: Vec3; to: Vec3 }>>[];
  /** Frames at the holds, solved once. */
  held: Map<number, Frame>;
}

const FIXED_KINDS = new Set<PropSpec['kind']>(['wall', 'bar', 'box', 'post', 'anchor']);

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

/** The body parts among `names` (all of them when `names` means everything). */
function partsIn(names: readonly string[] | undefined): readonly string[] {
  const set = expandParts(names);
  return set.size ? SKIN_PARTS.filter((p) => set.has(p)) : SKIN_PARTS;
}

/** The lowest skin under some parts: its height (soft tissue pressed in), above the middle of what is down there. */
function lowestUnder(b: Body, names: readonly string[]): Vec3 {
  const skin = skinOf(b);
  const parts = partsIn(names);
  const y = Math.min(...parts.map((p) => skin.low(p)));
  let x = 0;
  let z = 0;
  let n = 0;
  for (const p of parts) {
    const pts = skin.points(p);
    for (let k = 0; k < pts.length; k += 3)
      if ((pts[k + 1] as number) + softness(p) < y + 3) {
        x += pts[k] as number;
        z += pts[k + 2] as number;
        n++;
      }
  }
  return n ? [x / n, y, z / n] : [0, y, 0];
}

interface Ctx {
  body: Body;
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
    return { pos: lowestUnder(ctx.body, pr.below), n: [0, -1, 0] };
  }
  if ('on' in pr) {
    const axis = ctx.props?.get(pr.on)?.axis;
    if (!axis) throw new Error(`demo: no barbell "${pr.on}" before this prop`);
    return { pos: madd(axis.c, axis.dir, pr.at), n: [0, 1, 0] };
  }
  if ('spot' in pr) {
    const [left, height, front] = pr.spot;
    const at = add(ctx.ref?.root ?? ctx.body.p.root, apply(ctx.ref?.yawR ?? yawFrame(ctx.body), [left, 0, front]));
    return { pos: [at[0], height, at[2]], n: [0, 1, 0] };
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

/** The way out on one side of the body, along the floor. */
function faceWay(b: Body, face: 'front' | 'back' | 'left' | 'right'): Vec3 {
  const Y = yawFrame(b);
  return { front: col(Y, 2), back: scale(col(Y, 2), -1), left: col(Y, 0), right: scale(col(Y, 0), -1) }[face];
}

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
      let dir = spec.along === 'along' ? axisP : normalize(cross(axisP, n));
      // A foam roller lies level on the floor (or against the wall), however the body leans on it.
      if (spec.kind === 'roller' && Math.hypot(dir[0], dir[2]) > 0.35) dir = horizontal(dir);
      let c = madd(pos, n, r * 0.9);
      if (spec.kind === 'roller' && spec.centred) {
        // Under both arms alike: square across the body.
        dir = horizontal(col(ctx.body.R.pelvis, 0));
        c = madd(c, dir, dot(sub(ctx.body.p.root, c), dir));
      }
      return mk([{ k: 'cap', a: madd(c, dir, -len / 2 + r), b: madd(c, dir, len / 2 - r), r, tone: spec.kind === 'roller' ? 'prop' : 'towel' }], false);
    }
    case 'wall': {
      let pos: Vec3;
      let n: Vec3;
      const side = spec.face && faceWay(ctx.body, spec.face);
      if ('against' in spec.touch) {
        // Just clear of the farthest of those parts, soft tissue pressed in.
        n = side ?? [0, 0, 1];
        const skin = skinOf(ctx.body);
        const back = scale(n, -1);
        const far = Math.min(...partsIn(spec.touch.against).map((part) => skin.distance(part, ctx.body.p.root, back)));
        pos = madd(ctx.body.p.root, back, far);
      } else if ('prop' in spec.touch) {
        const other = ctx.props?.get(spec.touch.prop);
        const ball = other?.shapes[0];
        if (!other || !ball || (ball.k !== 'sph' && ball.k !== 'cap')) throw new Error(`demo: wall needs prop "${spec.touch.prop}" first`);
        const c = ball.k === 'sph' ? ball.c : scale(add(ball.a, ball.b), 0.5);
        n = snapToBody(ctx.body, sub(c, ctx.body.p.thor));
        pos = madd(c, n, ball.r);
      } else {
        const r = resolvePoint(ctx, spec.touch);
        pos = r.pos;
        n = snapToBody(ctx.body, r.n);
      }
      if (side) n = side;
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
      const Y = yawFrame(ctx.body);
      const [left, front] = spec.shift ?? [0, 0];
      const pos = madd(madd(resolvePoint(ctx, spec.top).pos, col(Y, 0), left), col(Y, 2), front);
      const R = spec.turn ? mul(Y, rotY(spec.turn)) : Y;
      const [w, d] = spec.size;
      if (spec.height) {
        const slab: PropShape = { k: 'box', c: [pos[0], pos[1] - spec.height / 2, pos[2]], R, half: [w / 2, spec.height / 2, d / 2], tone: 'bench' };
        const legH = Math.max(0, pos[1] - spec.height);
        // A post near each corner, or one at each end of a rail.
        const t = 1.6;
        const xs = w > 14 ? [-w / 2 + t + 1, w / 2 - t - 1] : [0];
        const zs = d > 14 ? [-d / 2 + t + 1, d / 2 - t - 1] : [0];
        const posts = xs.flatMap((x) =>
          zs.map((z): PropShape => {
            const at = add(pos, apply(R, [x, 0, z]));
            return { k: 'box', c: [at[0], legH / 2, at[2]], R, half: [t, legH / 2, t], tone: 'bench' };
          }),
        );
        return { ...mk(legH > 1 ? [...posts, slab] : [slab], false, false), slabTop: pos[1] };
      }
      const h = Math.max(1, pos[1]);
      return mk([{ k: 'box', c: [pos[0], h / 2, pos[2]], R, half: [w / 2, h / 2, d / 2], tone: 'bench' }], true, false);
    }
    case 'band': {
      const a = resolvePoint(ctx, spec.from).pos;
      const b = resolvePoint(ctx, spec.to).pos;
      if (spec.via || spec.wide) return mk([longBand([a, ...(spec.via ?? []).map((p) => resolvePoint(ctx, p).pos), b], spec.wide, ctx.ref?.yawR ?? yawFrame(ctx.body))], false, false);
      const mid = madd(scale(add(a, b), 0.5), [0, -1, 0], 0.03 * length(sub(b, a)));
      const pts: Vec3[] = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8;
        // Quadratic Bézier a → mid → b.
        pts.push(add(add(scale(a, (1 - t) * (1 - t)), scale(mid, 2 * t * (1 - t))), scale(b, t * t)));
      }
      return mk([{ k: 'line', pts, w: BAND, tone: 'band' }], false, false);
    }
    case 'cuff':
      return mk([cuff(ctx.body, spec.round, spec.s, spec.width ?? 4.4)], false, false);
    case 'anchor': {
      const at = resolvePoint(ctx, { spot: [spec.at[0], HEAVY.flats / 2, spec.at[1]] }).pos;
      return mk(heavyDumbbell(at, col(ctx.ref?.yawR ?? yawFrame(ctx.body), 2), [0, 1, 0]), false);
    }
    case 'post': {
      const top = resolvePoint(ctx, { spot: spec.at }).pos;
      const foot: Vec3 = [top[0], 1.2, top[2]];
      return mk(
        [
          { k: 'cap', a: foot, b: top, r: 2.3, tone: 'metal' },
          { k: 'box', c: foot, R: ctx.ref?.yawR ?? yawFrame(ctx.body), half: [13, 1.2, 13], tone: 'iron' },
        ],
        false,
        false,
      );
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
    case 'hung': {
      const { pos } = resolvePoint(ctx, spec.at);
      const c = madd(pos, [0, -1, 0], spec.down);
      return mk([{ k: 'line', pts: [pos, c], w: BAND, tone: 'belt' }, ...heavyDumbbell(c, horizontal(col(ctx.body.R.pelvis, 0)), [0, 1, 0])], false, false);
    }
    case 'barbell': {
      const a = jointPoint(ctx.body, 'palmR');
      const b = jointPoint(ctx.body, 'palmL');
      const c = scale(add(a, b), 0.5);
      const dir = normalize(sub(b, a));
      const half = (spec.len ?? 164) / 2;
      const end = (to: number) => madd(c, dir, to);
      const shapes: PropShape[] = [{ k: 'cap', a: end(-half), b: end(half), r: 1.4, tone: 'metal' }];
      if (spec.plate !== 0)
        for (const side of [-1, 1]) {
          shapes.push({ k: 'cap', a: end(side * (half - BARBELL.sleeve)), b: end(side * half), r: BARBELL.thick, tone: 'metal' });
          shapes.push({ k: 'disc', c: end(side * (half - BARBELL.sleeve + 3.4)), n: dir, r: spec.plate ?? BARBELL.plate, h: 1.7, tone: 'iron' });
          shapes.push({ k: 'disc', c: end(side * (half - BARBELL.sleeve + 6.6)), n: dir, r: 4, h: 1.3, tone: 'metal' });
        }
      return { ...mk(shapes, false), axis: { c, dir } };
    }
    case 'landmine': {
      const base = resolvePoint(ctx, { spot: [spec.base[0], 0, spec.base[1]] }).pos;
      const foot: Vec3 = [base[0], 4, base[2]];
      const dir = normalize(sub(jointPoint(ctx.body, spec.hold), foot));
      const at = (from: number) => madd(foot, dir, from);
      const shapes: PropShape[] = [
        { k: 'box', c: [base[0], 1.5, base[2]], R: ctx.ref?.yawR ?? yawFrame(ctx.body), half: [9, 1.5, 9], tone: 'iron' },
        { k: 'cap', a: at(0), b: at(16), r: BARBELL.thick, tone: 'metal' },
        { k: 'cap', a: at(16), b: at(spec.len - 30), r: 1.4, tone: 'metal' },
        { k: 'cap', a: at(spec.len - 30), b: at(spec.len + 5), r: BARBELL.thick, tone: 'metal' },
        { k: 'disc', c: at(spec.len - 27), n: dir, r: spec.plate ?? BARBELL.plate, h: 1.7, tone: 'iron' },
        { k: 'disc', c: at(spec.len - 23.8), n: dir, r: 4, h: 1.3, tone: 'metal' },
      ];
      return { ...mk(shapes, false, false), axis: { c: at(spec.len), dir } };
    }
    case 'goblet': {
      const a = jointPoint(ctx.body, 'palmR');
      const b = jointPoint(ctx.body, 'palmL');
      const mid = scale(add(a, b), 0.5);
      const across = normalize(sub(b, a));
      if (spec.swing) {
        const back = normalize(sub(scale(add(ctx.body.p.ghR, ctx.body.p.ghL), 0.5), mid));
        return mk(heavyDumbbell(madd(mid, back, -(HEAVY.grip + HEAVY.head) / 2), back, across), false);
      }
      if (!spec.upright) return mk(heavyDumbbell(mid, across, col(ctx.body.R.thorax, 1)), false);
      // Hanging from its top head, which lies in the palms.
      const up = normalize(add(col(ctx.body.R.thorax, 1), [0, 1, 0]));
      return mk(heavyDumbbell(madd(mid, up, HEAVY.head / 2 + 1.4 - (HEAVY.grip + HEAVY.head) / 2), up, across), false);
    }
    case 'dumbbell': {
      const s = spec.hand;
      const R = ctx.body.R[`hand${s}`];
      const grip = jointPoint(ctx.body, s === 'R' ? 'palmR' : 'palmL');
      const thumbSide = scale(col(R, 0), s === 'R' ? -1 : 1);
      if (spec.heavy) return mk(heavyDumbbell(grip, thumbSide, col(R, 1)), false);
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

/** A barbell's loaded ends (cm): how long, how thick, and the radius of a small plate. */
const BARBELL = { sleeve: 21, thick: 2.3, plate: 13 };
/** How thick a band is drawn. */
const BAND = 3.5;

/** A band held taut over some points; a long loop has two strands, joined round what either end is hooked on. */
function longBand(at: readonly Vec3[], wide: readonly [Vec3, Vec3] | undefined, yaw: M3): PropShape {
  if (!wide) return { k: 'line', pts: [...at], w: BAND, tone: 'band' };
  const last = at.length - 1;
  const apart = at.map((_, i) => apply(yaw, lerp3(wide[0], wide[1], last ? i / last : 0)));
  const strand = (side: number) => at.map((p, i) => madd(p, apart[i] as Vec3, side / 2));
  /** Over the far side of the hook. */
  const round = (i: number, next: number): Vec3 => madd(at[i] as Vec3, normalize(sub(at[i] as Vec3, at[next] as Vec3)), 2.4);
  return { k: 'line', pts: [round(0, 1), ...strand(1), round(last, last - 1), ...strand(-1).reverse()], w: BAND, tone: 'band', closed: true };
}
const lerp3 = (a: Vec3, b: Vec3, t: number): Vec3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** A short loop round both legs: it lies on the skin of each and runs straight across between them. Round one part: a belt. */
function cuff(b: Body, parts: readonly BodyPart[], s: number, width: number): PropShape {
  const RING = 20;
  // Between legs that point different ways it crosses each at a slant, and stands off a little more.
  const ways = parts.map((part) => partAxis(b, part));
  const out = 0.9 + 2.6 * (1 - dot(ways[0]!, ways[ways.length - 1]!));
  const rings = parts.map((part, i) => {
    const leg = ways[i]!;
    const points = Array.from({ length: RING }, (_, k) => ({ at: surfacePoint(b, { part, s, deg: (k / RING) * 360, out }).pos, leg }));
    return { leg, points, middle: scale(points.reduce<Vec3>((q, x) => add(q, x.at), [0, 0, 0]), 1 / RING) };
  });
  const ring = rings.flatMap((r) => r.points);
  const c = scale(rings.reduce<Vec3>((q, r) => add(q, r.middle), [0, 0, 0]), 1 / rings.length);
  const axis = normalize(rings.reduce<Vec3>((q, r) => add(q, r.leg), [0, 0, 0]));
  const v = normalize(cross(sub(ring[0]!.at, c), axis));
  const u = cross(axis, v);
  // Its path: the outline of the rings, seen along the legs.
  const flat = ring.map((r) => ({ ...r, x: dot(sub(r.at, c), u), y: dot(sub(r.at, c), v) })).sort((a, q) => a.x - q.x || a.y - q.y);
  type P = (typeof flat)[number];
  const half = (list: readonly P[]): P[] => {
    const out: P[] = [];
    const turnsIn = (a: P | undefined, q: P | undefined, p: P) => !!a && !!q && (q.x - a.x) * (p.y - a.y) - (q.y - a.y) * (p.x - a.x) <= 0;
    for (const p of list) {
      while (turnsIn(out[out.length - 2], out[out.length - 1], p)) out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  const path = [...half(flat), ...half([...flat].reverse())];
  return {
    k: 'strip',
    pts: path.map((p) => p.at),
    across: path.map((p) => scale(p.leg, width / 2)),
    out: path.map((_, i) => {
      const a = path[(i + path.length - 1) % path.length] as P;
      const q = path[(i + 1) % path.length] as P;
      return normalize(add(scale(u, q.y - a.y), scale(v, a.x - q.x)));
    }),
    tone: parts.length > 1 ? 'band' : 'belt',
    closed: true,
  };
}

/** A training dumbbell of 10–15 kg (cm): between the heads, a head's thickness, and across its flats. */
const HEAVY = { grip: 12.6, head: 6.8, flats: 12.4 };
/** Its middle, the way its handle runs, and a direction square to a pair of flats. */
function heavyDumbbell(c: Vec3, along: Vec3, flat: Vec3): PropShape[] {
  const up = normalize(madd(flat, along, -dot(flat, along)));
  const side = cross(along, up);
  const out = (HEAVY.grip + HEAVY.head) / 2;
  const shapes: PropShape[] = [{ k: 'cap', a: madd(c, along, -out), b: madd(c, along, out), r: 1.5, tone: 'metal' }];
  // A hexagon is three boxes, each as wide as one of its sides.
  for (const end of [-out, out])
    for (const turn of [0, 60, 120]) {
      const [cs, sn] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
      const y = add(scale(up, cs), scale(side, sn));
      shapes.push({ k: 'box', c: madd(c, along, end), R: fromCols(along, y, cross(along, y)), half: [HEAVY.head / 2, HEAVY.flats / 2, HEAVY.flats / 2 / Math.sqrt(3)], tone: 'iron' });
    }
  return shapes;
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
    case 'disc':
      return s.c[1] - s.r * Math.sqrt(Math.max(0, 1 - s.n[1] * s.n[1])) - s.h * Math.abs(s.n[1]);
    case 'line':
    case 'strip':
      return Math.min(...s.pts.map((p) => p[1]));
  }
}

/** Body-attached props (balls, rollers…) — needed while placing the body. */
function attachedProps(ctx: Ctx, spec: DemoSpec): SolvedProp[] {
  const out: SolvedProp[] = [];
  (spec.props ?? []).forEach((p, i) => {
    if (p.kind === 'ball' || p.kind === 'roller' || p.kind === 'towel' || (p.kind === 'dumbbell' && p.heavy)) out.push(solveProp(ctx, p, i));
  });
  return out;
}

// ─── Placing the body ───────────────────────────────────────────────────────────────────
type Tilt = { pitch?: number; roll?: number; twist?: number };

/** A joint or two of each part, and how far below them its skin can be (cm) — enough to skip most parts. */
const BELOW: Record<string, readonly [reach: number, ...joints: string[]]> = {
  pelvis: [20, 'root'], glutes: [22, 'root'], abdomen: [24, 'lumbar', 'thor'], chest: [30, 'thor', 'c7'], neck: [14, 'c7', 'pivot'], head: [20, 'headC'], jaw: [20, 'headC'],
  upperArm: [12, 'gh', 'elbow'], forearm: [10, 'elbow', 'wrist'], hand: [22, 'wrist'],
  thigh: [16, 'hip', 'knee'], knee: [13, 'knee'], shank: [11, 'knee', 'ankle'], foot: [23, 'ankle'], toes: [25, 'ankle'],
};
/** Height of the lowest skin or prop under `names`. */
function lowestHeight(b: Body, props: readonly SolvedProp[], names: readonly string[] | undefined): number {
  const set = expandParts(names);
  const skin = skinOf(b);
  const bound = (part: string): number => {
    const side = part.endsWith('R') ? 'R' : part.endsWith('L') ? 'L' : '';
    const [reach, ...joints] = BELOW[side ? part.slice(0, -1) : part] as [number, ...string[]];
    return Math.min(...joints.map((j) => b.p[`${j}${side}` as 'root'][1])) - reach;
  };
  let min = Infinity;
  for (const p of props) if ((!set.size || set.has(p.id)) && p.minY < min) min = p.minY;
  const parts = partsIn(names).map((part) => ({ part, y: bound(part) })).sort((p, q) => p.y - q.y);
  for (const { part, y } of parts) {
    if (y > min) break;
    min = Math.min(min, skin.low(part));
  }
  return min;
}

/** What can touch the floor under `names`, in the pelvis frame: x, y, z and a radius (negative: soft tissue gives). */
function restingPoints(b: Body, props: readonly SolvedProp[], names: readonly string[] | undefined): number[] {
  const set = expandParts(names);
  const skin = skinOf(b);
  const P = b.R.pelvis;
  const [ox, oy, oz] = b.p.root;
  const out: number[] = [];
  const put = (x: number, y: number, z: number, r: number) => {
    x -= ox;
    y -= oy;
    z -= oz;
    out.push(P[0] * x + P[3] * y + P[6] * z, P[1] * x + P[4] * y + P[7] * z, P[2] * x + P[5] * y + P[8] * z, r);
  };
  for (const part of partsIn(names)) {
    const pts = skin.points(part);
    const soft = softness(part);
    for (let k = 0; k < pts.length; k += 3) put(pts[k] as number, pts[k + 1] as number, pts[k + 2] as number, -soft);
  }
  for (const p of props) {
    if ((set.size && !set.has(p.id)) || p.minY === Infinity) continue;
    for (const s of p.shapes) {
      if (s.k === 'sph') put(s.c[0], s.c[1], s.c[2], s.r);
      else if (s.k === 'cap') {
        put(s.a[0], s.a[1], s.a[2], s.r);
        put(s.b[0], s.b[1], s.b[2], s.r);
      } else if (s.k === 'box')
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            for (const k of [-1, 1]) {
              const q = add(s.c, apply(s.R, [i * s.half[0], j * s.half[1], k * s.half[2]]));
              put(q[0], q[1], q[2], 0);
            }
    }
  }
  return out;
}

/** Lowest of the points with the pelvis turned by R (heights relative to the pelvis). */
function lowest(pts: readonly number[], R: M3): number {
  let min = Infinity;
  for (let k = 0; k < pts.length; k += 4) {
    const y = R[3] * (pts[k] as number) + R[4] * (pts[k + 1] as number) + R[5] * (pts[k + 2] as number) - (pts[k + 3] as number);
    if (y < min) min = y;
  }
  return min;
}

/** Tilts the body (as it is posed, rigid) until each balance's two groups touch down together. */
function solveTilts(flat: FlatPose, b: Body, props: readonly SolvedProp[], balances: readonly Balance[], tilt: Tilt, reach = 1): void {
  const g = (k: string) => flat[k] ?? 0;
  const pelvis = (t: Tilt): M3 =>
    mul(mul(ry(g('yaw')), rx(g('pitch') + (t.pitch ?? 0))), mul(rz(g('roll') + (t.roll ?? 0)), ry(-(g('twist') + (t.twist ?? 0)))));
  const groups = balances.map((bal) => ({ bal, a: restingPoints(b, props, bal.a), b: restingPoints(b, props, bal.b) }));
  // One balance: a 1-D root solve. Several: a few rounds of coordinate descent.
  for (let round = 0; round < (balances.length > 1 ? 3 : 1); round++) {
    for (const { bal, a, b: under } of groups) {
      const axis = bal.axis ?? 'pitch';
      const range = (bal.range ?? 30) * reach;
      const base = tilt[axis] ?? 0;
      const f = (d: number) => {
        const R = pelvis({ ...tilt, [axis]: d });
        return { d, v: lowest(a, R) - lowest(under, R) - (bal.offset ?? 0) };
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
        for (let i = 0; i < 20 && Math.abs(best.v) > 0.01; i++) {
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
      } else if (reach < 1) {
        // Fine-tuning: stay unless an end of the range is better.
        const C = f(base);
        if (Math.abs(C.v) <= Math.abs(best.v)) best = C;
      }
      tilt[axis] = best.d;
    }
  }
}

/** The pose tilted as it should be, the ends in `touches` laid flat — and how far to raise it (`dy`) to stand, lie or hang. */
function placeBody(spec: DemoSpec, flat: FlatPose, extras: PoseExtras, touches: Touches, ref?: Ref, pin?: Moment['pin']): { body: Body; tilt: Tilt; dy: number } {
  const lift = flat.lift ?? 0;
  const all = (spec.balance ? (Array.isArray(spec.balance) ? spec.balance : [spec.balance]) : []).map((b, i) => (lift && !i ? { ...b, offset: (b.offset ?? 0) + lift } : b));
  // `once` balances reuse the tilt found on the first key.
  const tilt: Tilt = {};
  if (ref?.tilt) for (const b of all) if (b.once) tilt[b.axis ?? 'pitch'] = ref.tilt[b.axis ?? 'pitch'];
  const balances = ref?.tilt ? all.filter((b) => !b.once) : all;
  let body = fk(flat, tilt);
  settle(body, touches);
  let props = attachedProps({ body, extras }, spec);
  if (balances.length) {
    const turn = () => {
      body = fk(flat, tilt);
      settle(body, touches);
      props = attachedProps({ body, extras }, spec);
    };
    solveTilts(flat, body, props, balances, tilt);
    turn();
    // Once more: hands and feet were laid flat for the first tilt.
    if (Object.keys(touches).length) {
      solveTilts(flat, body, props, balances, tilt, 0.25);
      turn();
    }
  }
  let dy = 0;
  if (spec.hang) dy = spec.hang.y - jointPoint(body, spec.hang.joint)[1];
  else if (spec.ground !== 'none') {
    let low = lowestHeight(body, props, spec.support);
    // On planted hands a foot that swings past doesn't lift the body: it gives way instead (see clearFloor).
    if (pin?.bears && Array.isArray(pin.at)) low = lerp(low, lowestHeight(body, props, pin.at), pin.bears);
    dy = (spec.supportY ?? 0) + (flat.air ?? 0) - low;
  }
  return { body, tilt, dy };
}

function pinPoint(pin: DemoSpec['pin'], body: Body, extras: PoseExtras): Vec3 | undefined {
  if (!pin) return undefined;
  if (Array.isArray(pin)) {
    const skin = skinOf(body);
    let x = 0;
    let y = 0;
    let z = 0;
    let n = 0;
    for (const part of partsIn(pin as string[])) {
      const pts = skin.points(part);
      for (let k = 0; k < pts.length; k += 3) {
        x += pts[k] as number;
        y += pts[k + 1] as number;
        z += pts[k + 2] as number;
        n++;
      }
    }
    return n ? [x / n, y / n, z / n] : undefined;
  }
  return resolvePoint({ body, extras }, pin as PointRef).pos;
}

/** What a frame is solved with, besides the pose. */
interface Moment {
  touches: Touches;
  reaching: Partial<Record<Side, Reaching>>;
  /** What this move holds in place, and where, when that changes from key to key — and how far it is this that carries
   *  the body (0 … 1), not whatever comes lowest. */
  pin?: { at: DemoSpec['pin']; to: Vec3 | undefined; bears?: number };
  /** Ends that rest on one spot during this move. */
  spots?: Partial<Record<End, Spot>>;
}

function solveFrame(clip: Pick<Clip, 'spec' | 'ref' | 'spots'>, flat: FlatPose, extras: PoseExtras, at: Moment, recording = false): Frame {
  const { spec, ref } = clip;
  const placed = placeBody(spec, flat, extras, at.touches, recording ? undefined : ref, at.pin);
  if (recording) ref.tilt = placed.tilt;
  // Up onto its support, and sideways to where the first key pinned it.
  const pp = pinPoint(at.pin ? at.pin.at : spec.pin, placed.body, extras);
  if (recording) ref.pin = pp;
  const to = (recording ? undefined : at.pin ? at.pin.to : ref.pin) ?? pp ?? [0, 0, 0];
  const body = translateBody(placed.body, [to[0] - (pp?.[0] ?? 0), placed.dy, to[2] - (pp?.[2] ?? 0)]);

  // Hands, feet and forearms onto what they rest on; planted limbs to where the first key put them.
  const locked = new Set<string>(spec.lock ?? []);
  for (const end of ENDS) {
    const side = sideOf(end);
    const limb: Limb = `${end.startsWith('foot') || end.startsWith('shank') ? 'leg' : 'arm'}${side}`;
    if (locked.has(limb) && !recording) continue;
    const t = at.touches[end];
    if (t && !(end.startsWith('hand') && at.touches[`forearm${side}`])) plant(body, end, t, at.spots?.[end] ?? clip.spots[end]);
  }
  for (const limb of spec.lock ?? []) {
    const side = sideOf(limb);
    const arm = limb.startsWith('arm');
    const joint = arm ? (`wrist${side}` as const) : (`ankle${side}` as const);
    const frame = arm ? (`hand${side}` as const) : (`foot${side}` as const);
    if (recording) {
      ref.locks[limb] = { pos: body.p[joint], R: body.R[frame] };
      continue;
    }
    const to = ref.locks[limb];
    if (!to) continue;
    if (arm) setArm(body, side, to.pos, to.R, elbowWay(body, side));
    else setLeg(body, side, to.pos, to.R, kneeWay(body, side));
  }

  // What rests on nothing at the moment stays clear of the floor.
  const free = new Set<string>(spec.free ?? []);
  const onFloor = spec.ground !== 'none';
  for (const side of ['R', 'L'] as const) {
    const [hand, foot] = [`hand${side}`, `foot${side}`] as const;
    if (onFloor && !at.touches[foot] && !locked.has(`leg${side}`) && !free.has(`leg${side}`)) clearFloor(body, foot);
    // Hands on the body.
    const r = at.reaching[side];
    if (r) reachArm(body, side, r);
    if (!onFloor || free.has(`arm${side}`) || at.touches[`forearm${side}`]?.hold === 1) continue;
    const held = !!r || !!at.touches[hand] || locked.has(`arm${side}`);
    clearElbow(body, side, held);
    if (!held) clearFloor(body, hand);
  }

  // Props: body-attached ones are re-solved on the final body; fixed ones come from the first key.
  const props = new Map<string, SolvedProp>();
  const ctx: Ctx = { body, extras, ref, props };
  const solved = (spec.props ?? []).map((p, i) => {
    const sp = ref.fixed.get(i) ?? solveProp(ctx, p, i);
    props.set(sp.id, sp);
    return sp;
  });
  return { body, props: solved, extras };
}

// ─── Clips ──────────────────────────────────────────────────────────────────────────────
const NOWHERE: Moment = { touches: {}, reaching: {} };
const reachingOf = (e: PoseExtras): Moment['reaching'] => ({
  ...(e.reachR ? { R: { at: e.reachR } } : {}),
  ...(e.reachL ? { L: { at: e.reachL } } : {}),
});

/** The floor, and the faces of the walls and boxes the body can rest on. */
function surfacesOf(spec: DemoSpec, fixed: Iterable<SolvedProp>): Surface[] {
  const out: Surface[] = spec.ground === 'none' ? [] : [{ p: [0, 0, 0], n: [0, 1, 0] }];
  for (const p of fixed) {
    const s = p.shapes[p.shapes.length - 1];
    if (!s || s.k !== 'box') continue;
    if (p.spec.kind === 'wall') {
      const n = scale(col(s.R, 2), -1);
      out.push({ p: madd(s.c, n, s.half[2]), n });
    } else out.push({ p: madd(s.c, [0, 1, 0], s.half[1]), n: [0, 1, 0], top: { c: s.c, R: s.R, half: s.half } });
  }
  return out;
}

/** A spot of an end that stays put: the ball of the foot (the heel, when the toes lift), the middle of the palm. */
const SPOT_IN: Record<'hand' | 'foot' | 'heel', Vec3> = { hand: [0, -8, 2], foot: [0, -5.3, 13], heel: [0, -6, -3] };

export function prepareClip(spec: DemoSpec): Clip {
  if (!spec.keys.length) throw new Error('demo: no keys');
  const keys: ClipKey[] = spec.keys.map((k) => ({
    flat: flatten(k.pose),
    extras: extrasOf(k.pose),
    dur: Math.max(0.05, k.dur),
    hold: Math.max(0, k.hold ?? 0),
    cue: k.cue,
    contacts: {},
  }));
  const starts: number[] = [];
  let t = 0;
  for (const k of keys) {
    starts.push(t);
    t += k.dur + k.hold;
  }
  const first = keys[0] as ClipKey;
  const ref: Ref = { root: [0, 0, 0], yawR: yawFrame(fk(first.flat)), locks: {}, fixed: new Map() };
  const clip: Clip = { spec, keys, starts, duration: t, ref, surfaces: [], spots: {}, held: new Map() };

  // 1. The first key as posed: where the body is, and what is built round it (walls, boxes, bars).
  const stood = placeBody(spec, first.flat, first.extras, {});
  ref.root = add(stood.body.p.root, [0, stood.dy, 0]);
  const start = solveFrame(clip, first.flat, first.extras, { ...NOWHERE, reaching: reachingOf(first.extras) }, true);
  start.props.forEach((p, i) => {
    if (FIXED_KINDS.has(p.spec.kind)) ref.fixed.set(i, p);
  });
  clip.surfaces = surfacesOf(spec, ref.fixed.values());

  // The keys that hold something else in place: every move starts where the one before it ended.
  const pinned = (momentAt: (k: ClipKey, i: number) => Moment): Clip['pins'] => {
    if (!spec.keys.some((k) => k.pin)) return undefined;
    const what = spec.keys.map((k) => k.pin ?? spec.pin);
    const pins: NonNullable<Clip['pins']> = what.map((at) => ({ at, from: undefined, to: undefined }));
    // The body of key `i` as posed, standing where its pin belongs.
    const stands = (i: number, to: Vec3 | undefined): Body => {
      const k = keys[i] as ClipKey;
      const { body } = placeBody(spec, k.flat, k.extras, momentAt(k, i).touches, ref);
      const p = pinPoint(what[i], body, k.extras);
      return p && to ? translateBody(body, [to[0] - p[0], 0, to[2] - p[2]]) : body;
    };
    const place = (i: number, body: Body) => pinPoint(what[i], body, (keys[i] as ClipKey).extras);
    let body = stands(0, ref.pin);
    pins.forEach((pin, i) => {
      if (!i) return;
      pin.from = pin.to = place(i, body);
      body = stands(i, pin.to);
    });
    pins[0] = { at: what[0], from: place(0, body), to: ref.pin };
    return pins;
  };
  const pinOf = (i: number): Pick<Moment, 'pin'> => (clip.pins?.[i] ? { pin: { at: clip.pins[i]?.at, to: clip.pins[i]?.to } } : {});
  clip.pins = pinned(() => NOWHERE);

  // 2. What rests on what in every key.
  const balances = spec.balance ? (Array.isArray(spec.balance) ? spec.balance : [spec.balance]) : [];
  const named = expandParts([...(spec.support ?? []), ...(spec.rest ?? []), ...balances.flatMap((b) => [...b.a, ...b.b])].filter((n) => n !== 'body'));
  const locked = new Set<string>(spec.lock ?? []);
  const limbOf = (end: End): Limb => `${end.startsWith('foot') || end.startsWith('shank') ? 'leg' : 'arm'}${sideOf(end)}`;
  const free = new Set<string>(spec.free ?? []);
  if (clip.surfaces.length)
    keys.forEach((k, i) => {
      // In the air: on nothing.
      if ((k.flat.air ?? 0) > 1) return;
      const body = i ? solveFrame({ ...clip, spots: {} }, k.flat, k.extras, { ...NOWHERE, ...pinOf(i) }).body : start.body;
      const off = expandParts(spec.keys[i]?.off);
      for (const end of ENDS) {
        const side = sideOf(end);
        if (free.has(limbOf(end)) || (isArm(end) && (k.flat.lift ?? 0) > 1)) continue;
        if (limbOf(end).startsWith('arm') && (side === 'R' ? k.extras.reachR : k.extras.reachL)) continue;
        if (locked.has(limbOf(end)) && i) {
          // Planted: wherever the pose would take it, it stays as on the first key.
          if (first.contacts[end]) k.contacts[end] = first.contacts[end];
          continue;
        }
        const also = end.startsWith('foot') ? `toes${side}` : end.startsWith('shank') ? `knee${side}` : end;
        if (off.has(end) || off.has(also)) continue;
        const isNamed = named.has(end) || named.has(also) || (locked.has(limbOf(end)) && !end.startsWith('shank'));
        const c = classify(body, end, clip.surfaces, isNamed, !isNamed && (named.has(`foot${side}`) || named.has(`toes${side}`)));
        if (c) k.contacts[end] = c;
      }
      // A forearm beside a wall while its hand stands on the floor isn't leaning on the wall.
      for (const side of ['R', 'L'] as const) {
        const hand = k.contacts[`hand${side}`];
        if (hand && k.contacts[`forearm${side}`] && k.contacts[`forearm${side}`]?.on !== hand.on) delete k.contacts[`forearm${side}`];
      }
    });
  // A palm that lies flat in one key and is only half turned in the next is meant to stay flat.
  for (const end of ['handR', 'handL'] as const) {
    const flat = keys.find((k) => k.contacts[end]?.kind === 'flat')?.contacts[end];
    if (flat) for (const k of keys) {
      const c = k.contacts[end];
      if (c && c.kind === 'touch' && c.on === flat.on && c.facing > 0.3) c.kind = 'flat';
    }
  }

  // 3. The first key again, laid down properly: the pin, the tilt and the planted limbs come from it.
  const momentOf = (k: ClipKey, i: number): Moment => ({ touches: mixContacts(k.contacts, k.contacts, 1, clip.surfaces), reaching: reachingOf(k.extras), ...pinOf(i) });
  solveFrame(clip, first.flat, first.extras, { ...momentOf(first, 0), pin: undefined }, true);
  clip.pins = pinned(momentOf);

  // 4. Ends that hardly move while they rest on one thing are meant to stay there: all along, or for one move.
  if (keys.length > 1) {
    const bodies = keys.map((k, i) => solveFrame(clip, k.flat, k.extras, momentOf(k, i)).body);
    /** Where the spot of an end is in the bodies of some keys that all rest it on one thing — if it hardly moves. */
    const staying = (end: End, among: readonly number[]): { local: Vec3; at: Vec3[] } | undefined => {
      const at0 = keys[among[0] as number]?.contacts[end];
      if (end.startsWith('forearm') || end.startsWith('shank') || !at0 || locked.has(limbOf(end)) || !among.every((i) => keys[i]?.contacts[end]?.on === at0.on)) return undefined;
      const side = sideOf(end);
      if (!end.startsWith('foot') && among.some((i) => keys[i]?.contacts[`forearm${side}`])) return undefined;
      const joint = end.startsWith('foot') ? (`ankle${side}` as const) : (`wrist${side}` as const);
      const frame = end as 'handR' | 'footR';
      const onHeel = among.some((i) => keys[i]?.contacts[end]?.kind === 'touch' && (keys[i]?.contacts[end]?.toward ?? 0) < -0.15);
      const local = SPOT_IN[!end.startsWith('foot') ? 'hand' : onHeel ? 'heel' : 'foot'];
      const at = among.map((i) => {
        const b = bodies[i] as Body;
        return add(b.p[joint], apply(b.R[frame], local));
      });
      const n = clip.surfaces[at0.on]?.n ?? [0, 1, 0];
      const away = (p: Vec3) => {
        const d = sub(p, at[0] as Vec3);
        return length(sub(d, scale(n, dot(d, n))));
      };
      return Math.max(...at.map(away)) < 7 ? { local, at } : undefined;
    };
    for (const end of ENDS) {
      const all = staying(end, keys.map((_, i) => i));
      if (all) clip.spots[end] = { local: all.local, at: all.at[0] as Vec3 };
    }
    if (clip.pins)
      clip.stays = keys.map((_, i) => {
        const out: NonNullable<Clip['stays']>[number] = {};
        for (const end of ENDS) {
          const s = clip.spots[end] ? undefined : staying(end, [(i + keys.length - 1) % keys.length, i]);
          if (s) out[end] = { local: s.local, from: s.at[0] as Vec3, to: s.at[1] as Vec3 };
        }
        return out;
      });
  }
  return clip;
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

/** An arm's reach between two keys: gliding along one part, or on the way from one place to another. */
function mixReach(a: Reach | undefined, b: Reach | undefined, u: number): Reaching | undefined {
  if (!a && !b) return undefined;
  if (a && b && a.part === b.part && a.tool === b.tool && a.elbow === b.elbow && Math.abs(a.s - b.s) < 0.6) return { at: lerpPoint(a, b, u) as Reach };
  if (u <= 0) return a ? { at: a } : undefined;
  if (u >= 1) return b ? { at: b } : undefined;
  return { from: a, to: b, u };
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
  // Off the floor nothing but gravity counts: fast away from it, slow at the top.
  for (const k of ['air', 'lift'] as const) {
    const a = from.flat[k] ?? 0;
    const b = to.flat[k] ?? 0;
    if (a || b) out[k] = a <= 0 ? b * (1 - (1 - s) * (1 - s)) : b <= 0 ? a * (1 - s2) : lerp(a, b, s);
  }
  return out;
}

const isArm = (end: End): boolean => end.startsWith('hand') || end.startsWith('forearm');

/** The contacts on the way from one key to the next. What takes off lets go within its first centimetres, not half-way. */
function touchesBetween(clip: Clip, from: ClipKey, to: ClipKey, f: number, flat: FlatPose): Touches {
  const out = mixContacts(from.contacts, to.contacts, f, clip.surfaces);
  const leaves = (k: 'air' | 'lift') => (from.flat[k] ?? 0) > 1 || (to.flat[k] ?? 0) > 1;
  const [air, lift] = [leaves('air'), leaves('lift')];
  if (!air && !lift) return out;
  for (const end of ENDS) {
    if (!air && !isArm(end)) continue;
    const c = from.contacts[end] ?? to.contacts[end];
    const full = c && mixContacts({ [end]: c }, { [end]: c }, 1, clip.surfaces)[end];
    const left = clamp(1 - (flat[air ? 'air' : 'lift'] ?? 0) / 2.5, 0, 1);
    if (!full || left <= 0) delete out[end];
    else out[end] = { s: full.s, hold: left, flat: full.flat * left, back: full.back * left, toes: full.toes * left };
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
  // At a hold nothing changes: solved once.
  if (s === 1) {
    const held = clip.held.get(index);
    if (held) return held;
  }
  const flat = hermitePose(clip, index, s);
  // Hand and contact points ride the same timing: rest at a stop, unit speed through a passing key.
  const n = clip.keys.length;
  const m0 = from.hold > 0 || n < 3 ? 0 : 1;
  const m1 = to.hold > 0 || n < 3 ? 0 : 1;
  const s2 = s * s;
  const s3 = s2 * s;
  const f = (s3 - 2 * s2 + s) * m0 + (-2 * s3 + 3 * s2) + (s3 - s2) * m1;
  const extras = lerpExtras(from.extras, to.extras, f);
  const R = mixReach(from.extras.reachR, to.extras.reachR, f);
  const L = mixReach(from.extras.reachL, to.extras.reachL, f);
  const pin = clip.pins?.[index];
  const spots: Partial<Record<End, Spot>> = {};
  for (const [end, stay] of Object.entries(clip.stays?.[index] ?? {})) spots[end as End] = { local: stay.local, at: add(scale(stay.from, 1 - f), scale(stay.to, f)) };
  const onIt = expandParts(Array.isArray(pin?.at) ? pin.at : []);
  const carries = !!clip.spec.keys[index]?.pin && ENDS.some((e) => onIt.has(e)) && ENDS.every((e) => !onIt.has(e) || (!!from.contacts[e] && !!to.contacts[e]));
  const frame = solveFrame(clip, flat, extras, {
    touches: touchesBetween(clip, from, to, f, flat),
    reaching: { ...(R ? { R } : {}), ...(L ? { L } : {}) },
    spots,
    ...(pin
      ? { pin: { at: pin.at, to: pin.from && pin.to ? add(scale(pin.from, 1 - f), scale(pin.to, f)) : pin.to, bears: carries ? smoothstep(0, 0.2, Math.min(s, 1 - s)) : 0 } }
      : {}),
  });
  if (s === 1) clip.held.set(index, frame);
  return frame;
}

export const cueAt = (clip: Clip, time: number): string | undefined => clip.keys[keyAt(clip, time).index]?.cue;

/** Time at the end of each key's move — handy for still frames. */
export const keyTimes = (clip: Clip): number[] => clip.keys.map((k, i) => (clip.starts[i] as number) + k.dur + k.hold * 0.5);

/** More keys than this are moves, not positions: a get-up, a walk-out hand by hand. */
const MANY_KEYS = 9;
/** The keys worth stopping at, in order: all of them — or, where there are many, the end of each thing the demo says,
 *  without the positions it only comes back through. */
export function stepKeys(clip: Clip): number[] {
  const { keys } = clip;
  if (keys.length <= MANY_KEYS) return keys.map((_, i) => i);
  const known = new Set<string>();
  return keys.flatMap((k, i) => {
    const pose = JSON.stringify(k.flat);
    const again = known.has(pose);
    known.add(pose);
    return !again && keys[i + 1]?.cue !== k.cue ? [i] : [];
  });
}

const stills = new WeakMap<Clip, number>();
/** The moment that shows an exercise best in one picture: the key pose farthest from the first one. */
export function stillTime(clip: Clip): number {
  const known = stills.get(clip);
  if (known !== undefined) return known;
  const times = keyTimes(clip);
  const first = frameAt(clip, times[0] ?? 0).body.p;
  const named = clip.spec.still === undefined ? undefined : times[clip.spec.still];
  let best = named ?? times[0] ?? 0;
  let far = 0;
  for (const t of named === undefined ? times.slice(1) : []) {
    const { p } = frameAt(clip, t).body;
    let sum = 0;
    for (const j of Object.keys(p) as (keyof Body['p'])[]) sum += length(sub(p[j], first[j]));
    // A little farther isn't better: the earlier of two near-equal poses, as the exercise is told.
    if (sum > far * 1.05 + 1) {
      far = sum;
      best = t;
    }
  }
  stills.set(clip, best);
  return best;
}
