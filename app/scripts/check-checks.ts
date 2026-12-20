/**
 * Guided-check QA: walks scripted answer sets through the engine and asserts where they land —
 * the question flow, stops on red flags, the ranked source, the driver verdicts and the plan.
 * Also walks every structure and pain zone with neutral answers to make sure each check finishes.
 * Run: npm run check:checks
 */
import { anatomy, check, dataset, type Answers, type CheckSubjectId } from '../src/data';
import { buildSession, sessionSeconds } from '../src/features/session/buildSession';

let failures = 0;
const ok = (cond: boolean, what: string) => {
  console.log(`${cond ? '✔' : '✖'} ${what}`);
  if (!cond) failures++;
};

/** Answer with `script` where it has an entry; otherwise with `fallback(question)`. */
function run(subject: CheckSubjectId, script: Record<string, string>, fallback: (q: NonNullable<ReturnType<typeof check.walk>>['next'] & object) => string) {
  const answers: Record<string, string> = {};
  const order: string[] = [];
  for (let i = 0; i < 60; i++) {
    const w = check.walk(subject, answers);
    if (!w) throw new Error(`no walk for ${subject}`);
    if (!w.next) return { walk: w, answers: answers as Answers, order };
    const q = w.next;
    const a = script[q.id] ?? fallback(q);
    if (!q.options.some((o) => o.id === a)) throw new Error(`${subject}: "${a}" is not an option of ${q.id}`);
    answers[q.id] = a;
    order.push(q.id);
  }
  throw new Error(`${subject}: the check never finished`);
}
const neutral = (q: { stage: string; options: { id: string }[] }) =>
  q.stage === 'safety' ? 'none' : q.stage === 'where' ? (q.options[0]?.id ?? 'other') : q.stage === 'side' ? 'right' : (q.options.find((o) => o.id === 'skip' || o.id === 'none')?.id ?? q.options[0]!.id);

// 1 · The supraspinatus case from the chain screen: top-of-shoulder-blade pain, painful arc,
//     its own trigger point reproduces it, and only the lower-trap test fails.
{
  const r1 = run(
    'mus_supraspinatus',
    { side: 'left', safety: 'none', where: 'pz_suprascapular', pv_side_raise: 'mid', pv_full_can: 'pain', pv_cross_body: 'no', pv_neck_tilt_away: 'no', pv_look_up_over: 'no' },
    (q) => (q.stage === 'press' ? (q.trp.structureId === 'mus_supraspinatus' ? 'yes' : 'no') : q.stage === 'drivers' ? (q.id === 'as_lower_trap_lift' ? 'fail' : 'pass') : neutral(q)),
  );
  const res = check.result('mus_supraspinatus', r1.answers)!;
  ok(r1.order.slice(0, 3).join() === 'side,safety,where', 'asks side → safety → where first');
  ok(r1.order.filter((id) => id.startsWith('pv_')).length === 5, 'asks five movement questions');
  ok(r1.order.includes('press:trp_lower_trap'), 'presses the lower-trap point that refers to the top of the shoulder blade');
  ok(r1.order.indexOf('press:trp_supraspinatus_medial') < r1.order.indexOf('press:trp_lower_trap'), 'presses the muscle the check was opened from first');
  ok(res.sources[0]?.id === 'mus_supraspinatus' && res.sources[0].verdict === 'likely', 'supraspinatus comes out as the likely source');
  ok(res.driverOf?.id === 'mus_supraspinatus', 'checks the supraspinatus’ own drivers without asking (clear winner)');
  ok(!r1.order.includes('as_scap_dyskinesis'), 'one test per driver: the shared scapular test isn’t asked');
  ok(res.drivers[0]?.cause.id === 'mus_lower_trapezius' && res.drivers[0].verdict === 'likely', 'the lower trapezius is the likely driver');
  ok(res.drivers.filter((d) => d.verdict === 'unlikely').length === 4, 'the four drivers that passed are marked unlikely');
  ok(res.side === 'left', 'remembers the side');
  const ids = res.items.map((i) => i.exercise.id);
  ok(ids.includes('ex_rel_supraspinatus_ball') && ids.includes('ex_stab_prone_y_raise'), 'plan: release the supraspinatus + train the lower trap');
  ok(!ids.includes('ex_stab_pushup_plus'), 'plan leaves out the drivers that tested negative');
  ok(new Set(ids).size === ids.length, 'plan has no duplicates');
  const cat = res.items.map((i) => i.exercise.category);
  ok(cat.join() === [...cat].sort((a, b) => ['release', 'active_mobility', 'stability'].indexOf(a) - ['release', 'active_mobility', 'stability'].indexOf(b)).join(), 'plan runs release → mobility → stability');
}

// 2 · Same complaint but the neck: looking up over the shoulder reproduces it, nothing else does.
{
  const r = run(
    'mus_supraspinatus',
    { side: 'right', safety: 'none', where: 'pz_suprascapular', pv_side_raise: 'no', pv_full_can: 'no', pv_cross_body: 'no', pv_neck_tilt_away: 'no', pv_look_up_over: 'local' },
    (q) => (q.stage === 'press' ? 'no' : neutral(q)),
  );
  const res = check.result('mus_supraspinatus', r.answers)!;
  ok(res.sources[0]?.id === 'cd_neck', 'neck movement + negative muscle tests → the neck is the likely source');
  ok(res.drivers.length === 0 && res.plan.length === 1 && res.plan[0]?.key === 'calm' && res.items.some((i) => i.exercise.id === 'ex_stab_chin_nod'), 'no muscle drivers or release; the plan is the neck care');
}

