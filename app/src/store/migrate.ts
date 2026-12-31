/**
 * Persisted user state: migration from any earlier version. Pure (no React Native imports) so
 * scripts/check-session.ts can run it in Node.
 */
import { firstLevel } from './history';
import type { LevelEntry, Routine, SavedCheck, SessionLog, TrackProgress } from './useUserStore';
import type { StructureId } from '@/domain/schema';

export interface PersistedUser {
  favorites: StructureId[];
  recent: StructureId[];
  routines: Routine[];
  activeRoutineId: string | null;
  sessions: SessionLog[];
  checks: Record<string, SavedCheck>;
  checkHistory: Record<string, SavedCheck[]>;
  trackLevels: Record<string, TrackProgress>;
  levelHistory: Record<string, LevelEntry[]>;
  weights: Record<string, number>;
}

const isLevel = (v: unknown): boolean => v === 1 || v === 2 || v === 3;

/**
 * Brings saved state from any earlier version up to STORE_VERSION. Never throws and never drops valid
 * data: anything missing or malformed becomes its empty default.
 *   v1 → v2: sessions keep their fields (painBefore / painAfter / rpe / sets are optional) · checkHistory starts empty.
 *   v2 → v3: trackLevels starts empty (Train tab).
 *   v3 → v4: levelHistory starts from each track's current level, dated when it was last set.
 *   v4 → v5: weights starts empty (dumbbell exercises).
 */
export function migrateUserState(persisted: unknown, _fromVersion: number): PersistedUser {
  const p = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<Record<keyof PersistedUser, unknown>>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const rec = <T,>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {});
  const trackLevels = Object.fromEntries(
    Object.entries(rec<Partial<TrackProgress>>(p.trackLevels)).filter(
      (e): e is [string, TrackProgress] => !!e[1] && isLevel(e[1].level) && typeof e[1].updatedAt === 'number',
    ),
  );
  const levelHistory = Object.fromEntries(
    Object.entries(rec<unknown>(p.levelHistory)).map(([id, list]) => [
      id,
      arr<LevelEntry>(list).filter((e) => !!e && isLevel(e.level) && typeof e.at === 'number'),
    ]),
  );
  for (const [id, progress] of Object.entries(trackLevels)) if (!levelHistory[id]?.length) levelHistory[id] = [firstLevel(progress)];
  return {
    favorites: arr(p.favorites),
    recent: arr(p.recent),
    routines: arr<Routine>(p.routines).filter((r) => !!r && typeof r.id === 'string' && Array.isArray(r.items)),
    activeRoutineId: typeof p.activeRoutineId === 'string' ? p.activeRoutineId : null,
    sessions: arr<SessionLog>(p.sessions).filter((x) => !!x && typeof x.sourceId === 'string' && typeof x.completedAt === 'number'),
    checks: rec<SavedCheck>(p.checks),
    checkHistory: Object.fromEntries(Object.entries(rec<unknown>(p.checkHistory)).map(([k, v]) => [k, arr<SavedCheck>(v)])),
    trackLevels,
    levelHistory,
    weights: Object.fromEntries(Object.entries(rec<unknown>(p.weights)).filter((e): e is [string, number] => typeof e[1] === 'number' && e[1] > 0)),
  };
}
