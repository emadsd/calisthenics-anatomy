/** The same movement with other equipment — see src/data/seed/versions.ts. */
import type { Dataset, ExerciseId } from '../domain/schema';
import { gearOf, type GearId } from './gear';
import { FAMILIES, type Family } from './seed/versions';

const byId = new Map<ExerciseId, Family>(FAMILIES.flatMap((f) => f.map((v) => [v.id, f] as const)));
/** All versions of an exercise, itself among them; undefined when there is no other. */
export const versionsOf = (id: ExerciseId): Family | undefined => byId.get(id);

/** What a label says an exercise is done with has to be what it needs. */
const SAYS: readonly [RegExp, GearId][] = [
  [/\bband\b/i, 'bands'],
  [/dumbbell/i, 'dumbbells'],
  [/barbell|landmine/i, 'barbell'],
];
export function validateVersions(ds: Dataset): string[] {
  const issues: string[] = [];
  const seen = new Set<ExerciseId>();
  for (const family of FAMILIES) {
    const name = family[0]?.id ?? 'a family';
    if (family.length < 2) issues.push(`${name}: a family of one`);
    if (new Set(family.map((v) => v.label)).size !== family.length) issues.push(`${name}: two versions have the same label`);
    for (const { id, label } of family) {
      if (seen.has(id)) issues.push(`${id}: in two families`);
      seen.add(id);
      const e = ds.exercises.find((x) => x.id === id);
      if (!e) {
        issues.push(`version ${id}: no such exercise`);
        continue;
      }
      const gear = gearOf(e);
      for (const [word, g] of SAYS) if (word.test(label) !== gear.includes(g)) issues.push(`${id}: called "${label}", but it ${gear.includes(g) ? 'needs' : "doesn't need"} ${g}`);
    }
  }
  return issues;
}