// 3 · Stops: a red flag at the safety screen, and arm tingling on a neck movement.
{
  const r = run('mus_upper_trapezius', { side: 'right', safety: 'rf_neuro' }, neutral);
  ok(r.walk.stoppedBy?.id === 'rf_neuro' && r.order.length === 2, 'a red flag at the safety screen stops the check');
  const r2 = run('mus_upper_trapezius', { side: 'right', safety: 'none', where: 'pz_posterolateral_neck', pv_neck_tilt_away: 'arm' }, neutral);
  ok(r2.walk.stoppedBy?.id === 'rf_neuro', 'tingling down the arm on a neck movement stops the check');
  ok(check.result('mus_upper_trapezius', r2.answers)!.plan.length === 0, 'a stopped check gives no plan');
}

// 4 · A frozen-shoulder pattern ends with “get it assessed”, not a self-treatment plan.
{
  const r = run(
    'mus_subscapularis',
    { side: 'right', safety: 'none', where: 'pz_posterior_shoulder', pv_turn_out: 'stuck', pv_hand_up_back: 'front', pv_cross_body: 'no' },
    (q) => (q.stage === 'press' ? 'skip' : neutral(q)),
  );
  const res = check.result('mus_subscapularis', r.answers)!;
  ok(res.assessFirst?.id === 'cd_stiff_shoulder' && res.plan.length === 0, 'a blocked turn-out → assess first, no plan');
}

// 5 · Opened from a pain zone: the press list follows its referral sources; picking a source asks its drivers.
{
  const r = run('pz_neck_shoulder_angle', { side: 'right', safety: 'none', pv_look_into_armpit: 'angle' }, (q) =>
    q.stage === 'press' ? (q.trp.structureId === 'mus_levator_scapulae' ? 'yes' : 'no') : q.stage === 'drivers' ? 'fail' : neutral(q),
  );
  const res = check.result('pz_neck_shoulder_angle', r.answers)!;
  ok(!r.order.includes('where'), 'a zone check skips “where”');
  ok(res.sources[0]?.id === 'mus_levator_scapulae', 'levator stretch + its point → levator scapulae');
  ok(res.driverOf?.id === 'mus_levator_scapulae' && res.drivers[0]?.cause.id === 'mus_lower_trapezius', 'its driver (weak lower trap) is tested');
}

// 6 · Skipping a driver's own test falls back to its next test.
{
  const r = run(
    'mus_supraspinatus',
    { side: 'right', safety: 'none', where: 'other', as_serratus_raise: 'skip' },
    (q) => (q.stage === 'press' ? 'yes' : q.stage === 'drivers' ? 'pass' : neutral(q)),
  );
  ok(r.order.includes('as_scap_dyskinesis'), 'skipping the serratus test asks the shared scapular test instead');
}

// 7 · Every structure and zone: a neutral run finishes and never asks the same thing twice.
{
  let walks = 0;
  const bad: string[] = [];
  for (const id of [...dataset.structures.map((s) => s.id), ...dataset.painZones.map((z) => z.id)] as CheckSubjectId[]) {
    for (const mode of ['neutral', 'yes'] as const) {
      try {
        const r = run(id, {}, (q) => (mode === 'yes' && (q.stage === 'press' || q.stage === 'movement') ? q.options[0]!.id : q.stage === 'drivers' && mode === 'yes' ? 'fail' : neutral(q)));
        walks++;
        if (new Set(r.order).size !== r.order.length) bad.push(`${id}: repeats a question`);
        if (r.order.length > 20) bad.push(`${id}: ${r.order.length} questions`);
        const res = check.result(id, r.answers);
        if (!res) bad.push(`${id}: no result`);
      } catch (e) {
        bad.push(`${id} (${mode}): ${(e as Error).message}`);
      }
    }
  }
  ok(bad.length === 0, `${walks} walks over every structure and zone finish cleanly${bad.length ? `: ${bad.slice(0, 5).join(' | ')}` : ''}`);
  const longest = Math.max(
    ...[...dataset.structures.map((s) => s.id), ...dataset.painZones.map((z) => z.id)].map(
      (id) => run(id as CheckSubjectId, {}, (q) => (q.stage === 'drivers' ? 'pass' : q.stage === 'press' || q.stage === 'movement' ? q.options[0]!.id : neutral(q))).order.length,
    ),
  );
  console.log(`  longest check: ${longest} questions`);
  void anatomy;
}

// 8 · Plans stay short enough to do: every "everything positive" run builds a session under 25 min.
{
  let worst = { id: '', min: 0 };
  for (const id of dataset.structures.map((s) => s.id) as CheckSubjectId[]) {
    const r = run(id, {}, (q) => (q.stage === 'drivers' ? 'fail' : q.stage === 'press' ? 'yes' : q.stage === 'movement' ? (q.options.find((o) => !o.id.match(/^(no|skip|arm|dizzy|stuck|all)$/))?.id ?? 'skip') : neutral(q)));
    const res = check.result(id, r.answers)!;
    const min = sessionSeconds(buildSession(res.items)) / 60;
    if (min > worst.min) worst = { id, min };
  }
  ok(worst.min <= 25, `longest plan is ${worst.min.toFixed(1)} min (${worst.id})`);
}

console.log(failures ? `\n${failures} check(s) failed` : '\nall guided-check scenarios pass');
process.exit(failures ? 1 : 0);
