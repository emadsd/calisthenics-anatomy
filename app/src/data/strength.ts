/**
 * "How do I strengthen this?" for every muscle: up to three strengthening drills (stability category;
 * drills that list the muscle as their main target come first, ones that need dumbbells last) or, for
 * muscles that aren't a strength target, a note and the drills to do instead. Jumps, explosive pulls and
 * conditioning are never offered here: these plans are also for muscles that are weak or sore.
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
/** Work a weak or sore muscle can be rebuilt with. */
const isDrill = (e: Exercise): boolean => e.category === 'stability' && e.drill !== false && !e.trains.some((q) => q === 'power' || q === 'cardio');
/** Balance and range without a load on the muscle: good work, after what makes it stronger. */
const isControl = (e: Exercise): boolean => e.category === 'stability' && e.trains.includes('mobility') && !e.trains.includes('strength');

export function strengthPlanFor(repo: AnatomyRepository, id: StructureId): StrengthPlan {
  const drills = repo
    .exercisesFor(id, 'stability')
    .filter(isDrill)
    .map((e, i) => ({ e, i, rank: e.targets.structureIds.indexOf(id), loaded: Number(e.category === 'stability' && !!e.weight), control: Number(isControl(e)) }))
    .sort((a, b) => a.loaded - b.loaded || a.control - b.control || a.rank - b.rank || a.i - b.i)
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
    const hasDrill = ds.exercises.some((e) => isDrill(e) && e.targets.structureIds.includes(s.id));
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
