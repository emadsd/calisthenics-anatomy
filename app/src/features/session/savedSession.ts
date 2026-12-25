/**
 * A session left before the end, and where to pick it up again. Pure (no React Native imports) so
 * scripts/check-session.ts can run it in Node.
 *
 * The place is kept as a set (exercise, side, number), never as a step number: the steps are rebuilt from
 * today's routine, level and check rules, so a routine edited in between or an app update can't bring the
 * trainee back on the wrong exercise.
 */
import type { HeartSummary } from '@/features/watch/heart';
import type { LoggedSet } from '@/store/useUserStore';
import { sessionSeconds, type SessionStep } from './buildSession';

/** Names one set (or spot / level) of a session — unique within it (check:session verifies this). */
export type SetRef = Pick<LoggedSet, 'exerciseId' | 'side' | 'n'>;

export interface SavedSession {
  /** What was running: the session route's ID (rt_…, sk_…, st_…, ck_…, tr_…, tk_…). */
  sourceId: string;
  title: string;
  savedAt: number;
  /** Seconds trained so far, pauses left out. */
  seconds: number;
  painBefore?: number;
  /** Every set done or skipped so far. */
  sets: LoggedSet[];
  /** The heart rate so far: it goes on from here. */
  heart?: HeartSummary;
  /** The set to continue with. */
  next: SetRef;
  /** For the Continue card: `next` is step `at` of `of`, with about `left` seconds to go. */
  at: number;
  of: number;
  left: number;
}

/** Older saves are no longer offered: by then it's a new workout. What was done moves into the history. */
export const SAVED_MAX_AGE_DAYS = 7;

const keyOf = (s: SetRef): string => `${s.exerciseId}|${s.side ?? ''}|${s.n}`;

/** The work step at `index`, or the one the rest there leads to (a session never ends on a rest). */
const workFrom = (steps: readonly SessionStep[], index: number): number => {
  const i = steps.findIndex((s, k) => k >= index && s.kind === 'work');
  return i < 0 ? steps.length - 1 : i;
};

/** Where `index` stands: work step `at` of `of`, and the seconds left from there. */
export function placeIn(steps: SessionStep[], index: number): Pick<SavedSession, 'at' | 'of' | 'left'> {
  const from = workFrom(steps, index);
  const count = (list: SessionStep[]) => list.filter((s) => s.kind === 'work').length;
  return { at: count(steps.slice(0, from + 1)), of: count(steps), left: sessionSeconds(steps, from) };
}

export interface SessionProgress {
  index: number;
  /** Logged sets by step index. */
  logged: ReadonlyMap<number, LoggedSet>;
  seconds: number;
  painBefore?: number;
  heart?: HeartSummary;
}

/** A session as it stands now, ready to store. */
export function toSaved(source: { id: string; title: string }, steps: SessionStep[], progress: SessionProgress, now: number): SavedSession {
  const next = steps[workFrom(steps, progress.index)] as Extract<SessionStep, { kind: 'work' }>;
  return {
    sourceId: source.id,
    title: source.title,
    savedAt: now,
    seconds: Math.max(0, Math.round(progress.seconds)),
    ...(progress.painBefore !== undefined ? { painBefore: progress.painBefore } : {}),
    sets: [...progress.logged.entries()].sort((a, b) => a[0] - b[0]).map(([, set]) => set),
    ...(progress.heart ? { heart: progress.heart } : {}),
    next: { exerciseId: next.exerciseId, n: next.n, ...(next.side ? { side: next.side } : {}) },
    ...placeIn(steps, progress.index),
  };
}

/** Puts a saved session back onto its steps, as they are built today. */
export function fromSaved(saved: SavedSession, steps: SessionStep[]): { index: number; logged: Map<number, LoggedSet> } {
  const done = new Map(saved.sets.map((set) => [keyOf(set), set]));
  const logged = new Map<number, LoggedSet>();
  steps.forEach((s, i) => {
    const set = s.kind === 'work' ? done.get(keyOf(s)) : undefined;
    if (set) logged.set(i, set);
  });
  const next = keyOf(saved.next);
  let index = steps.findIndex((s) => s.kind === 'work' && keyOf(s) === next);
  // That set is gone (the routine changed): the first one not done yet, else the last one.
  if (index < 0) index = steps.findIndex((s, i) => s.kind === 'work' && !logged.has(i));
  if (index < 0) index = steps.length - 1;
  return { index, logged };
}

type Saves = Readonly<Record<string, SavedSession>> | null | undefined;

/** The well-formed saves, newest first. */
export function validSaves(saved: Saves): SavedSession[] {
  return Object.values(saved ?? {})
    .filter((s) => !!s && typeof s.sourceId === 'string' && typeof s.savedAt === 'number' && Array.isArray(s.sets) && typeof s.next?.exerciseId === 'string')
    .sort((a, b) => b.savedAt - a.savedAt);
}
const isExpired = (s: SavedSession, now: number): boolean => now - s.savedAt >= SAVED_MAX_AGE_DAYS * 86_400_000;

/** The saves still worth offering. */
export const usableSaves = (saved: Saves, now: number): SavedSession[] => validSaves(saved).filter((s) => !isExpired(s, now));
/** The ones too old to continue. */
export const expiredSaves = (saved: Saves, now: number): SavedSession[] => validSaves(saved).filter((s) => isExpired(s, now));
