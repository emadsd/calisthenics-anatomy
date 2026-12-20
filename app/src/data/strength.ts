/**
 * "How do I strengthen this?" for every muscle: up to three strengthening drills (stability category;
 * drills that list the muscle as their main target come first) or, for muscles that aren't a strength
 * target, a note and the drills to do instead.
 */
import type { Dataset, Exercise, StructureId } from '../domain/schema';
import type { AnatomyRepository } from './repository';
import { STRENGTH_NOTES } from './seed/strength/notes';

export interface StrengthPlan {
  drills: Exercise[];
  note: string | null;
  instead: Exercise[];
}

/** A focused plan: the best few drills (the rest stay listed under the muscle's Anatomy tab). */
const MAX_DRILLS = 3;

export function strengthPlanFor(repo: AnatomyRepository, id: StructureId): StrengthPlan {
  const drills = repo
    .exercisesFor(id, 'stability')
    .map((e, i) => ({ e, i, rank: e.targets.structureIds.indexOf(id) }))
    .sort((a, b) => a.rank - b.rank || a.i - b.i)
    .slice(0, MAX_DRILLS)
    .map((x) => x.e);
  const note = STRENGTH_NOTES[id];
  return {
    drills,
    note: drills.length ? null : (note?.text ?? null),
    instead: drills.length ? [] : (note?.instead ?? []).flatMap((x) => repo.exercise(x) ?? []),
  };
}

/** Every muscle needs a drill or a note; notes must point at drills that exist. */
export function validateStrength(ds: Dataset): string[] {
  const issues: string[] = [];
  const known = new Set(ds.exercises.map((e) => e.id));
  for (const s of ds.structures) {
    if (s.kind !== 'muscle') continue;
    const hasDrill = ds.exercises.some((e) => e.category === 'stability' && e.targets.structureIds.includes(s.id));
    const note = STRENGTH_NOTES[s.id];
    if (!hasDrill && !note) issues.push(`${s.id}: no strengthening drill and no strength note`);
    if (hasDrill && note) issues.push(`${s.id}: has a strengthening drill, so its strength note is never shown`);
    for (const x of note?.instead ?? []) if (!known.has(x)) issues.push(`${s.id}: note points at unknown drill ${x}`);
  }
  for (const id of Object.keys(STRENGTH_NOTES)) {
    if (!ds.structures.some((s) => s.id === id)) issues.push(`strength note for unknown structure ${id}`);
  }
  return issues;
}
