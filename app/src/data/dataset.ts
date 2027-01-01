import type { Dataset } from '../domain/schema';
import { checksPack } from './seed/checks';
import { completePack } from './seed/complete';
import { lowerPack } from './seed/lower';
import { shoulderPack, type ContentPack } from './seed/shoulder';
import { sportsPack } from './seed/sports';
import { strengthPack } from './seed/strength';
import { trainPack } from './seed/train';
import { trunkPack } from './seed/trunk';
import { upperPack } from './seed/upper';

/** Bump on any content change (semver). User data only stores IDs, so content can evolve freely. */
export const CONTENT_VERSION = '0.10.0';

/** Concatenate content packs. Shared entities (regions, equipment, red flags) are de-duplicated by
 *  ID, first pack wins; anything else duplicated is reported by validateDataset(). */
export function mergePacks(version: string, ...packs: ContentPack[]): Dataset {
  const dedupe = <T extends { id: string }>(items: T[]): T[] => {
    const seen = new Set<string>();
    return items.filter((item) => (seen.has(item.id) ? false : (seen.add(item.id), true)));
  };
  return {
    version,
    regions: dedupe(packs.flatMap((p) => p.regions)),
    equipment: dedupe(packs.flatMap((p) => p.equipment)),
    redFlags: dedupe(packs.flatMap((p) => p.redFlags)),
    structures: packs.flatMap((p) => p.structures),
    triggerPoints: packs.flatMap((p) => p.triggerPoints),
    painZones: packs.flatMap((p) => p.painZones),
    kineticLinks: packs.flatMap((p) => p.kineticLinks),
    exercises: packs.flatMap((p) => p.exercises),
    skills: packs.flatMap((p) => p.skills),
    assessments: packs.flatMap((p) => p.assessments),
    provocations: packs.flatMap((p) => p.provocations ?? []),
    conditions: packs.flatMap((p) => p.conditions ?? []),
    tracks: packs.flatMap((p) => p.tracks ?? []),
  };
}

export const dataset: Dataset = mergePacks(
  CONTENT_VERSION,
  shoulderPack,
  upperPack,
  trunkPack,
  lowerPack,
  completePack,
  sportsPack,
  strengthPack,
  checksPack,
  trainPack,
);
