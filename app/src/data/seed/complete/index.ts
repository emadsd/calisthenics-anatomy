/** Completion pack: jaw & scalp, deep neck, breathing & deep core, hand, pelvic floor, deep hip,
 *  deep calf and foot — the muscles the first packs left out. */
import type { ContentPack } from '../shoulder';
import { assessments } from './assessments';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { redFlags } from './redFlags';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

export const completePack: ContentPack = {
  regions: [],
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills: [],
  equipment: [],
  assessments,
  redFlags,
};
