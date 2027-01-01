/** Train pack: the Hybrid days and the graded tracks for flexibility, isometric holds and strength (the Train
 *  tab) — their new exercises and the self-tests that place a trainee at level 1–3 — and the exercises that train
 *  several things at once, found in the Exercises tab. */
import type { ContentPack } from '../shoulder';
import type { Equipment } from '../../../domain/schema';
import { assessments } from './assessments';
import { combinedExercises } from './combined';
import { exercises } from './exercises';
import { hybridExercises } from './hybrid';
import { hybridTracks } from './hybridTracks';
import { lowerExercises } from './lower';
import { mobilityExercises } from './mobility';
import { quickExercises } from './quick';
import { shoulderMobilityExercises } from './shoulder';
import { tracks } from './tracks';
import { upperExercises } from './upper';

const equipment: Equipment[] = [
  { id: 'eq_dip_bars', name: 'Dip bars', substitutes: ['Parallel bars at a park', 'The corner of a solid counter, or two sturdy chairs braced against a wall'] },
  { id: 'eq_dumbbells', name: 'Pair of dumbbells', substitutes: ['Kettlebells', 'Two filled water jugs (1 l = 1 kg)', 'A loaded backpack, for the exercises with one weight'] },
  { id: 'eq_strap', name: 'Strap, belt or long towel', substitutes: ['A light resistance band'] },
  { id: 'eq_stick', name: 'Broomstick or PVC pipe', substitutes: ['A long towel or strap held taut'] },
];

export const trainPack: ContentPack = {
  regions: [],
  structures: [],
  triggerPoints: [],
  painZones: [],
  kineticLinks: [],
  exercises: [...exercises, ...upperExercises, ...lowerExercises, ...mobilityExercises, ...shoulderMobilityExercises, ...hybridExercises, ...combinedExercises, ...quickExercises],
  skills: [],
  equipment,
  assessments,
  redFlags: [],
  tracks: [...tracks, ...hybridTracks],
};
