import type { KineticLink } from '../../../domain/schema';

export const kineticLinks: KineticLink[] = [
  {
    id: 'kl_dnf_weak__scm_overactive',
    cause: { structureId: 'mus_deep_neck_flexors', state: 'weak' },
    effect: { structureId: 'mus_sternocleidomastoid', state: 'overactive' },
    mechanism: 'compensation',
    summary: 'Weak deep neck flexors let the SCM take over every head nod and tuck.',
    explanation:
      'Holding the head in line during hollow body, front lever and handstand is a job for the deep neck flexors. People with neck pain show less deep-flexor activity on the craniocervical flexion test and more superficial (SCM) activity. The SCM then overworks — and its trigger points refer to the head and face.',
    strength: 2,
    evidence: 'research',
    references: [
      {
        citation:
          'Falla DL, Jull GA, Hodges PW. Patients with neck pain demonstrate reduced electromyographic activity of the deep cervical flexor muscles during performance of the craniocervical flexion test. Spine. 2004;29(19):2108–2114.',
        year: 2004,
      },
    ],
    skillIds: ['sk_handstand', 'sk_front_lever'],
    assessmentIds: ['as_chin_nod_hold'],
    fixExerciseIds: ['ex_stab_chin_nod'],
  },
  {
    id: 'kl_tra_inhibited__lumbar_overload',
    cause: { structureId: 'mus_transversus_abdominis', state: 'inhibited' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'A late-firing deep corset leaves the low back unbraced when the limbs move.',
    explanation:
      'Transversus abdominis normally switches on just before the arms or legs move, stiffening the trunk. In people with low-back pain this activation is delayed. In levers, L-sits and leg raises the spine then gets loaded before it is braced, and the erectors guard instead.',
    strength: 2,
    evidence: 'research',
    references: [
      {
        citation:
          'Hodges PW, Richardson CA. Inefficient muscular stabilization of the lumbar spine associated with low back pain: a motor control evaluation of transversus abdominis. Spine. 1996;21(22):2640–2650.',
        year: 1996,
      },
    ],
    skillIds: ['sk_front_lever', 'sk_planche', 'sk_handstand'],
    assessmentIds: ['as_dead_bug_control'],
    fixExerciseIds: ['ex_stab_90_90_breathing', 'ex_stab_dead_bug'],
  },
  {
    id: 'kl_diaphragm_inhibited__scalenes_overactive',
    cause: { structureId: 'mus_diaphragm', state: 'inhibited' },
    effect: { structureId: 'mus_scalenes', state: 'overactive' },
    mechanism: 'compensation',
    summary: 'Chest breathing hands the work of each breath to the neck muscles.',
    explanation:
      'When the diaphragm doesn’t descend — breath-holding under load, a permanently braced belly — the scalenes and upper chest lift the ribs instead. Thousands of breaths a day overload them, and scalene trigger points refer to the chest, arm and shoulder blade.',
    strength: 2,
    evidence: 'clinical',
    references: [
      {
        citation: 'Bradley H, Esformes J. Breathing pattern disorders and functional movement. Int J Sports Phys Ther. 2014;9(1):28–39.',
        year: 2014,
      },
    ],
    skillIds: [],
    assessmentIds: ['as_breathing_pattern'],
    fixExerciseIds: ['ex_stab_90_90_breathing'],
  },
  {
    id: 'kl_diaphragm_inhibited__lumbar_compensating',
    cause: { structureId: 'mus_diaphragm', state: 'inhibited' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'compensating' },
    mechanism: 'load_transfer',
    summary: 'A diaphragm that doesn’t help hold pressure leaves the low back to stiffen itself.',
    explanation:
      'The diaphragm also stabilises the trunk: it descends and helps build abdominal pressure when the arms and legs are loaded. People with chronic low-back pain showed less diaphragm excursion and a higher position in loaded tasks. The lumbar muscles then make up the difference.',
    strength: 1,
    evidence: 'research',
    references: [
      {
        citation:
          'Kolar P, Sulc J, Kyncl M, et al. Postural function of the diaphragm in persons with and without chronic low back pain. J Orthop Sports Phys Ther. 2012;42(4):352–362.',
        year: 2012,
      },
    ],
    skillIds: ['sk_front_lever', 'sk_planche'],
    assessmentIds: ['as_breathing_pattern'],
    fixExerciseIds: ['ex_stab_90_90_breathing', 'ex_stab_dead_bug'],
  },
  {
    id: 'kl_foot_core_weak__tib_post_overload',
    cause: { structureId: 'mus_plantar_intrinsics', state: 'weak' },
    effect: { structureId: 'mus_tibialis_posterior', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Weak foot muscles leave tibialis posterior holding the arch alone.',
    explanation:
      'The short muscles of the sole are the arch’s local stabilisers — the “foot core”. When they are weak, the arch drops under load in landings and sprints and the long muscles (tibialis posterior, the toe flexors) do the stabilising from the shin. They fatigue and develop trigger points that refer to the Achilles, heel and sole.',
    strength: 2,
    evidence: 'clinical',
    references: [
      {
        citation:
          'McKeon PO, Hertel J, Bramble D, Davis I. The foot core system: a new paradigm for understanding intrinsic foot muscle function. Br J Sports Med. 2015;49(5):290.',
        year: 2015,
      },
    ],
    skillIds: [],
    assessmentIds: ['as_short_foot_dome'],
    fixExerciseIds: ['ex_stab_short_foot', 'ex_stab_heel_raise_inversion'],
  },
  {
    id: 'kl_rotators_short__hip_hypo',
    cause: { structureId: 'mus_deep_hip_rotators', state: 'shortened' },
    effect: { structureId: 'jnt_hip', state: 'hypomobile' },
    mechanism: 'rom_restriction',
    summary: 'Stiff deep rotators block hip internal rotation in 90/90 and straddle work.',
    explanation:
      'The short rotators sit behind the hip joint. When they are stiff, internal rotation and flexion-with-adduction run out early, so 90/90 switches, pistol-squat depth and the pancake stall — and the low back or knee rotates instead.',
    strength: 2,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_pancake'],
    assessmentIds: ['as_seated_hip_rotation'],
    fixExerciseIds: ['ex_rel_deep_rotator_ball', 'ex_mob_90_90_switch'],
  },
];
