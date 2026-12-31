/**
 * Watch QA: reading heart-rate messages and keeping a session's curve (src/features/watch/heart.ts), what the watch
 * is told and when (src/features/watch/cues.ts) in every session the app can build, and the connection to a sensor
 * (src/features/watch/sensorLink.ts) against a make-believe Bluetooth with its own clock.
 * Run: npm run check:watch
 */
import { TRACK_KINDS, anatomy, dataset, strengthPlan, train } from '../src/data';
import { buildSession, orderItems, type SessionItem, type SessionStep, type WorkStep } from '../src/features/session/buildSession';
import { workAt } from '../src/features/session/labels';
import { LEAD, SHORT_REST, announces, cueAt, finishedCue, goCue, leadCue, pausedCue, testCue, type Cue, type Moved } from '../src/features/watch/cues';
import {
  HOLD_AT,
  MAX_EXTRA_REST,
  MAX_POINTS,
  REST_LIMITS,
  addReading,
  heartSummary,
  newHeartLog,
  parseHeartRate,
  restGoesOn,
  type HeartSummary,
} from '../src/features/watch/heart';
import {
  BREAK_MS,
  NO_SENSOR,
  OFFER_CONNECTED_MS,
  SEARCH_MS,
  createSensorLink,
  type BluetoothState,
  type LinkEnd,
  type Sensor,
  type SensorState,
} from '../src/features/watch/sensorLink';

