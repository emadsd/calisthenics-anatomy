/**
 * Baked surface shading, stored in the second UV channel so the shipped format and the vertex layout
 * stay the same: uv.y = (tendon · 256 + occlusion) / 65535, each 8 bits, decoded in the vertex shader.
 *  - tendon: 0 = muscle belly … 1 = tendon / aponeurosis (white, glossy), written by the form builders
 *  - occlusion: ambient light reaching the vertex, 0 = fully hidden … 1 = open (crevices go dark)
 */
import { buildBVH } from './bvh';
import type { MeshData } from './mesh';
import type { Vec3 } from './vec';

export const packShading = (tendon: number, ao: number): number =>
  (Math.round(Math.min(1, Math.max(0, tendon)) * 255) * 256 + Math.round(Math.min(1, Math.max(0, ao)) * 255)) / 65535;

/** For meshes that are never baked (markers): no tendon, fully lit. */
export const UNBAKED_SHADING = packShading(0, 1);

export function unpackShading(v: number): { tendon: number; ao: number } {
  const n = Math.round(v * 65535);
  return { tendon: Math.floor(n / 256) / 255, ao: (n % 256) / 255 };
}

/** Cosine-weighted hemisphere directions around +z (Hammersley points), shared by every vertex. */
function hemisphere(n: number): Vec3[] {
  const dirs: Vec3[] = [];
  for (let i = 0; i < n; i++) {
    let bits = i;
    bits = ((bits << 16) | (bits >>> 16)) >>> 0;
    bits = (((bits & 0x55555555) << 1) | ((bits & 0xaaaaaaaa) >>> 1)) >>> 0;
    bits = (((bits & 0x33333333) << 2) | ((bits & 0xcccccccc) >>> 2)) >>> 0;
    bits = (((bits & 0x0f0f0f0f) << 4) | ((bits & 0xf0f0f0f0) >>> 4)) >>> 0;
    bits = (((bits & 0x00ff00ff) << 8) | ((bits & 0xff00ff00) >>> 8)) >>> 0;
    const u = (i + 0.5) / n;
    const v = bits / 4294967296;
    const r = Math.sqrt(u);
    const phi = 2 * Math.PI * v;
    dirs.push([r * Math.cos(phi), r * Math.sin(phi), Math.sqrt(Math.max(0, 1 - u))]);
  }
  return dirs;
}

export interface BakeOptions {
  /** Rays per vertex. */
  rays?: number;
  /** Occluders farther than this (cm) don't darken. */
  radius?: number;
  /** Laplacian smoothing passes over each mesh. */
  smooth?: number;
}

/**
 * Bakes ambient occlusion for every vertex against all the meshes together (so the gap between two
 * muscles darkens both sides), then packs it with the tendon value already in uv.y.
 */
export function bakeSurfaceShading(meshes: readonly MeshData[], opts: BakeOptions = {}): void {
  const rays = opts.rays ?? 16;
  const radius = opts.radius ?? 7;
  const passes = opts.smooth ?? 1;
  if (rays <= 0) {
    // Quick path (dev rebuilds on device): tendon only, fully lit.
    for (const m of meshes) for (let i = 1; i < m.uvs.length; i += 2) m.uvs[i] = packShading(m.uvs[i] as number, 1);
    return;
  }
  const bvh = buildBVH(meshes);
  const dirs = hemisphere(rays);
  for (const m of meshes) {
    const p = m.positions;
    const nrm = m.normals;
    const count = p.length / 3;
    const ao = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const nx = nrm[i * 3] as number, ny = nrm[i * 3 + 1] as number, nz = nrm[i * 3 + 2] as number;
      // Tangent frame around the normal, spun per vertex so the fixed directions don't band.
      const ax: Vec3 = Math.abs(nx) < 0.9 ? [1, 0, 0] : [0, 1, 0];
      let tx = ax[1] * nz - ax[2] * ny, ty = ax[2] * nx - ax[0] * nz, tz = ax[0] * ny - ax[1] * nx;
      const tl = Math.hypot(tx, ty, tz) || 1;
      tx /= tl; ty /= tl; tz /= tl;
      let bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      const spin = ((i * 2654435761) % 1000) / 1000 * Math.PI * 2;
      const cs = Math.cos(spin), sn = Math.sin(spin);
      const rtx = tx * cs + bx * sn, rty = ty * cs + by * sn, rtz = tz * cs + bz * sn;
      bx = -tx * sn + bx * cs; by = -ty * sn + by * cs; bz = -tz * sn + bz * cs;
      const origin: Vec3 = [(p[i * 3] as number) + nx * 0.05, (p[i * 3 + 1] as number) + ny * 0.05, (p[i * 3 + 2] as number) + nz * 0.05];
      let occ = 0;
      for (const d of dirs) {
        const dir: Vec3 = [
          rtx * d[0] + bx * d[1] + nx * d[2],
          rty * d[0] + by * d[1] + ny * d[2],
          rtz * d[0] + bz * d[1] + nz * d[2],
        ];
        const t = bvh.nearest(origin, dir, radius);
        if (t < radius) occ += 1 - t / radius;
      }
      ao[i] = 1 - occ / rays;
    }
    // Smooth along the mesh (vertex neighbours via triangles) to remove ray noise.
    const idx = m.indices;
    for (let pass = 0; pass < passes; pass++) {
      const sum = new Float32Array(count);
      const n = new Uint16Array(count);
      for (let k = 0; k < idx.length; k += 3) {
        const a = idx[k] as number, b = idx[k + 1] as number, c = idx[k + 2] as number;
        sum[a] = (sum[a] as number) + (ao[b] as number) + (ao[c] as number);
        sum[b] = (sum[b] as number) + (ao[a] as number) + (ao[c] as number);
        sum[c] = (sum[c] as number) + (ao[a] as number) + (ao[b] as number);
        n[a] = (n[a] as number) + 2;
        n[b] = (n[b] as number) + 2;
        n[c] = (n[c] as number) + 2;
      }
      for (let i = 0; i < count; i++) {
        const k = n[i] as number;
        if (k) ao[i] = 0.5 * (ao[i] as number) + 0.5 * ((sum[i] as number) / k);
      }
    }
    const uv = m.uvs;
    for (let i = 0; i < count; i++) uv[i * 2 + 1] = packShading(uv[i * 2 + 1] as number, ao[i] as number);
  }
}
