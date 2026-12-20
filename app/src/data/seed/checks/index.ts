/** Guided-check pack ("Find your cause"): movement tests, non-muscle conditions and the self-tests
 *  that give every kinetic link a test of its own. */
import type { ContentPack } from '../shoulder';
import { assessments } from './assessments';
import { conditions } from './conditions';
import { provocations } from './provocations';

export const checksPack: ContentPack = {
  regions: [],
  structures: [],
  triggerPoints: [],
  painZones: [],
  kineticLinks: [],
  exercises: [],
  skills: [],
  equipment: [],
  assessments,
  redFlags: [],
  provocations,
  conditions,
};
