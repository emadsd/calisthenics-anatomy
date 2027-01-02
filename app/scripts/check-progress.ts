/**
 * Progress QA: what the history keeps (src/store/history.ts), what the graphs make of it
 * (src/features/progress/progress.ts) and the axis maths (src/components/charts/scale.ts) — on hand-made
 * cases, on the largest history a phone can hold, and across time zones with their clock changes.
 * Run: npm run check:progress
 */
import { TRACK_KINDS, dataset } from '../src/data';
import { BPM_STEPS, COUNT_STEPS, SECOND_STEPS, linePath, nearest, scaleFor, ticksAround, ticksFor } from '../src/components/charts/scale';
import {
  RANGES,
  byMonth,
  dayStart,
  describeSets,
  exerciseSeries,
  formatDay,
  formatHours,
  formatMoment,
  formatPoint,
  formatTime,
  formatValue,
  heartCurve,
  heartDays,
  levelPoints,
  painDays,
  painEffect,
  rangeStart,
  sessionResults,
  sessionsFrom,
  setValue,
  setsDone,
  sidesDiffer,
  tickFormat,
  totalMeasure,
  totals,
} from '../src/features/progress/progress';
import { levelContext, oneExerciseSession } from '../src/features/exercise/context';
import { sourceTitle } from '../src/features/session/sourceTitle';
import { ago, isToday } from '../src/lib/format';
import { MAX_POINTS } from '../src/features/watch/heart';
import { CORRECTION_MS, LEVEL_LIMIT, SESSION_LIMIT, SET_LIMIT, addLevel, addSession, firstLevel, trimSessions } from '../src/store/history';
import { migrateUserState } from '../src/store/migrate';
import type { LevelEntry, LoggedSet, SessionLog } from '../src/store/useUserStore';

