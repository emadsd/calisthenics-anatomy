/** How the steps of a session are named — on the phone and on the watch. Pure. */
import type { RestStep, SessionStep, WorkStep } from './buildSession';

const SIDE_LABEL = { right: 'Right side', left: 'Left side' } as const;
const UNIT_LABEL = { spot: 'Spot', level: 'Level', set: 'Set', round: 'Round' } as const;
export const REST_TITLE: Record<RestStep['reason'], string> = { set: 'Rest', turn: 'Rest', side: 'Switch sides', spot: 'Move to the next spot', exercise: 'Get ready' };

/** "Right side · Set 2 of 3" — empty for a single set without a side. */
export const placeLabel = (w: WorkStep): string =>
  [w.side ? SIDE_LABEL[w.side] : null, w.of > 1 ? `${UNIT_LABEL[w.unit]} ${w.n} of ${w.of}` : null].filter(Boolean).join(' · ');

/** The same, never empty: "One set". */
export const workLabel = (w: WorkStep): string => placeLabel(w) || (w.unit === 'set' ? 'One set' : `One ${w.unit}`);

/** "Superset 1 of 2", "Station 3 of 5" — for an exercise done in turns with others. */
export const turnLabel = (w: WorkStep): string | null => (w.turn ? `${w.turn.of > 2 ? 'Station' : 'Superset'} ${w.turn.at} of ${w.turn.of}` : null);

/** The first work step at `index` or after it: itself, or the one a rest leads to. -1 past the last one. */
export const workAt = (steps: readonly SessionStep[], index: number): number => steps.findIndex((s, i) => i >= index && s.kind === 'work');
