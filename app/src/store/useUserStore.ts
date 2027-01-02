/**
 * User state (favourites, history, routines) — Zustand + AsyncStorage persistence.
 * Content is bundled and read-only (see src/data); only small user-owned data lives here, keyed
 * by content IDs so content updates never invalidate it.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addLevel, addSession } from './history';
import { migrateUserState } from './migrate';
import type { Dosage, ExerciseId, SkillId, StructureId, TrackLevelNo } from '@/domain/schema';
import type { HeartSummary } from '@/features/watch/heart';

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

/** One work step as it was done. Every field but the IDs is optional: older logs have no sets at all. */
export interface LoggedSet {
  exerciseId: ExerciseId;
  side?: 'right' | 'left';
  /** Set / spot / level number within the exercise (1-based). */
  n: number;
  /** Reps done (rep steps), defaulting to the target's lower bound. */
  reps?: number;
  /** Seconds actually held (timer and hold-cycle steps). */
  holdSec?: number;
  /** Reps in reserve, 0–5 (stability sets, optional). */
  rir?: number;
  /** Kilos of each dumbbell, or of the bar with its plates (exercises done with them, optional). */
  kg?: number;
  /** `holdSec` was spent moving, against the clock (a circuit): no hold, so it has no place in the graph of holds. */
  moving?: boolean;
  /** Skipped with "Skip" before it was done. */
  skipped?: boolean;
}

/** A finished guided session — `sourceId` is a routine (rt_…), skill (sk_…), Strengthen (st_…), check-plan (ck_…),
 *  Train track (tr_…), Train-tab kind (tk_…) or single exercise (ex_…, see src/features/exercise/context) ID. */
export interface SessionLog {
  sourceId: string;
  /** Its name at the time ("Pike & Hamstrings · Level 2"): routines get renamed and deleted, levels change. */
  title?: string;
  completedAt: number;
  seconds: number;
  /** 0–10, asked at the start and the end (both optional). */
  painBefore?: number;
  painAfter?: number;
  /** Session effort, 1–10 (optional). */
  rpe?: number;
  sets?: LoggedSet[];
  /** How many sets the session had — more than `sets` when it was ended early. */
  of?: number;
  /** Heart rate, when a sensor was connected for at least half a minute. */
  heart?: HeartSummary;
}

/** Where a trainee stands on a Train track (keyed by track ID). */
export interface TrackProgress {
  level: TrackLevelNo;
  /** When the level was last set, by the self-test or by hand. */
  updatedAt: number;
  /** When the self-test last placed the trainee (absent if the level was only chosen by hand). */
  testedAt?: number;
}

/** A level on a Train track, as it was set — the points of its graph. */
export interface LevelEntry {
  at: number;
  level: TrackLevelNo;
  /** Placed by the self-test; false when picked by hand (by starting that level). */
  tested: boolean;
}

/** What `annotateSession` may fill in after a session is logged. */
export type SessionNotes = Pick<SessionLog, 'painBefore' | 'painAfter' | 'rpe'>;

interface UserState {
  hasHydrated: boolean;
  favorites: StructureId[];
  recent: StructureId[];
  routines: Routine[];
  /** The user's own list: where "Add to routine" puts things when it isn't told where. */
  activeRoutineId: string | null;
  /** Finished sessions, newest first (how many: src/store/history.ts). */
  sessions: SessionLog[];
  /** Latest finished check per subject (a structure or pain-zone ID). */
  checks: Record<string, SavedCheck>;
  /** Earlier checks per subject, newest first (the latest stays in `checks`). */
  checkHistory: Record<string, SavedCheck[]>;
  /** Train tab: the trainee's level on each track they've tested or picked. */
  trackLevels: Record<string, TrackProgress>;
  /** Every level set on those tracks over time, oldest first. */
  levelHistory: Record<string, LevelEntry[]>;
  /** The dumbbell or loaded bar last used for each exercise, in kilos: a session starts from it. */
  weights: Record<string, number>;