const errors: string[] = [];
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) errors.push(msg);
};
const same = (a: unknown, b: unknown, msg: string) => check(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const of = (category: string) => dataset.exercises.filter((e) => e.category === category).map((e) => e.id);
const [ball] = of('release') as [LoggedSet['exerciseId']];
const [hold, reps, sided] = of('stability') as [LoggedSet['exerciseId'], LoggedSet['exerciseId'], LoggedSet['exerciseId']];
const categoryOf = (id: LoggedSet['exerciseId']) => dataset.exercises.find((e) => e.id === id)?.category;
const session = (completedAt: number, sets: LoggedSet[] = [], more: Partial<SessionLog> = {}): SessionLog => ({ sourceId: 'rt_x', completedAt, seconds: 600, ...(sets.length ? { sets } : {}), ...more });

// ── Days and ranges, in time zones that change their clocks ─────────────────────────────────
for (const zone of ['UTC', 'Asia/Jerusalem', 'America/New_York', 'Australia/Lord_Howe', 'Asia/Kolkata', 'America/Santiago']) {
  process.env.TZ = zone;
  for (let d = 0; d < 730; d += 1) {
    const noon = new Date(2026, 0, 1 + d, 12).getTime();
    const start = dayStart(noon);
    // Santiago has a day whose midnight doesn't exist: it starts at 01:00.
    check(start <= noon && noon - start <= 13 * HOUR && new Date(start).getDate() === new Date(noon).getDate(), `${zone}: day ${d} starts at ${new Date(start)}`);
    check(dayStart(new Date(2026, 0, 1 + d, 0, 1).getTime()) <= start && dayStart(new Date(2026, 0, 1 + d, 23, 59).getTime()) === start, `${zone}: day ${d} isn't one day from first to last minute`);
    for (const { key, days } of RANGES) {
      if (days === null) continue;
      const from = rangeStart(key, noon);
      const counted = new Set(Array.from({ length: days + 3 }, (_, i) => new Date(2026, 0, 1 + d - i, 12).getTime()).filter((t) => t >= from)).size;
      check(counted === days, `${zone}: "${key} days" on day ${d} covers ${counted} days`);
    }
  }
}
process.env.TZ = 'Asia/Jerusalem';
const now = new Date(2026, 11, 25, 17, 5).getTime();
const at = (daysAgo: number, hour = 18, minute = 0) => new Date(2026, 11, 25 - daysAgo, hour, minute).getTime();
check(rangeStart('all', now) === 0, 'all time starts at the beginning');
same([formatDay(now, now), formatDay(new Date(2025, 0, 3).getTime(), now), formatMoment(new Date(2026, 11, 25, 7, 5).getTime(), now)], ['25 Dec', '3 Jan 2025', 'Fri 25 Dec · 07:05'], 'dates');

// The calendar's days, not 24 hours: trained at 22:00, "yesterday" at 07:00.
{
  const morning = new Date(2026, 11, 25, 7).getTime();
  same([at(0, 6), at(1, 22), at(1, 0), at(2, 23), at(9)].map((ms) => ago(ms, morning)), ['today', 'yesterday', 'yesterday', '2 days ago', '9 days ago'], 'how long ago');
  check(isToday(at(0, 0), morning) && !isToday(at(1, 23, 59), morning), 'today starts at midnight');
  // Israel's clocks change on 27 March and 25 October 2026.
  same([ago(new Date(2026, 2, 26, 12).getTime(), new Date(2026, 2, 28, 1).getTime()), ago(new Date(2026, 9, 24, 23).getTime(), new Date(2026, 9, 26, 0, 30).getTime())], ['2 days ago', '2 days ago'], 'across a change of clocks');
}

// ── Values ──────────────────────────────────────────────────────────────────────────────────
same(setValue({ exerciseId: hold, n: 1, holdSec: 45 }), { measure: 'hold', value: 45 }, 'a hold is its seconds');
same(setValue({ exerciseId: hold, n: 1, holdSec: 3, reps: 6 }), { measure: 'hold', value: 18 }, 'repeated holds add up');
same(setValue({ exerciseId: reps, n: 1, reps: 8 }), { measure: 'reps', value: 8 }, 'reps are reps');
same(setValue({ exerciseId: reps, n: 1, reps: 8, kg: 12.5 }), { measure: 'weight', value: 12.5 }, 'with a dumbbell, its weight');
for (const set of [{ holdSec: 20, skipped: true }, { reps: 8, kg: 10, skipped: true }, { reps: 0, kg: 10 }, { holdSec: 30, moving: true }, { reps: 8, skipped: true }, { skipped: true }, { holdSec: 0 }, { holdSec: 3, reps: 0 }, { reps: 0 }, {}]) check(setValue({ exerciseId: hold, n: 1, ...set }) === null, `${JSON.stringify(set)} counts as a result`);
same([formatValue('weight', 12.5), describeSets([{ exerciseId: reps, n: 1, reps: 10, kg: 12 }, { exerciseId: reps, n: 2, reps: 10, kg: 12 }]), describeSets([{ exerciseId: reps, n: 1, reps: 10, kg: 12 }, { exerciseId: reps, n: 2, reps: 8, kg: 14 }, { exerciseId: reps, n: 3, reps: 8 }, { exerciseId: reps, n: 4, skipped: true }]), describeSets([{ exerciseId: reps, n: 1, reps: 10, kg: 12.5 }])], ['12.5 kg', '2 × 10 reps · 12 kg', '10 × 12 kg, 8 × 14 kg, 8 reps', '10 reps · 12.5 kg'], 'weights in words');
same([formatValue('hold', 45), formatValue('hold', 119), formatValue('hold', 125), formatValue('reps', 1), formatValue('reps', 8)], ['45 s', '119 s', '2:05 min', '1 rep', '8 reps'], 'values');
same([formatTime(20), formatTime(2700), formatTime(3600), formatTime(12_000), formatTime(3599)], ['0 min', '45 min', '1 h', '3 h 20 min', '1 h'], 'times');
same([formatHours(0), formatHours(2700), formatHours(3599), formatHours(3600), formatHours(12_600), formatHours(35_990), formatHours(44_700)], ['0 min', '45 min', '1 h', '1 h', '3.5 h', '10 h', '12 h'], 'hours');
same([tickFormat('hold', 60)(30), tickFormat('hold', 240)(60), tickFormat('hold', 240)(0), tickFormat('reps', 500)(250)], ['30', '1:00', '0:00', '250'], 'tick labels');

// ── Holds and reps over time ────────────────────────────────────────────────────────────────
{
  const log = [
    // Newest first, as stored. Two sessions on one day are one point.
    session(at(0, 20), [{ exerciseId: hold, n: 1, holdSec: 40 }]),
    session(at(0, 9), [{ exerciseId: hold, n: 1, holdSec: 50 }, { exerciseId: hold, n: 2, holdSec: 30, skipped: true }]),
    session(at(3), [{ exerciseId: sided, side: 'right', n: 1, reps: 10 }, { exerciseId: sided, side: 'left', n: 1, reps: 9 }, { exerciseId: sided, side: 'left', n: 2, reps: 8 }, { exerciseId: ball, n: 1, holdSec: 90 }]),
    session(at(9), [{ exerciseId: hold, n: 1, holdSec: 30 }, { exerciseId: 'ex_gone' as never, n: 1, reps: 5 }]),
    session(at(20)),
  ];
  const series = exerciseSeries(log, categoryOf);
  same(series.map((s) => [s.exerciseId, s.measure, s.points.length]), [[hold, 'hold', 2], [sided, 'reps', 1]], 'one series per exercise, without release work and unknown exercises, the most trained first');
  same(series[0]?.points, [{ day: dayStart(at(9)), best: 30, total: 30, sets: 1 }, { day: dayStart(at(0)), best: 50, total: 90, sets: 2 }], 'one point a day, oldest first: the best set, the total and the sets done');
  same(series[1]?.points[0], { day: dayStart(at(3)), best: 10, total: 27, sets: 3, right: 10, left: 9 }, 'sides are kept apart');
  check(sidesDiffer(series[1]?.points ?? []) && !sidesDiffer(series[0]?.points ?? []), 'two lines only when the sides differ');
  check(!sidesDiffer([{ day: 1, best: 9, total: 18, sets: 2, right: 9, left: 9 }, { day: 2, best: 9, total: 9, sets: 1, right: 9 }]), 'equal sides, or one side alone, stay one line');
  // An exercise whose dose changed from reps to holds keeps to its latest measure.
  const changed = exerciseSeries([session(at(1), [{ exerciseId: hold, n: 1, holdSec: 20 }]), session(at(5), [{ exerciseId: hold, n: 1, reps: 8 }])], categoryOf);
  same(changed.map((s) => [s.measure, s.points.length]), [['hold', 1]], 'reps and seconds never share a line');
  same(exerciseSeries([], categoryOf), [], 'no sessions, no series');
  // With dumbbells the line is the weight, and what comes with it are the reps done at the heaviest.
  const lift = (n: number, count: number, kg?: number): LoggedSet => ({ exerciseId: reps, n, reps: count, ...(kg ? { kg } : {}) });
  const lifted = exerciseSeries([session(at(0), [lift(1, 9, 14), lift(2, 10, 14), lift(3, 12, 12)]), session(at(4), [lift(1, 12, 12), lift(2, 11, 12), { ...lift(3, 20, 40), skipped: true }]), session(at(8), [lift(1, 15)])], categoryOf);
  same(lifted.map((s) => [s.exerciseId, s.measure, s.points]), [[reps, 'weight', [{ day: dayStart(at(4)), best: 12, total: 12, sets: 2 }, { day: dayStart(at(0)), best: 14, total: 10, sets: 3 }]]], 'weights have a line of their own');
  same([formatPoint('weight', lifted[0]!.points[1]!), formatPoint('reps', { day: 0, best: 8, total: 24, sets: 3 }), formatPoint('hold', { day: 0, best: 45, total: 90, sets: 2 }), totalMeasure('weight'), totalMeasure('hold')], ['14 kg × 10', '8 reps', '45 s', 'reps', 'hold'], 'a day in words');
  same(exerciseSeries([session(at(0), [{ exerciseId: hold, n: 1, holdSec: 30, moving: true }, { exerciseId: reps, n: 1, reps: 6 }])], categoryOf).map((s) => s.exerciseId), [reps], 'work against the clock has no graph');
  same(totals(log), { sessions: 5, seconds: 3000, days: 4 }, 'totals');
  same(sessionsFrom(log, rangeStart('30', now)).length, 5, 'range keeps sessions inside it');
  check(sessionsFrom([session(at(29, 0, 0)), session(at(30, 23, 59))], rangeStart('30', now)).length === 1, '30 days is today and the 29 days before it');
}

// ── Pain ────────────────────────────────────────────────────────────────────────────────────
{
  const log = [
    session(at(0, 20), [], { painBefore: 2, painAfter: 3 }),
    session(at(0, 9), [], { painBefore: 4, painAfter: 1 }),
    session(at(2), [], { painBefore: 5 }),
    session(at(3), [], { painAfter: 0 }),
    session(at(4)),
  ];
  same(painDays(log), [{ day: dayStart(at(3)), after: 0 }, { day: dayStart(at(2)), before: 5 }, { day: dayStart(at(0)), before: 4, after: 3 }], 'pain per day: the first number before, the last one after; a zero counts');
  same(painEffect(log), { change: -1, sessions: 2 }, 'average change over sessions with both numbers');
  check(painEffect([log[2] as SessionLog]) === null, 'no average without both numbers');
  same(painEffect([session(1, [], { painBefore: 1, painAfter: 1 })]), { change: 0, sessions: 1 }, 'no change is 0, not -0');
  same(painEffect([session(1, [], { painBefore: 3, painAfter: 3 }), session(2, [], { painBefore: 3, painAfter: 3 }), session(3, [], { painBefore: 3, painAfter: 2 })])?.change, -0.3, 'rounded to one decimal');
}

// ── Heart rate ──────────────────────────────────────────────────────────────────────────────
{
  const heart = (avg: number, max: number, line: number[], every = 30) => ({ heart: { avg, max, every, line } });
  const log = [
    session(at(0, 20), [], heart(140, 170, [140])),
    session(at(0, 9), [], heart(110, 150, [110, 0, 110, 110])),
    session(at(2)),
    session(at(5), [], heart(100, 120, [100, 100], 60)),
  ];
  same(heartDays(log), [{ day: dayStart(at(5)), avg: 100, max: 120 }, { day: dayStart(at(0)), avg: 118, max: 170 }], 'heart rate per day: sessions count by how long they were measured, gaps don’t');
  same(heartDays([session(at(2)), session(at(3), [], heart(0, 0, [0, 0]))]), [], 'no readings, no day');
  same(heartCurve({ avg: 100, max: 120, every: 60, line: [90, 0, 110] }), [{ x: 30_000, y: 90 }, { x: 150_000, y: 110 }], 'a session’s curve: each stretch in its middle, gaps left out');
}

// ── Levels ──────────────────────────────────────────────────────────────────────────────────
{
  const test = (daysAgo: number, level: 1 | 2 | 3, tested = true): LevelEntry => ({ at: at(daysAgo), level, tested });
  const history = [test(100, 1), test(60, 2), test(10, 3, false)];
  const from = rangeStart('30', now);
  same(levelPoints(history, from), [{ at: from, level: 2, tested: true, carried: true }, history[2]], 'the line starts at the level the range began with');
  same(levelPoints(history, 0), history, 'all time shows every level');
  same(levelPoints([test(100, 1)], from).length, 1, 'an old test still draws its level');
  same(levelPoints([{ at: from, level: 1, tested: true }], from), [{ at: from, level: 1, tested: true }], 'a test at the very start of the range is inside it');
  same(levelPoints([], from), [], 'nothing without a level');
  // Answering the same test twice in a row corrects it; a level picked by hand never replaces a test.
  const t0 = at(1);
  const one = addLevel([], { at: t0, level: 2, tested: true });
  same(addLevel(one, { at: t0 + CORRECTION_MS - 1, level: 1, tested: true }), [{ at: t0 + CORRECTION_MS - 1, level: 1, tested: true }], 'a test answered again right away is corrected');
  check(addLevel(one, { at: t0 + CORRECTION_MS, level: 1, tested: true }).length === 2, 'later it is a new result');
  check(addLevel(one, { at: t0 + 1000, level: 3, tested: false }).length === 2, 'picking a level after a test keeps the test');
  let many: LevelEntry[] = [];
  for (let i = 0; i < LEVEL_LIMIT + 20; i++) many = addLevel(many, { at: i * DAY, level: 1, tested: true });
  check(many.length === LEVEL_LIMIT && many[many.length - 1]?.at === (LEVEL_LIMIT + 19) * DAY, 'the oldest levels go first');
  same([firstLevel({ level: 2, updatedAt: 9, testedAt: 9 }), firstLevel({ level: 3, updatedAt: 12, testedAt: 9 })], [{ at: 9, level: 2, tested: true }, { at: 12, level: 3, tested: false }], 'the first entry is the level on record');
}

// ── History ─────────────────────────────────────────────────────────────────────────────────
{
  const months = byMonth([session(new Date(2025, 11, 31, 23, 59).getTime()), session(new Date(2026, 0, 1, 0, 1).getTime()), session(at(0))]);
  same(months.map((m) => [m.label, m.sessions.length]), [['December 2026', 1], ['January 2026', 1], ['December 2025', 1]], 'months, newest first');
  const s = (more: Partial<LoggedSet>): LoggedSet => ({ exerciseId: hold, n: 1, ...more });
  same(
    [
      describeSets([s({ holdSec: 30 }), s({ holdSec: 30 }), s({ holdSec: 30 })]),
      describeSets([s({ holdSec: 30 }), s({ holdSec: 45 })]),
      describeSets([s({ holdSec: 30 })]),
      describeSets([s({ reps: 6, holdSec: 3 }), s({ reps: 6, holdSec: 3 })]),
      describeSets([s({ reps: 6, holdSec: 3 }), s({ reps: 4, holdSec: 3 })]),
      describeSets([s({ reps: 8 }), s({ reps: 8 }), s({ reps: 6 }), s({ skipped: true })]),
      describeSets([s({ skipped: true })]),
    ],
    ['3 × 30 s', '30, 45 s', '30 s', '2 × (6 × 3 s)', '6 × 3 s, 4 × 3 s', '8, 8, 6 reps', 'skipped'],
    'sets in words',
  );
  const log = session(1, [
    { exerciseId: sided, side: 'right', n: 1, reps: 8, rir: 2 },
    { exerciseId: sided, side: 'left', n: 1, skipped: true },
    { exerciseId: hold, n: 1, holdSec: 30 },
    { exerciseId: hold, n: 2, holdSec: 5, skipped: true },
  ]);
  same(
    sessionResults(log),
    [
      { exerciseId: sided, lines: [{ side: 'right', text: '8 reps' }, { side: 'left', text: 'skipped' }], skipped: 1, rir: [2] },
      { exerciseId: hold, lines: [{ text: '30 s' }], skipped: 1, rir: [] },
    ],
    'a session, exercise by exercise',
  );
  check(setsDone(log) === 2 && setsDone(session(1)) === 0, 'skipped sets are not done');

  // Logging: a session keeps its own time; two at the same moment stay apart; newest first.
  const first = addSession([], session(5000));
  const second = addSession(first.sessions, session(5000));
  const earlier = addSession(second.sessions, session(100));
  same([first.key, second.key, earlier.key, earlier.sessions.map((x) => x.completedAt)], [5000, 5001, 100, [5001, 5000, 100]], 'every session has its own key, in order');

  const sets = (n: number): LoggedSet[] => Array.from({ length: n }, (_, i) => ({ exerciseId: hold, n: i + 1, reps: 8 }));
  check(trimSessions(Array.from({ length: SESSION_LIMIT + 9 }, (_, i) => session(9000 - i))).length === SESSION_LIMIT, 'the session limit holds');
  const big = trimSessions(Array.from({ length: 300 }, (_, i) => session(9000 - i, sets(40))));
  check(big.length === SET_LIMIT / 40 && big[0]?.completedAt === 9000, 'the set limit drops the oldest sessions');
  check(trimSessions([session(1, sets(SET_LIMIT + 1))]).length === 1, 'the newest session is always kept');

  // The largest state a phone can end up with must stay well under Android's 2 MB for one stored row.
  const long = [...dataset.exercises].sort((a, b) => b.id.length - a.id.length)[0]!.id;
  const full = trimSessions(
    Array.from({ length: SESSION_LIMIT }, (_, i) =>
      session(now - i * DAY, Array.from({ length: 16 }, (_x, n) => ({ exerciseId: long, side: 'right' as const, n: n + 1, reps: 12, holdSec: 30, rir: 3, skipped: true })), {
        sourceId: 'tr_flex_shoulder_ir', title: 'Shoulder Internal Rotation · Level 3', painBefore: 10, painAfter: 10, rpe: 10, of: 16,
        heart: { avg: 120, max: 180, every: 60, line: Array.from({ length: MAX_POINTS }, (_x, k) => 100 + (k % 80)) },
      }),
    ),
  );
  const levels = Array.from({ length: LEVEL_LIMIT }, (_, i): LevelEntry => ({ at: now - i * DAY, level: 1, tested: true }));
  const levelHistory = Object.fromEntries(dataset.tracks.map((t) => [t.id, levels]));
  const checksOf = Object.fromEntries(dataset.structures.map((x) => [x.id, { answers: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`question_number_${i}`, 'an_answer_id'])), completedAt: now }]));
  const checkHistory = Object.fromEntries(Object.entries(checksOf).map(([id, c]) => [id, Array.from({ length: 10 }, () => c)]));
  const mb = JSON.stringify({ state: { sessions: full, levelHistory }, version: 4 }).length / 1e6;
  const all = JSON.stringify({ state: { sessions: full, levelHistory, checks: checksOf, checkHistory }, version: 4 }).length / 1e6;
  check(full.reduce((n, x) => n + setsOf(x), 0) === SET_LIMIT, 'the size check runs on a full history');
  check(mb < 1.35, `a full history takes ${mb.toFixed(2)} MB`);
  console.log(`  History: ${full.length} sessions · ${SET_LIMIT} sets · ${mb.toFixed(2)} MB (${all.toFixed(2)} MB with ten guided checks of every structure)`);

  // Reading a full history stays quick (one pass per range change).
  const t = performance.now();
  exerciseSeries(full, categoryOf);
  const ms = performance.now() - t;
  check(ms < 400, `a full history takes ${ms.toFixed(0)} ms to read`);
}
function setsOf(s: SessionLog): number {
  return s.sets?.length ?? 0;
}

