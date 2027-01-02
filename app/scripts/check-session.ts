/**
 * Guided-session QA: every exercise (alone, inside each skill's prehab routine, in each muscle's
 * Strengthen session and in every level of every Train track) expands into a
 * sane step list — every side, set and spot present, rests only between sets, positive timers,
 * and a plausible total time. Each of those sessions is also left at every step and continued.
 * Run: npm run check:session
 */
import { TRACK_KINDS, dataset, gearPlan, retestDueAt, strengthGear, strengthPlan, train } from '../src/data';
import {
  applyCheckRules,
  blocksOf,
  buildSession,
  FINDING_MAX_AGE_DAYS,
  lo,
  orderItems,
  sessionSeconds,
  type CheckFinding,
  type RuleContext,
  type SessionItem,
  type SessionStep,
  type WorkStep,
} from '../src/features/session/buildSession';
import { turnLabel, workLabel } from '../src/features/session/labels';
import { entryIn, levelContext, oneExerciseSession, readOneExercise } from '../src/features/exercise/context';
import { BAR_WEIGHTS, WEIGHTS, formatWeight, heavier, lastSets, lighter, readyFor } from '../src/features/session/weights';
import { SAVED_MAX_AGE_DAYS, expiredSaves, fromSaved, placeIn, toSaved, usableSaves, type SavedSession } from '../src/features/session/savedSession';
import { migrateUserState } from '../src/store/migrate';
import type { Exercise, ExerciseId } from '../src/domain/schema';
import type { LoggedSet } from '../src/store/useUserStore';

const errors: string[] = [];
const check = (ok: boolean, msg: string) => {
  if (!ok) errors.push(msg);
};

// ── Leaving and continuing ──────────────────────────────────────────────────────────────────
/** What the player has logged when it reaches step `index`. */
const loggedUpTo = (steps: SessionStep[], index: number): Map<number, LoggedSet> =>
  new Map(
    steps.slice(0, index).flatMap((s, i): [number, LoggedSet][] =>
      s.kind === 'work' ? [[i, { exerciseId: s.exerciseId, n: s.n, ...(s.side ? { side: s.side } : {}), reps: i + 1 }]] : [],
    ),
  );
const HEART = { avg: 100, max: 120, every: 30, line: [90, 0, 110] };
/** Leaves at step `index`; the save goes through JSON as it does on the phone. */
const leaveAt = (steps: SessionStep[], index: number): SavedSession =>
  JSON.parse(JSON.stringify(toSaved({ id: 'rt_t', title: 'T' }, steps, { index, logged: loggedUpTo(steps, index), seconds: 61.4, painBefore: 3, heart: HEART }, 1000))) as SavedSession;

let continued = 0;
/** Left at any step, a session continues at that set (or the set after that rest) with everything done so far. */
function verifyContinue(label: string, steps: SessionStep[]) {
  const names = steps.flatMap((s) => (s.kind === 'work' ? [`${s.exerciseId}|${s.side ?? ''}|${s.n}`] : []));
  check(new Set(names).size === names.length, `${label}: two steps share an exercise, side and number — a saved place would be ambiguous`);
  for (let i = 0; i < steps.length; i++) {
    const want = steps[i]?.kind === 'work' ? i : i + 1;
    const saved = leaveAt(steps, i);
    const back = fromSaved(saved, steps);
    const before = [...loggedUpTo(steps, i)];
    check(back.index === want, `${label}: left at step ${i}, continues at ${back.index} instead of ${want}`);
    check(JSON.stringify([...back.logged]) === JSON.stringify(before), `${label}: left at step ${i}, logged sets changed`);
    const place = placeIn(steps, back.index);
    check(place.at === before.length + 1 && place.of === names.length && place.left > 0, `${label}: left at step ${i}, shown as ${place.at} of ${place.of}`);
    check(saved.at === place.at && saved.of === place.of && saved.left === place.left, `${label}: the Continue card disagrees with the session at step ${i}`);
    check(JSON.stringify(saved.heart) === JSON.stringify(HEART), `${label}: left at step ${i}, the heart rate so far is lost`);
    continued++;
  }
}

