import type { KineticLink } from '../../../domain/schema';

export const kineticLinks: KineticLink[] = [
  {
    id: 'kl_psoas_short__lumbar_overload',
    cause: { structureId: 'mus_iliopsoas', state: 'shortened' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'overloaded' },
    mechanism: 'altered_kinematics',
    summary: 'Short hip flexors tilt the pelvis forward and arch the low back in straight-body skills.',
    explanation:
      'A straight handstand or planche line needs full hip extension. If the iliopsoas is short, the pelvis tips forward instead and the lumbar spine extends to keep the legs in line — the “banana” shape. The low-back joints and erectors then carry load that the abs and glutes should share.',
    strength: 3,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_handstand', 'sk_planche'],
    assessmentIds: ['as_thomas_test'],
    fixExerciseIds: ['ex_mob_couch_stretch_active', 'ex_stab_hollow_body_hold'],
  },
  {
    id: 'kl_abs_weak__lumbar_overload',
    cause: { structureId: 'mus_rectus_abdominis', state: 'weak' },
    effect: { structureId: 'jnt_lumbar_spine', state: 'overloaded' },
    mechanism: 'load_transfer',
    summary: 'Without a strong hollow, levers and planches sag and the low back takes the strain.',
    explanation:
      'Front lever, planche and the handstand line are long levers. The abdominals hold the pelvis in posterior tilt so the body moves as one piece. When they fade, the hips drop (or pike) and the lumbar spine extends under load; the erectors and multifidus then guard and become painful.',
    strength: 3,
    evidence: 'clinical',
    references: [],
    skillIds: ['sk_front_lever', 'sk_planche', 'sk_handstand'],
    assessmentIds: ['as_hollow_hold'],
    fixExerciseIds: ['ex_stab_hollow_body_hold', 'ex_stab_dead_bug'],
  },
];
