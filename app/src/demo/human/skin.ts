/**
 * The human's skin for the pose solver: where it touches things, and where a named spot on it is. The rig's
 * simple shapes only run near the skin, so a body resting on them left hands and knees hovering or sunk in
 * the floor, and balls and glows off the skin. Everything here moves with the same bones and weights as the
 * drawn body. Pure TypeScript.
 */
import { decodeBase64 } from '../../anatomy3d/base64';
import type { Vec3 } from '../../anatomy3d/vec';
import type { Body } from '../rig';
import type { BodyPart } from '../types';
import { HUMAN_BINDS, HUMAN_SEGMENTS } from './data';
import { ALL_BONES, BONES_ARM, BONES_LEG, BONES_TRUNK, HUMAN_STRIDE, humanBones, humanMesh, newBoneArray } from './index';
import { SKIN_NODES } from './nodes';

/** How far soft tissue gives way under load (cm): seats and backs flatten, knuckles don't. */
const SOFT: Record<string, number> = {
  glutes: 1.5, pelvis: 1, thigh: 1.2, chest: 1, abdomen: 1.2, neck: 0.5, head: 0.5, jaw: 0.4,
  upperArm: 0.9, forearm: 0.5, hand: 0.25, knee: 0.4, shank: 0.6, foot: 0.3, toes: 0.25,
};
const PAIRED = ['upperArm', 'forearm', 'hand', 'thigh', 'knee', 'shank', 'foot', 'toes'] as const;
const MIDLINE = ['pelvis', 'glutes', 'abdomen', 'chest', 'neck', 'head', 'jaw'] as const;
/** Every part that can touch something. */
export const SKIN_PARTS: readonly BodyPart[] = [...MIDLINE, ...PAIRED.flatMap((p) => [`${p}R`, `${p}L`] as const)];
const softs = new Map<string, number>(SKIN_PARTS.map((p) => [p, SOFT[p.replace(/[RL]$/, '')] ?? 0]));
export const softness = (part: string): number => softs.get(part) ?? 0;

/** The bones a part's skin moves with. */
const groupsOf = (part: string): number => partGroups.get(part) ?? BONES_TRUNK;
function findGroups(part: string): number {
  const side = part.endsWith('L') ? 1 : 0;
  const arm = BONES_ARM[side] as number;
  const leg = BONES_LEG[side] as number;
  switch (part.replace(/[RL]$/, '')) {
    case 'hand':
    case 'forearm':
      return arm;
    case 'upperArm':
      return arm | BONES_TRUNK;
    case 'knee':
    case 'shank':
    case 'foot':
    case 'toes':
      return leg;
    case 'thigh':
      return leg | BONES_TRUNK;
    case 'chest':
    case 'neck':
      return BONES_TRUNK | (BONES_ARM[0] as number) | (BONES_ARM[1] as number);
    case 'pelvis':
    case 'glutes':
      return BONES_TRUNK | (BONES_LEG[0] as number) | (BONES_LEG[1] as number);
    default:
      return BONES_TRUNK;
  }
}

const partGroups = new Map<string, number>(SKIN_PARTS.map((p) => [p, findGroups(p)]));

/** The body part a skin vertex belongs to, from its strongest bone (and, round the knee and elbow, its place). */
function partOf(seg: string, x: number, y: number, z: number): string {
  const side = /[RL]$/.test(seg) ? seg.slice(-1) : '';
  const base = side ? seg.slice(0, -1).replace(/^(index|middle|ring|little)[12]$/, 'hand') : seg;
  const near = (name: string, r: number) => {
    const o = HUMAN_BINDS[(HUMAN_SEGMENTS as readonly string[]).indexOf(name)]?.o as [number, number, number];
    return Math.hypot(x - o[0], y - o[1], z - o[2]) < r;
  };
  switch (base) {
    case 'pelvis':
      return z < -2 ? 'glutes' : 'pelvis';
    case 'lumbar':
      return 'abdomen';
    case 'thorax':
    case 'girdle':
      return 'chest';
    case 'upperArm1':
      return `upperArm${side}`;
    case 'upperArm':
      return near(`forearm${side}`, 6.5) ? `forearm${side}` : `upperArm${side}`;
    case 'forearm1':
    case 'forearm':
      return `forearm${side}`;
    case 'hand':
    case 'thumb':
      return `hand${side}`;
    case 'thigh':
      return near(`shank${side}`, 9) ? `knee${side}` : near(`thigh${side}`, 15) && z < 0 ? 'glutes' : `thigh${side}`;
    case 'shank':
      return near(`shank${side}`, 9) ? `knee${side}` : `shank${side}`;
    default:
      return base + side;
  }
}

