/** What the exercises with bands, a barbell and dumbbells share: their safety rules, and how a band is added to one. */
import type { EquipmentUse, StabilityExercise } from '../../../domain/schema';

export const STRAIN_RULE = 'Muscle burn is fine; joint pain is not — make it easier or shorten the range.';
export const STRETCH_RULE = 'A strong, even stretch is fine (about 6/10). Sharp, burning or tingling pain is not — ease off.';
export const WEIGHT_RULE = 'Pick a weight that leaves two good reps at the end of every set. When all sets reach the top number, go one step heavier.';
export const BACK_RULE = 'Lower-back pain (rather than muscle effort): shorten the range, brace the abs, take a lighter weight.';
export const SHOULDER_RULE = 'Sharp pain at the front or top of the shoulder: shorten the range, or stop and pick another exercise.';
export const KNEE_RULE = 'Pain at the front of the knee: shorten the depth and keep the knee over the middle toes.';
export const LANDING_RULE = 'Land quietly, knees over the toes. Knee, shin or Achilles pain: do the same move without the jump.';
export const BREATH_RULE = 'Dizzy, chest pain or a breath that won’t settle in the rest: stop. New to hard intervals, or a heart condition? Ask a clinician first.';
export const POWER_RULE = 'Only while fresh: when a rep gets slower than the first ones, the set is over.';
export const RACK_RULE = 'Lift inside a rack with the safety bars just below your lowest point, or with a partner.';
/** Every band. */
export const BAND_RULE = 'Look the band over for cracks, hook it on something that can’t move, and never let go of it while it is tight.';
/** How strong a band. */
export const TENSION_RULE = 'Pick a band that leaves two good reps at the end of every set. Too easy? Hold it shorter or take a thicker one.';
/** A band that carries part of the body. */
export const HELP_RULE = 'Pick the lightest band that still lets you finish clean reps, and a thinner one as you get stronger.';
/** Bands hooked on a barbell. */
export const BAND_ON_BAR_RULE = 'Collars on, both sides equally tight, no cracks in the band. Put the bar down before you step off it.';

export const LIGHT_BAND: EquipmentUse = { equipmentId: 'eq_band' };
export const LONG_BAND: EquipmentUse = { equipmentId: 'eq_loop_band' };
export const SHORT_LOOP: EquipmentUse = { equipmentId: 'eq_mini_band' };

type Own = Pick<StabilityExercise, 'id' | 'name' | 'summary' | 'setup' | 'steps' | 'cautions'> & Partial<StabilityExercise>;
/** The same exercise with a band on it (a long loop, if nothing else is said): what the band changes is said anew. */
export const banded = (base: StabilityExercise, own: Own, band: EquipmentUse = LONG_BAND): StabilityExercise => ({ ...base, drill: 'gear', equipment: [...base.equipment, band], ...own });
