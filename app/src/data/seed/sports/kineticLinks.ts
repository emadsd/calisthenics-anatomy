import type { KineticLink } from '../../../domain/schema';

export const kineticLinks: KineticLink[] = [
  {
    id: 'kl_intercostals_short__tspine_hypo',
    cause: { structureId: 'mus_intercostals', state: 'shortened' },
    effect: { structureId: 'jnt_thoracic_spine', state: 'hypomobile' },
    mechanism: 'rom_restriction',
    summary: 'Stiff rib muscles hold the rib cage still, so the upper back can’t rotate or extend.',
    explanation:
      'Every thoracic vertebra is joined to a pair of ribs. When the muscles between the ribs stay short and guarded — after hours of shallow upper-chest breathing or long braced holds — the ribs can’t fan open, and thoracic rotation and extension stall. That shows up as a flat handstand line or a short overhead reach.',
    strength: 1,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: [],
    fixExerciseIds: ['ex_rel_intercostal_glide', 'ex_mob_side_bend_breathing', 'ex_mob_quadruped_tspine_rotation'],
  },
  {
    id: 'kl_triceps_weak__anconeus_overloaded',
    cause: { structureId: 'mus_triceps_brachii', state: 'weak' },
    effect: { structureId: 'mus_anconeus', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'When the triceps tires in long lockouts, the small anconeus keeps the elbow locked.',
    explanation:
      'The anconeus works with the triceps to hold the elbow straight and steady the ulna. In long handstand and support holds, a fatigued triceps hands more of the lockout to this small muscle, and its trigger point then aches at the outer elbow — easily taken for tennis elbow.',
    strength: 1,
    evidence: 'heuristic',
    references: [],
    skillIds: ['sk_handstand'],
    assessmentIds: [],
    fixExerciseIds: ['ex_rel_anconeus_pin', 'ex_rel_triceps_roller'],
  },
];
