/**
 * Everything the 3D views need, derived from the dataset: meshes (scene), trigger-point marker
 * poses and resolved pain-zone volumes. Built by scripts/build-anatomy-scene.ts and shipped
 * pre-packed (see pack.ts / runtime.ts); building at runtime is the dev fallback.
 */
import type { Dataset } from '../domain/schema';
import { surfaceAt } from './body';
import { buildScene, type AnatomyScene } from './model';
import { rayMesh } from './raycast';
import { add, madd, normalize, scale, type Vec3 } from './vec';

export interface MarkerPose {
  structureId: string;
  p: Vec3;
  n: Vec3;
  /** False when the inward ray missed the muscle (validation error, see validateBundle). */
  onMuscle: boolean;
}

export interface ZoneCapsule {
  a: Vec3;
  b: Vec3;
  r: number;
}

export interface ZoneShape {
  capsules: ZoneCapsule[];
  center: Vec3;
  normal: Vec3;
}

export interface AnatomyBundle {
  scene: AnatomyScene;
  /** Right-side poses, by trigger point id. */
  markers: Record<string, MarkerPose>;
  /** Right-side volumes, by pain zone id. */
  zones: Record<string, ZoneShape>;
  /** ID → yaw it is seen best from, "ID:covered" → 1 when it can hardly be seen even then. Yaw: each structure and each trigger point is (right side), worked out by scripts/build-views.ts. */
  views?: Record<string, number>;
}

export function computeMarkers(ds: Dataset, scene: AnatomyScene): Record<string, MarkerPose> {
  const out: Record<string, MarkerPose> = {};
  for (const trp of ds.triggerPoints) {
    const a = trp.anchor;
    const base = surfaceAt(a.seg, a.s, a.deg);
    const part = scene.byStructure.get(trp.structureId)?.find((p) => p.side !== 'left');
    const hit = part ? rayMesh({ origin: madd(base.p, base.n, 14), dir: scale(base.n, -1) }, part.mesh, 40) : null;
    out[trp.id] = hit
      ? { structureId: trp.structureId, p: hit.p, n: base.n, onMuscle: true }
      : { structureId: trp.structureId, p: madd(base.p, base.n, 0.6), n: base.n, onMuscle: false };
  }
  return out;
}

export function computeZones(ds: Dataset): Record<string, ZoneShape> {
  const out: Record<string, ZoneShape> = {};
  for (const z of ds.painZones) {
    let center: Vec3 = [0, 0, 0];
    let normal: Vec3 = [0, 0, 0];
    const capsules = z.volumes.map((v) => {
      const from = surfaceAt(v.from.seg, v.from.s, v.from.deg, v.from.depth ?? 0);
      const to = v.to ? surfaceAt(v.to.seg, v.to.s, v.to.deg, v.to.depth ?? 0) : from;
      center = add(center, scale(add(from.p, to.p), 0.5));
      normal = add(normal, add(from.n, to.n));
      return { a: from.p, b: to.p, r: v.radius };
    });
    out[z.id] = { capsules, center: scale(center, 1 / Math.max(1, capsules.length)), normal: normalize(normal) };
  }
  return out;
}

/** `occlusion: false` skips the ambient-occlusion bake (seconds) — for the dev-only runtime rebuild. */
export function buildAnatomy(ds: Dataset, opts: { occlusion?: boolean } = {}): AnatomyBundle {
  const scene = buildScene(ds.structures, opts);
  return { scene, markers: computeMarkers(ds, scene), zones: computeZones(ds) };
}