const DIRECTIONS = 44;
/** What sticks out changes when a joint bends: the front of a bent knee, the tip of the elbow, the seat. These parts
 *  are also looked at with these segments turned about that joint (degrees about the body's left-right axis). */
const BENT: Record<string, { moving: readonly string[]; about: string; deg: readonly number[] }> = {
  knee: { moving: ['shank', 'foot', 'toes'], about: 'shank', deg: [70, 100, 135] },
  forearm: { moving: ['forearm1', 'forearm', 'hand'], about: 'forearm', deg: [-90] },
  glutes: { moving: ['thigh', 'shank'], about: 'thigh', deg: [-90, -120] },
  pelvis: { moving: ['thigh', 'shank'], about: 'thigh', deg: [-90, -120] },
};
let outermost: Map<string, readonly number[]> | null = null;

/** The outermost vertices of each part (30 to 80): the farthest one in each of a spread of directions. */
function outermostVertices(): Map<string, readonly number[]> {
  if (outermost) return outermost;
  const { vertices: V, vertexCount } = humanMesh();
  const members = new Map<string, number[]>();
  for (let i = 0; i < vertexCount; i++) {
    const o = i * HUMAN_STRIDE;
    if ((V[o + 14] as number) > 0) continue; // the eyes
    let bone = 0;
    let best = -1;
    for (let j = 0; j < 4; j++) {
      const w = V[o + 10 + j] as number;
      if (w > best) {
        best = w;
        bone = V[o + 6 + j] as number;
      }
    }
    const part = partOf(HUMAN_SEGMENTS[bone] as string, V[o] as number, V[o + 1] as number, V[o + 2] as number);
    const list = members.get(part);
    if (list) list.push(i);
    else members.set(part, [i]);
  }
  outermost = new Map();
  for (const [part, list] of members) {
    const picked = new Set<number>();
    const pick = (at: Float32Array) => {
      for (let d = 0; d < DIRECTIONS; d++) {
        // Evenly spread over the sphere (Fibonacci).
        const h = 1 - (2 * d + 1) / DIRECTIONS;
        const r = Math.sqrt(1 - h * h);
        const a = d * 2.399963;
        const dx = r * Math.cos(a);
        const dz = r * Math.sin(a);
        let far = -Infinity;
        let best = -1;
        for (let k = 0; k < list.length; k++) {
          const v = (at[k * 3] as number) * dx + (at[k * 3 + 1] as number) * h + (at[k * 3 + 2] as number) * dz;
          if (v > far) {
            far = v;
            best = list[k] as number;
          }
        }
        picked.add(best);
      }
    };
    pick(bent(list, null, 0));
    const bend = BENT[part.replace(/[RL]$/, '')];
    if (bend) for (const deg of bend.deg) pick(bent(list, bend, deg));
    outermost.set(part, [...picked]);
  }
  return outermost;
}

