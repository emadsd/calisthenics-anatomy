/** Train pack: graded tracks for flexibility, isometric holds and strength (the Train tab) — their
 *  new exercises and the self-tests that place a trainee at level 1–3. */
import type { ContentPack } from '../shoulder';
import type { Equipment } from '../../../domain/schema';
import { assessments } from './assessments';
import { exercises } from './exercises';
import { lowerExercises } from './lower';
import { mobilityExercises } from './mobility';
import { shoulderMobilityExercises } from './shoulder';
import { tracks } from './tracks';
import { upperExercises } from './upper';

const equipment: Equipment[] = [
  { id: 'eq_dip_bars', name: 'Dip bars', substitutes: ['Parallel bars at a park', 'The corner of a solid counter, or two sturdy chairs braced against a wall'] },
  { id: 'eq_strap', name: 'Strap, belt or long towel', substitutes: ['A light resistance band'] },
  { id: 'eq_stick', name: 'Broomstick or PVC pipe', substitutes: ['A long towel or strap held taut'] },
];

export const trainPack: ContentPack = {
  regions: [],
  structures: [],
  triggerPoints: [],
  painZones: [],
  kineticLinks: [],
  exercises: [...exercises, ...upperExercises, ...lowerExercises, ...mobilityExercises, ...shoulderMobilityExercises],
  skills: [],
  equipment,
  assessments,
  redFlags: [],
  tracks,
};