function verify(label: string, items: SessionItem[], steps: SessionStep[]) {
  verifyContinue(label, steps);
  check(steps.length > 0, `${label}: no steps`);
  check(steps[0]?.kind === 'work', `${label}: starts with a rest`);
  check(steps[steps.length - 1]?.kind === 'work', `${label}: ends with a rest`);
  for (const [i, s] of steps.entries()) {
    if (s.kind === 'rest') {
      check(s.seconds > 0 && s.seconds <= 150, `${label}: step ${i} rest of ${s.seconds} s`);
      check(steps[i + 1]?.kind === 'work', `${label}: step ${i} rest not followed by work`);
      continue;
    }
    if (s.mode === 'timer') check(s.seconds >= 5 && s.seconds <= 180, `${label}: step ${i} timer ${s.seconds} s`);
    if (s.mode === 'cycle') check(s.reps >= 1 && s.hold >= 1, `${label}: step ${i} cycle ${s.reps}×${s.hold}`);
    check(s.n >= 1 && s.n <= s.of, `${label}: step ${i} is ${s.n} of ${s.of}`);
  }
  // Each exercise: work steps = sides × (spots | sets).
  items.forEach(({ exercise, dosage }, idx) => {
    const work = steps.filter((s) => s.kind === 'work' && s.item === idx);
    const sides = dosage.perSide ? 2 : 1;
    const per = dosage.kind === 'release' ? lo(dosage.spots) : lo(dosage.sets);
    check(work.length === sides * Math.max(1, per), `${label}: ${exercise.id} has ${work.length} work steps, expected ${sides * per}`);
    if (dosage.perSide) {
      check(work.some((w) => w.kind === 'work' && w.side === 'right') && work.some((w) => w.kind === 'work' && w.side === 'left'), `${label}: ${exercise.id} misses a side`);
    }
  });
}

let sessions = 0;
for (const exercise of dataset.exercises) {
  const items = [{ exercise, dosage: exercise.dosage }];
  verify(exercise.id, items, buildSession(items));
  sessions++;
}
for (const skill of dataset.skills) {
  const entries = [...skill.routine.release, ...skill.routine.activeMobility, ...skill.routine.stability];
  const items = orderItems(
    entries.flatMap((e) => {
      const exercise = dataset.exercises.find((x) => x.id === e.exerciseId);
      return exercise ? [{ exercise, dosage: e.dosage ?? exercise.dosage }] : [];
    }),
  );
  check(items.length === entries.length, `${skill.id}: routine references a missing exercise`);
  const steps = buildSession(items);
  verify(skill.id, items, steps);
  const minutes = sessionSeconds(steps) / 60;
  check(minutes > 3 && minutes < 60, `${skill.id}: session lasts ${minutes.toFixed(0)} min`);
  console.log(`  ${skill.name}: ${items.length} exercises · ${steps.length} steps · ~${Math.round(minutes)} min`);
  sessions++;
}

// Every muscle's Strengthen card can start a session (its drills, or the ones to train instead).
let strengthSessions = 0;
let longest = { id: '', minutes: 0 };
for (const s of dataset.structures) {
  if (s.kind !== 'muscle') continue;
  const plan = strengthPlan(s.id);
  const drills = plan.drills.length ? plan.drills : plan.instead;
  if (!drills.length) continue;
  check(drills.every((e) => !(e.category === 'stability' && e.trains.some((q) => q === 'power' || q === 'cardio'))), `st_${s.id}: a jump, an explosive pull or conditioning to rebuild a muscle with`);
  const loaded = plan.drills.map((e) => e.category === 'stability' && !!e.weight);
  check(!loaded.includes(true) || !loaded.slice(loaded.indexOf(true)).includes(false), `st_${s.id}: a drill that needs dumbbells comes before one that doesn't`);
  const items = orderItems(drills.map((exercise) => ({ exercise, dosage: exercise.dosage })));
  const steps = buildSession(items);
  verify(`st_${s.id}`, items, steps);
  const minutes = sessionSeconds(steps) / 60;
  check(minutes > 0.5 && minutes < 45, `st_${s.id}: session lasts ${minutes.toFixed(0)} min`);
  if (minutes > longest.minutes) longest = { id: s.id, minutes };
  strengthSessions++;
  sessions++;
}
console.log(`  Strengthen: ${strengthSessions} muscles can start a session · longest ${longest.id} ~${Math.round(longest.minutes)} min`);

