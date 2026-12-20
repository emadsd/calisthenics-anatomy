/** Upper-body pack: head & neck, remaining shoulder-girdle muscles, arm and forearm, plus the
 *  Front Lever and Muscle-Up skills. Regions and equipment come from the shoulder pack. */
import type { ContentPack } from '../shoulder';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { redFlags } from './redFlags';
import { skills } from './skills';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

export const upperPack: ContentPack = {
  regions: [],
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills,
  equipment: [],
  assessments: [],
  redFlags,
};
