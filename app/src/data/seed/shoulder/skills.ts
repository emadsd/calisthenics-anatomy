import type { CalisthenicsSkill } from '../../../domain/schema';

/** Pre-workout release stays short: enough to change tissue tone, not enough to dull you. */
const PRE_WORKOUT_NOTE = 'Pre-workout dose — keep it brief, then move straight into the active drills.';

export const skills: CalisthenicsSkill[] = [
  {
    id: 'sk_handstand',
    name: 'Handstand',
    family: 'balance',
    level: 'intermediate',
    summary:
      'A stacked line from wrists to toes. The shoulders reach full flexion with the shoulder blades elevated and rotated up, while the wrists hold about 90° of extension under bodyweight.',
    mobilityDemands: [
      {
        structureId: 'jnt_thoracic_spine',
        requirement: 'Enough thoracic extension to reach 180° overhead without arching the lower back.',
        assessmentId: 'as_wall_flexion',
      },
      {
        structureId: 'mus_latissimus_dorsi',
        requirement: 'Lat length for full shoulder flexion with the ribs down.',
        assessmentId: 'as_wall_flexion',
      },
      {
        structureId: 'jnt_wrist',
        requirement: '≈90° of loaded wrist extension, pain-free, palm flat.',
        assessmentId: 'as_wrist_extension',
      },
    ],
    keyStabilizers: [
      {
        structureId: 'mus_serratus_anterior',
        role: 'Upward rotation + elevation (“push tall”); keeps the blades on the ribs at 180°.',
        priority: 1,
      },
      {
        structureId: 'mus_supraspinatus',
        role: 'Centres the humeral head under bodyweight at end range.',
        priority: 1,
      },
      {
        structureId: 'mus_lower_trapezius',
        role: 'Upward rotation + posterior tilt; balances the upper-trap shrug.',
        priority: 2,
      },
      {
        structureId: 'mus_upper_trapezius',
        role: 'Elevation — wanted here, in balance with the serratus.',
        priority: 2,
      },
      {
        structureId: 'mus_infraspinatus',
        role: 'Holds the “elbow pits forward” external rotation and controls the humeral head.',
        priority: 2,
      },
      {
        structureId: 'mus_hand_interossei',
        role: 'Fingertip pressure steers the balance: press to stop over-balancing.',
        priority: 2,
      },
    ],
    commonRestrictions: [
      {
        structureId: 'jnt_thoracic_spine',
        triggerPointIds: [],
        effect: 'Missing extension → banana back, or a closed shoulder angle with the hips piked.',
      },
      {
        structureId: 'mus_latissimus_dorsi',
        triggerPointIds: ['trp_lats_axillary'],
        effect: 'Short lats pull the ribs and lower back into an arch as the arms go overhead.',
      },
      {
        structureId: 'mus_pectoralis_minor',
        triggerPointIds: ['trp_pec_minor'],
        effect: 'Holds the shoulder blade tipped forward, blocking full upward rotation and tilt.',
      },
    ],
    commonComplaints: [
      {
        painZoneId: 'pz_lateral_shoulder',
        likelyTriggerPointIds: ['trp_supraspinatus_medial', 'trp_supraspinatus_lateral'],
        note: 'Side-of-shoulder ache in long holds — the supraspinatus working under a low acromion.',
      },
      {
        painZoneId: 'pz_anterior_shoulder',
        likelyTriggerPointIds: ['trp_infraspinatus_upper_lateral', 'trp_pec_minor'],
        note: 'Deep front-of-shoulder ache — often the infraspinatus fighting short lats for the external-rotation cue.',
      },
      {
        painZoneId: 'pz_medial_scapula',
        likelyTriggerPointIds: ['trp_infraspinatus_medial_border', 'trp_scalenes'],
        note: 'Between-the-blades ache after shrug-heavy sessions or neck-tense holds.',
      },
    ],
    readiness: [
      { label: 'Chest-to-wall hold', target: '60 s, ribs down, elbows locked' },
      { label: 'Back-to-wall flexion test', target: 'Pass' },
      { label: 'Wrist extension', target: '≥ 90° loaded, pain-free' },
    ],
    routine: {
      release: [
        {
          exerciseId: 'ex_rel_thoracic_peanut',
          dosage: { kind: 'release', spots: 3, repsPerSpot: { min: 3, max: 4 }, perSide: false },
          note: PRE_WORKOUT_NOTE,
        },
        {
          exerciseId: 'ex_rel_lats_roller',
          dosage: { kind: 'release', spots: 1, secondsPerSpot: { min: 30, max: 45 }, perSide: true },
          note: PRE_WORKOUT_NOTE,
        },
        {
          exerciseId: 'ex_rel_pec_minor_ball',
          dosage: { kind: 'release', spots: 1, secondsPerSpot: { min: 30, max: 45 }, perSide: true },
          note: PRE_WORKOUT_NOTE,
        },
      ],
      activeMobility: [
        { exerciseId: 'ex_mob_wall_facing_liftoff' },
        { exerciseId: 'ex_mob_quadruped_tspine_rotation' },
        { exerciseId: 'ex_mob_wrist_extension_rocks' },
      ],
      stability: [
        { exerciseId: 'ex_stab_wall_hs_shrugs' },
        { exerciseId: 'ex_stab_prone_y_raise' },
        { exerciseId: 'ex_stab_sidelying_er', note: 'Best after the session or on rest days.' },
      ],
    },
    redFlagIds: ['rf_scaphoid', 'rf_tendon_tear', 'rf_instability', 'rf_neuro'],
  },
  {
    id: 'sk_planche',
    name: 'Planche',
    family: 'push',
    level: 'elite',
    summary:
      'A horizontal straight-arm push hold. The shoulder blades are fully protracted and depressed, the elbows locked, and the wrists extend well past 90° as the shoulders lean ahead of the hands — enormous load on the serratus, anterior deltoid, biceps tendon and wrists.',
    mobilityDemands: [
      {
        structureId: 'jnt_wrist',
        requirement: 'Loaded wrist extension well beyond 90° as the lean increases (or use parallettes).',
        assessmentId: 'as_wrist_extension',
      },
      {
        structureId: 'jnt_thoracic_spine',
        requirement: 'Comfortable thoracic flexion — a rounded, protracted upper back under load.',
      },
    ],
    keyStabilizers: [
      {
        structureId: 'mus_serratus_anterior',
        role: 'Maximal protraction under horizontal load — the engine of the planche shoulder girdle.',
        priority: 1,
      },
      { structureId: 'mus_deltoid', role: 'Anterior deltoid holds the body horizontal.', priority: 1 },
      {
        structureId: 'mus_biceps_brachii',
        role: 'Locks the straight elbow; its tendons take the most overuse stress.',
        priority: 1,
      },
      {
        structureId: 'mus_lower_trapezius',
        role: 'Scapular depression — keeps the shoulders away from the ears.',
        priority: 2,
      },
      { structureId: 'mus_latissimus_dorsi', role: 'Assists depression of the shoulder girdle.', priority: 3 },
    ],
    commonRestrictions: [
      {
        structureId: 'jnt_wrist',
        triggerPointIds: [],
        effect: 'Limited extension → hands turned out or bent elbows, shifting load to the biceps.',
      },
      {
        structureId: 'mus_pectoralis_minor',
        triggerPointIds: ['trp_pec_minor'],
        effect: 'Overworks as a protractor when the serratus fatigues → forward tilt and coracoid ache.',
      },
    ],
    commonComplaints: [
      {
        painZoneId: 'pz_anterior_shoulder',
        likelyTriggerPointIds: ['trp_deltoid_anterior', 'trp_pec_minor', 'trp_biceps_distal'],
        note: 'Front-of-shoulder ache from anterior-delt and pec-minor trigger points — but sharp, pinpoint groove pain is the biceps tendon (see red flags).',
      },
      {
        painZoneId: 'pz_lateral_chest',
        likelyTriggerPointIds: ['trp_serratus_midaxillary'],
        note: 'Side-rib ache after high-volume protraction work.',
      },
      {
        painZoneId: 'pz_inferior_angle',
        likelyTriggerPointIds: ['trp_serratus_midaxillary', 'trp_lats_axillary'],
        note: 'Ache near the bottom of the shoulder blade.',
      },
    ],
    readiness: [
      { label: 'Push-up plus', target: '3 × 15 with full protraction' },
      { label: 'Planche lean', target: '20 s, full protraction, shoulders well past wrists' },
      { label: 'Wrist extension', target: 'Comfortable beyond 90° under load' },
    ],
    routine: {
      release: [
        {
          exerciseId: 'ex_rel_pec_minor_ball',
          dosage: { kind: 'release', spots: 1, secondsPerSpot: { min: 30, max: 45 }, perSide: true },
          note: PRE_WORKOUT_NOTE,
        },
        {
          exerciseId: 'ex_rel_serratus_wall_ball',
          dosage: { kind: 'release', spots: { min: 1, max: 2 }, secondsPerSpot: { min: 30, max: 45 }, perSide: true },
          note: PRE_WORKOUT_NOTE,
        },
      ],
      activeMobility: [{ exerciseId: 'ex_mob_wrist_extension_rocks' }, { exerciseId: 'ex_mob_wall_slide_liftoff' }],
      stability: [
        { exerciseId: 'ex_stab_pushup_plus' },
        { exerciseId: 'ex_stab_planche_lean' },
        { exerciseId: 'ex_stab_full_can_scaption', note: 'Accessory — after the skill work.' },
      ],
    },
    redFlagIds: ['rf_tendinopathy', 'rf_tendon_tear', 'rf_instability', 'rf_scaphoid'],
  },
];