// The same with the equipment at hand: one kind, or any two.
let gearSessions = 0;
for (const s of dataset.structures) {
  if (s.kind !== 'muscle') continue;
  const kinds = strengthGear(s.id).map((c) => c.gear);
  for (const a of kinds)
    for (const b of kinds.slice(kinds.indexOf(a))) {
      const drills = gearPlan(s.id, [a, b]);
      if (!drills.length) continue;
      const label = `st_${s.id}~${a === b ? a : `${a}.${b}`}`;
      const items = orderItems(drills.map((exercise) => ({ exercise, dosage: exercise.dosage })));
      const steps = buildSession(items);
      verify(label, items, steps);
      const minutes = sessionSeconds(steps) / 60;
      check(minutes > 0.5 && minutes < 45, `${label}: session lasts ${minutes.toFixed(0)} min`);
      gearSessions++;
      sessions++;
    }
}
console.log(`  With the equipment at hand: ${gearSessions} more`);

// ── Train tab: every level of every track, and each kind's combined session ─────────────
{
  let levels = 0;
  let longestLevel = { id: '', minutes: 0 };
  for (const track of dataset.tracks) {
    for (const lv of track.levels) {
      const plan = train.plan(track.id, lv.level);
      check(!!plan && plan.level.level === lv.level, `${track.id} L${lv.level}: no plan`);
      if (!plan) continue;
      check(plan.items.length === lv.exercises.length, `${track.id} L${lv.level}: references a missing exercise`);
      const items = orderItems(plan.items);
      check(track.kind !== 'hybrid' || items.every((x, k) => x === plan.items[k]), `${track.id} L${lv.level}: the session changes the order on the page`);
      const steps = buildSession(items);
      verify(`${track.id} L${lv.level}`, items, steps);
      const minutes = sessionSeconds(steps) / 60;
      check(track.kind === 'hybrid' ? minutes > 18 && minutes < 45 : minutes > 2 && minutes < 30, `${track.id} L${lv.level}: session lasts ${minutes.toFixed(0)} min`);
      if (minutes > longestLevel.minutes) longestLevel = { id: `${track.id} L${lv.level}`, minutes };
      levels++;
      sessions++;
    }
    // Every answer of the level test lands on a level the track has.
    for (const o of track.test.options) check(track.levels.some((l) => l.level === o.level), `${track.id}: test answer "${o.label}" → missing level ${o.level}`);
    const due = retestDueAt(track, 0);
    check(due === track.retestWeeks * 7 * 24 * 3600 * 1000, `${track.id}: retest date`);
  }
  // Combined session per kind: nothing tested → empty; everything at level 2 → each exercise once.
  for (const { kind, days } of TRACK_KINDS) {
    if (days) continue;
    check(train.kindPlan(kind, {}).items.length === 0, `tk_${kind}: untested tracks must not run`);
    const all = Object.fromEntries(dataset.tracks.filter((t) => t.kind === kind).map((t) => [t.id, { level: 2 as const }]));
    const { plans, items } = train.kindPlan(kind, all);
    check(plans.length === Object.keys(all).length && plans.length > 0, `tk_${kind}: plans for every tested track`);
    check(new Set(items.map((i) => i.exercise.id)).size === items.length, `tk_${kind}: an exercise appears twice`);
    const steps = buildSession(orderItems(items.map(({ exercise, dosage }) => ({ exercise, dosage }))));
    const minutes = sessionSeconds(steps) / 60;
    check(minutes > 3 && minutes < 75, `tk_${kind}: session lasts ${minutes.toFixed(0)} min`);
    console.log(`  Train · ${kind}: ${plans.length} tracks at level 2 → ${items.length} exercises · ~${Math.round(minutes)} min`);
    sessions++;
  }
  check(train.plan('tr_missing', 1) === null, 'unknown track gives no plan');
  console.log(`  Train: ${dataset.tracks.length} tracks · ${levels} level sessions · longest ${longestLevel.id} ~${Math.round(longestLevel.minutes)} min`);
}

