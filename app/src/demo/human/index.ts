/**
 * The demo's human body: MakeHuman's CC0 base mesh fitted to the demo rig (tools/human/build_human.py
 * writes ./data.ts), skinned on the GPU by src/demo/gl. This module decodes the mesh once and turns a
 * solved rig pose (Body) into one 3×4 matrix per body segment — the same 44 segments the build bound
 * the skin weights to. Pure TypeScript: runs in Hermes, browsers and Node.
 */
import { decodeBase64 } from '../../anatomy3d/base64';
import { add, clamp, cross, dot, length, normalize, scale, sub, type Vec3 } from '../../anatomy3d/vec';
import { apply, axisAngle, col, mul, rx, rz, transpose, type M3 } from '../math';
import type { Body } from '../rig';
import type { Side } from '../types';
import { HUMAN_BINDS, HUMAN_DATA, HUMAN_SEGMENTS, HUMAN_TRIANGLES, HUMAN_VERTICES } from './data';

export type HumanSegment = (typeof HUMAN_SEGMENTS)[number];
export const HUMAN_BONES = HUMAN_SEGMENTS.length;
/** Floats per vertex in HumanMesh.vertices: position 3 · normal 3 · bones 4 · weights 4 · material 4
 *  (kind 0 body / 5 eye; shorts distance in cm or the eye's iris cosine; hair distance, cm; face: + brows, − lips). */
export const HUMAN_STRIDE = 18;
/** The shoulder (tools/human/build_human.py has the same three): the share of the arm's swing its cap turns with,
 *  where an upper arm hangs with its skin at ease (left side; swing and twist are measured from here, so the one
 *  direction without a clear twist is up behind the head and inward, where no arm goes), and the middle of the
 *  range of its twist, in degrees. */
const GIRDLE_SHARE = 0.3;
const EASE: Vec3 = normalize([0.7, -1, 0.4]);
const TWIST_MIDDLE = 20;

export interface HumanMesh {
  /** Interleaved, HUMAN_STRIDE floats per vertex, in the bind space (cm). */
  vertices: Float32Array;
  indices: Uint16Array;
  vertexCount: number;
}

let mesh: HumanMesh | null = null;

/** The mesh, decoded on first use. */
export function humanMesh(): HumanMesh {
  if (mesh) return mesh;
  const bytes = decodeBase64(HUMAN_DATA);
  const n = HUMAN_VERTICES;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = new Float32Array(n * HUMAN_STRIDE);
  const posAt = 0;
  const nrmAt = posAt + n * 6;
  const boneAt = nrmAt + n * 3;
  const wAt = boneAt + n * 4;
  const kindAt = wAt + n * 4;
  const chAt = kindAt + n;
  const triAt = chAt + n * 3;
  for (let i = 0; i < n; i++) {
    const o = i * HUMAN_STRIDE;
    for (let k = 0; k < 3; k++) out[o + k] = view.getInt16(posAt + (i * 3 + k) * 2, true) / 100;
    for (let k = 0; k < 3; k++) out[o + 3 + k] = view.getInt8(nrmAt + i * 3 + k) / 127;
    for (let k = 0; k < 4; k++) out[o + 6 + k] = view.getUint8(boneAt + i * 4 + k);
    for (let k = 0; k < 4; k++) out[o + 10 + k] = view.getUint8(wAt + i * 4 + k) / 255;
    const kind = view.getUint8(kindAt + i);
    out[o + 14] = kind;
    const c = (k: number) => view.getInt8(chAt + i * 3 + k) / 127;
    out[o + 15] = kind > 4 ? c(0) : c(0) * 6;
    out[o + 16] = c(1) * 6;
    out[o + 17] = c(2);
  }
  const indices = new Uint16Array(HUMAN_TRIANGLES * 3);
  for (let i = 0; i < indices.length; i++) indices[i] = view.getUint16(triAt + i * 2, true);
  mesh = { vertices: out, indices, vertexCount: n };
  return mesh;
}

