/** 3×3 rotation helpers for the demo rig (row-major tuples; no dependencies). */
import { add, cross, dot, length, normalize, scale, sub, type Vec3 } from '../anatomy3d/vec';

export type M3 = readonly [number, number, number, number, number, number, number, number, number];

export const I3: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const RAD = Math.PI / 180;

export const mul = (a: M3, b: M3): M3 => [
  a[0] * b[0] + a[1] * b[3] + a[2] * b[6],
  a[0] * b[1] + a[1] * b[4] + a[2] * b[7],
  a[0] * b[2] + a[1] * b[5] + a[2] * b[8],
  a[3] * b[0] + a[4] * b[3] + a[5] * b[6],
  a[3] * b[1] + a[4] * b[4] + a[5] * b[7],
  a[3] * b[2] + a[4] * b[5] + a[5] * b[8],
  a[6] * b[0] + a[7] * b[3] + a[8] * b[6],
  a[6] * b[1] + a[7] * b[4] + a[8] * b[7],
  a[6] * b[2] + a[7] * b[5] + a[8] * b[8],
];

/** Product of any number of rotations, applied right-to-left to a vector (intrinsic order left-to-right). */
export const chain = (...ms: M3[]): M3 => ms.reduce((acc, m) => mul(acc, m), I3);

export const apply = (m: M3, v: Vec3): Vec3 => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

/** Column i = where the local axis i (0 x · 1 y · 2 z) points in the parent/world frame. */
export const col = (m: M3, i: 0 | 1 | 2): Vec3 => [m[i], m[(3 + i) as 3 | 4 | 5], m[(6 + i) as 6 | 7 | 8]];
export const fromCols = (x: Vec3, y: Vec3, z: Vec3): M3 => [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]];

/** Right-handed rotations in degrees. rx: +y → +z · ry: +z → +x · rz: +x → +y. */
export const rx = (deg: number): M3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [1, 0, 0, 0, c, -s, 0, s, c];
};
export const ry = (deg: number): M3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [c, 0, s, 0, 1, 0, -s, 0, c];
};
export const rz = (deg: number): M3 => {
  const c = Math.cos(deg * RAD);
  const s = Math.sin(deg * RAD);
  return [c, -s, 0, s, c, 0, 0, 0, 1];
};

/** Rotation about a unit axis (Rodrigues). */
export function axisAngle(axis: Vec3, rad: number): M3 {
  const [x, y, z] = axis;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
}

/** The smallest rotation that turns unit vector `from` onto unit vector `to`. */
export function rotationBetween(from: Vec3, to: Vec3): M3 {
  const c = Math.max(-1, Math.min(1, dot(from, to)));
  const axis = cross(from, to);
  const s = length(axis);
  if (s < 1e-6) {
    if (c > 0) return I3;
    // 180°: any axis perpendicular to `from`.
    const ref: Vec3 = Math.abs(from[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
    return axisAngle(normalize(cross(from, ref)), Math.PI);
  }
  return axisAngle(scale(axis, 1 / s), Math.atan2(s, c));
}

export const transpose = (m: M3): M3 => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

/** Part `t` (0 … 1) of the way from frame A to frame B, by the shortest turn. */
export function slerp(A: M3, B: M3, t: number): M3 {
  if (t <= 0) return A;
  if (t >= 1) return B;
  const D = mul(B, transpose(A));
  const angle = Math.acos(Math.max(-1, Math.min(1, (D[0] + D[4] + D[8] - 1) / 2)));
  if (angle < 1e-5) return B;
  let axis: Vec3 = [D[7] - D[5], D[2] - D[6], D[3] - D[1]];
  if (length(axis) < 1e-4) {
    // Half a turn: the axis is the direction D leaves alone.
    const c: Vec3[] = [
      [D[0] + 1, D[3], D[6]],
      [D[1], D[4] + 1, D[7]],
      [D[2], D[5], D[8] + 1],
    ];
    axis = c.reduce((a, b) => (length(b) > length(a) ? b : a));
  }
  return mul(axisAngle(normalize(axis), angle * t), A);
}

/** Re-aim a frame so its local `axis` points along `dir`, with the least twist. */
export function aimFrame(R: M3, axis: Vec3, dir: Vec3): M3 {
  return mul(rotationBetween(normalize(apply(R, axis)), normalize(dir)), R);
}

export { add, cross, dot, length, normalize, scale, sub };