// ── Supersets, circuits and the days that take turns ────────────────────────────────────────
{
  const ids = ['ex_str_db_floor_press', 'ex_str_incline_pushup', 'ex_eng_burpee', 'ex_eng_high_knees', 'ex_iso_forearm_plank', 'ex_str_db_row'];
  const [press, push, burpee, knees, plank, row] = ids.map((id) => dataset.exercises.find((e) => e.id === id)!) as [Exercise, Exercise, Exercise, Exercise, Exercise, Exercise];
  const r = (sets: number, restSec: number, perSide = false) => ({ kind: 'reps', sets, reps: { min: 8, max: 12 }, perSide, restSec }) as const;
  const w = { kind: 'hold', sets: 2, holdSec: 30, perSide: false, restSec: 30, moving: true } as const;
  const tell = (steps: SessionStep[]) => steps.map((s) => (s.kind === 'rest' ? `${s.reason} ${s.seconds}` : `${s.exerciseId.split('_').pop()}${s.side ? s.side[0] : ''}${s.n}`)).join(' · ');
  const superset = buildSession([
    { exercise: press, dosage: r(3, 60), block: 'A' },
    { exercise: push, dosage: r(2, 75), block: 'A' },
    { exercise: row, dosage: r(1, 60, true), block: 'B' },
  ]);
  check(
    tell(superset) === 'press1 · turn 15 · pushup1 · turn 75 · press2 · turn 15 · pushup2 · turn 75 · press3 · exercise 60 · rowr1 · side 5 · rowl1',
    `superset: ${tell(superset)}`,
  );
  const circuit = buildSession([burpee, knees, plank].map((exercise) => ({ exercise, dosage: w, block: 'C' })));
  check(tell(circuit) === 'burpee1 · turn 30 · knees1 · turn 30 · plank1 · turn 30 · burpee2 · turn 30 · knees2 · turn 30 · plank2', `circuit: ${tell(circuit)}`);
  const at = (steps: SessionStep[], i: number) => steps.filter((s) => s.kind === 'work')[i] as WorkStep;
  check(workLabel(at(superset, 1)) === 'Set 1 of 2' && turnLabel(at(superset, 1)) === 'Superset 2 of 2' && turnLabel(at(superset, 5)) === null, 'a superset is told as sets, and which of its exercises this is');
  check(workLabel(at(circuit, 4)) === 'Round 2 of 2' && turnLabel(at(circuit, 4)) === 'Station 2 of 3' && at(circuit, 4).mode === 'timer' && (at(circuit, 4) as { moving?: boolean }).moving === true, 'a circuit is told as rounds and stations');
  check(JSON.stringify(blocksOf([{ block: 'A' }, { block: 'A' }, {}, {}, { block: 'A' }])) === '[[0,1],[2],[3],[4]]', 'only neighbours are done in turns, and nothing without a letter');
  // An exercise taken out by a check leaves the rest of its circuit as it is.
  const two = buildSession([burpee, plank].map((exercise) => ({ exercise, dosage: w, block: 'C' })));
  check(tell(two) === 'burpee1 · turn 30 · plank1 · turn 30 · burpee2 · turn 30 · plank2', 'a circuit without one station goes on in turns');

  // Whose turn it is.
  const DAY = 86_400_000;
  const now = 1000 * DAY;
  const all = Object.fromEntries(dataset.tracks.map((t) => [t.id, { level: 2 as const }]));
  const done = (id: string, daysAgo: number, share = 1) => ({ sourceId: id, completedAt: now - daysAgo * DAY, of: 10, sets: Array.from({ length: 10 }, (_, i): LoggedSet => ({ exerciseId: press.id, n: i + 1, ...(i < share * 10 ? { reps: 8 } : { skipped: true }) })) });
  const order = dataset.tracks.filter((t) => t.kind === 'hybrid').map((t) => t.id);
  const next = (sessions: ReturnType<typeof done>[], levels: Parameters<typeof train.days>[1] = all) => train.days('hybrid', levels, sessions, now);
  check(order.length === 4 && next([]).next?.track.id === order[0] && next([]).recent === 0 && next([]).last === undefined, 'never trained: the first day');
  check(next([], {}).next?.track.id === order[0] && next([], {}).next?.plan === null, 'no level yet: the first day, without a plan');
  check(next([done(order[0]!, 1)]).next?.track.id === order[1], 'after day 1 comes day 2');
  check(next([done(order[3]!, 0), done(order[2]!, 2), done(order[0]!, 3), done(order[1]!, 5)]).next?.track.id === order[1], 'the one trained longest ago is next');
  check(next([done(order[0]!, 1), done(order[1]!, 2), done(order[2]!, 3), done(order[3]!, 4), done(order[0]!, 9)]).next?.track.id === order[3], 'a day done twice counts from the last time');
  check(next([done(order[0]!, 1, 0.4)]).next?.track.id === order[0] && next([done(order[0]!, 1, 0.5)]).next?.track.id === order[1], 'a session left before half of it doesn’t count');
  const week = next([done(order[0]!, 1), done(order[1]!, 6.9), done(order[2]!, 7), done('tr_str_push', 1)]);
  check(week.recent === 2 && week.last === now - DAY && week.days[2]?.lastDone === now - 7 * DAY, 'seven days, and only this program’s days');

  // Dumbbells.
  check(WEIGHTS.every((kg, i) => i === 0 || kg > (WEIGHTS[i - 1] as number)), 'weights go up');
  check(heavier(undefined) === 5 && heavier(10) === 11 && heavier(50) === 50 && heavier(12.2) === 12.5 && lighter(1) === undefined && lighter(12.5) === 12 && lighter(undefined) === undefined, 'one dumbbell up or down');
  check(BAR_WEIGHTS.every((kg, i) => i === 0 || kg > (BAR_WEIGHTS[i - 1] as number)) && BAR_WEIGHTS[BAR_WEIGHTS.length - 1] === 300, 'so do loaded bars, to 300 kg');
  check(heavier(undefined, 'bar') === 20 && heavier(20, 'bar') === 22.5 && heavier(200, 'bar') === 205 && heavier(300, 'bar') === 300 && lighter(20, 'bar') === 17.5 && lighter(5, 'bar') === undefined, 'a bar starts empty and goes up by a small plate a side');
  check(formatWeight(12.5) === '12.5 kg' && formatWeight(60, 'bar') === '60 kg' && formatWeight(12, 'each') === '12 kg each' && formatWeight(12, 'one') === '12 kg', 'weights in words');
  const set = (n: number, reps: number, kg?: number, more: Partial<LoggedSet> = {}): LoggedSet => ({ exerciseId: press.id, n, reps, ...(kg ? { kg } : {}), ...more });
  const log = [{ sets: [set(1, 12, 10, { skipped: true })] }, {}, { sets: [set(1, 12, 10), set(2, 12, 10), { ...set(3, 9), exerciseId: push.id }] }, { sets: [set(1, 5, 9)] }];
  check(lastSets(log, press.id).length === 2 && lastSets(log, push.id)[0]?.reps === 9 && lastSets(log, row.id).length === 0, 'last time is the newest session with a set of it');
  const target = { min: 8, max: 12 };
  check(readyFor([set(1, 12, 10), set(2, 12, 10)], target, 2) === 11, 'every set at the top: one heavier');
  check(readyFor([set(1, 12, 10), set(2, 11, 10)], target, 2) === undefined && readyFor([set(1, 12, 10)], target, 2) === undefined, 'a rep or a set short: not yet');
  check(readyFor([set(1, 12), set(2, 12)], target, 2) === undefined && readyFor([set(1, 12, 10), set(2, 12, 12)], target, 2) === undefined && readyFor([set(1, 15, 50)], 12, 1) === undefined && readyFor([], target, 0) === undefined, 'no weight, mixed weights or the heaviest one: nothing to say');
  console.log('  Hybrid: supersets, circuits, whose turn it is, and when to go heavier');
}

