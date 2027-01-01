import type { Amount, Dosage, ReleaseTechnique } from '../domain/schema';

export const formatAmount = (amount: Amount): string =>
  typeof amount === 'number' ? String(amount) : amount.min === amount.max ? String(amount.min) : `${amount.min}–${amount.max}`;

const isOne = (amount: Amount): boolean => amount === 1 || (typeof amount !== 'number' && amount.min === 1 && amount.max === 1);

/** "2–3 spots × 60–90 s · each side", "3 × 12–15 · each side", "2–3 × 6–8 × 3–5 s hold", "3 × 30 s work" */
export function formatDosage(dosage: Dosage, technique?: ReleaseTechnique): string {
  const side = dosage.perSide ? ' · each side' : '';
  switch (dosage.kind) {
    case 'release': {
      const noun = technique === 'segmental_mobilization' ? 'level' : 'spot';
      const spots = `${formatAmount(dosage.spots)} ${noun}${isOne(dosage.spots) ? '' : 's'}`;
      const per =
        dosage.secondsPerSpot !== undefined
          ? `${formatAmount(dosage.secondsPerSpot)} s`
          : dosage.repsPerSpot !== undefined
            ? `${formatAmount(dosage.repsPerSpot)} reps`
            : '';
      return `${spots}${per ? ` × ${per}` : ''}${side}`;
    }
    case 'reps':
      return `${formatAmount(dosage.sets)} × ${formatAmount(dosage.reps)}${side}`;
    case 'hold': {
      const reps = dosage.reps !== undefined ? ` × ${formatAmount(dosage.reps)}` : '';
      return `${formatAmount(dosage.sets)}${reps} × ${formatAmount(dosage.holdSec)} s ${dosage.moving ? 'work' : 'hold'}${side}`;
    }
  }
}

export const formatTechnique: Record<ReleaseTechnique, string> = {
  sustained_compression: 'Sustained compression',
  pin_and_move: 'Pin & move',
  rolling: 'Rolling',
  segmental_mobilization: 'Segmental mobilisation',
};

// The app is in English whatever the phone is set to, so are its dates (toLocaleDateString would follow the phone).
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "25 Dec", with the year when it isn't this one. */
export function formatDay(ms: number, now = Date.now()): string {
  const d = new Date(ms);
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${(MONTHS[d.getMonth()] as string).slice(0, 3)}${year}`;
}

const midnight = (ms: number): number => new Date(ms).setHours(0, 0, 0, 0);
/** Whether a moment is on today's date: last night's training isn't "today" any more in the morning. */
export const isToday = (ms: number, now = Date.now()): boolean => midnight(ms) === midnight(now);

/** "today", "yesterday", "3 days ago" … by the calendar. */
export function ago(ms: number, now = Date.now()): string {
  // Rounded: a day is 23 or 25 hours long when the clocks change.
  const days = Math.round((midnight(now) - midnight(ms)) / 86400000);
  return days <= 0 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}

/** Like `ago`, but exact within the first day: "just now", "12 min ago", "3 h ago". */
export function since(ms: number): string {
  const minutes = Math.floor((Date.now() - ms) / 60000);
  return minutes < 1 ? 'just now' : minutes < 60 ? `${minutes} min ago` : minutes < 1440 ? `${Math.floor(minutes / 60)} h ago` : ago(ms);
}
