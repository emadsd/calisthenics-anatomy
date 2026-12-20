import type { PainZone } from '../../../domain/schema';
import { ZONE_VOLUMES as V } from '../anatomy3d/zones';

export const painZones: PainZone[] = [
  {
    id: 'pz_upper_abdomen',
    name: 'Upper abdomen',
    clinicalName: 'Epigastric region',
    regionId: 'rg_abdomen',
    volumes: V.pz_upper_abdomen,
    searchTerms: ['upper stomach', 'heartburn', 'below breastbone', 'stomach ache'],
  },
  {
    id: 'pz_lower_abdomen',
    name: 'Lower abdomen',
    clinicalName: 'Hypogastric / iliac region',
    regionId: 'rg_abdomen',
    volumes: V.pz_lower_abdomen,
    searchTerms: ['lower stomach', 'lower belly', 'below belly button'],
  },
  {
    id: 'pz_midback_band',
    name: 'Mid-back band',
    clinicalName: 'Thoracolumbar junction',
    regionId: 'rg_lower_back',
    volumes: V.pz_midback_band,
    searchTerms: ['mid back', 'band across back', 'middle of back'],
  },
  {
    id: 'pz_low_back',
    name: 'Low back',
    clinicalName: 'Lumbar paraspinal region',
    regionId: 'rg_lower_back',
    volumes: V.pz_low_back,
    searchTerms: ['lower back', 'low back pain', 'lumbar', 'back ache'],
  },
  {
    id: 'pz_sacroiliac',
    name: 'Sacroiliac / top of buttock',
    clinicalName: 'Sacroiliac joint region',
    regionId: 'rg_lower_back',
    volumes: V.pz_sacroiliac,
    searchTerms: ['SI joint', 'sacrum', 'dimples', 'top of buttock'],
  },
  {
    id: 'pz_coccyx',
    name: 'Tailbone',
    clinicalName: 'Coccygeal region',
    regionId: 'rg_lower_back',
    volumes: V.pz_coccyx,
    searchTerms: ['tailbone', 'coccyx', 'sitting pain'],
  },
];
