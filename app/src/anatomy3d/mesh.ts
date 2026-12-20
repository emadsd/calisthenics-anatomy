/** Engine-agnostic triangle meshes (typed arrays) — consumed by three.js on device and by the CI preview. */
import { cross, normalize, sub, type Vec3 } from './vec';

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  /** Per vertex: x = across-fibre coordinate (cm, drives the striation shading), y = 0…1 along the form. */
  uvs: Float32Array;
  indices: Uint32Array;
  /** How the indices were generated — lets the packed scene ship vertices only (see pack.ts). */
  lofts: LoftInfo[];
}

/** A grid of `rows` rings × `cols` vertices starting at vertex `vStart`, optionally capped. */
export interface LoftInfo {
  vStart: number;
  rows: number;
  cols: number;
  caps: boolean;
  flipped: boolean;
}

/** Triangle indices of one loft (tube between rings + optional fan caps). */
export function loftIndices(info: LoftInfo): number[] {
  const { vStart, rows, cols, caps, flipped } = info;
  const tris: number[] = [];
  const push = (a: number, b: number, c: number) => {
    if (flipped) tris.push(vStart + a, vStart + c, vStart + b);
    else tris.push(vStart + a, vStart + b, vStart + c);
  };
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols; c++) {
      const c2 = (c + 1) % cols;
      const a = r * cols + c;
      const b = r * cols + c2;
      const d = (r + 1) * cols + c;
      const e = (r + 1) * cols + c2;
      push(a, d, b);
      push(b, d, e);
    }
  }
  if (caps) {
    const capStart = rows * cols;
    const capEnd = rows * cols + 1;
    for (let c = 0; c < cols; c++) {
      const c2 = (c + 1) % cols;
      // Tube triangle (a, d, b) runs row r → r+1; the start cap turns the other way round.
      push(capStart, c, c2);
      push(capEnd, (rows - 1) * cols + c2, (rows - 1) * cols + c);
    }
  }
  return tris;
}

export const loftVertexCount = (info: Omit<LoftInfo, 'vStart' | 'flipped'>): number =>
  info.rows * info.cols + (info.caps ? 2 : 0);

export interface Bounds {
  min: Vec3;
  max: Vec3;
}

export interface RingVertex {
  p: Vec3;
  uv: readonly [number, number];
}

/**
 * Closed tube through a list of rings (all rings must have the same vertex count). `capEnds` closes
 * both ends with a fan around the ring centroid (or the given apex points). Triangles face outward.
 */
export function loftRings(
  rings: readonly (readonly RingVertex[])[],
  capEnds = true,
  apex?: readonly [Vec3, Vec3],
): MeshData {
  const rows = rings.length;
  const cols = (rings[0] as readonly RingVertex[]).length;
  const extra = capEnds ? 2 : 0;
  const vCount = rows * cols + extra;
  const positions = new Float32Array(vCount * 3);
  const uvs = new Float32Array(vCount * 2);
  rings.forEach((ring, r) => {
    ring.forEach((v, c) => {
      const o = r * cols + c;
      positions.set(v.p, o * 3);
      uvs[o * 2] = v.uv[0];
      uvs[o * 2 + 1] = v.uv[1];
    });
  });
  if (capEnds) {
    const first = rings[0] as readonly RingVertex[];
    const last = rings[rows - 1] as readonly RingVertex[];
    const capStart = rows * cols;
    const capEnd = rows * cols + 1;
    positions.set(apex ? apex[0] : ringCentroid(first), capStart * 3);
    positions.set(apex ? apex[1] : ringCentroid(last), capEnd * 3);
    uvs[capStart * 2 + 1] = (first[0] as RingVertex).uv[1];
    uvs[capEnd * 2 + 1] = (last[0] as RingVertex).uv[1];
  }
  const info: LoftInfo = { vStart: 0, rows, cols, caps: capEnds, flipped: false };
  const mesh = withNormals({
    positions,
    uvs,
    indices: Uint32Array.from(loftIndices(info)),
    normals: new Float32Array(0),
    lofts: [info],
  });
  return orientOutward(mesh, centroidOf(mesh));
}