// ── Names of old and deleted sources ────────────────────────────────────────────────────────
{
  const ids = [
    ...dataset.skills.map((s) => s.id),
    ...dataset.tracks.map((t) => t.id),
    ...TRACK_KINDS.map((k) => `tk_${k.kind}`),
    ...dataset.structures.flatMap((s) => [`st_${s.id}`, `st_${s.id}~bands.barbell`, `ck_${s.id}`]),
    ...dataset.painZones.map((z) => `ck_${z.id}`),
    ...dataset.exercises.map((e) => e.id),
    ...dataset.tracks.flatMap((t) => t.levels.flatMap((l) => l.exercises.map((e) => oneExerciseSession(e.exerciseId, levelContext(t.id, l.level))))),
  ];
  for (const id of ids) {
    const title = sourceTitle(id, []);
    check(title.length > 3 && !/undefined|Deleted|· pain$|^Skill prehab$|^Train track$/.test(title), `${id} is called "${title}"`);
  }
  same([sourceTitle('st_mus_deltoid', []), sourceTitle('st_mus_deltoid~bands.barbell', [])], ['Strengthen · Deltoid', 'Strengthen · Deltoid · Bands + Barbell'], 'with the equipment it was done with');
  same([sourceTitle('rt_a', [{ id: 'rt_a', name: 'Mine', items: [], createdAt: 1, updatedAt: 1 }]), sourceTitle('rt_b', []), sourceTitle('tr_gone', []), sourceTitle('', [])], ['Mine', 'Deleted routine', 'Train track', 'Deleted routine'], 'routines by name, and names for what is gone');
  console.log(`  Names: ${ids.length} session sources`);
}

