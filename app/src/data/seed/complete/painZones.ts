import type { PainZone } from '../../../domain/schema';
import { ZONE_VOLUMES as V } from '../anatomy3d/zones';

export const painZones: PainZone[] = [
  {
    id: 'pz_cheek_teeth',
    name: 'Cheek, jaw & back teeth',
    clinicalName: 'Maxillary and mandibular region, molars',
    regionId: 'rg_head',
    volumes: V.pz_cheek_teeth,
    searchTerms: ['toothache', 'tooth pain', 'cheek', 'jaw pain', 'molars', 'sinus pain'],
  },
  {
    id: 'pz_anterior_neck',
    name: 'Front of the neck & throat',
    clinicalName: 'Anterior cervical region',
    regionId: 'rg_neck',
    volumes: V.pz_anterior_neck,
    searchTerms: ['throat', 'front of neck', 'sore throat', 'swallowing'],
  },
  {
    id: 'pz_costal_margin',
    name: 'Lower ribs (side stitch)',
    clinicalName: 'Anterolateral costal margin',
    regionId: 'rg_chest',
    volumes: V.pz_costal_margin,
    searchTerms: ['side stitch', 'stitch', 'under the ribs', 'rib pain', 'pain when breathing'],
  },
  {
    id: 'pz_little_finger',
    name: 'Little-finger side of the hand',
    clinicalName: 'Ulnar border of the hand and fifth digit',
    regionId: 'rg_wrist_hand',
    volumes: V.pz_little_finger,
    searchTerms: ['pinky', 'little finger', 'outer hand', 'pinkie'],
  },
  {
    id: 'pz_pelvic_floor',
    name: 'Pelvic floor & perineum',
    clinicalName: 'Perineal, anal and genital region',
    regionId: 'rg_lower_back',
    volumes: V.pz_pelvic_floor,
    searchTerms: ['pelvic floor', 'perineum', 'pelvic pain', 'pain when sitting'],
  },
  {
    id: 'pz_achilles',
    name: 'Achilles tendon',
    clinicalName: 'Achilles tendon region',
    regionId: 'rg_ankle_foot',
    volumes: V.pz_achilles,
    searchTerms: ['achilles', 'back of ankle', 'heel cord'],
  },
  {
    id: 'pz_sole_forefoot',
    name: 'Ball of the foot & sole',
    clinicalName: 'Plantar forefoot and metatarsal heads',
    regionId: 'rg_ankle_foot',
    volumes: V.pz_sole_forefoot,
    searchTerms: ['ball of foot', 'sole', 'bottom of foot', 'metatarsal', 'under the toes'],
  },
  {
    id: 'pz_dorsal_foot',
    name: 'Top of the foot & toes',
    clinicalName: 'Dorsum of the foot',
    regionId: 'rg_ankle_foot',
    volumes: V.pz_dorsal_foot,
    searchTerms: ['top of foot', 'instep top', 'toes', 'midfoot'],
  },
];
