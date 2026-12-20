/** Geometry QA for a built AnatomyBundle — run by `npm run validate:data` and the scene build script. */
import type { Dataset } from '../domain/schema';
import type { AnatomyBundle } from './bundle';

export interface SceneIssue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}

export function validateBundle(ds: Dataset, bundle: AnatomyBundle): SceneIssue[] {
  const issues: SceneIssue[] = [];
  for (const s of ds.structures) {
    const parts = bundle.scene.byStructure.get(s.id) ?? [];
    if (!parts.length) issues.push({ level: 'error', path: `structures.${s.id}`, message: 'no 3D mesh was built' });
    for (const p of parts) {
      const pos = p.mesh.positions;
      if (pos.length === 0 || p.mesh.indices.length === 0) {
        issues.push({ level: 'error', path: `structures.${s.id}`, message: `empty mesh (${p.side})` });
      }
      for (let i = 0; i < pos.length; i++) {
        if (!Number.isFinite(pos[i] as number)) {
          issues.push({ level: 'error', path: `structures.${s.id}`, message: `non-finite vertex in ${p.side} mesh` });
          break;
        }
      }
    }
  }
  for (const t of ds.triggerPoints) {
    const m = bundle.markers[t.id];
    if (!m) issues.push({ level: 'error', path: `triggerPoints.${t.id}`, message: 'no marker pose' });
    else if (!m.onMuscle) {
      issues.push({
        level: 'error',
        path: `triggerPoints.${t.id}.anchor`,
        message: `the marker misses its own muscle (${t.structureId}) — move the anchor onto the muscle`,
      });
    }
  }
  for (const z of ds.painZones) {
    if (!bundle.zones[z.id]) issues.push({ level: 'error', path: `painZones.${z.id}`, message: 'no resolved 3D volume' });
  }
  return issues;
}
