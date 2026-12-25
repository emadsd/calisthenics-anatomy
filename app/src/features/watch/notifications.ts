/**
 * Cues (./cues) as notifications on the phone, which the watch's own app — Garmin Connect for a Garmin — passes on to
 * the wrist, buttons included. One at a time: a new cue takes the place of the last.
 *
 * expo-notifications is loaded on first use, so phones without a watch never run it. Everything here is
 * fire-and-forget: a notification that can't be sent must never stop a session.
 */
import { reportError } from '@/lib/report';
import type { Cue, CueButton } from './cues';

type Lib = typeof import('expo-notifications');

/**
 * Android keeps a channel's settings from the first time it's made: other settings need another ID. "Default"
 * importance on purpose — silent notifications aren't passed on to a watch, and "high" would drop a banner over the
 * session on the phone.
 */
const CHANNEL = 'session_cues';
const BUTTONS: Record<CueButton, string> = { done: 'Done', start: 'Start now' };

let lib: Lib | null | undefined;
function load(): Lib | null {
  if (lib !== undefined) return lib;
  try {
    lib = require('expo-notifications') as Lib;
    lib.setNotificationHandler({
      // Asked for every notification just before it appears: one that was replaced or cleared meanwhile never does.
      handleNotification: async (n) => {
        const now = n.request.identifier === current;
        // "Sound" stands for being noticed at all. What is heard and felt is up to the channel: a short buzz.
        return { shouldShowBanner: false, shouldShowList: now, shouldPlaySound: now, shouldSetBadge: false };
      },
    });
    lib.addNotificationResponseReceivedListener((r) => {
      const button = r.actionIdentifier;
      const { run, step } = r.notification.request.content.data ?? {};
      if (button === 'done' || button === 'start') presses.forEach((l) => l({ button, run: Number(run), step: Number(step) }));
    });
  } catch {
    lib = null;
  }
  return lib;
}

/** The channel and the two kinds of buttons, once per app start. */
let ready: Promise<void> | undefined;
function setUp(n: Lib): Promise<void> {
  ready ??= (async () => {
    await n.setNotificationChannelAsync(CHANNEL, {
      name: 'Session cues',
      description: 'Sets, rests and the finish of a guided session, for your watch.',
      importance: n.AndroidImportance.DEFAULT,
      lockscreenVisibility: n.AndroidNotificationVisibility.PUBLIC,
      sound: null,
      enableVibrate: true,
      vibrationPattern: [0, 60],
      showBadge: false,
    });
    for (const button of ['done', 'start'] as const)
      await n.setNotificationCategoryAsync(button, [{ identifier: button, buttonTitle: BUTTONS[button], options: { opensAppToForeground: false } }]);
  })().catch((e) => {
    ready = undefined; // the next cue tries again
    throw e;
  });
  return ready;
}

// ─── Permission ─────────────────────────────────────────────────────────────────────────

export type BuzzPermission = 'granted' | 'denied' | 'blocked' | 'unavailable';

/** Whether notifications may be shown; `ask` puts Android's question on screen if it hasn't been answered yet. */
export async function buzzPermission(ask: boolean): Promise<BuzzPermission> {
  const n = load();
  if (!n) return 'unavailable';
  try {
    // Android 13 and later only ask once there is a channel.
    await setUp(n);
    let p = await n.getPermissionsAsync();
    if (!p.granted && ask && p.canAskAgain) p = await n.requestPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'denied' : 'blocked';
  } catch (e) {
    reportError(e);
    return 'unavailable';
  }
}

// ─── Sending ────────────────────────────────────────────────────────────────────────────

/** The one cue that may be on screen, whose it is, and the last few that were sent, it included. */
let current: string | null = null;
let currentRun = 0;
let sent: string[] = [];
let queue: Promise<unknown> = Promise.resolve();
let count = 0;

const next = (work: () => Promise<unknown>) => {
  queue = queue.then(work).catch(reportError);
};
const takeAway = async (n: Lib, ids: readonly string[]) => {
  for (const id of ids) await n.dismissNotificationAsync(id);
};

/** Sends a cue. `run` names the session: a button pressed on an older session's cue is told apart by it. */
export function sendCue(cue: Cue, run: number): void {
  const n = load();
  if (!n) return;
  const id = `cue_${Date.now()}_${++count}`;
  // More than the last one: Android may put a notification up just after it was told to take it down.
  const earlier = sent.slice(-2);
  current = id;
  currentRun = run;
  sent = [...earlier, id];
  next(async () => {
    await takeAway(n, earlier);
    if (current !== id) return; // overtaken
    await setUp(n);
    // A new ID each time: watches buzz for a new notification, not for one that changed.
    await n.scheduleNotificationAsync({
      identifier: id,
      content: { title: cue.title, body: cue.body, data: { run, step: cue.step ?? -1 }, ...(cue.button ? { categoryIdentifier: cue.button } : {}) },
      trigger: { channelId: CHANNEL },
    });
  });
}

/** Takes the cue off the phone and the watch — with `run`, only if it's from that session. */
export function clearCue(run?: number): void {
  const n = lib; // never loaded: nothing was sent
  if (!n || !sent.length || (run !== undefined && run !== currentRun)) return;
  const all = sent;
  current = null;
  sent = [];
  next(() => takeAway(n, all));
  // The same again a moment later, for one that was on its way.
  setTimeout(() => next(() => takeAway(n, all)), 1500);
}

/** Whether the latest cue is one of this session's, and still up. */
export const cueShown = (run: number): boolean => current !== null && currentRun === run;

/** On app start: what a session left behind when the phone closed the app. Its buttons lead nowhere. */
export function clearLeftovers(): void {
  const n = load();
  if (n) next(() => n.dismissAllNotificationsAsync());
}

// ─── Buttons ────────────────────────────────────────────────────────────────────────────

export interface CuePress {
  button: CueButton;
  run: number;
  step: number;
}
const presses = new Set<(press: CuePress) => void>();
/** Listens for a button pressed on a cue, on the watch or in the phone's notifications. */
export function onCuePress(listener: (press: CuePress) => void): () => void {
  presses.add(listener);
  return () => void presses.delete(listener);
}
