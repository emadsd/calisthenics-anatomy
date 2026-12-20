import type { PainZone } from '../../../domain/schema';
import { ZONE_VOLUMES as V } from '../anatomy3d/zones';

export const painZones: PainZone[] = [
  {
    id: 'pz_radial_wrist',
    name: 'Thumb side of the wrist',
    clinicalName: 'Radial wrist (first dorsal compartment)',
    regionId: 'rg_wrist_hand',
    volumes: V.pz_radial_wrist,
    searchTerms: ['de quervain', 'thumb side of wrist', 'thumb side wrist', 'wrist pain thumb', 'radial wrist', 'false grip pain'],
  },
];
