/**
 * Train tab: graded tracks for flexibility, isometric holds and strength. A track's self-test places the
 * trainee at level 1–3; each level lists its exercises in session order. Pure — scripts/check-session.ts
 * runs it in Node.
 */
import type { Dosage, Exercise, TrackId, TrackKind, TrackLevel, TrackLevelNo, TrainingTrack } from '../domain/schema';
import type { AnatomyRepository } from './repository';

export interface TrackItem {
  exercise: Exercise;
  /** The level's dose (its override, else the exercise's own). */
  dosage: Dosage;
  note?: string;
}

export interface TrackPlan {
  track: TrainingTrack;
  level: TrackLevel;
  items: TrackItem[];
}

export const TRACK_KINDS: readonly { kind: TrackKind; label: string; blurb: string }[] = [
  { kind: 'flexibility', label: 'Flexibility', blurb: 'Graded stretches — a quick self-test picks your level.' },
  { kind: 'isometric', label: 'Isometric', blurb: 'Holds that build position strength: planks, hangs, wall sits.' },
  { kind: 'strength', label: 'Strength', blurb: 'Push, pull and legs — from the first rep to full range.' },
];

export const isTrackKind = (v: string): v is TrackKind => TRACK_KINDS.some((k) => k.kind === v);

const DAY_MS = 24 * 60 * 60 * 1000;

/** The exercises of one level of a track (level clamped to the ones the track has). */
export function trackPlanFor(repo: AnatomyRepository, trackId: string, level: TrackLevelNo): TrackPlan | null {
  const track = repo.track(trackId as TrackId);
  if (!track) return null;
  const lv = track.levels.find((l) => l.level === level) ?? track.levels[0];
  if (!lv) return null;
  const items = lv.exercises.flatMap((entry): TrackItem[] => {
    const exercise = repo.exercise(entry.exerciseId);
    return exercise ? [{ exercise, dosage: entry.dosage ?? exercise.dosage, ...(entry.note ? { note: entry.note } : {}) }] : [];
  });
  return { track, level: lv, items };
}

/** Every track of a kind the trainee has a level for, as one session: each exercise once (first dose wins). */
export function kindPlanFor(
  repo: AnatomyRepository,
  kind: TrackKind,
  levels: Readonly<Record<string, { level: TrackLevelNo }>>,
): { plans: TrackPlan[]; items: TrackItem[] } {
  const plans = repo.tracks(kind).flatMap((t) => {
    const progress = levels[t.id];
    const plan = progress ? trackPlanFor(repo, t.id, progress.level) : null;
    return plan ? [plan] : [];
  });
  const seen = new Set<string>();
  const items = plans.flatMap((p) => p.items).filter((i) => (seen.has(i.exercise.id) ? false : (seen.add(i.exercise.id), true)));
  return { plans, items };
}

/** When the self-test is due again (ms epoch), or undefined if it was never taken. */
export const retestDueAt = (track: TrainingTrack, testedAt: number | undefined): number | undefined =>
  testedAt === undefined ? undefined : testedAt + track.retestWeeks * 7 * DAY_MS;
