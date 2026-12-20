/**
 * Guided-session QA: every exercise (alone, inside each skill's prehab routine and in each muscle's
 * Strengthen session) expands into a
 * sane step list — every side, set and spot present, rests only between sets, positive timers,
 * and a plausible total time. Run: npm run check:session
 */
import { dataset, strengthPlan } from '../src/data';
import { buildSession, lo, orderItems, sessionSeconds, type SessionItem, type SessionStep } from '../src/features/session/buildSession';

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

for (const e of errors) console.error(`✖ ${e}`);
console.log(`${sessions} sessions built · ${errors.length} errors`);
if (errors.length) process.exit(1);
