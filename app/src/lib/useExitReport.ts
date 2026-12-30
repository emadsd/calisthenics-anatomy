/**
 * For the root layout: once per launch, asks Android why the app's earlier runs ended (modules/app-exits) and sends
 * each new one to the crash reports (src/lib/report.ts) as a handled error, "App ended: low memory, in the
 * background · PSS 640 MB · …". A kill by the system leaves no report of its own; this is how its cause shows.
 * Nothing happens where the module isn't built in (Expo Go, iOS, the web preview) or on Android 10 and earlier.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { requireOptionalNativeModule } from 'expo';
import { useEffect } from 'react';
import { describeExit, newExits, reportedMark, type AppExit } from './appExits';
import { appVersion } from './appInfo';
import { reportError } from './report';

interface AppExitsModule {
  recentExits(max: number): Promise<AppExit[]>;
}

const native: AppExitsModule | null = requireOptionalNativeModule<AppExitsModule>('AppExits');

/** The newest end already reported (ms), so a launch never reports one twice. */
const KEY = 'calisthenics-anatomy/exits-reported-up-to';

let done = false;

async function reportExits(module: AppExitsModule): Promise<void> {
  const exits = await module.recentExits(16);
  const stored = Number(await AsyncStorage.getItem(KEY));
  const upTo = Number.isFinite(stored) && stored > 0 ? stored : null;
  for (const e of [...newExits(exits, upTo, Date.now())].reverse()) {
    const error = new Error(describeExit(e, appVersion));
    error.name = 'AppExit';
    reportError(error);
  }
  const mark = reportedMark(exits, upTo);
  if (mark !== null && mark !== upTo) await AsyncStorage.setItem(KEY, String(mark));
}

export function useExitReport(): void {
  useEffect(() => {
    if (!native || done) return;
    done = true;
    // Reporting must never get in the way of the app.
    reportExits(native).catch(() => undefined);
  }, []);
}
