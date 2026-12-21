/** Shoulder Complex content pack: supraspinatus, infraspinatus, serratus anterior, thoracic spine
 *  + linked structures, wired to Handstand and Planche. */
import type { Dataset } from '../../../domain/schema';
import { assessments } from './assessments';
import { exercises } from './exercises';
import { kineticLinks } from './kineticLinks';
import { painZones } from './painZones';
import { redFlags } from './redFlags';
import { equipment, regions } from './regions';
import { skills } from './skills';
import { structures } from './structures';
import { triggerPoints } from './triggerPoints';

/** A content pack: every collection of the Dataset; the guided-check collections are optional. */
export type ContentPack = Omit<Dataset, 'version' | 'provocations' | 'conditions' | 'tracks'> &
  Partial<Pick<Dataset, 'provocations' | 'conditions' | 'tracks'>>;

export const shoulderPack: ContentPack = {
  regions,
  structures,
  triggerPoints,
  painZones,
  kineticLinks,
  exercises,
  skills,
  equipment,
  assessments,
  redFlags,
};
