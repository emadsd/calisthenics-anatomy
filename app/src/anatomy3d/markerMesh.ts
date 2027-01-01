/** Trigger-point "X" markers (Travell & Simons style) built as small meshes lying on the body. */
import { loftRings, mergeMeshes, type MeshData, type RingVertex } from './mesh';
import { UNBAKED_SHADING } from './shading';
import { add, cross, madd, normalize, scale, type Vec3 } from './vec';

function bar(center: Vec3, along: Vec3, across: Vec3, n: Vec3, len: number, width: number, height: number): MeshData {
  const ring = (t: number): RingVertex[] => {
    const c = madd(center, along, t * len * 0.5);
    const corners: [number, number][] = [
      [-1, 0],
      [1, 0],
      [1, 1],
      [-1, 1],
    ];
    return corners.map(([u, h]) => ({ p: add(madd(c, across, (u * width) / 2), scale(n, h * height)), uv: [0, 0] }));
  };
  return loftRings([ring(-1), ring(1)], true);
}

function ringMesh(center: Vec3, a: Vec3, b: Vec3, n: Vec3, radius: number, width: number, lift: number): MeshData {
  const segs = 28;
  const rings: RingVertex[][] = [];
  for (let i = 0; i <= segs; i++) {
    const t = (i / segs) * Math.PI * 2;
    const dir = add(scale(a, Math.cos(t)), scale(b, Math.sin(t)));
    const c = madd(center, dir, radius);
    rings.push([
      { p: madd(madd(c, dir, -width / 2), n, lift), uv: [0, 0] },
      { p: madd(madd(c, dir, width / 2), n, lift), uv: [0, 0] },
      { p: madd(madd(c, dir, width / 2), n, lift + 0.2), uv: [0, 0] },
      { p: madd(madd(c, dir, -width / 2), n, lift + 0.2), uv: [0, 0] },
    ]);
  }
  return loftRings(rings, false);
}

/** How strongly an X shows through what covers it. */
export const THROUGH = 0.8;
/** The same for a muscle that bone covers from every side: the subscapularis, between the shoulder blade and the ribs. */
export const MUSCLE_THROUGH = 0.55;

/**
 * An "X" centred on `p`, lying in the tangent plane of normal `n`, raised slightly so it never
 * z-fights with the muscle. `ring` adds a halo for the selected point (scaled for the pulse).
 */
export function markerMesh(p: Vec3, n: Vec3, opts: { size?: number; ring?: number } = {}): MeshData {
  const size = opts.size ?? 1.8;
  const up: Vec3 = Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const a = normalize(cross(up, n));
  const b = normalize(cross(n, a));
  const d1 = normalize(add(a, b));
  const d2 = normalize(add(a, scale(b, -1)));
  const base = madd(p, n, 0.35);
  const parts = [
    bar(base, d1, d2, n, size, size * 0.26, 0.35),
    bar(base, d2, d1, n, size, size * 0.26, 0.35),
  ];
  if (opts.ring) parts.push(ringMesh(p, a, b, n, opts.ring, 0.32, 0.3));
  const mesh = mergeMeshes(parts);
  // Markers are never baked: no tendon tint, full ambient light.
  for (let i = 1; i < mesh.uvs.length; i += 2) mesh.uvs[i] = UNBAKED_SHADING;
  return mesh;
}