// ── Migration v3 → v4 → v5 ──────────────────────────────────────────────────────────────────
{
  const v3 = { sessions: [session(at(2), [{ exerciseId: hold, n: 1, holdSec: 30 }])], trackLevels: { tr_a: { level: 2, updatedAt: 9, testedAt: 9 }, tr_b: { level: 3, updatedAt: 12, testedAt: 4 }, tr_bad: { level: 9, updatedAt: 1 } } };
  const m = migrateUserState(v3, 3);
  same(m.levelHistory, { tr_a: [{ at: 9, level: 2, tested: true }], tr_b: [{ at: 12, level: 3, tested: false }] }, 'level graphs start from the current level');
  check(m.sessions.length === 1 && m.sessions[0]?.sets?.length === 1, 'sessions come through with their sets');
  const v4 = { ...v3, levelHistory: { tr_a: [{ at: 1, level: 1, tested: true }, { at: 9, level: 2, tested: true }, { at: 'x', level: 2 }, null, { at: 3, level: 5 }], tr_c: 'x' } };
  const m4 = migrateUserState(v4, 4);
  check(m4.levelHistory.tr_a?.length === 2 && m4.levelHistory.tr_b?.length === 1 && !m4.levelHistory.tr_c?.length, 'a stored history is kept, without malformed entries');
  same(migrateUserState(null, 0).levelHistory, {}, 'nothing stored: an empty history');
  same([m4.weights, migrateUserState({ ...v4, weights: { ex_a: 12.5, ex_b: 0, ex_c: 'x', ex_d: null } }, 5).weights, migrateUserState({ weights: [1] }, 5).weights], [{}, { ex_a: 12.5 }, {}], 'v4 → v5: weights start empty, and only real ones are kept');
}