// ── Check rules (applyCheckRules) on real red flags and conditions ──────────────────────
{
  const now = Date.parse('2026-12-20T12:00:00Z');
  const ctx: RuleContext = {
    now,
    regionOf: (id) => dataset.structures.find((x) => x.id === id)?.regionId,
    exercise: (id) => dataset.exercises.find((x) => x.id === id),
  };
  const all = orderItems(dataset.exercises.map((exercise) => ({ exercise, dosage: exercise.dosage })));
  const touchesRegion = (item: SessionItem, regions: Set<string>) => item.exercise.targets.structureIds.some((id) => regions.has(ctx.regionOf(id) ?? ''));
  let flags = 0;
  for (const flag of dataset.redFlags) {
    const f: CheckFinding = { subjectId: 'pz_test', subjectName: 'test', completedAt: now - 86_400_000, stoppedBy: flag, assessFirst: null };
    const r = applyCheckRules(all, [f], ctx);
    const regions = new Set<string>(flag.regionIds);
    check(r.items.every((i) => !touchesRegion(i, regions)), `${flag.id}: a session still loads a flagged region`);
    check(r.items.length + r.changes.length === all.length, `${flag.id}: exercises lost without a reason`);
    check(r.changes.every((c) => c.kind === 'skipped' && c.reason.length > 0), `${flag.id}: a change without a reason`);
    // Stale findings change nothing.
    const stale = applyCheckRules(all, [{ ...f, completedAt: now - (FINDING_MAX_AGE_DAYS + 1) * 86_400_000 }], ctx);
    check(stale.changes.length === 0 && stale.items.length === all.length, `${flag.id}: a stale finding still changes sessions`);
    flags++;
  }
  let swaps = 0;
  for (const cond of dataset.conditions.filter((c) => c.assessFirst)) {
    const f: CheckFinding = { subjectId: 'pz_test', subjectName: 'test', completedAt: now, stoppedBy: null, assessFirst: cond };
    const r = applyCheckRules(all, [f], ctx);
    const targets = new Set<string>(cond.structureIds);
    const allowed = new Set<string>(cond.exerciseIds);
    check(
      r.items.every((i) => allowed.has(i.exercise.id) || !i.exercise.targets.structureIds.some((id) => targets.has(id))),
      `${cond.id}: an exercise for its structures was kept`,
    );
    check(new Set(r.items.map((i) => i.exercise.id)).size === r.items.length, `${cond.id}: a swap duplicated an exercise`);
    const steps = buildSession(r.items);
    if (r.items.length) verify(`rules ${cond.id}`, r.items, steps);
    swaps += r.changes.filter((c) => c.kind === 'replaced').length;
    // The check's own plan is never rewritten by its own assess-first result.
    const own = applyCheckRules(all, [f], { ...ctx, planSubjectId: 'pz_test' });
    check(own.changes.length === 0, `${cond.id}: a check plan was rewritten by its own result`);
  }
  // The swap path, on a real condition given real exercises to swap in.
  {
    const base = dataset.conditions[0]!;
    const targetIds = new Set<string>(base.structureIds);
    const swapIns = dataset.exercises.filter((e) => !e.targets.structureIds.some((id) => targetIds.has(id))).slice(0, 2);
    const hit = all.filter((i) => i.exercise.targets.structureIds.some((id) => targetIds.has(id))).slice(0, 3);
    const cond = { ...base, assessFirst: true, exerciseIds: swapIns.map((e) => e.id) };
    const r = applyCheckRules(hit, [{ subjectId: 'pz_t', subjectName: 't', completedAt: now, stoppedBy: null, assessFirst: cond }], ctx);
    const replaced = r.changes.filter((c) => c.kind === 'replaced');
    check(hit.length > 0 && replaced.length === Math.min(hit.length, swapIns.length), `swap: ${replaced.length} of ${hit.length} replaced`);
    check(r.changes.length === hit.length, 'swap: every targeted exercise is replaced or skipped with a reason');
    check(r.items.every((i) => swapIns.some((e) => e.id === i.exercise.id)), 'swap: only swap-ins remain');
    swaps += replaced.length;
  }
  // A day with its own order keeps it: what is swapped in takes the place, and release work goes first, in no block.
  {
    const base = dataset.conditions[0]!;
    const plan = train.plan('tr_hyb_push', 2)!.items as SessionItem[];
    const loads = (i: SessionItem, id: string) => i.exercise.targets.structureIds.some((x) => x === id);
    // An exercise done in turns with another, and a structure that nothing else on this day loads.
    const [out, only] = plan.filter((x) => plan.filter((i) => i.block === x.block).length > 1).flatMap((x) => x.exercise.targets.structureIds.filter((id) => plan.every((i) => i === x || !loads(i, id))).map((id) => [x, id] as const))[0]!;
    const rule = (swap: Exercise) => {
      const finding: CheckFinding = { subjectId: 'pz_t', subjectName: 't', completedAt: now, stoppedBy: null, assessFirst: { ...base, assessFirst: true, structureIds: [only], exerciseIds: [swap.id] } };
      return applyCheckRules(plan, [finding], ctx).items;
    };
    const free = (category: Exercise['category']) => dataset.exercises.find((e) => e.category === category && !plan.some((i) => i.exercise.id === e.id) && !e.targets.structureIds.includes(only))!;
    const [drill, mobility, release] = [free('stability'), free('active_mobility'), free('release')];
    const ids = (items: readonly SessionItem[]) => items.map((i) => `${i.exercise.id}/${i.block ?? '-'}`).join(' ');
    for (const swap of [drill, mobility]) check(ids(rule(swap)) === ids(plan.map((i) => (i === out ? { ...i, exercise: swap } : i))), `${swap.id} takes the place in the superset: ${ids(rule(swap))}`);
    check(ids(rule(release)) === ids([{ exercise: release, dosage: release.dosage }, ...plan.filter((i) => i !== out)]), `${release.id} goes first, on its own: ${ids(rule(release))}`);
  }
  console.log(`  Check rules: ${flags} red flags · ${dataset.conditions.filter((c) => c.assessFirst).length} assess-first conditions · ${swaps} swaps`);
}