function ringCentroid(ring: readonly RingVertex[]): Vec3 {
  let x = 0;
  let y = 0;
  let z = 0;
  for (const v of ring) {
    x += v.p[0];
    y += v.p[1];
    z += v.p[2];
  }
  return [x / ring.length, y / ring.length, z / ring.length];
}

export function centroidOf(mesh: MeshData): Vec3 {
  const p = mesh.positions;
  let x = 0;
  let y = 0;
  let z = 0;
  const n = p.length / 3;
  for (let v = 0; v < p.length; v += 3) {
    x += p[v] as number;
    y += p[v + 1] as number;
    z += p[v + 2] as number;
  }
  return [x / n, y / n, z / n];
}

/** Area-weighted vertex normals. Orientation follows triangle winding. */
export function withNormals(mesh: MeshData): MeshData {
  const { positions: p, indices: idx } = mesh;
  const n = new Float32Array(p.length);
  for (let i = 0; i < idx.length; i += 3) {
    const a = (idx[i] as number) * 3;
    const b = (idx[i + 1] as number) * 3;
    const c = (idx[i + 2] as number) * 3;
    const pa: Vec3 = [p[a] as number, p[a + 1] as number, p[a + 2] as number];
    const pb: Vec3 = [p[b] as number, p[b + 1] as number, p[b + 2] as number];
    const pc: Vec3 = [p[c] as number, p[c + 1] as number, p[c + 2] as number];
    const fn = cross(sub(pb, pa), sub(pc, pa));
    for (const v of [a, b, c]) {
      n[v] = (n[v] as number) + fn[0];
      n[v + 1] = (n[v + 1] as number) + fn[1];
      n[v + 2] = (n[v + 2] as number) + fn[2];
    }
  }
  for (let v = 0; v < n.length; v += 3) {
    const u = normalize([n[v] as number, n[v + 1] as number, n[v + 2] as number]);
    n[v] = u[0];
    n[v + 1] = u[1];
    n[v + 2] = u[2];
  }
  return { ...mesh, normals: n };
}

/**
 * Make triangles face outward. For a closed surface Σ (p − c)·n dA = 3·volume > 0 for ANY point c,
 * so the sign of this sum tells the winding regardless of shape.
 */
export function orientOutward(mesh: MeshData, inside: Vec3): MeshData {
  const { positions: p, indices: idx } = mesh;
  let score = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const a = (idx[i] as number) * 3;
    const b = (idx[i + 1] as number) * 3;
    const c = (idx[i + 2] as number) * 3;
    const pa: Vec3 = [p[a] as number, p[a + 1] as number, p[a + 2] as number];
    const pb: Vec3 = [p[b] as number, p[b + 1] as number, p[b + 2] as number];
    const pc: Vec3 = [p[c] as number, p[c + 1] as number, p[c + 2] as number];
    const fn = cross(sub(pb, pa), sub(pc, pa)); // 2·area·normal
    const cx = (pa[0] + pb[0] + pc[0]) / 3 - inside[0];
    const cy = (pa[1] + pb[1] + pc[1]) / 3 - inside[1];
    const cz = (pa[2] + pb[2] + pc[2]) / 3 - inside[2];
    score += cx * fn[0] + cy * fn[1] + cz * fn[2];
  }
  return score >= 0 ? mesh : flipWinding(mesh);
}

function flipWinding(mesh: MeshData): MeshData {
  const idx = mesh.indices.slice();
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i + 1] as number;
    idx[i + 1] = idx[i + 2] as number;
    idx[i + 2] = t;
  }
  return {
    positions: mesh.positions,
    uvs: mesh.uvs,
    indices: idx,
    normals: mesh.normals.map((v) => -v),
    lofts: mesh.lofts.map((l) => ({ ...l, flipped: !l.flipped })),
  };
}

