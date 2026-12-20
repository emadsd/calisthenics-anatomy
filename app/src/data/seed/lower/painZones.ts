import type { PainZone } from '../../../domain/schema';
import { ZONE_VOLUMES as V } from '../anatomy3d/zones';

const z = (
  id: PainZone['id'] & keyof typeof V,
  name: string,
  clinicalName: string,
  regionId: PainZone['regionId'],
  searchTerms: string[],
): PainZone => ({ id, name, clinicalName, regionId, volumes: V[id], searchTerms });

export const painZones: PainZone[] = [
  z('pz_buttock', 'Buttock', 'Gluteal region', 'rg_hip', ['buttock', 'glute', 'bum', 'sciatica', 'sitting pain']),
  z('pz_lateral_hip', 'Side of hip', 'Greater trochanter region', 'rg_hip', ['side of hip', 'hip bone', 'trochanter', 'lying on side']),
  z('pz_groin', 'Groin', 'Inguinal / adductor origin region', 'rg_hip', ['groin', 'inner hip', 'adductor strain', 'front of hip']),
  z('pz_anterior_thigh', 'Front of thigh', 'Anterior thigh', 'rg_thigh', ['front of thigh', 'quad', 'upper thigh']),
  z('pz_lateral_thigh', 'Outer thigh', 'Lateral thigh / IT band', 'rg_thigh', ['outer thigh', 'IT band', 'side of thigh']),
  z('pz_posterior_thigh', 'Back of thigh', 'Posterior thigh', 'rg_thigh', ['back of thigh', 'hamstring', 'sciatica']),
  z('pz_medial_thigh', 'Inner thigh', 'Medial thigh', 'rg_thigh', ['inner thigh', 'adductor', 'straddle pain']),
  z('pz_anterior_knee', 'Front of knee', 'Patellar region', 'rg_knee', ['knee cap', 'front of knee', 'patella', 'knee pain']),
  z('pz_medial_knee', 'Inner knee', 'Medial knee / pes anserinus', 'rg_knee', ['inner knee', 'inside of knee']),
  z('pz_lateral_knee', 'Outer knee', 'Lateral knee', 'rg_knee', ['outer knee', 'outside of knee', 'IT band knee']),
  z('pz_posterior_knee', 'Back of knee', 'Popliteal region', 'rg_knee', ['back of knee', 'behind the knee']),
  z('pz_calf', 'Calf', 'Posterior leg', 'rg_leg', ['calf', 'calf cramp', 'back of leg']),
  z('pz_lateral_leg', 'Outer shin', 'Lateral leg', 'rg_leg', ['outer shin', 'side of leg', 'peroneal']),
  z('pz_shin', 'Shin', 'Anterior leg', 'rg_leg', ['shin', 'shin splints', 'front of leg']),
  z('pz_anterior_ankle_toe', 'Front of ankle & big toe', 'Anteromedial ankle and hallux', 'rg_ankle_foot', ['front of ankle', 'big toe', 'top of foot']),
  z('pz_lateral_ankle', 'Outer ankle', 'Lateral malleolus region', 'rg_ankle_foot', ['outer ankle', 'ankle bone', 'sprained ankle']),
  z('pz_heel', 'Heel', 'Posterior and plantar heel', 'rg_ankle_foot', ['heel', 'achilles', 'heel pain']),
  z('pz_arch_instep', 'Arch of the foot', 'Instep / medial longitudinal arch', 'rg_ankle_foot', ['arch', 'instep', 'sole', 'bottom of foot']),
];