  setHasHydrated: () => void;
  toggleFavorite: (id: StructureId) => void;
  markViewed: (id: StructureId) => void;
  /** A routine with these exercises in it (the Exercises tab makes them): its ID. When there is one of that name with just
   *  them it is that one; another of the same name gets a number. */
  makeRoutine: (name: string, exerciseIds: readonly ExerciseId[]) => string;
  /** Adds to a routine — the user's own one unless another is named —, creating "My Prehab" on first use. No-op if
   *  already present. */
  addToRoutine: (exerciseId: ExerciseId, opts?: Pick<RoutineItem, 'dosage' | 'source'>, routineId?: string) => void;
  removeFromRoutine: (routineId: string, exerciseId: ExerciseId) => void;
  deleteRoutine: (routineId: string) => void;
  /** Logs a finished session, now or at an earlier time `at`; returns its `completedAt` (its key below). */
  logSession: (sourceId: string, seconds: number, details?: Pick<SessionLog, 'title' | 'painBefore' | 'sets' | 'of' | 'heart'>, at?: number) => number;
  /** Adds notes (pain after, RPE…) to a logged session, found by its `completedAt`. */
  annotateSession: (completedAt: number, notes: SessionNotes) => void;
  /** Removes one session from the history. */
  deleteSession: (completedAt: number) => void;
  saveCheck: (subjectId: string, answers: Record<string, string>) => void;
  deleteCheck: (subjectId: string) => void;
  /** Sets a track level — `fromTest` when the self-test placed it (starts the retest clock). */
  setTrackLevel: (trackId: string, level: TrackLevelNo, fromTest: boolean) => void;
  /** Remembers the weight for an exercise; undefined forgets it. */
  setWeight: (exerciseId: ExerciseId, kg: number | undefined) => void;
}

const RECENT_LIMIT = 12;
const CHECK_HISTORY_LIMIT = 10;
/** Persisted-state version: 1 = original · 2 = session details + check history · 3 = Train track levels · 4 = level history ·
 *  5 = dumbbell weights. */
