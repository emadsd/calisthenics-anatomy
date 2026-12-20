/**
 * Orbit camera math shared by the device renderer (three.js) and picking. Column-major matrices,
 * same conventions as WebGL/three.js. Yaw 0 looks at the body's front; yaw π looks at its back;
 * yaw −π/2 looks at its right side.
 */
import { add, clamp, cross, dot, normalize, scale, sub, type Vec3 } from './vec';

export interface Orbit {
  yaw: number;
  pitch: number;
  distance: number;
  target: Vec3;
}

export interface CameraPose {
  eye: Vec3;
  target: Vec3;
  up: Vec3;
  fovDeg: number;
  near: number;
  far: number;
}

export const FOV_DEG = 32;
export const PITCH_LIMIT = 1.25;
export const DISTANCE_LIMITS = { min: 22, max: 420 } as const;

export function orbitDirection(yaw: number, pitch: number): Vec3 {
  return [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)];
}

export function poseOf(o: Orbit): CameraPose {
  const eye = add(o.target, scale(orbitDirection(o.yaw, o.pitch), o.distance));
  return { eye, target: o.target, up: [0, 1, 0], fovDeg: FOV_DEG, near: Math.max(1, o.distance * 0.05), far: o.distance + 400 };
}

export function clampOrbit(o: Orbit): Orbit {
  return {
    yaw: o.yaw,
    pitch: clamp(o.pitch, -PITCH_LIMIT, PITCH_LIMIT),
    distance: clamp(o.distance, DISTANCE_LIMITS.min, DISTANCE_LIMITS.max),
    target: o.target,
  };
}

/** Distance at which a sphere of `radius` fills the view with some breathing room. */
export function fitDistance(radius: number, aspect: number, margin = 1.15): number {
  const fovY = (FOV_DEG * Math.PI) / 180;
  const fovX = 2 * Math.atan(Math.tan(fovY / 2) * aspect);
  const fov = Math.min(fovY, fovX);
  return clamp((radius * margin) / Math.sin(fov / 2), DISTANCE_LIMITS.min, DISTANCE_LIMITS.max);
}

/** Shortest-path angle interpolation (radians). */
export function lerpAngle(a: number, b: number, t: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

export function lerpOrbit(a: Orbit, b: Orbit, t: number): Orbit {
  return {
    yaw: lerpAngle(a.yaw, b.yaw, t),
    pitch: a.pitch + (b.pitch - a.pitch) * t,
    distance: a.distance + (b.distance - a.distance) * t,
    target: [
      a.target[0] + (b.target[0] - a.target[0]) * t,
      a.target[1] + (b.target[1] - a.target[1]) * t,
      a.target[2] + (b.target[2] - a.target[2]) * t,
    ],
  };
}

/** Yaw that looks at a surface whose outward normal (projected on the floor) is `n`. */
export function yawFacing(n: Vec3): number {
  return Math.atan2(n[0], n[2]);
}

// ─── Matrices (column-major) ──────────────────────────────────────────────────────────────

export type Mat4 = Float32Array;

export function perspective(fovDeg: number, aspect: number, near: number, far: number): Mat4 {
  const f = 1 / Math.tan((fovDeg * Math.PI) / 360);
  const nf = 1 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

export function lookAt(eye: Vec3, target: Vec3, up: Vec3): Mat4 {
  const z = normalize(sub(eye, target));
  const x = normalize(cross(up, z));
  const y = cross(z, x);
  const m = new Float32Array(16);
  m[0] = x[0];
  m[4] = x[1];
  m[8] = x[2];
  m[1] = y[0];
  m[5] = y[1];
  m[9] = y[2];
  m[2] = z[0];
  m[6] = z[1];
  m[10] = z[2];
  m[12] = -dot(x, eye);
  m[13] = -dot(y, eye);
  m[14] = -dot(z, eye);
  m[15] = 1;
  return m;
}

/** Upper-left 3×3 of a rigid view matrix = its normal matrix. */
export function normalMatrixOf(view: Mat4): Float32Array {
  return Float32Array.from([
    view[0] as number,
    view[1] as number,
    view[2] as number,
    view[4] as number,
    view[5] as number,
    view[6] as number,
    view[8] as number,
    view[9] as number,
    view[10] as number,
  ]);
}

export interface Ray {
  origin: Vec3;
  dir: Vec3;
}

/** Ray through a point given in normalised device coordinates (−1…1, y up). */
export function rayFromNdc(pose: CameraPose, aspect: number, ndcX: number, ndcY: number): Ray {
  const forward = normalize(sub(pose.target, pose.eye));
  const right = normalize(cross(forward, pose.up));
  const up = cross(right, forward);
  const t = Math.tan((pose.fovDeg * Math.PI) / 360);
  const dir = normalize(add(forward, add(scale(right, ndcX * t * aspect), scale(up, ndcY * t))));
  return { origin: pose.eye, dir };
}

/** World point → pixel position (origin top-left) and whether it is in front of the camera. */
export function projectToScreen(
  pose: CameraPose,
  width: number,
  height: number,
  p: Vec3,
): { x: number; y: number; visible: boolean } {
  const forward = normalize(sub(pose.target, pose.eye));
  const right = normalize(cross(forward, pose.up));
  const up = cross(right, forward);
  const rel = sub(p, pose.eye);
  const depth = dot(rel, forward);
  const t = Math.tan((pose.fovDeg * Math.PI) / 360);
  const aspect = width / height;
  const ndcX = dot(rel, right) / (depth * t * aspect);
  const ndcY = dot(rel, up) / (depth * t);
  return { x: ((ndcX + 1) / 2) * width, y: ((1 - ndcY) / 2) * height, visible: depth > 0 };
}
