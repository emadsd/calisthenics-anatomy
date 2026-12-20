import type { BodyRegion, Equipment } from '../../../domain/schema';

/** All body regions (shared by every pack; mergePacks de-duplicates by id). */
export const regions: BodyRegion[] = [
  { id: 'rg_head', name: 'Head & face' },
  { id: 'rg_neck', name: 'Neck' },
  { id: 'rg_shoulder', name: 'Shoulder complex' },
  { id: 'rg_arm', name: 'Arm & elbow' },
  { id: 'rg_wrist_hand', name: 'Forearm, wrist & hand' },
  { id: 'rg_chest', name: 'Chest & ribs' },
  { id: 'rg_upper_back', name: 'Upper back' },
  { id: 'rg_abdomen', name: 'Abdomen' },
  { id: 'rg_lower_back', name: 'Lower back & pelvis' },
  { id: 'rg_hip', name: 'Hip & buttock' },
  { id: 'rg_thigh', name: 'Thigh' },
  { id: 'rg_knee', name: 'Knee' },
  { id: 'rg_leg', name: 'Lower leg' },
  { id: 'rg_ankle_foot', name: 'Ankle & foot' },
];

export const equipment: Equipment[] = [
  {
    id: 'eq_lacrosse_ball',
    name: 'Lacrosse ball',
    substitutes: ['Tennis ball (softer — good for starting out)', 'Massage ball'],
  },
  { id: 'eq_foam_roller', name: 'Foam roller', substitutes: ['Rolled-up yoga mat (softer)'] },
  {
    id: 'eq_peanut_ball',
    name: 'Peanut ball',
    substitutes: ['Two lacrosse/tennis balls taped together in a sock', 'Foam roller (less segment-specific)'],
  },
  { id: 'eq_wall', name: 'Wall or door frame', substitutes: [] },
  { id: 'eq_light_dumbbell', name: 'Light dumbbell (1–3 kg)', substitutes: ['Water bottle', 'Light resistance band'] },
  { id: 'eq_bench', name: 'Flat bench', substitutes: ['Floor (smaller range)'] },
  { id: 'eq_parallettes', name: 'Parallettes', substitutes: ['Push-up handles', 'Fists on a folded mat'] },
  { id: 'eq_towel', name: 'Small rolled towel', substitutes: [] },
  { id: 'eq_pullup_bar', name: 'Pull-up bar', substitutes: ['Gymnastic rings', 'Sturdy low bar (rows only)'] },
  { id: 'eq_band', name: 'Light resistance band', substitutes: ['Cable machine at a light weight'] },
  { id: 'eq_yoga_block', name: 'Yoga block', substitutes: ['Thick book', 'Stack of folded towels'] },
];
