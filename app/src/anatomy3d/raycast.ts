/** Ray queries on MeshData (Möller–Trumbore with AABB rejection). Used for taps and marker placement. */
import type { Ray } from './camera';
import type { Bounds, MeshData } from './mesh';
import type { Vec3 } from './vec';

export interface RayHit {
  t: number;
  p: Vec3;
  /** Geometric (face) normal, facing the ray origin. */
  n: Vec3;
}

/** Entry distance of the ray into the box (0 if it starts inside), or null when it misses. */
export function rayBox(ray: Ray, b: Bounds, pad = 0): number | null {
  let tMin = 0;
  let tMax = Infinity;
  for (let a = 0; a < 3; a++) {
    const o = ray.origin[a] as number;
    const d = ray.dir[a] as number;
    const lo = (b.min[a] as number) - pad;
    const hi = (b.max[a] as number) + pad;
    if (Math.abs(d) < 1e-12) {
      if (o < lo || o > hi) return null;
      continue;
    }
    let t1 = (lo - o) / d;
    let t2 = (hi - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  return tMin;
}

/** Nearest intersection of the ray with the mesh (either facing), or null. */
export function rayMesh(ray: Ray, mesh: MeshData, maxT = Infinity): RayHit | null {
  const p = mesh.positions;
  const idx = mesh.indices;
  const [ox, oy, oz] = ray.origin;
  const [dx, dy, dz] = ray.dir;
  let bestT = maxT;
  let best = -1;
  for (let i = 0; i < idx.length; i += 3) {
    const a = (idx[i] as number) * 3;
    const b = (idx[i + 1] as number) * 3;
    const c = (idx[i + 2] as number) * 3;
    const ax = p[a] as number;
    const ay = p[a + 1] as number;
    const az = p[a + 2] as number;
    const e1x = (p[b] as number) - ax;
    const e1y = (p[b + 1] as number) - ay;
    const e1z = (p[b + 2] as number) - az;
    const e2x = (p[c] as number) - ax;
    const e2y = (p[c + 1] as number) - ay;
    const e2z = (p[c + 2] as number) - az;
    const px = dy * e2z - dz * e2y;
    const py = dz * e2x - dx * e2z;
    const pz = dx * e2y - dy * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < 1e-10) continue;
    const inv = 1 / det;
    const tx = ox - ax;
    const ty = oy - ay;
    const tz = oz - az;
    const u = (tx * px + ty * py + tz * pz) * inv;
    if (u < 0 || u > 1) continue;
    const qx = ty * e1z - tz * e1y;
    const qy = tz * e1x - tx * e1z;
    const qz = tx * e1y - ty * e1x;
    const v = (dx * qx + dy * qy + dz * qz) * inv;
    if (v < 0 || u + v > 1) continue;
    const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
    if (t > 1e-6 && t < bestT) {
      bestT = t;
      best = i;
    }
  }
  if (best < 0) return null;
  const a = (idx[best] as number) * 3;
  const b = (idx[best + 1] as number) * 3;
  const c = (idx[best + 2] as number) * 3;
  const e1: Vec3 = [(p[b] as number) - (p[a] as number), (p[b + 1] as number) - (p[a + 1] as number), (p[b + 2] as number) - (p[a + 2] as number)];
  const e2: Vec3 = [(p[c] as number) - (p[a] as number), (p[c + 1] as number) - (p[a + 1] as number), (p[c + 2] as number) - (p[a + 2] as number)];
  let n: Vec3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  n = [n[0] / len, n[1] / len, n[2] / len];
  if (n[0] * dx + n[1] * dy + n[2] * dz > 0) n = [-n[0], -n[1], -n[2]];
  return { t: bestT, p: [ox + dx * bestT, oy + dy * bestT, oz + dz * bestT], n };
}