const errors: string[] = [];
let checks = 0;
const check = (ok: boolean, msg: string) => {
  checks++;
  if (!ok) errors.push(msg);
};
const same = (a: unknown, b: unknown, msg: string) => check(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, expected ${JSON.stringify(b)}`);

// ── Reading a sensor ────────────────────────────────────────────────────────────────────────
for (let bpm = 0; bpm <= 255; bpm++) {
  const want = bpm >= 30 && bpm <= 240 ? bpm : null;
  check(parseHeartRate([0x00, bpm]) === want, `one byte: ${bpm}`);
  check(parseHeartRate([0x01, bpm, 0]) === want, `two bytes: ${bpm}`);
  check(parseHeartRate([0x16, bpm, 0x34, 0x03]) === want, `with contact and beat intervals: ${bpm}`);
  check(parseHeartRate([0x04, bpm]) === null, `no contact, yet ${bpm} counts`);
}
same([parseHeartRate([]), parseHeartRate([0]), parseHeartRate([1, 80]), parseHeartRate([1, 80, 1])], [null, null, null, null], 'cut short, or far too high');
// Flags 0x02: contact is there although the sensor says it can't tell. It's a reading all the same.
same([parseHeartRate([0x02, 99]), parseHeartRate([0x08, 99, 1, 0]), parseHeartRate([0x06, 99])], [99, 99, 99], 'other flags change nothing');

// ── A session's curve ───────────────────────────────────────────────────────────────────────
{
  const run = (seconds: number, bpm: (t: number) => number | null, from?: HeartSummary, start = 0) => {
    const log = newHeartLog(from);
    for (let t = start; t < start + seconds; t++) {
      const v = bpm(t);
      if (v !== null) addReading(log, t, v);
    }
    return heartSummary(log);
  };
  same(run(29, () => 100), undefined, 'under half a minute of readings is nothing');
  same(run(60, () => 100), { avg: 100, max: 100, every: 30, line: [100, 100] }, 'a minute');
  same(run(90, (t) => (t < 30 ? 90 : t < 60 ? null : 150)), { avg: 120, max: 150, every: 30, line: [90, 0, 150] }, 'a gap stays a gap and doesn’t count');
  same(run(100, (t) => (t < 60 ? null : 80 + (t % 2))), { avg: 81, max: 81, every: 30, line: [0, 0, 81, 81] }, 'readings that start late');
  same(run(45, (t) => (t === 10 ? 170 : 100))?.max, 170, 'the highest reading');
  for (const minutes of [1, 30, 59, 60, 61, 90, 120, 180, 400]) {
    const s = run(minutes * 60, (t) => 100 + Math.round(30 * Math.sin(t / 200)));
    check(!!s && s.line.length <= MAX_POINTS && Math.abs(s.line.length * s.every - minutes * 60) < s.every, `${minutes} min: ${s?.line.length} points of ${s?.every} s`);
    check(!!s && s.line.every((v) => v >= 70 && v <= 130) && s.avg > 90 && s.avg < 110 && s.max === (minutes < 30 ? 109 : 130), `${minutes} min: average ${s?.avg}, highest ${s?.max}`);
    // Left in the middle and continued: the same curve (within a beat), however often that happens.
    const half = Math.floor((minutes * 60) / 2);
    const first = run(half, (t) => 100 + Math.round(30 * Math.sin(t / 200)));
    const both = run(minutes * 60 - half, (t) => 100 + Math.round(30 * Math.sin(t / 200)), JSON.parse(JSON.stringify(first ?? null)) ?? undefined, half);
    check(!!s && !!both && both.line.length === s.line.length && both.every === s.every && both.line.every((v, i) => Math.abs(v - (s.line[i] ?? 0)) <= 8) && Math.abs(both.avg - s.avg) <= 2, `${minutes} min in two parts: ${JSON.stringify(both)?.slice(0, 90)} against ${JSON.stringify(s)?.slice(0, 90)}`);
  }
  const again = { avg: 111, max: 160, every: 60, line: [100, 0, 122] };
  same(heartSummary(newHeartLog(again)), { avg: 111, max: 160, every: 30, line: [100, 100, 0, 0, 122, 122] }, 'a saved curve comes back as it was');
  check(JSON.stringify(run(400 * 60, () => 188)).length < 600, 'the longest curve stays under 600 bytes');
}

// ── Longer rests ────────────────────────────────────────────────────────────────────────────
same([restGoesOn(130, 120, 0), restGoesOn(120, 120, 0), restGoesOn(119, 120, 0), restGoesOn(null, 120, 0), restGoesOn(180, 0, 0), restGoesOn(180, 120, MAX_EXTRA_REST)], [true, true, false, false, false, false], 'a rest goes on only at or over the limit, with a reading, for so long');
check(REST_LIMITS[0] === 0 && HOLD_AT > LEAD, 'off comes first; the watch isn’t told the rest is over while it is held');

// ── What the watch is told ──────────────────────────────────────────────────────────────────
const itemsOf = (items: readonly SessionItem[]) => orderItems([...items]);
const sessions: { label: string; steps: SessionStep[] }[] = [];
const add = (label: string, items: SessionItem[]) => {
  const steps = buildSession(items);
  if (steps.length) sessions.push({ label, steps });
};
for (const e of dataset.exercises) add(e.id, [{ exercise: e, dosage: e.dosage }]);
for (const s of dataset.skills) {
  const entries = [...s.routine.release, ...s.routine.activeMobility, ...s.routine.stability];
  add(s.id, itemsOf(entries.flatMap((x) => { const exercise = anatomy.exercise(x.exerciseId); return exercise ? [{ exercise, dosage: x.dosage ?? exercise.dosage }] : []; })));
}
for (const s of dataset.structures) {
  const plan = strengthPlan(s.id);
  add(`st_${s.id}`, itemsOf((plan.drills.length ? plan.drills : plan.instead).map((exercise) => ({ exercise, dosage: exercise.dosage }))));
}
for (const t of dataset.tracks) for (const level of [1, 2, 3] as const) add(`${t.id} ${level}`, itemsOf(train.plan(t.id, level)?.items ?? []));
for (const { kind, days } of TRACK_KINDS) if (!days) add(kind, itemsOf(train.kindPlan(kind, Object.fromEntries(dataset.tracks.map((t) => [t.id, { level: 2 as const, updatedAt: 0 }]))).items));

const nameOf = (w: WorkStep): string => anatomy.exercise(w.exerciseId)?.name ?? w.exerciseId;
let cues = 0;
let longest = 0;
/** Walks a session the way the player does; `how` says what ends each step. */
function walk(steps: SessionStep[], how: (s: SessionStep) => Moved): { sent: (Cue & { at: number; early: boolean })[]; onScreen: (Cue | null)[] } {
  const sent: (Cue & { at: number; early: boolean })[] = [];
  /** The cue on the watch while each step runs. */
  const onScreen: (Cue | null)[] = [];
  let told = -1;
  let last: Cue | null = null;
  const say = (cue: Cue | null, at: number, early = false) => {
    if (!cue) return;
    told = announces(cue) ?? told;
    last = cue;
    sent.push({ ...cue, at, early });
  };
  let moved: Moved = 'start';
  steps.forEach((s, i) => {
    say(cueAt(steps, i, moved, told, nameOf), i);
    if (s.kind === 'rest') {
      // The countdown passes through every second; the player asks five times in each.
      for (let left = s.seconds; left > 0; left -= 0.2) say(leadCue(steps, i, left, told, nameOf), i, true);
    }
    onScreen[i] = last;
    moved = how(s);
  });
  return { sent, onScreen };
}
const isReps = (s: SessionStep): boolean => s.kind === 'work' && s.mode === 'reps';
for (const { label, steps } of sessions) {
  const works = steps.flatMap((s, i) => (s.kind === 'work' ? [i] : []));
  // Hands free: timers end the holds and rests, the watch ends the rep sets.
  const free = walk(steps, (s) => (isReps(s) ? 'watch' : 'timer'));
  same(free.sent.flatMap((c) => (c.button === 'done' ? [c.step] : [])), works, `${label}: hands free, every set is announced once and in order`);
  works.forEach((i) => check(free.onScreen[i]?.step === i && free.onScreen[i]?.button === 'done', `${label}: hands free, step ${i} runs without its Done button`));
  steps.forEach((s, i) => {
    // A timer that ran out is always felt: the hold is over, or the rest is.
    if (i > 0 && steps[i - 1]?.kind === 'work') check(free.sent.some((c) => c.at === i && !c.early), `${label}: hands free, nothing buzzes when step ${i - 1} ends`);
    if (s.kind === 'rest') {
      const mine = free.sent.filter((c) => c.at === i);
      check(mine.length === (s.seconds <= SHORT_REST ? 1 : 2), `${label}: a rest of ${s.seconds} s buzzes ${mine.length} times`);
      if (s.seconds > SHORT_REST) check(mine[0]?.button === 'start' && mine[0]?.step === workAt(steps, i) && mine[1]?.early === true, `${label}: a long rest first offers “Start now”, then calls the next set`);
    }
  });
  // On the phone: only the sets that wait for "Done", and the end of every longer rest.
  const phone = walk(steps, (s) => (s.kind === 'rest' ? 'timer' : 'phone'));
  works.filter((i) => isReps(steps[i] as SessionStep)).forEach((i) => check(phone.onScreen[i]?.step === i && phone.onScreen[i]?.button === 'done', `${label}: on the phone, rep set ${i} has no Done button on the watch`));
  steps.forEach((s, i) => s.kind === 'rest' && s.seconds > SHORT_REST && check(phone.sent.filter((c) => c.at === i).length === 1, `${label}: on the phone, the rest at ${i} should buzz once, at its end`));
  const tapped = walk(steps, () => 'phone');
  check(tapped.sent.every((c) => c.at === 0 || c.early || isReps(steps[c.step as number] as SessionStep)), `${label}: tapping through, a timed step still buzzed`);
  for (const c of [...free.sent, ...phone.sent]) {
    cues++;
    longest = Math.max(longest, c.title.length + c.body.length);
    check(c.title.length > 0 && c.title.length <= 60 && c.body.length > 0 && c.body.length <= 120, `${label}: “${c.title}” / “${c.body}” is too long for a watch`);
    check(!/undefined|NaN|null|\b1 reps\b|1 of 1\b/.test(c.title + c.body) && !/^ ·|· ·| ·$/.test(c.body), `${label}: “${c.title}” / “${c.body}”`);
  }
}
{
  const get = (id: string) => sessions.find((s) => s.label === id)?.steps ?? [];
  const sided = sessions.find((s) => s.steps.some((x) => x.kind === 'rest' && x.reason === 'side') && isReps(s.steps[0] as SessionStep))?.steps ?? [];
  const cue = cueAt(sided, 1, 'watch', 0, nameOf);
  check(cue?.title === 'Switch sides' && /^Left side · /.test(cue.body) && cue.button === 'done' && cue.step === 2, `switching sides: ${JSON.stringify(cue)}`);
  same(cueAt(sided, 2, 'timer', 2, nameOf), null, 'the side that was announced isn’t announced again');
  check(cueAt(sided, 2, 'watch', 2, nameOf)?.step === 2, 'unless a button on the watch asked for it: a press gets an answer');
  check(cueAt(sided, 2, 'phone', -1, nameOf)?.step === 2, 'after going back, it is');
  same(cueAt([], 0, 'start', -1, nameOf), null, 'no steps, no cue');
  // Back in the middle of a rest: what is left of it — and when that's little, the next set at once.
  const at = sided.findIndex((s) => s.kind === 'rest' && s.seconds > SHORT_REST);
  const whole = cueAt(sided, at, 'start', -1, nameOf);
  same([whole?.title, cueAt(sided, at, 'start', -1, nameOf, 31.2)?.title, cueAt(sided, at, 'start', -1, nameOf, 31.2)?.body === whole?.body], [`Rest ${(sided[at] as { seconds: number }).seconds} s`, 'Rest 32 s', true], 'a rest that has begun says how long it still is');
  const nearly = cueAt(sided, at, 'start', -1, nameOf, 6.5);
  check(nearly?.title === 'Rest 7 s' && nearly.button === 'done' && announces(nearly) === at + 1, `a rest that is nearly over: ${JSON.stringify(nearly)}`);
  // What a buzz in a short rest is called: by what changes.
  for (const { steps } of sessions)
    steps.forEach((s, i) => {
      if (s.kind !== 'rest') return;
      const next = steps[i + 1] as WorkStep;
      const title = { side: 'Switch sides', spot: 'Move to the next spot', set: 'Rest 5 s', turn: nameOf(next), exercise: nameOf(next) }[s.reason];
      same(cueAt(steps, i, 'timer', -1, nameOf, 5)?.title, title, `the title of a short rest (${s.reason})`);
    });
  const one = { kind: 'work', mode: 'reps', reps: 1, exerciseId: dataset.exercises[0]!.id, category: 'stability', item: 0, unit: 'set', n: 1, of: 1 } as WorkStep;
  same([goCue(one, 0, 'X').body, goCue({ ...one, reps: { min: 1, max: 1 } } as WorkStep, 0, 'X').body, goCue({ ...one, reps: { min: 1, max: 3 } } as WorkStep, 0, 'X').body], ['1 rep', '1 rep', '1–3 reps'], 'one rep');
  const timed = { ...one, mode: 'timer', seconds: 30 } as WorkStep;
  same([goCue(timed, 0, 'X').body, goCue({ ...timed, moving: true, unit: 'round', n: 2, of: 3 } as WorkStep, 0, 'X').body], ['Hold 30 s', 'Round 2 of 3 · Keep going 30 s'], 'a hold is held, a circuit keeps going');
  same([finishedCue(2040, 12).body, finishedCue(2040, 1, 118).body], ['34 min · 12 sets', '34 min · 1 set · average 118 bpm'], 'the end');
  check(!pausedCue.button && testCue.button === 'done' && testCue.step === undefined && get('nope').length === 0, 'the two fixed cues');
}

// ── The connection ──────────────────────────────────────────────────────────────────────────
/** Bluetooth and time, under the script's control. */
function bench(opts: { state?: BluetoothState; connected?: Sensor[] } = {}) {
  let now = 1_000_000;
  let seq = 0;
  const queue: { at: number; seq: number; work: () => void }[] = [];
  const radio = {
    bluetooth: opts.state ?? ('on' as BluetoothState),
    connected: opts.connected ?? [],
    scanning: false,
    link: null as string | null,
    log: [] as string[],
    scans: [] as number[],
    getState: () => radio.bluetooth,
    startScan: async () => {
      radio.log.push('scan');
      radio.scans.push(now);
      radio.scanning = radio.bluetooth === 'on';
      return radio.bluetooth;
    },
    stopScan: async () => void (radio.scanning && radio.log.push('stop scan'), (radio.scanning = false)),
    connectedDevices: async () => radio.connected,
    connect: async (id: string) => {
      radio.log.push(`connect ${id}`);
      radio.scanning = false;
      radio.link = id;
      return radio.bluetooth;
    },
    disconnect: async () => void (radio.link && radio.log.push(`disconnect ${radio.link}`), (radio.link = null)),
  };
  const states: SensorState[] = [NO_SENSOR];
  const link = createSensorLink(
    radio,
    {
      now: () => now,
      later: (ms, work) => {
        const job = { at: now + ms, seq: seq++, work };
        queue.push(job);
        return () => void (queue.includes(job) && queue.splice(queue.indexOf(job), 1));
      },
    },
    (s) => states.push(s),
  );
  /** Lets every answer the module owes arrive. */
  const settle = async () => {
    for (let i = 0; i < 8; i++) await Promise.resolve();
  };
  const pass = async (ms: number) => {
    const end = now + ms;
    await settle();
    for (;;) {
      const next = queue.filter((j) => j.at <= end).sort((a, b) => a.at - b.at || a.seq - b.seq)[0];
      if (!next) break;
      queue.splice(queue.indexOf(next), 1);
      now = next.at;
      next.work();
      await settle();
    }
    now = end;
  };
  return { radio, link, pass, settle, get state() { return states[states.length - 1] as SensorState; }, get now() { return now; }, timers: queue };
}
const FENIX: Sensor = { id: 'AA:01', name: 'fenix 8 Pro' };
const STRAP: Sensor = { id: 'BB:02', name: 'HRM 600' };
const beat = (bpm: number) => [0, bpm];

async function links() {
  { // The usual way: chosen earlier, found, connected, readings.
    const b = bench();
    b.link.follow(FENIX);
    await b.settle();
    check(b.state.phase === 'searching' && b.radio.scanning && b.state.sensor?.id === FENIX.id, 'follow looks for the sensor');
    b.link.onFound(STRAP);
    await b.settle();
    check(b.state.phase === 'searching' && b.radio.link === null, 'someone else’s sensor is left alone');
    b.link.onFound(FENIX);
    await b.settle();
    check(b.state.phase === 'connecting' && b.radio.link === FENIX.id && !b.radio.scanning, 'the chosen one is connected to');
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check(b.state.phase === 'connected' && b.state.bpm === null, 'ready');
    b.link.onReading({ id: FENIX.id, bytes: beat(91) });
    same([b.state.bpm, b.state.at], [91, b.now], 'a reading');
    b.link.onReading({ id: STRAP.id, bytes: beat(180) });
    check(b.state.bpm === 91, 'a reading from another sensor is ignored');
    b.link.onReading({ id: FENIX.id, bytes: [0x04, 0] });
    check(b.state.bpm === null && b.state.phase === 'connected', 'the watch is off the wrist: no number');
    await b.pass(10 * 60_000);
    same(b.radio.log, ['scan', `connect ${FENIX.id}`], 'connected, it leaves Bluetooth alone');
    b.link.follow(FENIX);
    await b.settle();
    check(b.state.phase === 'connected' && b.radio.log.length === 2, 'following it again changes nothing');
    b.link.stop();
    await b.settle();
    same([b.state, b.radio.link, b.timers.length], [NO_SENSOR, null, 0], 'stop lets go of everything');
    b.link.onReading({ id: FENIX.id, bytes: beat(91) });
    b.link.onAdapter({ on: true });
    b.link.onFound(FENIX);
    await b.settle();
    same([b.state, b.radio.link], [NO_SENSOR, null], 'and nothing wakes it');
  }
  { // Readings may come before "ready".
    const b = bench();
    b.link.follow(FENIX);
    b.link.onFound(FENIX);
    b.link.onReading({ id: FENIX.id, bytes: beat(88) });
    check(b.state.phase === 'connected' && b.state.bpm === 88, 'a reading means it is connected');
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check(b.state.bpm === 88, '"ready" after that keeps it');
  }
  { // Lost and found again, for as long as the session lasts.
    const b = bench();
    b.link.follow(FENIX);
    b.link.onFound(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    b.link.onReading({ id: FENIX.id, bytes: beat(120) });
    b.link.onLink({ id: FENIX.id, state: 'closed', why: 'lost' });
    await b.settle();
    check(b.state.phase === 'searching' && b.state.bpm === null && b.radio.scanning, 'lost: looks for it at once, and shows no old number');
    await b.pass(SEARCH_MS);
    check(b.state.phase === 'away' && !b.radio.scanning, 'not back within a minute: a break');
    await b.pass(BREAK_MS);
    check(b.state.phase === 'searching' && b.radio.scanning, 'then it looks again');
    for (let i = 0; i < 20; i++) await b.pass(SEARCH_MS + BREAK_MS);
    b.link.onFound(FENIX);
    await b.settle();
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check((b.state.phase as string) === 'connected', 'half an hour later it is still welcome');
  }
  { // Never there: one search, then it waits for the user.
    const b = bench();
    b.link.follow(FENIX);
    await b.pass(20 * 60_000);
    check(b.state.phase === 'away' && b.radio.scans.length === 1 && !b.radio.scanning, `not found: ${b.radio.scans.length} searches`);
    b.link.retry();
    await b.settle();
    check(b.state.phase === 'searching' && b.radio.scanning, 'search again');
    await b.pass(2 * SEARCH_MS);
    b.link.follow(FENIX);
    await b.settle();
    check(b.state.phase === 'searching' && b.radio.scanning, 'the next screen that needs it starts a search of its own');
  }
  { // A new address, the same name.
    const b = bench();
    b.link.follow(FENIX);
    b.link.onFound({ id: 'AA:77', name: null });
    check(b.state.phase === 'searching', 'a nameless stranger is left alone');
    b.link.onFound({ id: 'AA:77', name: FENIX.name });
    await b.settle();
    check(b.state.phase === 'connecting' && b.state.sensor?.id === 'AA:77' && b.radio.link === 'AA:77', 'the name counts when the address has changed');
    const c = bench();
    c.link.follow({ id: 'AA:01', name: null });
    c.link.onFound({ id: 'AA:99', name: null });
    check(c.state.phase === 'searching', 'two nameless sensors aren’t the same');
  }
  { // Trouble connecting: three tries, no more than Android allows.
    const b = bench();
    b.link.follow(FENIX);
    let tries = 0;
    for (let i = 0; i < 10 && b.state.phase !== 'away'; i++) {
      b.link.onFound(FENIX);
      await b.settle();
      if (b.state.phase === 'connecting') {
        tries++;
        b.link.onLink({ id: FENIX.id, state: 'closed', why: 'failed' });
      }
      await b.pass(1500);
    }
    check(tries === 3 && b.state.phase === 'away' && b.state.why === 'failed', `gives up after ${tries} tries (${b.state.phase}, ${b.state.why})`);
    b.link.retry();
    await b.settle();
    b.link.onFound(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check((b.state.phase as string) === 'connected' && b.state.why === null, 'and works when it finally answers');
    // Dropping out every two seconds: never more than four searches in half a minute.
    for (let i = 0; i < 60; i++) {
      b.link.onLink({ id: FENIX.id, state: 'closed', why: 'lost' });
      await b.pass(500);
      b.link.onFound(FENIX);
      await b.settle();
      b.link.onLink({ id: FENIX.id, state: 'ready' });
      await b.pass(1500);
    }
    const worst = Math.max(...b.radio.scans.map((t) => b.radio.scans.filter((u) => u >= t && u < t + 30_000).length));
    check(worst <= 4, `${worst} searches in 30 s`);
  }
  for (const why of ['no heart rate', 'refused'] as LinkEnd[]) {
    const b = bench();
    b.link.follow(FENIX);
    b.link.onFound(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'closed', why });
    await b.pass(5 * 60_000);
    check(b.state.phase === 'away' && b.state.why === why && b.radio.log.length === 2, `"${why}" isn’t tried again by itself`);
  }
  { // Choosing: a list, then one of them.
    const b = bench({ connected: [FENIX] });
    b.link.choose();
    b.link.onFound({ id: STRAP.id, name: null });
    b.link.onFound(FENIX);
    b.link.onFound(STRAP);
    await b.pass(OFFER_CONNECTED_MS + 1000);
    same([b.state.phase, b.state.found, b.state.connected], ['searching', [STRAP, FENIX], []], 'the list: in order of appearance, with names');
    await b.pass(SEARCH_MS);
    same([b.state.phase, b.state.found.length], ['away', 2], 'the list stays when the search ends');
    b.link.pick(STRAP);
    await b.settle();
    check((b.state.phase as string) === 'connecting' && b.radio.link === STRAP.id, 'pick connects');
    b.link.onLink({ id: STRAP.id, state: 'ready' });
    b.link.onLink({ id: STRAP.id, state: 'closed', why: 'lost' });
    await b.settle();
    check((b.state.phase as string) === 'searching' && b.state.sensor?.id === STRAP.id, 'and it is followed from then on');
    b.link.onFound(STRAP);
    b.link.onReading({ id: STRAP.id, bytes: beat(77) });
    b.link.choose();
    await b.settle();
    same([b.state.phase, b.state.found, b.state.sensor, b.state.bpm, b.radio.link], ['searching', [], null, null, null], 'choosing again lets go and starts a new list');
    b.link.onFound(STRAP);
    b.link.pick(STRAP);
    b.link.onReading({ id: STRAP.id, bytes: beat(77) });
    b.link.pick(FENIX);
    same([b.state.phase, b.state.sensor?.id, b.state.bpm], ['connecting', FENIX.id, null], 'changing sensors: the old one’s number goes');
  }
  { // The Fenix 8's fault: it doesn't announce itself, but the phone is connected to it for Garmin Connect.
    const b = bench({ connected: [FENIX, { id: 'CC:03', name: 'Headphones' }] });
    b.link.choose();
    await b.pass(OFFER_CONNECTED_MS + 100);
    same(b.state.connected.map((d) => d.name), ['fenix 8 Pro', 'Headphones'], 'nothing announced: offers what the phone is connected to');
    b.link.pick(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check((b.state.phase as string) === 'connected', 'one of those can be used');
    b.link.stop();
    b.link.follow(FENIX);
    await b.settle();
    check(b.radio.link === FENIX.id && (b.state.phase as string) === 'connecting', 'next time it goes straight there');
    // No heart rate that way today: wait until it announces itself.
    b.link.onLink({ id: FENIX.id, state: 'closed', why: 'no heart rate' });
    await b.settle();
    check((b.state.phase as string) === 'searching' && b.radio.scanning, 'if that has no heart rate, it still looks around');
    b.link.onFound(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    check((b.state.phase as string) === 'connected', 'and connects when it is announced');
    const c = bench({ connected: [FENIX] });
    c.link.choose();
    await c.pass(OFFER_CONNECTED_MS + 100);
    c.link.onFound(STRAP);
    same([c.state.found, c.state.connected], [[STRAP], []], 'a real sensor takes the place of the guesses');
  }
  { // Bluetooth off, permission missing.
    const b = bench({ state: 'off' });
    b.link.follow(FENIX);
    await b.settle();
    same([b.state.phase, b.state.blocked, b.radio.log], ['away', 'off', []], 'Bluetooth is off');
    b.radio.bluetooth = 'on';
    b.link.onAdapter({ on: true });
    await b.settle();
    check(b.state.blocked === null && (b.state.phase as string) === 'searching', 'switched on: it goes on by itself');
    b.link.onFound(FENIX);
    b.link.onLink({ id: FENIX.id, state: 'ready' });
    b.radio.bluetooth = 'off';
    b.link.onLink({ id: FENIX.id, state: 'closed', why: 'off' });
    b.link.onAdapter({ on: false });
    await b.pass(5 * 60_000);
    same([b.state.phase, b.state.blocked, b.state.bpm], ['away', 'off', null], 'switched off in the middle');
    b.radio.bluetooth = 'on';
    b.link.follow(FENIX);
    await b.settle();
    check((b.state.phase as string) === 'searching' && b.state.blocked === null, 'on again without a word from Android: the next screen notices');
    b.link.onFound(FENIX);
    b.link.onReading({ id: FENIX.id, bytes: beat(91) });
    b.link.onAdapter({ on: false });
    same([b.state.phase, b.state.blocked, b.state.bpm], ['away', 'off', null], 'the adapter’s word alone is enough');
    const c = bench({ state: 'denied' });
    c.link.choose();
    await c.settle();
    same([c.state.blocked, c.radio.log], ['denied', []], 'without the permission nothing is tried');
    c.radio.bluetooth = 'on';
    c.link.retry();
    await c.settle();
    check(c.state.blocked === null && c.radio.scanning, 'with it, retry works');
    const d = bench();
    d.link.follow(FENIX);
    d.link.onScanFailed({ code: 6 });
    await d.settle();
    check(d.state.phase === 'away', 'Android refuses to scan');
    await d.pass(30_000);
    check((d.state.phase as string) === 'searching', 'asked too often: tries again after half a minute');
  }
  { // Answers that come too late.
    const b = bench();
    let answer: (s: BluetoothState) => void = () => undefined;
    b.radio.startScan = () => new Promise((ok) => (answer = ok));
    b.link.follow(FENIX);
    b.link.stop();
    answer('off');
    await b.settle();
    same(b.state, NO_SENSOR, 'a late answer changes nothing after stop');
    const c = bench();
    c.radio.connect = () => Promise.reject(new Error('no such device'));
    c.link.pick(FENIX);
    await c.settle();
    check(c.state.phase === 'searching' || c.state.phase === 'away', 'a call that fails counts as a failed try');
  }
}

links().then(() => {
  for (const e of errors.slice(0, 30)) console.error(`ERROR ${e}`);
  console.log(`watch: ${checks} checks · ${sessions.length} sessions, ${cues} cues (longest ${longest} characters) · ${errors.length} errors`);
  if (errors.length) process.exit(1);
});