const SEG = Object.fromEntries(HUMAN_SEGMENTS.map((s, i) => [s, i])) as Record<HumanSegment, number>;
const BIND_K = HUMAN_BINDS.map((b) => b.k as unknown as M3);
const BIND_O = HUMAN_BINDS.map((b) => b.o as unknown as Vec3);
const offsetOf = (s: HumanSegment): Vec3 => (HUMAN_BINDS[SEG[s]]?.off ?? [0, 0, 0]) as unknown as Vec3;

/** Rotation taking unit vector a onto unit vector b (the shortest way). */
function fromTo(a: Vec3, b: Vec3): M3 {
  const axis = cross(a, b);
  const s = length(axis);
  const c = clamp(dot(a, b), -1, 1);
  if (s < 1e-6) return c > 0 ? [1, 0, 0, 0, 1, 0, 0, 0, 1] : axisAngle(normalize(Math.abs(a[0]) < 0.9 ? cross(a, [1, 0, 0]) : cross(a, [0, 1, 0])), Math.PI);
  return axisAngle([axis[0] / s, axis[1] / s, axis[2] / s], Math.atan2(s, c));
}

/** The forearm's frame with half its twist (the elbow end of the forearm). */
function halfTwist(U: M3, F: M3): M3 {
  const yF = col(F, 1);
  const NT = mul(fromTo(col(U, 1), yF), U);
  const z0 = col(NT, 2);
  const z1 = col(F, 2);
  const tw = Math.atan2(dot(cross(z0, z1), yF), dot(z0, z1));
  return mul(axisAngle(yF, tw / 2), NT);
}

/** The shoulder cap (a share of the arm's swing) and the shoulder end of the upper arm (all of its swing, half
 *  its twist), so the skin of a raised or turned arm doesn't wring at the shoulder. */
function shoulderFrames(T: M3, U: M3, sx: number): { cap: M3; top: M3 } {
  const ease: Vec3 = [sx * EASE[0], EASE[1], EASE[2]];
  const y = col(U, 1);
  const d = apply(transpose(T), scale(y, -1));
  const axis = cross(ease, d);
  const al = length(axis);
  const swing = Math.atan2(al, dot(ease, d));
  const turned = (share: number): M3 => (al > 1e-6 ? mul(T, axisAngle([axis[0] / al, axis[1] / al, axis[2] / al], share * swing)) : T);
  const N = mul(turned(1), fromTo([0, -1, 0], ease));
  const z0 = col(N, 2);
  const z1 = col(U, 2);
  const middle = (sx * TWIST_MIDDLE * Math.PI) / 180;
  const off = Math.atan2(dot(cross(z0, z1), y), dot(z0, z1)) - middle;
  const twist = middle + off - 2 * Math.PI * Math.round(off / (2 * Math.PI));
  return { cap: turned(GIRDLE_SHARE), top: mul(axisAngle(y, twist / 2), N) };
}

/** The thumb's direction in the hand frame (the rig's handPrims). */
const thumbDir = (sx: number, curl: number, lift: number): Vec3 =>
  normalize([sx * (0.62 - 0.5 * curl + 0.5 * lift), -0.62 + 0.25 * lift, 0.45 + 0.4 * curl - 0.45 * lift]);

/** The four fingers: how much more each curls in a relaxed hand, and how far it fans out (degrees, toward the thumb). */
const FINGERS = [
  { name: 'index', more: -0.35, fan: 13 },
  { name: 'middle', more: -0.05, fan: 3 },
  { name: 'ring', more: 0.18, fan: -7 },
  { name: 'little', more: 0.35, fan: -19 },
] as const;

/** Bone groups, for a caller that needs only some of them. */
export const BONES_TRUNK = 1;
export const BONES_ARM: readonly number[] = [2, 4]; // R, L
export const BONES_LEG: readonly number[] = [8, 16];
export const ALL_BONES = 31;

/**
 * Writes the segment matrices for a pose into `out` (HUMAN_BONES × 12 floats: three rows [a b c t] of
 * a 3×4 affine map from the bind space to the world). `groups`: only these bone groups.
 */
