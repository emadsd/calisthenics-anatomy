/** Sports pack: smaller muscles that matter in training — anconeus, plantaris, intercostals, the
 *  posterior serratus pair, splenius cervicis, the thumb extensors (De Quervain), subclavius and
 *  palmaris longus. */
import type { ContentPack } from '../shoulder';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

export const sportsPack: ContentPack = {
  regions: [],
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills: [],
  equipment: [],
  assessments: [],
  redFlags: [],
};
