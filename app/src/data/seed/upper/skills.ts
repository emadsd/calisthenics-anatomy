import type { CalisthenicsSkill } from '../../../domain/schema';

export const skills: CalisthenicsSkill[] = [
  {
    id: 'sk_front_lever',
    name: 'Front Lever',
    family: 'pull',
    level: 'advanced',
    summary: 'Horizontal hang with straight arms: lats and a locked hollow body hold you level under the bar.',
    mobilityDemands: [
      {
        structureId: 'mus_pectoralis_minor',
        requirement: 'Shoulder blades must sit back and down; a short pec minor tips them forward and rounds the lever',
        assessmentId: 'as_pec_minor_supine',
      },
      {
        structureId: 'jnt_thoracic_spine',
        requirement: 'Upper back that can hold neutral — not collapsed into a tuck shape',
        assessmentId: 'as_wall_flexion',
      },
    ],
    keyStabilizers: [
      { structureId: 'mus_latissimus_dorsi', role: 'Prime mover: straight-arm shoulder extension', priority: 1 },
      { structureId: 'mus_lower_trapezius', role: 'Keeps the shoulder blades depressed and flat', priority: 1 },
      { structureId: 'mus_rectus_abdominis', role: 'Holds the hollow so the hips stay level', priority: 1 },
      { structureId: 'mus_teres_major', role: 'Assists the lats at the back of the armpit', priority: 2 },
      { structureId: 'mus_rhomboids', role: 'Retraction against the pull of the lats', priority: 2 },
      { structureId: 'mus_gluteus_maximus', role: 'Extends the hips to keep the legs up in line', priority: 3 },
      { structureId: 'mus_transversus_abdominis', role: 'Braces from inside so the trunk stays rigid while you breathe', priority: 3 },
    ],
    commonRestrictions: [
      {
        structureId: 'mus_latissimus_dorsi',
        triggerPointIds: ['trp_lats_axillary'],
        effect: 'Axillary trigger points make the lats weak and achy at the bottom of the pull.',
      },
      {
        structureId: 'mus_teres_major',
        triggerPointIds: ['trp_teres_major'],
        effect: 'A back-of-shoulder ache that cuts holds short.',
      },
    ],
    commonComplaints: [
      {
        painZoneId: 'pz_posterior_shoulder',
        likelyTriggerPointIds: ['trp_teres_major', 'trp_teres_minor', 'trp_triceps_long_head'],
        note: 'Back-of-shoulder ache after lever sessions — usually teres major/minor or the triceps long head.',
      },
      {
        painZoneId: 'pz_medial_scapula',
        likelyTriggerPointIds: ['trp_rhomboids', 'trp_middle_trap'],
        note: 'Burning between the shoulder blades from long retraction holds.',
      },
      {
        painZoneId: 'pz_anterior_shoulder',
        likelyTriggerPointIds: ['trp_deltoid_anterior', 'trp_biceps_distal'],
        note: 'Straight-arm pulling loads the long-head biceps. A sharp, pinpoint pain in the front groove is tendon, not trigger point.',
      },
    ],
    readiness: [
      { label: 'Tuck front lever', target: '3 × 15 s with a flat back' },
      { label: 'Straight-arm band pulldown', target: '3 × 12 controlled' },
      { label: 'Hollow body hold', target: '45 s, low back flat' },
    ],
    routine: {
      release: [
        { exerciseId: 'ex_rel_lats_roller', dosage: { kind: 'release', spots: 2, secondsPerSpot: 30, perSide: true } },
        { exerciseId: 'ex_rel_teres_wall_ball', dosage: { kind: 'release', spots: 1, secondsPerSpot: 30, perSide: true } },
      ],
      activeMobility: [{ exerciseId: 'ex_mob_quadruped_tspine_rotation' }],
      stability: [
        { exerciseId: 'ex_stab_scap_pullup', note: 'Before every lever session.' },
        { exerciseId: 'ex_stab_straight_arm_pulldown' },
        { exerciseId: 'ex_stab_hollow_body_hold' },
      ],
    },
    redFlagIds: ['rf_tendinopathy', 'rf_tendon_tear'],
  },
  {
    id: 'sk_muscle_up',
    name: 'Muscle-Up',
    family: 'pull',
    level: 'intermediate',
    summary: 'Explosive pull into a transition over the bar or rings, finished with a dip.',
    mobilityDemands: [
      {
        structureId: 'mus_pectoralis_major',
        requirement: 'Shoulder extension at the bottom of the transition: pecs and front delts must lengthen under load',
      },
      {
        structureId: 'jnt_wrist',
        requirement: 'Wrist flexion for the false grip on rings, and extension for the dip lock-out',
        assessmentId: 'as_wrist_extension',
      },
    ],
    keyStabilizers: [
      { structureId: 'mus_latissimus_dorsi', role: 'Explosive pull to the chest', priority: 1 },
      { structureId: 'mus_pectoralis_major', role: 'Drives the push-out of the transition', priority: 1 },
      { structureId: 'mus_triceps_brachii', role: 'Locks out the dip', priority: 1 },
      { structureId: 'mus_wrist_flexors', role: 'Holds the false grip', priority: 2 },
      { structureId: 'mus_brachialis', role: 'Keeps the pull high through the transition', priority: 2 },
      { structureId: 'mus_subscapularis', role: 'Front-of-joint stability at the bottom of the dip', priority: 3 },
    ],
    commonRestrictions: [
      {
        structureId: 'mus_pectoralis_major',
        triggerPointIds: ['trp_pec_major_clavicular', 'trp_pec_major_sternal'],
        effect: 'Front-of-shoulder pain in the deep part of the transition.',
      },
      {
        structureId: 'mus_wrist_flexors',
        triggerPointIds: ['trp_wrist_flexors'],
        effect: 'The false grip becomes painful and slips.',
      },
    ],
    commonComplaints: [
      {
        painZoneId: 'pz_anterior_shoulder',
        likelyTriggerPointIds: ['trp_pec_major_clavicular', 'trp_deltoid_anterior', 'trp_biceps_distal'],
        note: 'Front-of-shoulder ache at the bottom of the transition.',
      },
      {
        painZoneId: 'pz_volar_wrist_palm',
        likelyTriggerPointIds: ['trp_wrist_flexors', 'trp_subscapularis'],
        note: 'Palm-side wrist ache from false-grip volume.',
      },
      {
        painZoneId: 'pz_lateral_elbow',
        likelyTriggerPointIds: ['trp_extensors_radial', 'trp_brachioradialis', 'trp_supinator', 'trp_triceps_lateral'],
        note: 'Outer-elbow pain from gripping and pulling volume.',
      },
      {
        painZoneId: 'pz_medial_elbow',
        likelyTriggerPointIds: ['trp_triceps_distal', 'trp_wrist_flexors'],
        note: 'Inner-elbow ache after high dip or false-grip volume.',
      },
    ],
    readiness: [
      { label: 'Chest-to-bar pull-ups', target: '8 clean reps' },
      { label: 'Straight-bar dips', target: '15 reps' },
      { label: 'False-grip hang', target: '20 s (rings)' },
    ],
    routine: {
      release: [
        { exerciseId: 'ex_rel_forearm_flexors', dosage: { kind: 'release', spots: 2, secondsPerSpot: 30, perSide: true } },
        { exerciseId: 'ex_rel_pec_major_ball', dosage: { kind: 'release', spots: 2, secondsPerSpot: 30, perSide: true } },
      ],
      activeMobility: [{ exerciseId: 'ex_mob_shoulder_extension_liftoff' }, { exerciseId: 'ex_mob_wrist_extension_rocks' }],
      stability: [{ exerciseId: 'ex_stab_false_grip_hang' }, { exerciseId: 'ex_stab_scap_pullup' }],
    },
    redFlagIds: ['rf_tendinopathy', 'rf_tendon_tear', 'rf_instability'],
  },
];
