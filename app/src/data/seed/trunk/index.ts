/** Trunk pack: abdominal wall, back extensors, quadratus lumborum and iliopsoas. */
import type { ContentPack } from '../shoulder';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { redFlags } from './redFlags';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

export const trunkPack: ContentPack = {
  regions: [],
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills: [],
  equipment: [],
  assessments: [],
  redFlags,
};
