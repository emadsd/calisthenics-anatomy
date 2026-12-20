/**
 * Bounding-volume hierarchy over the triangles of many meshes, for fast ray queries at build time
 * (ambient-occlusion baking, atlas import). Flat typed arrays, median split, ≤ 4 triangles a leaf.
 */
import type { MeshData } from './mesh';
import type { Vec3 } from './vec';

const LEAF = 4;

export interface TriangleBVH {
  /** Nearest hit distance along `dir` (unit) from `origin`, or Infinity if none before `maxT`. */
  nearest(origin: Vec3, dir: Vec3, maxT: number): number;
  readonly triangles: number;
}

export function buildBVH(meshes: readonly MeshData[]): TriangleBVH {
  let triCount = 0;
  for (const m of meshes) triCount += m.indices.length / 3;
  // Triangle vertices, 9 floats each, and centroids for splitting.
  const tri = new Float32Array(triCount * 9);
  const cen = new Float32Array(triCount * 3);
  let t = 0;
  for (const m of meshes) {
    const p = m.positions;
    const idx = m.indices;
    for (let i = 0; i < idx.length; i += 3, t++) {
      for (let k = 0; k < 3; k++) {
        const v = (idx[i + k] as number) * 3;
        tri[t * 9 + k * 3] = p[v] as number;
        tri[t * 9 + k * 3 + 1] = p[v + 1] as number;
        tri[t * 9 + k * 3 + 2] = p[v + 2] as number;
      }
      for (let a = 0; a < 3; a++) {
        cen[t * 3 + a] = ((tri[t * 9 + a] as number) + (tri[t * 9 + 3 + a] as number) + (tri[t * 9 + 6 + a] as number)) / 3;
      }
    }
  }

  const order = new Uint32Array(triCount);
  for (let i = 0; i < triCount; i++) order[i] = i;
  const maxNodes = Math.max(1, 2 * triCount + 1);
  const box = new Float32Array(maxNodes * 6);
  // Inner nodes: `first` = left child, `second` = right child. Leaves: `first` = first triangle (in
  // `order`), `count` = how many.
  const first = new Int32Array(maxNodes);
  const second = new Int32Array(maxNodes);
  const count = new Int32Array(maxNodes); // 0 = inner node
  let nodes = 0;

  const build = (start: number, end: number): number => {
    const node = nodes++;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    let cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity;
    for (let i = start; i < end; i++) {
      const tt = order[i] as number;
      for (let k = 0; k < 3; k++) {
        const o = tt * 9 + k * 3;
        const x = tri[o] as number, y = tri[o + 1] as number, z = tri[o + 2] as number;
        if (x < x0) x0 = x;
        if (y < y0) y0 = y;
        if (z < z0) z0 = z;
        if (x > x1) x1 = x;
        if (y > y1) y1 = y;
        if (z > z1) z1 = z;
      }
      const cx = cen[tt * 3] as number, cy = cen[tt * 3 + 1] as number, cz = cen[tt * 3 + 2] as number;
      if (cx < cx0) cx0 = cx;
      if (cy < cy0) cy0 = cy;
      if (cz < cz0) cz0 = cz;
      if (cx > cx1) cx1 = cx;
      if (cy > cy1) cy1 = cy;
      if (cz > cz1) cz1 = cz;
    }
    box.set([x0, y0, z0, x1, y1, z1], node * 6);
    const n = end - start;
    if (n <= LEAF) {
      first[node] = start;
      count[node] = n;
      return node;
    }
    const ex = cx1 - cx0, ey = cy1 - cy0, ez = cz1 - cz0;
    const axis = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
    const mid = axis === 0 ? (cx0 + cx1) / 2 : axis === 1 ? (cy0 + cy1) / 2 : (cz0 + cz1) / 2;
    // Partition around the centroid midpoint; fall back to an even split for degenerate spreads.
    let i = start;
    let j = end - 1;
    while (i <= j) {
      if ((cen[(order[i] as number) * 3 + axis] as number) < mid) i++;
      else {
        const tmp = order[i] as number;
        order[i] = order[j] as number;
        order[j] = tmp;
        j--;
      }
    }
    let split = i;
    if (split === start || split === end) split = (start + end) >> 1;
    first[node] = build(start, split);
    second[node] = build(split, end);
    count[node] = 0;
    return node;
  };
  if (triCount > 0) build(0, triCount);

  const stack = new Int32Array(128);
  function nearest(origin: Vec3, dir: Vec3, maxT: number): number {
    if (triCount === 0) return Infinity;
    const [ox, oy, oz] = origin;
    const [dx, dy, dz] = dir;
    const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
    let best = maxT;
    let hit = false;
    let sp = 0;
    stack[sp++] = 0;
    while (sp > 0) {
      const node = stack[--sp] as number;
      const b = node * 6;
      // Slab test.
      let tx0 = ((box[b] as number) - ox) * ix, tx1 = ((box[b + 3] as number) - ox) * ix;
      if (tx0 > tx1) [tx0, tx1] = [tx1, tx0];
      let ty0 = ((box[b + 1] as number) - oy) * iy, ty1 = ((box[b + 4] as number) - oy) * iy;
      if (ty0 > ty1) [ty0, ty1] = [ty1, ty0];
      let tz0 = ((box[b + 2] as number) - oz) * iz, tz1 = ((box[b + 5] as number) - oz) * iz;
      if (tz0 > tz1) [tz0, tz1] = [tz1, tz0];
      const tn = Math.max(tx0, ty0, tz0, 0);
      const tf = Math.min(tx1, ty1, tz1, best);
      if (tn > tf) continue;
      const c = count[node] as number;
      if (c === 0) {
        if (sp + 2 > stack.length) continue;
        stack[sp++] = second[node] as number;
        stack[sp++] = first[node] as number;
        continue;
      }
      const f = first[node] as number;
      for (let k = 0; k < c; k++) {
        const o = (order[f + k] as number) * 9;
        const ax = tri[o] as number, ay = tri[o + 1] as number, az = tri[o + 2] as number;
        const e1x = (tri[o + 3] as number) - ax, e1y = (tri[o + 4] as number) - ay, e1z = (tri[o + 5] as number) - az;
        const e2x = (tri[o + 6] as number) - ax, e2y = (tri[o + 7] as number) - ay, e2z = (tri[o + 8] as number) - az;
        const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        const det = e1x * px + e1y * py + e1z * pz;
        if (det > -1e-9 && det < 1e-9) continue;
        const inv = 1 / det;
        const sx = ox - ax, sy = oy - ay, sz = oz - az;
        const u = (sx * px + sy * py + sz * pz) * inv;
        if (u < 0 || u > 1) continue;
        const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * inv;
        if (v < 0 || u + v > 1) continue;
        const tt = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (tt > 1e-4 && tt < best) {
          best = tt;
          hit = true;
        }
      }
    }
    return hit ? best : Infinity;
  }

  return { nearest, triangles: triCount };
}
