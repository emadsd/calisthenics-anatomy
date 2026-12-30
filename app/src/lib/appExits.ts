/**
 * Why the app's earlier runs ended, read from Android (modules/app-exits, Android 11 and later) — pure: which records
 * are new and how each one reads in a crash report. A kill by the system (SIGKILL) sends no crash report of its own,
 * so on the next launch src/lib/useExitReport.ts reports what Android recorded. Checked by `npm run check:exits`.
 */

/** One record, as modules/app-exits hands it over (ApplicationExitInfo). */
export interface AppExit {
  /** When the process ended, ms since 1970. */
  timestamp: number;
  /** ApplicationExitInfo.REASON_* */
  reason: number;
  /** Exit status or signal number (9 = SIGKILL). */
  status: number;
  /** RunningAppProcessInfo.IMPORTANCE_* when it ended. */
  importance: number;
  pssKb: number;
  rssKb: number;
  description: string | null;
  processName: string | null;
}

/** ApplicationExitInfo.REASON_* in words. */
export const EXIT_REASONS: Readonly<Record<number, string>> = {
  0: 'unknown',
  1: 'the app closed itself',
  2: 'killed by a signal',
  3: 'low memory',
  4: 'a crash',
  5: 'a native crash',
  6: 'not responding (ANR)',
  7: 'failed to start',
  8: 'a permission was changed',
  9: 'too much CPU or memory',
  10: 'stopped by the user',
  11: 'stopped by the user (force stop)',
  12: 'a process it depends on died',
  13: 'other (the system)',
  14: 'frozen and stopped',
  15: 'the app was turned off',
  16: 'the app was updated',
};

/** RunningAppProcessInfo.IMPORTANCE_*: how visible the app was when it ended. */
export const IMPORTANCE: Readonly<Record<number, string>> = {
  100: 'on screen',
  125: 'foreground service',
  150: 'on top, screen asleep',
  200: 'visible',
  230: 'perceptible',
  300: 'service',
  325: 'on top, screen asleep',
  350: "heavy, can't save state",
  400: 'in the background',
  1000: 'already gone',
};

/** Ends that need no report: the app closing itself normally, and an update replacing it. */
const ORDINARY = new Set([1, 16]);

/** How far back the first launch with this code looks (Android keeps a short history). */
export const FIRST_LOOK_BACK_DAYS = 30;
/** Reports at most this many ends in one launch, newest first. */
export const MAX_REPORTS = 5;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The records to report: newer than the last one reported (or, the first time, from the last 30 days), not an
 * ordinary end, newest first, at most MAX_REPORTS. `reportedUpTo` null = nothing reported yet.
 */
export function newExits(exits: readonly AppExit[], reportedUpTo: number | null, now: number): AppExit[] {
  const since = reportedUpTo ?? now - FIRST_LOOK_BACK_DAYS * DAY_MS;
  return exits
    .filter((e) => Number.isFinite(e.timestamp) && e.timestamp > since && !ORDINARY.has(e.reason))
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, MAX_REPORTS);
}

/** The newest timestamp among the records (to remember as reported), or the earlier mark if there are none newer. */
export function reportedMark(exits: readonly AppExit[], reportedUpTo: number | null): number | null {
  return exits.reduce<number | null>((m, e) => (Number.isFinite(e.timestamp) && (m === null || e.timestamp > m) ? e.timestamp : m), reportedUpTo);
}

const mb = (kb: number): string | null => (Number.isFinite(kb) && kb > 0 ? `${Math.round(kb / 1024)} MB` : null);

/**
 * One line for the crash report. It starts the same way for the same cause ("App ended: low memory, in the
 * background"), so reports of one cause sit together, and the rest says when and how much memory it held.
 */
export function describeExit(e: AppExit, appVersion: string | null): string {
  const reason = EXIT_REASONS[e.reason] ?? `reason ${e.reason}`;
  const where = IMPORTANCE[e.importance] ?? `importance ${e.importance}`;
  const parts = [
    `App ended: ${reason}, ${where}`,
    e.status ? `status ${e.status}` : null,
    mb(e.pssKb) ? `PSS ${mb(e.pssKb)}` : null,
    mb(e.rssKb) ? `RSS ${mb(e.rssKb)}` : null,
    e.description ? `"${e.description.trim().slice(0, 200)}"` : null,
    e.processName ? `process ${e.processName}` : null,
    Number.isFinite(e.timestamp) ? `at ${new Date(e.timestamp).toISOString()}` : null,
    // The version that reports it — the one that ended may be older (an update in between).
    appVersion ? `reported by ${appVersion}` : null,
  ];
  return parts.filter((p): p is string => !!p).join(' · ');
}
