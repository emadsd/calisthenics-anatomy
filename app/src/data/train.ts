/**
 * Train tab: the Hybrid program (training days that take turns) and graded tracks for flexibility, isometric
 * holds and strength. A track's self-test places the trainee at level 1–3; each level lists its exercises in
 * session order. Pure — scripts/check-session.ts runs it in Node.
 */
import type { Dosage, Exercise, TrackId, TrackKind, TrackLevel, TrackLevelNo, TrainingTrack } from '../domain/schema';
import { buildSession, sessionSeconds } from '../features/session/buildSession';
import type { AnatomyRepository } from './repository';

export interface TrackItem {
  exercise: Exercise;
  /** The level's dose (its override, else the exercise's own). */
  dosage: Dosage;
  note?: string;
  /** Neighbours with the same letter are done in turns (see RoutineEntry.block). */
  block?: string;
}

export interface TrackPlan {
  track: TrainingTrack;
  level: TrackLevel;
  items: TrackItem[];
}

/** `days`: its tracks are training days, one per session (see daysFor). The others run together (kindPlanFor). */
export const TRACK_KINDS: readonly { kind: TrackKind; label: string; blurb: string; days?: true }[] = [
  { kind: 'hybrid', label: 'Hybrid', blurb: 'Weights, bodyweight strength and conditioning in one plan: four training days that take turns.', days: true },
  { kind: 'flexibility', label: 'Flexibility', blurb: 'Graded stretches — a quick self-test picks your level.' },
  { kind: 'isometric', label: 'Isometric', blurb: 'Holds that build position strength: planks, hangs, wall sits.' },
  { kind: 'strength', label: 'Strength', blurb: 'Push, pull and legs — from the first rep to full range.' },
];

/** Whether a block of a training day only warms up: W1, W2. */
export const isWarmUp = (block: string | undefined): boolean => !!block?.startsWith('W');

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
    return exercise ? [{ exercise, dosage: entry.dosage ?? exercise.dosage, ...(entry.note ? { note: entry.note } : {}), ...(entry.block ? { block: entry.block } : {}) }] : [];
  });
  return { track, level: lv, items };
}

/** Today's combined session (all tested tracks of a kind) aims to stay within about this long. */
export const KIND_SESSION_MINUTES = 40;

/** Seconds an item adds to a session (its sets, sides and rests, and the move to the next exercise). */
const itemSeconds = (i: TrackItem): number => sessionSeconds(buildSession([{ exercise: i.exercise, dosage: i.dosage }])) + 15;

/**
 * Every track of a kind the trainee has a level for, as one session. The tracks take turns adding their
 * next exercise — the stretches and strength work first, the release drills last — until the session
 * would run past KIND_SESSION_MINUTES; each track always gets at least one. Each exercise once (the
 * first dose wins). `more` counts the exercises of those levels left for their own track sessions.
 */
export function kindPlanFor(
  repo: AnatomyRepository,
  kind: TrackKind,
  levels: Readonly<Record<string, { level: TrackLevelNo }>>,
): { plans: TrackPlan[]; items: TrackItem[]; more: number } {
  const plans = repo.tracks(kind).flatMap((t) => {
    const progress = levels[t.id];
    const plan = progress ? trackPlanFor(repo, t.id, progress.level) : null;
    return plan ? [plan] : [];
  });
  const queues = plans.map((p) => [...p.items.filter((i) => i.exercise.category !== 'release'), ...p.items.filter((i) => i.exercise.category === 'release')]);
  const seen = new Set<string>();
  const items: TrackItem[] = [];
  const budget = KIND_SESSION_MINUTES * 60;
  let seconds = 0;
  const rounds = Math.max(0, ...queues.map((q) => q.length));
  for (let round = 0; round < rounds; round++) {
    queues.forEach((q, t) => {
      const item = q[round];
      if (!item || seen.has(item.exercise.id)) return;
      const cost = itemSeconds(item);
      const first = !items.some((i) => plans[t]?.items.includes(i));
      if (!first && seconds + cost > budget) return;
      seen.add(item.exercise.id);
      items.push(item);
      seconds += cost;
    });
  }
  const all = new Set(plans.flatMap((p) => p.items.map((i) => i.exercise.id)));
  return { plans, items, more: all.size - items.length };
}

/** The part of a finished session this needs. */
interface Finished {
  sourceId: string;
  completedAt: number;
  sets?: readonly { skipped?: boolean }[];
  of?: number;
}

/** A session that did a day's work: at least half of its sets, however it ended. */
const didTheWork = ({ sets, of }: Finished): boolean => !of || (sets ?? []).filter((s) => !s.skipped).length * 2 >= of;

export interface TrainingDay {
  track: TrainingTrack;
  /** Its exercises at the trainee's level; null before the level test. */
  plan: TrackPlan | null;
  /** When it was last trained (ms epoch). */
  lastDone?: number;
}

/**
 * The days of a kind whose tracks take turns, and which one is next: the one trained longest ago — one never
 * trained first, in the order of the program. `recent` counts the days trained in the last seven days.
 */
export function daysFor(
  repo: AnatomyRepository,
  kind: TrackKind,
  levels: Readonly<Record<string, { level: TrackLevelNo }>>,
  sessions: readonly Finished[],
  now: number,
): { days: TrainingDay[]; next: TrainingDay | null; recent: number; last?: number } {
  const tracks = repo.tracks(kind);
  const ids = new Set<string>(tracks.map((t) => t.id));
  const done = sessions.filter((s) => ids.has(s.sourceId) && s.completedAt <= now && didTheWork(s));
  const days = tracks.map((track): TrainingDay => {
    const level = levels[track.id]?.level;
    const times = done.filter((s) => s.sourceId === track.id).map((s) => s.completedAt);
    return { track, plan: level ? trackPlanFor(repo, track.id, level) : null, ...(times.length ? { lastDone: Math.max(...times) } : {}) };
  });
  const next = days.reduce<TrainingDay | null>((best, d) => (!best || (d.lastDone ?? 0) < (best.lastDone ?? 0) ? d : best), null);
  const last = Math.max(0, ...done.map((s) => s.completedAt));
  return { days, next, recent: done.filter((s) => now - s.completedAt < 7 * DAY_MS).length, ...(last ? { last } : {}) };
}

/** When the self-test is due again (ms epoch), or undefined if it was never taken. */
export const retestDueAt = (track: TrainingTrack, testedAt: number | undefined): number | undefined =>
  testedAt === undefined ? undefined : testedAt + track.retestWeeks * 7 * DAY_MS;