// ── Saved-state migration (v1 → v2 → v3; v4 is in check-progress.ts) ─────────────────────
{
  const v1 = {
    favorites: ['mus_supraspinatus'],
    recent: [],
    routines: [{ id: 'rt_x', name: 'My Prehab', items: [], createdAt: 1, updatedAt: 1 }],
    activeRoutineId: 'rt_x',
    sessions: [{ sourceId: 'rt_x', completedAt: 5, seconds: 300 }, { bogus: true }],
    checks: { mus_supraspinatus: { answers: { side: 'right' }, completedAt: 7 } },
  };
  const m = migrateUserState(v1, 1);
  check(m.sessions.length === 1 && m.sessions[0]?.seconds === 300, 'migration keeps v1 sessions and drops malformed ones');
  check(m.routines.length === 1 && m.activeRoutineId === 'rt_x', 'migration keeps routines');
  check(Object.keys(m.checks).length === 1 && JSON.stringify(m.checkHistory) === '{}', 'migration keeps checks, starts an empty history');
  const empty = migrateUserState(undefined, 0);
  check(empty.sessions.length === 0 && empty.activeRoutineId === null && Object.keys(empty.checkHistory).length === 0, 'migration of nothing gives defaults');
  const junk = migrateUserState({ sessions: 'x', checks: [], checkHistory: { a: 'y' } }, 1);
  check(junk.sessions.length === 0 && Object.keys(junk.checks).length === 0 && junk.checkHistory.a?.length === 0, 'migration survives malformed data');
  check(JSON.stringify(m.trackLevels) === '{}' && JSON.stringify(empty.trackLevels) === '{}', 'migration starts empty track levels');
  const v2 = { ...v1, checkHistory: {}, trackLevels: { tr_flex_pike: { level: 2, updatedAt: 9, testedAt: 9 }, tr_bad: { level: 7, updatedAt: 1 }, tr_worse: 'x' } };
  const m3 = migrateUserState(v2, 2);
  check(m3.trackLevels.tr_flex_pike?.level === 2 && m3.trackLevels.tr_flex_pike?.testedAt === 9, 'migration keeps valid track levels');
  check(!('tr_bad' in m3.trackLevels) && !('tr_worse' in m3.trackLevels), 'migration drops malformed track levels');
}

