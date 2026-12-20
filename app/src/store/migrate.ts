/**
 * Persisted user state: migration from any earlier version. Pure (no React Native imports) so
 * scripts/check-session.ts can run it in Node.
 */
import type { Routine, SavedCheck, SessionLog } from './useUserStore';
import type { StructureId } from '@/domain/schema';

export interface PersistedUser {
  favorites: StructureId[];
  recent: StructureId[];
  routines: Routine[];
  activeRoutineId: string | null;
  sessions: SessionLog[];
  checks: Record<string, SavedCheck>;
  checkHistory: Record<string, SavedCheck[]>;
}

/**
 * Brings saved state from any earlier version up to STORE_VERSION. Never throws and never drops valid
 * data: anything missing or malformed becomes its empty default.
 *   v1 → v2: sessions keep their fields (painBefore / painAfter / rpe / sets are optional) · checkHistory starts empty.
 */
export function migrateUserState(persisted: unknown, _fromVersion: number): PersistedUser {
  const p = (persisted && typeof persisted === 'object' ? persisted : {}) as Partial<Record<keyof PersistedUser, unknown>>;
  const arr = <T,>(v: unknown): T[] => (Array.isArray(v) ? (v as T[]) : []);
  const rec = <T,>(v: unknown): Record<string, T> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, T>) : {});
  return {
    favorites: arr(p.favorites),
    recent: arr(p.recent),
    routines: arr<Routine>(p.routines).filter((r) => !!r && typeof r.id === 'string' && Array.isArray(r.items)),
    activeRoutineId: typeof p.activeRoutineId === 'string' ? p.activeRoutineId : null,
    sessions: arr<SessionLog>(p.sessions).filter((x) => !!x && typeof x.sourceId === 'string' && typeof x.completedAt === 'number'),
    checks: rec<SavedCheck>(p.checks),
    checkHistory: Object.fromEntries(Object.entries(rec<unknown>(p.checkHistory)).map(([k, v]) => [k, arr<SavedCheck>(v)])),
  };
}
