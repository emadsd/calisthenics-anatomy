/**
 * What the watch is told during a session, and when. A cue is a phone notification that the watch's own app passes
 * on (./notifications), so there is one for every moment the trainee would otherwise have to look at the phone, and
 * none for what they just did there. Pure (no React Native imports) so scripts/check-watch.ts can run it in Node.
 */
import { formatAmount } from '../../lib/format';
import { formatMinutes, type SessionStep, type WorkStep } from '../session/buildSession';
import { REST_TITLE, placeLabel, workAt } from '../session/labels';

/** done = this step is finished · start = cut the rest short */
export type CueButton = 'done' | 'start';

export interface Cue {
  title: string;
  body: string;
  button?: CueButton;
  /** The work step it is about: its button counts only while the session is at that step, or in the rest before it. */
  step?: number;
}

/** How a session came to a step: it began there, a timer ran out, a button on the watch, a tap on the phone. */
export type Moved = 'start' | 'timer' | 'watch' | 'phone';

/** Rests up to this long (s) leave time for one buzz only: it says what comes next, and that step gets none of its own. */
export const SHORT_REST = 10;
/** The buzz for the end of a rest leaves this early (s): it takes a second or two to reach the wrist. */
export const LEAD = 3;

function dose(w: WorkStep): string {
  if (w.mode === 'timer') return w.category === 'release' ? `Hold the pressure ${w.seconds} s` : `${w.moving ? 'Keep going' : 'Hold'} ${w.seconds} s`;
  if (w.mode === 'cycle') return `${w.reps} × hold ${w.hold} s`;
  const reps = formatAmount(w.reps);
  return `${reps} rep${reps === '1' ? '' : 's'}`;
}
const details = (w: WorkStep): string => [placeLabel(w), dose(w)].filter(Boolean).join(' · ');

/** "Go": the exercise, which set it is and how much. */
export const goCue = (w: WorkStep, step: number, exercise: string): Cue => ({ title: exercise, body: details(w), button: 'done', step });

/**
 * The cue for arriving at `index`, or null when none is needed. `told` is the last work step that was announced
 * (`announces`), so nothing is said twice — except to answer a button on the watch, which always gets a reply.
 * `left` is for coming back to a rest that has begun already: the seconds it still has.
 */
export function cueAt(steps: readonly SessionStep[], index: number, moved: Moved, told: number, exercise: (w: WorkStep) => string, left?: number): Cue | null {
  const step = steps[index];
  const next = workAt(steps, index);
  const work = steps[next];
  if (!step || work?.kind !== 'work' || (next === told && moved !== 'watch')) return null;
  // Timed steps end by themselves: after a tap on the phone, only a set that waits for "Done" needs the watch.
  const quiet = moved === 'phone' && work.mode !== 'reps';
  if (step.kind === 'work') return quiet ? null : goCue(work, next, exercise(work));
  const seconds = Math.ceil(left ?? step.seconds);
  if (seconds <= SHORT_REST) {
    if (quiet) return null;
    const go = goCue(work, next, exercise(work));
    // Within an exercise its name says nothing new: the side, the spot or the rest does.
    return { ...go, title: step.reason === 'exercise' || step.reason === 'turn' ? go.title : step.reason === 'set' ? `Rest ${seconds} s` : REST_TITLE[step.reason] };
  }
  return moved === 'phone' ? null : { title: `Rest ${seconds} s`, body: `Next: ${exercise(work)} · ${details(work)}`, button: 'start', step: next };
}

/** The cue for a rest that is about to end, once; null before that, and after a short rest has said it already. */
export function leadCue(steps: readonly SessionStep[], index: number, remaining: number, told: number, exercise: (w: WorkStep) => string): Cue | null {
  if (steps[index]?.kind !== 'rest' || remaining > LEAD) return null;
  return cueAt(steps, workAt(steps, index), 'timer', told, exercise);
}

/** The work step a cue announces ("go"), if it does: a rest's "Next: …" is no announcement yet. */
export const announces = (cue: Cue): number | undefined => (cue.button === 'done' ? cue.step : undefined);

export const finishedCue = (seconds: number, sets: number, avgBpm?: number): Cue => ({
  title: 'Session complete',
  body: [formatMinutes(seconds), `${sets} set${sets === 1 ? '' : 's'}`, avgBpm ? `average ${avgBpm} bpm` : null].filter(Boolean).join(' · '),
});

/** The phone locked or left the app in the middle of a session: without this, the next buzz would never come. */
export const pausedCue: Cue = { title: 'Session paused', body: 'Open the app on your phone to go on.' };

/** What the test button sends. */
export const testCue: Cue = { title: 'It works', body: 'Sessions will buzz like this. If your watch shows a Done button, press it.', button: 'done' };