// ── Continuing after the routine changed, and old or broken saves ───────────────────────────
{
  const three = dataset.exercises.filter((e) => e.dosage.kind !== 'release' && lo(e.dosage.sets) >= 2).slice(0, 4).map((exercise) => ({ exercise, dosage: exercise.dosage }));
  const [a, b, c, d] = three as [SessionItem, SessionItem, SessionItem, SessionItem];
  const steps = buildSession([a, b, c]);
  const idOf = (list: SessionStep[], i: number) => (list[i] as SessionStep).exerciseId;
  const secondOfB = steps.findIndex((s) => s.kind === 'work' && s.exerciseId === b.exercise.id && s.n === 2);
  const saved = leaveAt(steps, secondOfB);
  const setsOf = (id: string) => saved.sets.filter((x) => x.exerciseId === id).length;
  check(saved.seconds === 61 && saved.painBefore === 3 && setsOf(a.exercise.id) > 0 && setsOf(b.exercise.id) > 0, 'saving keeps time, pain and every set');

  const added = buildSession([d, a, b, c]);
  const r1 = fromSaved(saved, added);
  const at1 = added[r1.index];
  check(at1?.kind === 'work' && at1.exerciseId === b.exercise.id && at1.n === 2 && r1.logged.size === saved.sets.length, 'an exercise added in front: continues at the same set, nothing lost');

  const removedDone = buildSession([b, c]);
  const r2 = fromSaved(saved, removedDone);
  check(idOf(removedDone, r2.index) === b.exercise.id && r2.logged.size === setsOf(b.exercise.id), 'a finished exercise removed: continues at the same set');

  const removedCurrent = buildSession([a, c]);
  const r3 = fromSaved(saved, removedCurrent);
  const at3 = removedCurrent[r3.index];
  check(at3?.kind === 'work' && at3.exerciseId === c.exercise.id && at3.n === 1 && r3.logged.size === setsOf(a.exercise.id), 'the current exercise removed: continues at the first set not done');

  const onlyDone = buildSession([a]);
  const r4 = fromSaved(saved, onlyDone);
  check(r4.index === onlyDone.length - 1 && onlyDone[r4.index]?.kind === 'work', 'only finished exercises left: opens on the last set');

  // "Previous" back to an earlier set, then leave: that set comes back, and the later ones stay logged.
  const back = toSaved({ id: 'rt_t', title: 'T' }, steps, { index: 0, logged: loggedUpTo(steps, secondOfB), seconds: 5 }, 1);
  const r5 = fromSaved(back, steps);
  check(r5.index === 0 && r5.logged.size === loggedUpTo(steps, secondOfB).size && back.painBefore === undefined, 'left after going back: continues at that set');

  const day = 86_400_000;
  const now = 100 * day;
  const old = { ...saved, sourceId: 'rt_old', savedAt: now - SAVED_MAX_AGE_DAYS * day - 1 };
  const fresh = { ...saved, sourceId: 'rt_fresh', savedAt: now - 2 * day };
  const newest = { ...saved, sourceId: 'rt_new', savedAt: now - 1 };
  const stored = { rt_old: old, rt_fresh: fresh, rt_new: newest, bad: null, worse: { sourceId: 'x' }, worst: 'x' } as never;
  check(usableSaves(stored, now).map((x) => x.sourceId).join() === 'rt_new,rt_fresh', 'saves: newest first, without the expired and the malformed');
  check(expiredSaves(stored, now).map((x) => x.sourceId).join() === 'rt_old', 'saves: the expired ones move on to the history, never the malformed');
  check(usableSaves(null, now).length === 0 && usableSaves(undefined, now).length === 0 && expiredSaves(null, now).length === 0, 'saves: nothing stored is an empty list');
  console.log(`  Continue: ${continued} places left and picked up again · edited routines · expired and malformed saves`);
}

