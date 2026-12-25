/**
 * Heart rate: reading a sensor's messages, keeping a session's curve, and when a rest goes on. Pure (no React Native
 * imports) so scripts/check-watch.ts can run it in Node.
 */

/** Outside this it isn't a heart rate but a sensor losing its grip. */
const MIN_BPM = 30;
const MAX_BPM = 240;

/**
 * Beats per minute from one Heart Rate Measurement message (Bluetooth characteristic 0x2A37): a byte of flags, then
 * the rate in one byte or two; what may follow (energy, beat intervals) isn't needed here. Null when it says nothing:
 * cut short, out of range, or the sensor reports that it has lost the skin.
 */
export function parseHeartRate(bytes: readonly number[]): number | null {
  const flags = bytes[0] ?? 0;
  const wide = (flags & 1) !== 0;
  if (bytes.length < (wide ? 3 : 2)) return null;
  // Bits 1 and 2: there is contact, and the sensor can tell.
  if ((flags & 0b110) === 0b100) return null;
  const bpm = (bytes[1] as number) | (wide ? (bytes[2] as number) << 8 : 0);
  return bpm >= MIN_BPM && bpm <= MAX_BPM ? bpm : null;
}

/** A sensor speaks about once a second: a reading older than this (ms) says nothing about now. */
export const STALE_MS = 5000;

// ─── The curve of a session ─────────────────────────────────────────────────────────────

/** A session's heart rate as it is stored. */
export interface HeartSummary {
  avg: number;
  max: number;
  /** Seconds each value of `line` stands for. */
  every: number;
  /** The average of each stretch from the start of the session, pauses left out; 0 where there was no reading. */
  line: number[];
}

const EVERY = 30;
/** Longer sessions (over 45 minutes) get a coarser line instead of a longer one: the history has to stay small. */
export const MAX_POINTS = 90;
/** Fewer readings than this — about half a minute — say nothing about a session. */
const MIN_READINGS = 30;

export interface HeartLog {
  /** Sum and number of the readings in each stretch of `EVERY` seconds. */
  sum: number[];
  count: number[];
  max: number;
}

/** A new log, or one that goes on from a session saved earlier. */
export function newHeartLog(from?: HeartSummary): HeartLog {
  const log: HeartLog = { sum: [], count: [], max: from?.max ?? 0 };
  if (from)
    from.line.forEach((bpm, i) => {
      if (!bpm) return;
      // As if there had been one reading a second.
      for (let k = 0; k < from.every / EVERY; k++) put(log, i * (from.every / EVERY) + k, bpm, EVERY);
    });
  return log;
}

function put(log: HeartLog, i: number, bpm: number, readings: number): void {
  log.sum[i] = (log.sum[i] ?? 0) + bpm * readings;
  log.count[i] = (log.count[i] ?? 0) + readings;
}

/** Adds a reading, `at` seconds into the session. */
export function addReading(log: HeartLog, at: number, bpm: number): void {
  put(log, Math.max(0, Math.floor(at / EVERY)), bpm, 1);
  log.max = Math.max(log.max, bpm);
}

/** What to store, or undefined when there's too little to go by. */
export function heartSummary(log: HeartLog): HeartSummary | undefined {
  // Stretches without a reading are holes in the arrays.
  const sums = Array.from(log.sum, (v) => v ?? 0);
  const counts = Array.from(log.count, (v) => v ?? 0);
  const readings = counts.reduce((a, b) => a + b, 0);
  if (readings < MIN_READINGS) return undefined;
  let per = 1;
  while (Math.ceil(counts.length / per) > MAX_POINTS) per *= 2;
  const line: number[] = [];
  for (let i = 0; i < counts.length; i += per) {
    const n = counts.slice(i, i + per).reduce((a, b) => a + b, 0);
    line.push(n ? Math.round(sums.slice(i, i + per).reduce((a, b) => a + b, 0) / n) : 0);
  }
  return { avg: Math.round(sums.reduce((a, b) => a + b, 0) / readings), max: log.max, every: EVERY * per, line };
}

// ─── Longer rests ───────────────────────────────────────────────────────────────────────

/** "Rest until your heart rate is under …" — 0 is off. */
export const REST_LIMITS = [0, 100, 110, 120, 130, 140] as const;
/** It never adds more than this (s). */
export const MAX_EXTRA_REST = 120;
/** The rest is held this long (s) before its end, so the usual 3-2-1 still follows. */
export const HOLD_AT = 4;

/** Whether a rest that would end now goes on. Never without a reading: a sensor that drops out must not keep anyone waiting. */
export const restGoesOn = (bpm: number | null, under: number, added: number): boolean => under > 0 && bpm !== null && bpm >= under && added < MAX_EXTRA_REST;
