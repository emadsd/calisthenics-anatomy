/** Tap → structure / body point / pain zone. Pure TypeScript so it runs (and is tested) anywhere. */
import type { Layer } from '../domain/schema';
import type { ZoneShape } from './bundle';
import type { Ray } from './camera';
import { segmentDistance } from './heat';
import type { Bounds, MeshData } from './mesh';
import { rayBox, rayMesh, type RayHit } from './raycast';
import type { Vec3 } from './vec';

export interface Pickable<T> {
  item: T;
  mesh: MeshData;
  bounds: Bounds;
}

/** Nearest hit among the candidates (AABB-sorted so most meshes are never tested). */
export function pickNearest<T>(ray: Ray, candidates: readonly Pickable<T>[]): { item: T; hit: RayHit } | null {
  const ordered = candidates
    .map((c) => ({ c, t: rayBox(ray, c.bounds, 0.5) }))
    .filter((x): x is { c: Pickable<T>; t: number } => x.t !== null)
    .sort((a, b) => a.t - b.t);
  let best: { item: T; hit: RayHit } | null = null;
  for (const { c, t } of ordered) {
    if (best && t > best.hit.t) break;
    const hit = rayMesh(ray, c.mesh, best ? best.hit.t : Infinity);
    if (hit && (!best || hit.t < best.hit.t)) best = { item: c.item, hit };
  }
  return best;
}

export type BodySide = 'right' | 'left';

/** A mesh that belongs to one structure on one side ('mid' = a single midline mesh). */
export interface StructureMesh {
  structureId: string;
  side: string;
  layer: Layer;
  mesh: MeshData;
  bounds: Bounds;
}

const LAYER_RANK: Record<Layer, number> = { superficial: 0, intermediate: 1, deep: 2 };

/**
 * What lies under a tapped spot: structures of a deeper layer that the tap's ray enters within
 * `depth` cm behind the tapped surface (`fromT`), nearest first, on the tapped side or the midline.
 * Lets a tap on the trapezius offer the supraspinatus beneath it without guessing the x-ray depth.
 * Same-layer neighbours that overlap at their borders (upper and middle trapezius) are not "under".
 */
export function structuresBeneath(
  ray: Ray,
  parts: readonly StructureMesh[],
  tapped: { structureId: string; side: string; layer: Layer },
  fromT: number,
  depth = 8,
  limit = 3,
): string[] {
  const maxT = fromT + depth;
  const nearest = new Map<string, number>();
  for (const part of parts) {
    if (part.structureId === tapped.structureId) continue;
    if (part.side !== tapped.side && part.side !== 'mid') continue;
    if (LAYER_RANK[part.layer] <= LAYER_RANK[tapped.layer]) continue;
    const box = rayBox(ray, part.bounds, 0.5);
    if (box === null || box > maxT) continue;
    const hit = rayMesh(ray, part.mesh, maxT);
    // A mesh entered at or before the tapped surface sits beside it, not under it.
    if (!hit || hit.t <= fromT + 0.05) continue;
    const seen = nearest.get(part.structureId);
    if (seen === undefined || hit.t < seen) nearest.set(part.structureId, hit.t);
  }
  return [...nearest]
    .sort((a, b) => a[1] - b[1])
    .slice(0, limit)
    .map(([id]) => id);
}

export interface ZoneMatch {
  zoneId: string;
  side: BodySide;
  /** Distance outside the zone's radius (≤ 0 = inside). */
  gap: number;
}

/** Body's right side is −x; zones are authored there, so left-side points are mirrored first. */
export const sideOf = (p: Vec3): BodySide => (p[0] > 0 ? 'left' : 'right');

/** Zones containing (or within `tolerance` cm of) a surface point, closest first. */
export function zonesAt(zones: Readonly<Record<string, ZoneShape>>, p: Vec3, tolerance = 3): ZoneMatch[] {
  const side = sideOf(p);
  const q: Vec3 = side === 'left' ? [-p[0], p[1], p[2]] : p;
  const out: ZoneMatch[] = [];
  for (const [zoneId, z] of Object.entries(zones)) {
    let gap = Infinity;
    for (const c of z.capsules) gap = Math.min(gap, segmentDistance(q, c.a, c.b) - c.r);
    if (gap <= tolerance) out.push({ zoneId, side, gap });
  }
  return out.sort((a, b) => a.gap - b.gap);
}
