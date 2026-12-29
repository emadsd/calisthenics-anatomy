/**
 * An exercise as part of a plan: the track level, skill prehab or routine it was opened from, with the dose and
 * the note it has there. The context travels in the route — "tr_flex_pike~2" (level 2 of a track), "sk_…",
 * "rt_…" — and in the ID of a session of that one exercise ("ex_flex_seated_pike~tr_flex_pike~2").
 */
import { anatomy, train } from '../../data'; // relative: the check scripts run this in Node, without the @ alias
import type { Dosage, ExerciseId, SkillId, TrackLevelNo } from '../../domain/schema';
import type { Routine } from '@/store/useUserStore';

export interface PlanEntry {
  /** "Pike & Hamstrings · Level 2" */
  label: string;
  dosage: Dosage;
  note?: string;
  skillId?: SkillId;
}

export const levelContext = (trackId: string, level: TrackLevelNo): string => `${trackId}~${level}`;

export function entryIn(context: string | undefined, exerciseId: ExerciseId, routines: readonly Routine[]): PlanEntry | null {
  const exercise = anatomy.exercise(exerciseId);
  if (!context || !exercise) return null;
  if (context.startsWith('tr_')) {
    const [trackId = '', level] = context.split('~');
    const plan = train.plan(trackId, (Number(level) || 1) as TrackLevelNo);
    const item = plan?.items.find((i) => i.exercise.id === exerciseId);
    return plan && item ? { label: `${plan.track.name} · Level ${plan.level.level}`, dosage: item.dosage, note: item.note } : null;
  }
  if (context.startsWith('sk_')) {
    const skill = anatomy.skill(context as SkillId);
    const entry = skill && [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability].find((e) => e.exerciseId === exerciseId);
    return skill && entry ? { label: `${skill.name} prehab`, dosage: entry.dosage ?? exercise.dosage, note: entry.note, skillId: skill.id } : null;
  }
  const routine = routines.find((r) => r.id === context);
  const item = routine?.items.find((i) => i.exerciseId === exerciseId);
  return routine && item ? { label: routine.name, dosage: item.dosage ?? exercise.dosage } : null;
}

/** The session of one exercise, and back. */
export const oneExerciseSession = (id: ExerciseId, context?: string): string => (context ? `${id}~${context}` : id);
export function readOneExercise(sessionId: string): { id: ExerciseId; context?: string } {
  const cut = sessionId.indexOf('~');
  return cut < 0 ? { id: sessionId as ExerciseId } : { id: sessionId.slice(0, cut) as ExerciseId, context: sessionId.slice(cut + 1) };
}
