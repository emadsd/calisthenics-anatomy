/** What the trainee set up for their watch and heart-rate sensor. Kept apart from the training data: it belongs to this phone. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Sensor } from '@/features/watch/sensorLink';

interface WatchSettings {
  /** Loaded from the phone's storage (or that failed). */
  ready: boolean;
  /** Sessions buzz on the watch: sets, rests and the finish go out as notifications. */
  buzz: boolean;
  /** The heart-rate sensor in use. */
  sensor: Sensor | null;
  /** Rests go on until the heart rate is under this many bpm; 0 = off. */
  restUnder: number;
}

export const useWatchSettings = create<WatchSettings>()(
  persist((): WatchSettings => ({ ready: false, buzz: false, sensor: null, restUnder: 0 }), {
    name: 'calisthenics-anatomy/watch',
    version: 1,
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ buzz, sensor, restUnder }) => ({ buzz, sensor, restUnder }),
    // Also called when loading failed: then the defaults hold.
    onRehydrateStorage: () => () => setWatch({ ready: true }),
  }),
);

export function setWatch(patch: Partial<WatchSettings>): void {
  useWatchSettings.setState(patch);
}