// ── One exercise, from every plan it is part of ─────────────────────────────────────────────
{
  const dose = (d: unknown) => JSON.stringify(d);
  let contexts = 0;
  const from = (context: string, exerciseId: ExerciseId, expected: unknown, note: string | undefined) => {
    contexts++;
    const entry = entryIn(context, exerciseId, []);
    check(!!entry && dose(entry.dosage) === dose(expected) && entry.note === note && entry.label.length > 3, `${exerciseId} opened from ${context} shows that plan's dose and note`);
    const id = oneExerciseSession(exerciseId, context);
    const back = readOneExercise(id);
    check(/^[\w~-]+$/.test(id) && back.id === exerciseId && back.context === context, `${id} is a route parameter that reads back`);
  };
  for (const e of dataset.exercises) {
    sessions++;
    check(buildSession([{ exercise: e, dosage: e.dosage }]).some((s) => s.kind === 'work'), `${e.id} runs on its own`);
    check(readOneExercise(oneExerciseSession(e.id)).id === e.id && entryIn(undefined, e.id, []) === null, `${e.id} on its own has no plan`);
  }
  for (const t of dataset.tracks) for (const l of t.levels) for (const x of l.exercises) from(levelContext(t.id, l.level), x.exerciseId, x.dosage ?? dataset.exercises.find((e) => e.id === x.exerciseId)?.dosage, x.note);
  for (const k of dataset.skills)
    for (const x of [...k.routine.release, ...k.routine.activeMobility, ...k.routine.stability]) from(k.id, x.exerciseId, x.dosage ?? dataset.exercises.find((e) => e.id === x.exerciseId)?.dosage, x.note);
  const mine = { id: 'rt_a', name: 'Mine', items: [{ exerciseId: 'ex_str_pullup' as ExerciseId, addedAt: 1, dosage: { kind: 'reps', sets: 9, reps: 1, perSide: false } as const }], createdAt: 1, updatedAt: 1 };
  check(entryIn('rt_a', 'ex_str_pullup', [mine])?.dosage.kind === 'reps' && entryIn('rt_a', 'ex_str_dip', [mine]) === null && entryIn('rt_gone', 'ex_str_pullup', [mine]) === null, 'a routine gives the dose of its own exercises only');
  check(entryIn('tr_gone~2', 'ex_str_pullup', []) === null && entryIn('tr_str_pull~9', 'ex_str_dip', []) === null, 'a plan that is gone falls back to the general dose');
  console.log(`  One exercise: ${dataset.exercises.length} on their own · ${contexts} from a track level or skill`);
}

for (const e of errors) console.error(`✖ ${e}`);
console.log(`${sessions} sessions built · ${errors.length} errors`);
if (errors.length) process.exit(1);