export function humanBones(b: Body, out: Float32Array, groups = ALL_BONES): Float32Array {
  const { p, R, pose } = b;
  const put = (s: HumanSegment, Rs: M3, origin: Vec3) => {
    const i = SEG[s];
    const A = mul(Rs, BIND_K[i] as M3);
    const t = sub(origin, apply(A, BIND_O[i] as Vec3));
    const o = i * 12;
    out[o] = A[0]; out[o + 1] = A[1]; out[o + 2] = A[2]; out[o + 3] = t[0];
    out[o + 4] = A[3]; out[o + 5] = A[4]; out[o + 6] = A[5]; out[o + 7] = t[1];
    out[o + 8] = A[6]; out[o + 9] = A[7]; out[o + 10] = A[8]; out[o + 11] = t[2];
  };
  const child = (s: HumanSegment, parentR: M3, parentO: Vec3) => add(parentO, apply(parentR, offsetOf(s)));

  if (groups & BONES_TRUNK) {
    put('pelvis', R.pelvis, p.root);
    put('lumbar', R.lumbar, p.lumbar);
    put('thorax', R.thorax, p.thor);
    put('neck', R.neck, p.c7);
    put('head', R.head, p.pivot);
    put('jaw', R.jaw, child('jaw', R.head, p.pivot));
  }

  for (const side of ['R', 'L'] as const satisfies readonly Side[]) {
    if (!(groups & (BONES_ARM[side === 'R' ? 0 : 1] as number))) continue;
    const sx = side === 'R' ? -1 : 1;
    const gh = p[`gh${side}`];
    const Rua = R[`upperArm${side}`];
    const Rfa = R[`forearm${side}`];
    const Rh = R[`hand${side}`];
    const { cap, top } = shoulderFrames(R.thorax, Rua, sx);
    put(`girdle${side}`, cap, gh);
    put(`upperArm1${side}`, top, gh);
    put(`upperArm${side}`, Rua, gh);
    put(`forearm1${side}`, halfTwist(Rua, Rfa), p[`elbow${side}`]);
    put(`forearm${side}`, Rfa, p[`elbow${side}`]);
    put(`hand${side}`, Rh, p[`wrist${side}`]);
    // Fingers curl at the knuckles and the middle joints with the grip — a relaxed hand more toward the
    // little finger — and fan out with `spread`; the thumb folds in.
    const grip = clamp(pose[`arm${side}.grip`] ?? 0, -0.6, 1);
    const curl = Math.max(0, grip);
    const lift = clamp(pose[`arm${side}.thumb`] ?? 0, 0, 1);
    const spread = clamp(pose[`arm${side}.spread`] ?? 0, 0, 1);
    for (const { name, more, fan } of FINGERS) {
      const k = 1 + more * (1 - curl);
      const R1 = mul(mul(Rh, rz(sx * fan * spread)), rx(-70 * grip * k));
      const o1 = child(`${name}1${side}`, Rh, p[`wrist${side}`]);
      put(`${name}1${side}`, R1, o1);
      const o2 = add(o1, apply(R1, sub(offsetOf(`${name}2${side}`), offsetOf(`${name}1${side}`))));
      put(`${name}2${side}`, mul(R1, rx(-85 * curl * k)), o2);
    }
    put(`thumb${side}`, mul(Rh, fromTo(thumbDir(sx, 0, 0), thumbDir(sx, curl, lift))), child(`thumb${side}`, Rh, p[`wrist${side}`]));
  }
  for (const side of ['R', 'L'] as const satisfies readonly Side[]) {
    if (!(groups & (BONES_LEG[side === 'R' ? 0 : 1] as number))) continue;
    put(`thigh${side}`, R[`thigh${side}`], p[`hip${side}`]);
    put(`shank${side}`, R[`shank${side}`], p[`knee${side}`]);
    const Rf = R[`foot${side}`];
    put(`foot${side}`, Rf, p[`ankle${side}`]);
    put(`toes${side}`, mul(Rf, rx(-(pose[`leg${side}.toe`] ?? 0))), child(`toes${side}`, Rf, p[`ankle${side}`]));
  }
  return out;
}

export const newBoneArray = (): Float32Array => new Float32Array(HUMAN_BONES * 12);
