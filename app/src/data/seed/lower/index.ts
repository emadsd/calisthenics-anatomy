/** Lower-body pack: hip, thigh, lower leg, hip and ankle joints, plus the Pancake & Middle Split skill. */
import type { ContentPack } from '../shoulder';
import { assessments } from './assessments';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { redFlags } from './redFlags';
import { skills } from './skills';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

export const lowerPack: ContentPack = {
  regions: [],
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills,
  equipment: [],
  assessments,
  redFlags,
};