/** Vertices in the bind pose, with the segments of `bend` turned `deg` about their joint. */
function bent(list: readonly number[], bend: (typeof BENT)[string] | null, deg: number): Float32Array {
  const { vertices: V } = humanMesh();
  const segments = HUMAN_SEGMENTS as readonly string[];
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const pivots = segments.map((seg) => {
    const side = seg.slice(-1);
    const base = seg.slice(0, -1).replace(/^(index|middle|ring|little)[12]$|^thumb$/, 'hand');
    return bend?.moving.includes(base) ? HUMAN_BINDS[segments.indexOf(bend.about + side)]?.o : undefined;
  });
  const out = new Float32Array(list.length * 3);
  list.forEach((i, k) => {
    const o = i * HUMAN_STRIDE;
    const [x, y, z] = [V[o], V[o + 1], V[o + 2]] as [number, number, number];
    let turned = 0;
    let about: readonly number[] | undefined;
    for (let j = 0; j < 4; j++) {
      const w = V[o + 10 + j] as number;
      const pivot = w > 0 ? pivots[V[o + 6 + j] as number] : undefined;
      if (pivot) {
        turned += w;
        about = pivot;
      }
    }
    const dy = y - (about?.[1] ?? 0);
    const dz = z - (about?.[2] ?? 0);
    out[k * 3] = x;
    out[k * 3 + 1] = y + turned * (dy * c - dz * s - dy);
    out[k * 3 + 2] = z + turned * (dy * s + dz * c - dz);
  });
  return out;
}

// ─── Named spots ────────────────────────────────────────────────────────────────────────
/** The grid of ./nodes.ts: rows along a part (s 0 … 1), columns round it (deg 0 … 360). */
export const NODE_ROWS = 9;
export const NODE_COLS = 24;
/** Bytes per node: triangle (uint16), then the weights of its first two corners (uint8 each, / 255). */
const NODE_BYTES = 4;
const nodeKey = (part: BodyPart): string =>
  part === 'jaw' ? 'head' : part.startsWith('knee') ? part.replace('knee', 'shank') : part.startsWith('toes') ? part.replace('toes', 'foot') : part;

