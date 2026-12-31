/**
 * Turns the session log and the level history into what the Progress screen draws. Pure (no React Native
 * imports) so scripts/check-progress.ts can run it in Node.
 *
 * Graphs have one point per training day: two sessions on a day count as one visit to an exercise. Skipped
 * sets never count.
 */
import type { ExerciseCategory, ExerciseId } from '@/domain/schema';
import type { HeartSummary } from '@/features/watch/heart';
import type { LevelEntry, LoggedSet, SessionLog } from '@/store/useUserStore';

// ─── Dates (local time) ─────────────────────────────────────────────────────────────────

export const dayStart = (ms: number): number => {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

export type RangeKey = '30' | '90' | 'all';
export const RANGES: readonly { key: RangeKey; label: string; days: number | null }[] = [
  { key: '30', label: '30 days', days: 30 },
  { key: '90', label: '90 days', days: 90 },
  { key: 'all', label: 'All time', days: null },
];

/** The first moment a range covers: `days` calendar days including today, or everything. */
export function rangeStart(key: RangeKey, now: number): number {
  const days = RANGES.find((r) => r.key === key)?.days ?? null;
  if (days === null) return 0;
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (days - 1)).getTime();
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "25 Dec", with the year when it isn't this one. */
export function formatDay(ms: number, now: number): string {
  const d = new Date(ms);
  const year = d.getFullYear() === new Date(now).getFullYear() ? '' : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${(MONTHS[d.getMonth()] as string).slice(0, 3)}${year}`;
}
/** "Fri 25 Dec · 17:05" */
export function formatMoment(ms: number, now: number): string {
  const d = new Date(ms);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${WEEKDAYS[d.getDay()]} ${formatDay(ms, now)} · ${two(d.getHours())}:${two(d.getMinutes())}`;
}

// ─── Values ─────────────────────────────────────────────────────────────────────────────

/** hold = seconds held · reps = repetitions · weight = kilos of a dumbbell, with the reps done with it */
export type Measure = 'hold' | 'reps' | 'weight';

/** What a set achieved: a weight, seconds held (short repeated holds add up), or reps. Null when skipped or empty,
 *  and for work against the clock: 30 s of burpees is always 30 s. */
export function setValue(set: LoggedSet): { measure: Measure; value: number } | null {
  if (set.skipped || set.moving) return null;
  if (set.kg && set.reps) return { measure: 'weight', value: set.kg };
  const measure: Measure = set.holdSec !== undefined ? 'hold' : 'reps';
  const value = set.holdSec !== undefined ? set.holdSec * (set.reps ?? 1) : (set.reps ?? 0);
  return value > 0 ? { measure, value } : null;
}

const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** "45 s", "2:30 min", "8 reps", "12.5 kg" */
export function formatValue(measure: Measure, value: number): string {
  if (measure === 'weight') return `${value} kg`;
  if (measure === 'reps') return `${value} rep${value === 1 ? '' : 's'}`;
  return value < 120 ? `${value} s` : `${clock(value)} min`;
}

/** Axis labels: plain numbers, or minutes for the whole axis once it reaches two of them. */
export const tickFormat = (measure: Measure, top: number): ((v: number) => string) => (measure === 'hold' && top >= 120 ? clock : String);

/** "45 min", "1 h 20 min" */
export function formatTime(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return minutes % 60 ? `${Math.floor(minutes / 60)} h ${minutes % 60} min` : `${minutes / 60} h`;
}
/** The same for long totals in little room: "45 min", "3.5 h", "12 h" */
export function formatHours(seconds: number): string {
  const hours = seconds / 3600;
  if (Math.round(seconds / 60) < 60) return formatTime(seconds);
  return `${hours < 10 ? Math.round(hours * 10) / 10 : Math.round(hours)} h`;
}

// ─── Holds and reps ─────────────────────────────────────────────────────────────────────

export interface DayPoint {
  /** Midnight of the training day. */
  day: number;
  /** The best single set, and the best on each side for exercises done per side. */
  best: number;
  right?: number;
  left?: number;
  /** All sets together — with a weight: the most reps of a set with the heaviest one. */
  total: number;
  sets: number;
}

/** A day in words: "45 s", "8 reps", "12 kg × 10". */
export const formatPoint = (measure: Measure, p: DayPoint): string => (measure === 'weight' ? `${formatValue(measure, p.best)} × ${p.total}` : formatValue(measure, p.best));
/** What `total` is called and measured in. */
export const totalMeasure = (measure: Measure): Measure => (measure === 'weight' ? 'reps' : measure);

export interface ExerciseSeries {
  exerciseId: ExerciseId;
  measure: Measure;
  /** Oldest first. */
  points: DayPoint[];
}

/**
 * Every exercise trained in these sessions, the most often trained first. Release work is left out: time on
 * a ball isn't something to improve. An exercise that changed from reps to holds keeps its latest measure.
 */
export function exerciseSeries(sessions: readonly SessionLog[], categoryOf: (id: ExerciseId) => ExerciseCategory | undefined): ExerciseSeries[] {
  const latest = new Map<ExerciseId, Measure>();
  const days = new Map<string, DayPoint>();
  const series = new Map<ExerciseId, Record<Measure, DayPoint[]>>();
  // Oldest first, so points come out in order and the last measure wins.
  for (const s of [...sessions].sort((a, b) => a.completedAt - b.completedAt)) {
    const day = dayStart(s.completedAt);
    for (const set of s.sets ?? []) {
      const v = setValue(set);
      const category = v && categoryOf(set.exerciseId);
      if (!v || !category || category === 'release') continue;
      latest.set(set.exerciseId, v.measure);
      const key = `${set.exerciseId}|${v.measure}|${day}`;
      let p = days.get(key);
      if (!p) {
        p = { day, best: 0, total: 0, sets: 0 };
        days.set(key, p);
        const own = series.get(set.exerciseId) ?? { hold: [], reps: [], weight: [] };
        own[v.measure].push(p);
        series.set(set.exerciseId, own);
      }
      if (v.measure === 'weight') p.total = v.value > p.best ? (set.reps ?? 0) : v.value === p.best ? Math.max(p.total, set.reps ?? 0) : p.total;
      else p.total += v.value;
      p.best = Math.max(p.best, v.value);
      p.sets += 1;
      if (set.side) p[set.side] = Math.max(p[set.side] ?? 0, v.value);
    }
  }
  return [...latest]
    .map(([exerciseId, measure]) => ({ exerciseId, measure, points: (series.get(exerciseId) as Record<Measure, DayPoint[]>)[measure] }))
    .sort((a, b) => b.points.length - a.points.length || lastDay(b) - lastDay(a));
}
const lastDay = (s: ExerciseSeries): number => s.points[s.points.length - 1]?.day ?? 0;

/** True when the two sides ever differ — only then is it worth drawing two lines. */
export const sidesDiffer = (points: readonly DayPoint[]): boolean =>
  points.some((p) => p.right !== undefined && p.left !== undefined && p.right !== p.left);

// ─── Pain ───────────────────────────────────────────────────────────────────────────────

export interface PainDay {
  day: number;
  /** The first number given that day … */
  before?: number;
  /** … and the last. */
  after?: number;
}

export const hasPain = (s: SessionLog): boolean => s.painBefore !== undefined || s.painAfter !== undefined;

/** Pain before and after training, day by day, oldest first. */
export function painDays(sessions: readonly SessionLog[]): PainDay[] {
  const days = new Map<number, PainDay>();
  for (const s of sessions.filter(hasPain).sort((a, b) => a.completedAt - b.completedAt)) {
    const day = dayStart(s.completedAt);
    const p = days.get(day) ?? { day };
    if (p.before === undefined && s.painBefore !== undefined) p.before = s.painBefore;
    if (s.painAfter !== undefined) p.after = s.painAfter;
    days.set(day, p);
  }
  return [...days.values()];
}

/** The average change over the sessions that have both numbers (negative = less pain after). */
export function painEffect(sessions: readonly SessionLog[]): { change: number; sessions: number } | null {
  const both = sessions.filter((s) => s.painBefore !== undefined && s.painAfter !== undefined);
  if (!both.length) return null;
  const sum = both.reduce((n, s) => n + (s.painAfter as number) - (s.painBefore as number), 0);
  return { change: Math.round((sum / both.length) * 10) / 10, sessions: both.length };
}

// ─── Heart rate ─────────────────────────────────────────────────────────────────────────

export interface HeartDay {
  day: number;
  avg: number;
  max: number;
}

/** Seconds of a session that have a heart rate. */
const heartSeconds = (h: HeartSummary): number => h.line.filter((v) => v > 0).length * h.every;

/** Heart rate day by day, oldest first; two sessions on a day count by how long each was measured. */
export function heartDays(sessions: readonly SessionLog[]): HeartDay[] {
  const days = new Map<number, { day: number; beats: number; seconds: number; max: number }>();
  for (const s of [...sessions].sort((a, b) => a.completedAt - b.completedAt)) {
    if (!s.heart) continue;
    const day = dayStart(s.completedAt);
    const d = days.get(day) ?? { day, beats: 0, seconds: 0, max: 0 };
    const seconds = heartSeconds(s.heart);
    d.beats += s.heart.avg * seconds;
    d.seconds += seconds;
    d.max = Math.max(d.max, s.heart.max);
    days.set(day, d);
  }
  return [...days.values()].filter((d) => d.seconds > 0).map(({ day, beats, seconds, max }) => ({ day, avg: Math.round(beats / seconds), max }));
}

/** One session's curve: a point in the middle of each stretch that has readings, in ms from its start. */
export const heartCurve = (h: HeartSummary): { x: number; y: number }[] => h.line.flatMap((bpm, i) => (bpm ? [{ x: (i + 0.5) * h.every * 1000, y: bpm }] : []));

// ─── Levels ─────────────────────────────────────────────────────────────────────────────

export interface LevelPoint extends LevelEntry {
  /** Set before the range began: the line starts at this level, without a dot. */
  carried?: boolean;
}

/** A track's levels inside a range, oldest first, starting from the level it entered the range with. */
export function levelPoints(history: readonly LevelEntry[], from: number): LevelPoint[] {
  const sorted = [...history].sort((a, b) => a.at - b.at);
  const inside = sorted.filter((e) => e.at >= from);
  const earlier = sorted.filter((e) => e.at < from).pop();
  return earlier ? [{ ...earlier, at: from, carried: true }, ...inside] : inside;
}

// ─── Totals and history ─────────────────────────────────────────────────────────────────

export const sessionsFrom = (sessions: readonly SessionLog[], from: number): SessionLog[] => sessions.filter((s) => s.completedAt >= from);

export function totals(sessions: readonly SessionLog[]): { sessions: number; seconds: number; days: number } {
  return {
    sessions: sessions.length,
    seconds: sessions.reduce((n, s) => n + s.seconds, 0),
    days: new Set(sessions.map((s) => dayStart(s.completedAt))).size,
  };
}

/** Sessions under their month, newest first ("December 2026"). */
export function byMonth(sessions: readonly SessionLog[]): { label: string; sessions: SessionLog[] }[] {
  const months: { label: string; sessions: SessionLog[] }[] = [];
  for (const s of [...sessions].sort((a, b) => b.completedAt - a.completedAt)) {
    const d = new Date(s.completedAt);
    const label = `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
    const last = months[months.length - 1];
    if (last?.label === label) last.sessions.push(s);
    else months.push({ label, sessions: [s] });
  }
  return months;
}

export const setsDone = (s: SessionLog): number => (s.sets ?? []).filter((x) => !x.skipped).length;

export interface ExerciseResult {
  exerciseId: ExerciseId;
  /** One line per side ("Right", "Left"), or a single one without a label. */
  lines: { side?: 'right' | 'left'; text: string }[];
  skipped: number;
  /** Reps in reserve, set by set, where they were given. */
  rir: number[];
}

/** "3 × 30 s" · "30, 30, 45 s" · "2 × (6 × 3 s)" · "8, 8, 6 reps" · "3 × 10 reps · 12 kg" · "10 × 12 kg, 8 × 14 kg" */
export function describeSets(sets: readonly LoggedSet[]): string {
  const done = sets.filter((s) => !s.skipped);
  if (!done.length) return 'skipped';
  const weights = new Set(done.map((s) => s.kg));
  if (weights.size > 1) return done.map((s) => (s.kg ? `${s.reps ?? 0} × ${s.kg} kg` : describeSets([s]))).join(', ');
  const [kg] = weights;
  if (kg) return `${describeSets(done.map(({ kg: _, ...s }) => s))} · ${kg} kg`;
  const cycles = done.every((s) => s.holdSec !== undefined && s.reps !== undefined);
  const labels = done.map((s) => (cycles ? `${s.reps} × ${s.holdSec} s` : String(s.holdSec ?? s.reps ?? 0)));
  const unit = cycles ? '' : done[0]?.holdSec !== undefined ? ' s' : ' reps';
  if (labels.length > 1 && new Set(labels).size === 1) return cycles ? `${labels.length} × (${labels[0]})` : `${labels.length} × ${labels[0]}${unit}`;
  return `${labels.join(', ')}${unit}`;
}

/** What was done in one session, exercise by exercise, in the order it was done. */
export function sessionResults(log: SessionLog): ExerciseResult[] {
  const byExercise = new Map<ExerciseId, LoggedSet[]>();
  for (const set of log.sets ?? []) byExercise.set(set.exerciseId, [...(byExercise.get(set.exerciseId) ?? []), set]);
  return [...byExercise].map(([exerciseId, sets]) => {
    const sides = (['right', 'left'] as const).filter((side) => sets.some((s) => s.side === side));
    return {
      exerciseId,
      lines: sides.length ? sides.map((side) => ({ side, text: describeSets(sets.filter((s) => s.side === side)) })) : [{ text: describeSets(sets) }],
      skipped: sets.filter((s) => s.skipped).length,
      rir: sets.flatMap((s) => (s.rir !== undefined ? [s.rir] : [])),
    };
  });
}