// ── Axes ────────────────────────────────────────────────────────────────────────────────────
for (const steps of [SECOND_STEPS, COUNT_STEPS])
  for (let max = 1; max <= 12_000; max += max < 200 ? 1 : 37) {
    const t = ticksFor(max, steps);
    const top = t[t.length - 1] as number;
    const step = (t[1] as number) - (t[0] as number);
    if (!(t[0] === 0 && top >= max && top - step < max && t.length <= 5 && t.length >= 2 && Number.isInteger(step) && step > 0)) check(false, `ticks for ${max}: ${t.join(' ')}`);
  }
for (let min = 30; min <= 200; min += 3)
  for (let max = min; max <= 240; max += 7) {
    const t = ticksAround(min, max, BPM_STEPS);
    const [low, high] = [t[0] as number, t[t.length - 1] as number];
    const step = (t[1] as number) - low;
    if (!(low <= min && high >= max && min - low < step && t.length >= 2 && t.length <= 5 && t.every((v, i) => v === low + i * step))) check(false, `ticks around ${min}–${max}: ${t.join(' ')}`);
  }
{
  const box = { left: 40, right: 340, top: 10, bottom: 160 };
  const s = scaleFor([0, 100], [0, 50], box);
  same([s.x(0), s.x(100), s.x(50), s.y(0), s.y(50)], [40, 340, 190, 160, 10], 'data fills the plot, up is more');
  const single = scaleFor([5, 5], [0, 0], box);
  same([single.x(5), single.y(0)], [190, 160], 'a single day sits in the middle, a flat axis on the baseline');
  same([nearest([0, 40, 100], 40, s), nearest([0, 40, 100], 175, s), nearest([0, 40, 100], 999, s), nearest([0, 40, 100], -50, s)], [0, 1, 2, 0], 'a touch picks the nearest day, also from outside');
  const pts = [{ x: 0, y: 0 }, { x: 50, y: 25 }];
  same(linePath(pts, s), 'M40.0 160.0L190.0 85.0', 'a line');
  same(linePath(pts, s, true, 100), 'M40.0 160.0H190.0V85.0H340.0', 'steps hold until the next value, then to the edge');
  check(linePath([], s) === '' && !/NaN|Infinity/.test(linePath([{ x: 5, y: 3 }], single)), 'no points and single points draw cleanly');
}

for (const e of errors.slice(0, 40)) console.error(`✖ ${e}`);
console.log(`Progress: ${checks} checks · ${errors.length} errors`);
if (errors.length) process.exit(1);
