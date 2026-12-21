/** Train pack: graded tracks for flexibility, isometric holds and strength (the Train tab) — their
 *  new exercises and the self-tests that place a trainee at level 1–3. */
import type { ContentPack } from '../shoulder';
import { assessments } from './assessments';
import { exercises } from './exercises';
import { tracks } from './tracks';

export const trainPack: ContentPack = {
  regions: [],
  structures: [],
  triggerPoints: [],
  painZones: [],
  kineticLinks: [],
  exercises,
  skills: [],
  equipment: [],
  assessments,
  redFlags: [],
  tracks,
};
