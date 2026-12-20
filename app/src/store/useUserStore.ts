/**
 * User state (favourites, history, routines) — Zustand + AsyncStorage persistence.
 * Content is bundled and read-only (see src/data); only small user-owned data lives here, keyed
 * by content IDs so content updates never invalidate it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Dosage, ExerciseId, SkillId, StructureId } from '@/domain/schema';

export interface RoutineItem {
  exerciseId: ExerciseId;
  addedAt: number;
  /** Context-specific dosage (e.g. the shorter pre-workout dose from a skill routine). */
  dosage?: Dosage;
  source?: { structureId?: StructureId; skillId?: SkillId };
}

export interface Routine {
  id: string;
  name: string;
  items: RoutineItem[];
  createdAt: number;
  updatedAt: number;
}

/** A finished guided check ("Find your cause"): the answers, re-scored on read so content updates apply. */
export interface SavedCheck {
  answers: Record<string, string>;
  completedAt: number;
}

/** A finished guided session — `sourceId` is a routine (rt_…), skill (sk_…), Strengthen (st_…) or check-plan (ck_…) ID. */
export interface SessionLog {
  sourceId: string;
  completedAt: number;
  seconds: number;
}

interface UserState {
  hasHydrated: boolean;
  favorites: StructureId[];
  recent: StructureId[];
  routines: Routine[];
  activeRoutineId: string | null;
  sessions: SessionLog[];
  /** Latest finished check per subject (a structure or pain-zone ID). */
  checks: Record<string, SavedCheck>;

  setHasHydrated: () => void;
  toggleFavorite: (id: StructureId) => void;
  markViewed: (id: StructureId) => void;
  createRoutine: (name: string) => string;
  /** Adds to the active routine, creating "My Prehab" on first use. No-op if already present. */
  addToRoutine: (exerciseId: ExerciseId, opts?: Pick<RoutineItem, 'dosage' | 'source'>) => void;
  removeFromRoutine: (routineId: string, exerciseId: ExerciseId) => void;
  deleteRoutine: (routineId: string) => void;
  logSession: (sourceId: string, seconds: number) => void;
  saveCheck: (subjectId: string, answers: Record<string, string>) => void;
  deleteCheck: (subjectId: string) => void;
}

const RECENT_LIMIT = 12;
const SESSION_LIMIT = 60;
const DEFAULT_ROUTINE_NAME = 'My Prehab';

const newId = (): string => `rt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      hasHydrated: false,
      favorites: [],
      recent: [],
      routines: [],
      activeRoutineId: null,
      sessions: [],
      checks: {},

      setHasHydrated: () => set({ hasHydrated: true }),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites],
        })),

      markViewed: (id) =>
        set((s) => (s.recent[0] === id ? s : { recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, RECENT_LIMIT) })),

      createRoutine: (name) => {
        const now = Date.now();
        const routine: Routine = { id: newId(), name, items: [], createdAt: now, updatedAt: now };
        set((s) => ({ routines: [...s.routines, routine], activeRoutineId: routine.id }));
        return routine.id;
      },

      addToRoutine: (exerciseId, opts) => {
        const { routines, activeRoutineId, createRoutine } = get();
        const targetId =
          routines.find((r) => r.id === activeRoutineId)?.id ?? routines[0]?.id ?? createRoutine(DEFAULT_ROUTINE_NAME);
        set((s) => ({
          routines: s.routines.map((r) =>
            r.id !== targetId || r.items.some((i) => i.exerciseId === exerciseId)
              ? r
              : {
                  ...r,
                  updatedAt: Date.now(),
                  items: [...r.items, { exerciseId, addedAt: Date.now(), dosage: opts?.dosage, source: opts?.source }],
                },
          ),
        }));
      },

      removeFromRoutine: (routineId, exerciseId) =>
        set((s) => ({
          routines: s.routines.map((r) =>
            r.id === routineId
              ? { ...r, updatedAt: Date.now(), items: r.items.filter((i) => i.exerciseId !== exerciseId) }
              : r,
          ),
        })),

      deleteRoutine: (routineId) =>
        set((s) => {
          const routines = s.routines.filter((r) => r.id !== routineId);
          return {
            routines,
            activeRoutineId: s.activeRoutineId === routineId ? (routines[0]?.id ?? null) : s.activeRoutineId,
          };
        }),

      logSession: (sourceId, seconds) =>
        set((s) => ({ sessions: [{ sourceId, completedAt: Date.now(), seconds: Math.round(seconds) }, ...s.sessions].slice(0, SESSION_LIMIT) })),

      saveCheck: (subjectId, answers) => set((s) => ({ checks: { ...s.checks, [subjectId]: { answers: { ...answers }, completedAt: Date.now() } } })),

      deleteCheck: (subjectId) =>
        set((s) => {
          const checks = { ...s.checks };
          delete checks[subjectId];
          return { checks };
        }),
    }),
    {
      name: 'calisthenics-anatomy/user',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      // Still version 1: `checks` is new and optional, so older saved state loads as-is (checks = {}).
      partialize: ({ favorites, recent, routines, activeRoutineId, sessions, checks }) => ({ favorites, recent, routines, activeRoutineId, sessions, checks }),
      // The callback receives the rehydrated state (actions included) — no self-reference to the store.
      onRehydrateStorage: () => (state) => state?.setHasHydrated(),
    },
  ),
);

// ─── Stable selectors (primitives only → no re-render loops with Zustand v5) ────────────

export const useIsFavorite = (id: StructureId): boolean => useUserStore((s) => s.favorites.includes(id));

export const useIsInRoutine = (exerciseId: ExerciseId): boolean =>
  useUserStore((s) => s.routines.some((r) => r.items.some((i) => i.exerciseId === exerciseId)));

/** When a routine or skill session was last finished (ms epoch), or undefined. */
export const useLastSession = (sourceId: string): number | undefined =>
  useUserStore((s) => s.sessions.find((x) => x.sourceId === sourceId)?.completedAt);

/** The latest saved check for a subject (structure or pain zone), or undefined. */
export const useSavedCheck = (subjectId: string): SavedCheck | undefined => useUserStore((s) => s.checks[subjectId]);
