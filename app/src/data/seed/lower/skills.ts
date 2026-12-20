import type { CalisthenicsSkill } from '../../../domain/schema';

export const skills: CalisthenicsSkill[] = [
  {
    id: 'sk_pancake',
    name: 'Pancake & Middle Split',
    family: 'flexibility',
    level: 'intermediate',
    summary: 'Wide-straddle fold and side split: adductor and hamstring length with active hip control.',
    mobilityDemands: [
      {
        structureId: 'jnt_hip',
        requirement: 'Hip flexion and abduction together (≥ 120° straddle) with a neutral pelvis',
        assessmentId: 'as_seated_hip_rotation',
      },
      { structureId: 'mus_adductor_magnus', requirement: 'Adductor length for straddle width' },
      {
        structureId: 'mus_medial_hamstrings',
        requirement: 'Hamstring length so the fold comes from the hips, not the low back',
        assessmentId: 'as_active_slr',
      },
    ],
    keyStabilizers: [
      { structureId: 'mus_iliopsoas', role: 'Active compression: pulls the torso down between the legs', priority: 1 },
      { structureId: 'mus_adductor_magnus', role: 'Eccentric brake and end-range strength', priority: 2 },
      { structureId: 'mus_gluteus_medius', role: 'Controls the end range of the middle split', priority: 2 },
      { structureId: 'mus_rectus_femoris', role: 'Keeps the knees locked and the legs active', priority: 3 },
    ],
    commonRestrictions: [
      {
        structureId: 'mus_adductor_magnus',
        triggerPointIds: ['trp_adductor_magnus'],
        effect: 'Deep inner-thigh pain stops the fold before the muscle is at length.',
      },
      {
        structureId: 'mus_medial_hamstrings',
        triggerPointIds: ['trp_medial_hamstrings'],
        effect: 'A sit-bone ache that limits how far you can fold.',
      },
      {
        structureId: 'mus_pectineus',
        triggerPointIds: ['trp_pectineus'],
        effect: 'Pinches the front of the groin at the bottom of the straddle.',
      },
      {
        structureId: 'mus_gracilis',
        triggerPointIds: ['trp_gracilis'],
        effect: 'Stinging inner-thigh pain with straight knees.',
      },
    ],
    commonComplaints: [
      {
        painZoneId: 'pz_groin',
        likelyTriggerPointIds: ['trp_adductor_longus', 'trp_adductor_magnus', 'trp_iliopsoas'],
        note: 'Groin ache at the end of the straddle — stop forcing and build strength at range.',
      },
      {
        painZoneId: 'pz_medial_knee',
        likelyTriggerPointIds: ['trp_vastus_medialis', 'trp_sartorius', 'trp_adductor_longus', 'trp_gracilis'],
        note: 'Inner-knee strain: bend the knees slightly and protect the knee ligament.',
      },
      {
        painZoneId: 'pz_posterior_thigh',
        likelyTriggerPointIds: ['trp_medial_hamstrings', 'trp_biceps_femoris', 'trp_gmin_posterior'],
        note: 'Pulling ache behind the thigh. Tingling into the foot is a nerve — ease off.',
      },
      {
        painZoneId: 'pz_low_back',
        likelyTriggerPointIds: ['trp_iliopsoas', 'trp_rectus_abdominis_lower', 'trp_multifidus'],
        note: 'Low-back ache when the fold comes from the spine instead of the hips.',
      },
    ],
    readiness: [
      { label: 'Seated straddle', target: '≥ 120° between the legs' },
      { label: 'Active straight-leg raise', target: '≥ 80° each side' },
      { label: 'Pancake fold', target: 'Chest within a hand of the floor, flat back' },
    ],
    routine: {
      release: [
        { exerciseId: 'ex_rel_adductor_roller', dosage: { kind: 'release', spots: 2, secondsPerSpot: 30, perSide: true } },
        { exerciseId: 'ex_rel_hamstring_ball', dosage: { kind: 'release', spots: 2, secondsPerSpot: 30, perSide: true } },
      ],
      activeMobility: [
        { exerciseId: 'ex_mob_adductor_rockback' },
        { exerciseId: 'ex_mob_pancake_active' },
        { exerciseId: 'ex_mob_90_90_switch' },
      ],
      stability: [{ exerciseId: 'ex_stab_copenhagen_plank', note: 'Twice a week, after the mobility work.' }],
    },
    redFlagIds: ['rf_sciatica', 'rf_hip_stress'],
  },
];
