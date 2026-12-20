import type { ExerciseId, StructureId } from '../../../domain/schema';

/**
 * Muscles that are not a strength target in their own right: why, and what to train instead.
 * Every muscle has either a strengthening drill or a note here (checked by validate:data).
 */
export interface StrengthNote {
  text: string;
  /** Drills that do the job instead (they train the partners this muscle relies on, or load it
   *  well enough with a small change the note explains). */
  instead?: ExerciseId[];
}

export const STRENGTH_NOTES: Partial<Record<StructureId, StrengthNote>> = {
  mus_pectoralis_minor: {
    text: 'Rarely needs strengthening — in calisthenics it is usually short and overworked, tipping the shoulder blade forward. Keep it long with release work and strengthen the muscles that pull the blade back and up.',
    instead: ['ex_stab_pushup_plus', 'ex_stab_prone_y_raise'],
  },
  mus_tfl: {
    text: 'Usually overworked rather than weak: it steps in when the gluteus medius can’t hold the pelvis. Strengthen the gluteus medius and the TFL can relax.',
    instead: ['ex_stab_side_lying_abduction', 'ex_stab_side_plank'],
  },
  mus_sartorius: {
    text: 'Gets plenty of work in lunges, squats and every hip-flexion move; it doesn’t need isolated strengthening.',
    instead: ['ex_stab_split_squat', 'ex_stab_seated_hip_er'],
  },
  mus_popliteus: {
    text: 'A small knee “unlocker”, trained by single-leg knee work rather than isolation.',
    instead: ['ex_stab_split_squat'],
  },
  mus_masseter: {
    text: 'Jaw muscles are usually overactive from clenching, not weak. Release them and practise a relaxed jaw — strength isn’t the goal.',
  },
  mus_temporalis: {
    text: 'Usually overactive from clenching, not weak. Release it and keep the teeth apart at rest — strength isn’t the goal.',
  },
  mus_pterygoids: {
    text: 'Control matters more than strength: smooth, straight jaw opening. Release work plus slow, controlled opening is the training.',
  },
  mus_occipitofrontalis: {
    text: 'A scalp muscle — not trained for strength. Release it when it holds tension.',
  },
  mus_suboccipitals: {
    text: 'Usually overactive with a forward head. Release them and strengthen their partners in front, the deep neck flexors.',
    instead: ['ex_stab_chin_nod'],
  },
  mus_serratus_posterior_superior: {
    text: 'A breathing helper that works with every breath; rib-mobility and breathing drills are all it needs.',
    instead: ['ex_stab_90_90_breathing'],
  },
  mus_serratus_posterior_inferior: {
    text: 'A breathing helper that steadies the lower ribs; breathing drills are all it needs.',
    instead: ['ex_stab_90_90_breathing'],
  },
  mus_supinator: {
    text: 'Strengthened by the slow lever rotations — hold the dumbbell further from its weight (or use a hammer) and do 3 × 8–12 controlled turns each way. Turned-out ring support holds load it hard later.',
    instead: ['ex_mob_forearm_rotation'],
  },
  mus_pronator_teres: {
    text: 'Strengthened by the slow lever rotations — a longer lever makes the palm-down turn a strength set. Keep the elbow still so the muscle, not the shoulder, turns the forearm.',
    instead: ['ex_mob_forearm_rotation'],
  },
  mus_subclavius: {
    text: 'Steadies the collarbone and works in every push and hang; it doesn’t need isolated strengthening.',
    instead: ['ex_stab_pushup_plus', 'ex_stab_scap_pullup'],
  },
};
