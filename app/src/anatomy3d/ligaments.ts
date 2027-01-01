/** The ligaments of the imported atlas: one mesh per region and side (tools/atlas/tissues.py). */
import type { AnatomyBundle } from './bundle';
import type { Bounds, MeshData } from './mesh';

/** What each region's mesh shows, to read after "In blue here:". */
export const LIGAMENT_REGIONS: Record<string, string> = {
  shoulder: 'the coraco-acromial ligament, those of the AC joint and of the front of the shoulder',
  elbow: 'the inner and outer elbow ligaments and the ring around the head of the radius',
  wrist: 'the flexor retinaculum (roof of the carpal tunnel), the extensor retinaculum on the back, the small ligaments of wrist and fingers',
  hip: 'the front and back of the hip joint, and the ligaments from the sacrum to the pelvis',
  knee: 'the cruciates, the inner and outer collaterals, the bands beside the kneecap',
  ankle: 'the inner and outer ankle ligaments, the bands that hold the tendons down, the long ligament of the sole',
  spine: 'the long ligaments down the front and back of the spine',
};

export const ligamentRegion = (key: string): string | null => /ligament-(\w+)/.exec(key)?.[1] ?? null;

const known = new WeakMap<AnatomyBundle, Map<string, readonly string[]>>();

/** Regions whose ligaments the structure crosses or touches. */
export function ligamentsNear(bundle: AnatomyBundle, structureId: string): readonly string[] {
  const seen = known.get(bundle) ?? new Map<string, readonly string[]>();
  known.set(bundle, seen);
  const hit = seen.get(structureId);
  if (hit) return hit;
  const own = bundle.scene.parts.filter((p) => p.structureId === structureId && p.side !== 'left');
  const out = bundle.scene.skin.flatMap((s) => {
    const region = s.side === 'left' ? null : ligamentRegion(s.key);
    return region && own.some((p) => touching(p.mesh, s.bounds)) ? [region] : [];
  });
  seen.set(structureId, out);
  return out;
}

/** Some of the mesh lies within 1 cm of the box. */
function touching(mesh: MeshData, b: Bounds): boolean {
  const p = mesh.positions;
  for (let i = 0; i < p.length; i += 3)
    if ([0, 1, 2].every((a) => (p[i + a] as number) > (b.min[a] as number) - 1 && (p[i + a] as number) < (b.max[a] as number) + 1)) return true;
  return false;
}