/** Mirror across the sagittal plane (x → −x); winding is flipped so faces stay outward. */
export function mirrorMesh(mesh: MeshData): MeshData {
  const positions = mesh.positions.slice();
  const normals = mesh.normals.slice();
  for (let v = 0; v < positions.length; v += 3) {
    positions[v] = -(positions[v] as number);
    normals[v] = -(normals[v] as number);
  }
  const indices = mesh.indices.slice();
  for (let i = 0; i < indices.length; i += 3) {
    const t = indices[i + 1] as number;
    indices[i + 1] = indices[i + 2] as number;
    indices[i + 2] = t;
  }
  return { positions, normals, uvs: mesh.uvs.slice(), indices, lofts: mesh.lofts.map((l) => ({ ...l, flipped: !l.flipped })) };
}

export function mergeMeshes(meshes: readonly MeshData[]): MeshData {
  const vCount = meshes.reduce((n, m) => n + m.positions.length, 0);
  const iCount = meshes.reduce((n, m) => n + m.indices.length, 0);
  const positions = new Float32Array(vCount);
  const normals = new Float32Array(vCount);
  const uvs = new Float32Array((vCount / 3) * 2);
  const indices = new Uint32Array(iCount);
  const lofts: LoftInfo[] = [];
  let vo = 0;
  let io = 0;
  for (const m of meshes) {
    positions.set(m.positions, vo);
    normals.set(m.normals, vo);
    uvs.set(m.uvs, (vo / 3) * 2);
    const base = vo / 3;
    for (let i = 0; i < m.indices.length; i++) indices[io + i] = (m.indices[i] as number) + base;
    for (const l of m.lofts) lofts.push({ ...l, vStart: l.vStart + base });
    vo += m.positions.length;
    io += m.indices.length;
  }
  return { positions, normals, uvs, indices, lofts };
}

export function boundsOf(mesh: MeshData): Bounds {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const p = mesh.positions;
  for (let v = 0; v < p.length; v += 3) {
    for (let a = 0; a < 3; a++) {
      const x = p[v + a] as number;
      if (x < (min[a] as number)) min[a] = x;
      if (x > (max[a] as number)) max[a] = x;
    }
  }
  return { min, max };
}

export function unionBounds(list: readonly Bounds[]): Bounds {
  return {
    min: [
      Math.min(...list.map((b) => b.min[0])),
      Math.min(...list.map((b) => b.min[1])),
      Math.min(...list.map((b) => b.min[2])),
    ],
    max: [
      Math.max(...list.map((b) => b.max[0])),
      Math.max(...list.map((b) => b.max[1])),
      Math.max(...list.map((b) => b.max[2])),
    ],
  };
}

export const boundsCenter = (b: Bounds): Vec3 => [
  (b.min[0] + b.max[0]) / 2,
  (b.min[1] + b.max[1]) / 2,
  (b.min[2] + b.max[2]) / 2,
];

/** Ellipsoid around `center`; basis = [along, around, out] (orthonormal), radii in the same order. */
export function ellipsoidMesh(
  center: Vec3,
  basis: readonly [Vec3, Vec3, Vec3],
  radii: readonly [number, number, number],
  rings = 10,
  segs = 14,
): MeshData {
  const [along, around, out] = basis;
  const ringList: RingVertex[][] = [];
  for (let r = 1; r < rings; r++) {
    const theta = (r / rings) * Math.PI;
    const ring: RingVertex[] = [];
    for (let c = 0; c < segs; c++) {
      const phi = (c / segs) * Math.PI * 2;
      const a = Math.cos(theta) * radii[0];
      const b = Math.sin(theta) * Math.cos(phi) * radii[1];
      const o = Math.sin(theta) * Math.sin(phi) * radii[2];
      ring.push({
        p: [
          center[0] + along[0] * a + around[0] * b + out[0] * o,
          center[1] + along[1] * a + around[1] * b + out[1] * o,
          center[2] + along[2] * a + around[2] * b + out[2] * o,
        ],
        uv: [phi * radii[1], 0],
      });
    }
    ringList.push(ring);
  }
  const pole = (k: number): Vec3 => [
    center[0] + along[0] * radii[0] * k,
    center[1] + along[1] * radii[0] * k,
    center[2] + along[2] * radii[0] * k,
  ];
  return loftRings(ringList, true, [pole(1), pole(-1)]);
}

export const vertexCount = (m: MeshData): number => m.positions.length / 3;
export const triangleCount = (m: MeshData): number => m.indices.length / 3;
