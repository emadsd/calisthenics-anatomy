/**
 * The rules for what the user store remembers over time: finished sessions and Train levels. Pure (no React
 * Native imports) so scripts/check-progress.ts can run it in Node.
 */
import type { LevelEntry, SessionLog, TrackProgress } from './useUserStore';

/**
 * How much history is kept: whichever limit is reached first drops the oldest sessions. All user data is one
 * stored row, and Android can't read a row over 2 MB back — 8,000 sets are about 0.6 MB, a year and a half of
 * five 20-set sessions a week.
 */
export const SESSION_LIMIT = 500;
export const SET_LIMIT = 8000;
/** Level changes kept per track. */
export const LEVEL_LIMIT = 50;
/** Answering the same test again this soon corrects the last answer instead of adding a new result. */
export const CORRECTION_MS = 10 * 60 * 1000;

/** Adds a session at its own time, newest first. `completedAt` is its key, so it's nudged until it's unique. */
export function addSession(sessions: readonly SessionLog[], log: SessionLog): { sessions: SessionLog[]; key: number } {
  const taken = new Set(sessions.map((s) => s.completedAt));
  let key = log.completedAt;
  while (taken.has(key)) key++;
  const all = [...sessions, { ...log, completedAt: key }].sort((a, b) => b.completedAt - a.completedAt);
  return { sessions: trimSessions(all), key };
}

/** Newest first: keeps sessions while both limits hold (always the newest one). */
export function trimSessions(sessions: readonly SessionLog[]): SessionLog[] {
  let sets = 0;
  const end = sessions.findIndex((s, i) => {
    sets += s.sets?.length ?? 0;
    return i > 0 && (i >= SESSION_LIMIT || sets > SET_LIMIT);
  });
  return end < 0 ? [...sessions] : sessions.slice(0, end);
}

/** Adds a level to a track's history (oldest first). */
export function addLevel(history: readonly LevelEntry[], entry: LevelEntry): LevelEntry[] {
  const last = history[history.length - 1];
  const corrects = !!last && last.tested === entry.tested && entry.at - last.at < CORRECTION_MS;
  return [...(corrects ? history.slice(0, -1) : history), entry].slice(-LEVEL_LIMIT);
}

/** What the history can start from when only the current level was stored: that level, when it was last set. */
export const firstLevel = (p: TrackProgress): LevelEntry => ({ at: p.updatedAt, level: p.level, tested: p.testedAt === p.updatedAt });