let nodeView: DataView | null = null;
function nodes(): DataView {
  if (!nodeView) {
    const bytes = decodeBase64(SKIN_NODES.data);
    nodeView = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  return nodeView;
}

const ORIGIN: Vec3 = [0, 0, 0];
const UP: Vec3 = [0, 1, 0];

/** The skin of one solved pose. Bones and points are worked out only for what is asked about. */
export class Skin {
  private readonly bones = newBoneArray();
  private done = 0;
  private readonly cache = new Map<string, Float32Array>();

  constructor(private readonly body: Body) {}

  /** The skin of the same pose, moved by `d`: `body` is this one's, translated. */
  moved(body: Body, d: Vec3): Skin {
    const out = new Skin(body);
    out.bones.set(this.bones);
    for (let b = 3; b < out.bones.length; b += 12) for (let k = 0; k < 3; k++) out.bones[b + k * 4] = (out.bones[b + k * 4] as number) + d[k as 0 | 1 | 2];
    out.done = this.done;
    for (const [part, pts] of this.cache) {
      const q = new Float32Array(pts);
      for (let i = 0; i < q.length; i++) q[i] = (q[i] as number) + d[(i % 3) as 0 | 1 | 2];
      out.cache.set(part, q);
    }
    return out;
  }

  /** Some bones have moved (IK): forgets what hung on them. */
  forget(groups: number): void {
    this.done &= ~groups;
    for (const part of [...this.cache.keys()]) if (groupsOf(part) & groups) this.cache.delete(part);
  }

  /** The matrices of every bone, for drawing (see humanBones). */
  all(): Float32Array {
    this.need(ALL_BONES);
    return this.bones;
  }

  private need(groups: number): void {
    const missing = groups & ~this.done;
    if (!missing) return;
    humanBones(this.body, this.bones, missing);
    this.done |= missing;
  }

  /** Writes vertex i's position into out[at…at+2], times `share`, added to what is there. */
  private vertex(i: number, out: Float32Array | number[], at: number, share = 1): void {
    const V = humanMesh().vertices;
    const B = this.bones;
    const o = i * HUMAN_STRIDE;
    const x = V[o] as number;
    const y = V[o + 1] as number;
    const z = V[o + 2] as number;
    for (let j = 0; j < 4; j++) {
      const w = (V[o + 10 + j] as number) * share;
      if (w <= 0) continue;
      const b = (V[o + 6 + j] as number) * 12;
      out[at] = (out[at] as number) + w * ((B[b] as number) * x + (B[b + 1] as number) * y + (B[b + 2] as number) * z + (B[b + 3] as number));
      out[at + 1] = (out[at + 1] as number) + w * ((B[b + 4] as number) * x + (B[b + 5] as number) * y + (B[b + 6] as number) * z + (B[b + 7] as number));
      out[at + 2] = (out[at + 2] as number) + w * ((B[b + 8] as number) * x + (B[b + 9] as number) * y + (B[b + 10] as number) * z + (B[b + 11] as number));
    }
  }

  /** A part's outermost skin points in the world (x, y, z, …). Empty for an unknown part. */
  points(part: string): Float32Array {
    let pts = this.cache.get(part);
    if (!pts) {
      const list = outermostVertices().get(part) ?? [];
      this.need(groupsOf(part));
      pts = new Float32Array(list.length * 3);
      for (let k = 0; k < list.length; k++) this.vertex(list[k] as number, pts, k * 3);
      this.cache.set(part, pts);
    }
    return pts;
  }

  /** The least distance of a part's skin from the plane through `p` with unit normal `n` (negative: behind it),
   *  after the soft tissue has given way. Infinity for an unknown part. */
  distance(part: string, p: Vec3, n: Vec3): number {
    const pts = this.points(part);
    let min = Infinity;
    for (let k = 0; k < pts.length; k += 3) {
      const d = n[0] * (pts[k] as number) + n[1] * (pts[k + 1] as number) + n[2] * (pts[k + 2] as number);
      if (d < min) min = d;
    }
    return min - (n[0] * p[0] + n[1] * p[1] + n[2] * p[2]) + softness(part);
  }

  /** Height of a part's lowest skin above the floor. */
  low(part: string): number {
    return this.distance(part, ORIGIN, UP);
  }

  /** A spot on the skin: `s` along the part, `deg` round it (see SurfacePoint). */
  spot(part: BodyPart, s: number, deg: number): Vec3 | null {
    const at = SKIN_NODES.parts.indexOf(nodeKey(part));
    if (at < 0) return null;
    this.need(groupsOf(nodeKey(part)));
    const view = nodes();
    const { indices } = humanMesh();
    const y = Math.min(1, Math.max(0, s)) * (NODE_ROWS - 1);
    const x = ((((deg % 360) + 360) % 360) / 360) * NODE_COLS;
    const row = Math.min(NODE_ROWS - 2, Math.floor(y));
    const c = Math.floor(x) % NODE_COLS;
    const fy = y - row;
    const fx = x - Math.floor(x);
    const out = [0, 0, 0];
    for (let k = 0; k < 4; k++) {
      const share = (k & 1 ? fx : 1 - fx) * (k & 2 ? fy : 1 - fy);
      if (share <= 0) continue;
      const node = (at * NODE_ROWS + row + (k >> 1)) * NODE_COLS + ((c + (k & 1)) % NODE_COLS);
      const o = node * NODE_BYTES;
      const tri = view.getUint16(o, true) * 3;
      const a = view.getUint8(o + 2) / 255;
      const b = view.getUint8(o + 3) / 255;
      this.vertex(indices[tri] as number, out, 0, share * a);
      this.vertex(indices[tri + 1] as number, out, 0, share * b);
      this.vertex(indices[tri + 2] as number, out, 0, share * Math.max(0, 1 - a - b));
    }
    return out as unknown as Vec3;
  }
}

const skins = new WeakMap<Body, Skin>();
/** The skin of a body, worked out once per pose. */
export function skinOf(b: Body): Skin {
  let s = skins.get(b);
  if (!s) {
    s = new Skin(b);
    skins.set(b, s);
  }
  return s;
}
/** Call after changing a body in place (IK): the skin of those bones has moved. */
export const forgetSkin = (b: Body, groups: number): void => skins.get(b)?.forget(groups);
export const armBones = (side: string): number => BONES_ARM[side === 'R' ? 0 : 1] as number;
export const legBones = (side: string): number => BONES_LEG[side === 'R' ? 0 : 1] as number;
/** `to` is `from` moved by `d`: keeps what is already worked out. */
export function moveSkin(from: Body, to: Body, d: Vec3): void {
  const s = skins.get(from);
  if (s) skins.set(to, s.moved(to, d));
}
