/**
 * Guided-session QA: every exercise (alone, inside each skill's prehab routine and in each muscle's
 * Strengthen session) expands into a
 * sane step list — every side, set and spot present, rests only between sets, positive timers,
 * and a plausible total time. Run: npm run check:session
 */
import { dataset, strengthPlan } from '../src/data';
import {
  applyCheckRules,
  buildSession,
  FINDING_MAX_AGE_DAYS,
  lo,
  orderItems,
  sessionSeconds,
  type CheckFinding,
  type RuleContext,
  type SessionItem,
  type SessionStep,
} from '../src/features/session/buildSession';
import { migrateUserState } from '../src/store/migrate';

const errors: string[] = [];
const check = (ok: boolean, msg: string) => {
  if (!ok) errors.push(msg);
};

function verify(label: string, items: SessionItem[], steps: SessionStep[]) {
  check(steps.length > 0, `${label}: no steps`);
  check(steps[0]?.kind === 'work', `${label}: starts with a rest`);
  check(steps[steps.length - 1]?.kind === 'work', `${label}: ends with a rest`);
  for (const [i, s] of steps.entries()) {
    if (s.kind === 'rest') {
      check(s.seconds > 0 && s.seconds <= 120, `${label}: step ${i} rest of ${s.seconds} s`);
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
  console.log(`  Check rules: ${flags} red flags · ${dataset.conditions.filter((c) => c.assessFirst).length} assess-first conditions · ${swaps} swaps`);
}

// ── Saved-state migration (v1 → v2) ──────────────────────────────────────────────────────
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
}

for (const e of errors) console.error(`✖ ${e}`);
console.log(`${sessions} sessions built · ${errors.length} errors`);
if (errors.length) process.exit(1);
