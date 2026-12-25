/**
 * Sessions left before the end, one per source (see src/features/session/savedSession.ts). The player saves
 * after every step, so a workout also survives the phone closing the app in the background. Kept apart from
 * the main user store: it's written often, and nothing here can touch routines, levels or finished sessions.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { expiredSaves, usableSaves, validSaves, type SavedSession } from '@/features/session/savedSession';
import { useUserStore } from './useUserStore';

interface SavedSessionsState {
  /** The saves are loaded from the phone's storage (or that failed): before this, an empty list means nothing. */
  ready: boolean;
  saved: Record<string, SavedSession>;
  setReady: () => void;
  /** Saves a session over the earlier save from the same source. */
  keep: (session: SavedSession) => void;
  drop: (sourceId: string) => void;
}

const useSavedSessions = create<SavedSessionsState>()(
  persist(
    (set) => ({
      ready: false,
      saved: {},
      setReady: () => set({ ready: true }),
      keep: (session) =>
        set((s) => ({
          saved: Object.fromEntries([...validSaves(s.saved), session].map((x) => [x.sourceId, x])),
        })),
      drop: (sourceId) =>
        set((s) => (s.saved[sourceId] ? { saved: Object.fromEntries(Object.entries(s.saved).filter(([id]) => id !== sourceId)) } : s)),
    }),
    {
      name: 'calisthenics-anatomy/saved-sessions',
      version: 1,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ saved }) => ({ saved }),
      // Also called when loading failed: a storage problem must never keep a session from starting.
      onRehydrateStorage: (state) => () => state.setReady(),
    },
  ),
);

export const keepSession = (session: SavedSession): void => useSavedSessions.getState().keep(session);
export const dropSession = (sourceId: string): void => useSavedSessions.getState().drop(sourceId);

/** Closes a saved session that won't be continued: what was done goes into the history, at the time it was left. */
export function logSavedSession(s: SavedSession): void {
  if (s.sets.some((x) => !x.skipped))
    useUserStore.getState().logSession(s.sourceId, s.seconds, { title: s.title, painBefore: s.painBefore, sets: s.sets, of: s.of, heart: s.heart }, s.savedAt);
  dropSession(s.sourceId);
}

/** For the root layout: whenever the app is opened, saves too old to continue move into the history. */
export function useExpiredSaves(): void {
  const loaded = useUserStore((s) => s.hasHydrated);
  const ready = useSavesReady() && loaded;
  useEffect(() => {
    if (!ready) return;
    const sweep = () => expiredSaves(useSavedSessions.getState().saved, Date.now()).forEach(logSavedSession);
    sweep();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sweep();
    });
    return () => sub.remove();
  }, [ready]);
}

/** True once the saves are loaded — the player waits for it, or it could miss a save and overwrite it. */
export const useSavesReady = (): boolean => useSavedSessions((s) => s.ready);

/** The save for one source, or null. */
export const savedSessionFor = (sourceId: string): SavedSession | null =>
  usableSaves(useSavedSessions.getState().saved, Date.now()).find((s) => s.sourceId === sourceId) ?? null;

/** Every save worth offering, newest first. */
export function useSavedList(): SavedSession[] {
  const saved = useSavedSessions((s) => s.saved);
  return useMemo(() => usableSaves(saved, Date.now()), [saved]);
}