export const STORE_VERSION = 5;
/** The name of the user's own routine, made by the first "Add to routine". */
export const OWN_ROUTINE = 'My Prehab';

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
      checkHistory: {},
      trackLevels: {},
      levelHistory: {},
      weights: {},

      setHasHydrated: () => set({ hasHydrated: true }),

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [id, ...s.favorites],
        })),

      markViewed: (id) =>
        set((s) => (s.recent[0] === id ? s : { recent: [id, ...s.recent.filter((r) => r !== id)].slice(0, RECENT_LIMIT) })),

      makeRoutine: (name, exerciseIds) => {
        const { routines } = get();
        const ofThisName = (r: Routine) => r.name === name || (r.name.startsWith(`${name} `) && /^\d+$/.test(r.name.slice(name.length + 1)));
        const same = routines.find((r) => ofThisName(r) && r.items.length === exerciseIds.length && r.items.every((i) => exerciseIds.includes(i.exerciseId)));
        if (same) return same.id;
        const now = Date.now();
        let called = name;
        for (let n = 2; routines.some((r) => r.name === called); n++) called = `${name} ${n}`;
        const routine: Routine = { id: newId(), name: called, items: exerciseIds.map((exerciseId) => ({ exerciseId, addedAt: now })), createdAt: now, updatedAt: now };
        set({ routines: [...routines, routine] });
        return routine.id;
      },

      addToRoutine: (exerciseId, opts, routineId) => {
        const { routines, activeRoutineId } = get();
        let targetId = routineId ?? (routines.find((r) => r.id === activeRoutineId) ?? routines.find((r) => r.name === OWN_ROUTINE))?.id;
        if (!targetId) {
          const now = Date.now();
          targetId = newId();
          const own: Routine = { id: targetId, name: OWN_ROUTINE, items: [], createdAt: now, updatedAt: now };
          set({ routines: [...routines, own], activeRoutineId: targetId });
        }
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
        set((s) => ({
          routines: s.routines.filter((r) => r.id !== routineId),
          activeRoutineId: s.activeRoutineId === routineId ? null : s.activeRoutineId,
        })),

      logSession: (sourceId, seconds, details, at = Date.now()) => {
        const { sessions, key } = addSession(get().sessions, {
          sourceId,
          ...(details?.title ? { title: details.title } : {}),
          completedAt: at,
          seconds: Math.round(seconds),
          ...(details?.painBefore !== undefined ? { painBefore: clampScore(details.painBefore, 0, 10) } : {}),
          ...(details?.sets?.length ? { sets: details.sets } : {}),
          ...(details?.of ? { of: details.of } : {}),
          ...(details?.heart ? { heart: details.heart } : {}),
        });
        set({ sessions });
        return key;
      },

      annotateSession: (completedAt, notes) =>
        set((s) => ({
          sessions: s.sessions.map((x) =>
            x.completedAt !== completedAt
              ? x
              : {
                  ...x,
                  ...(notes.painBefore !== undefined ? { painBefore: clampScore(notes.painBefore, 0, 10) } : {}),
                  ...(notes.painAfter !== undefined ? { painAfter: clampScore(notes.painAfter, 0, 10) } : {}),
                  ...(notes.rpe !== undefined ? { rpe: clampScore(notes.rpe, 1, 10) } : {}),
                },
          ),
        })),

      deleteSession: (completedAt) => set((s) => ({ sessions: s.sessions.filter((x) => x.completedAt !== completedAt) })),

      saveCheck: (subjectId, answers) =>
        set((s) => {
          const previous = s.checks[subjectId];
          return {
            checks: { ...s.checks, [subjectId]: { answers: { ...answers }, completedAt: Date.now() } },
            checkHistory: previous
              ? { ...s.checkHistory, [subjectId]: [previous, ...(s.checkHistory[subjectId] ?? [])].slice(0, CHECK_HISTORY_LIMIT) }
              : s.checkHistory,
          };
        }),

      deleteCheck: (subjectId) =>
        set((s) => {
          const checks = { ...s.checks };
          delete checks[subjectId];
          return { checks };
        }),

      setTrackLevel: (trackId, level, fromTest) =>
        set((s) => {
          const now = Date.now();
          const testedAt = fromTest ? now : s.trackLevels[trackId]?.testedAt;
          return {
            trackLevels: { ...s.trackLevels, [trackId]: { level, updatedAt: now, ...(testedAt !== undefined ? { testedAt } : {}) } },
            levelHistory: { ...s.levelHistory, [trackId]: addLevel(s.levelHistory[trackId] ?? [], { at: now, level, tested: fromTest }) },
          };
        }),

      setWeight: (exerciseId, kg) =>
        set((s) => {
          const weights = { ...s.weights };
          if (kg === undefined) delete weights[exerciseId];
          else weights[exerciseId] = kg;
          return { weights };
        }),
    }),
    {
      name: 'calisthenics-anatomy/user',
      version: STORE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => migrateUserState(persisted, version),
      partialize: ({ favorites, recent, routines, activeRoutineId, sessions, checks, checkHistory, trackLevels, levelHistory, weights }) => ({
        favorites,
        recent,
        routines,
        activeRoutineId,
        sessions,
        checks,
        checkHistory,
        trackLevels,
        levelHistory,
        weights,
      }),
      // The callback receives the rehydrated state (actions included) — no self-reference to the store.
      onRehydrateStorage: () => (state) => state?.setHasHydrated(),
    },
  ),
);

function clampScore(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, Math.round(v)));
}

// ─── Stable selectors (primitives only → no re-render loops with Zustand v5) ────────────

export const useIsFavorite = (id: StructureId): boolean => useUserStore((s) => s.favorites.includes(id));

/** When a routine or skill session was last finished (ms epoch), or undefined. */
export const useLastSession = (sourceId: string): number | undefined =>
  useUserStore((s) => s.sessions.find((x) => x.sourceId === sourceId)?.completedAt);

/** The latest saved check for a subject (structure or pain zone), or undefined. */
export const useSavedCheck = (subjectId: string): SavedCheck | undefined => useUserStore((s) => s.checks[subjectId]);

/** Earlier checks for a subject, newest first (empty array when none — a stable reference). */
const NO_HISTORY: SavedCheck[] = [];
export const useCheckHistory = (subjectId: string): SavedCheck[] => useUserStore((s) => s.checkHistory[subjectId] ?? NO_HISTORY);

/** The trainee's progress on a Train track, or undefined when untested. */
export const useTrackProgress = (trackId: string): TrackProgress | undefined => useUserStore((s) => s.trackLevels[trackId]);
