/**
 * The Exercises tab's finder (src/data/mix.ts): several things chosen at once find the exercises that do all of them
 * in one. Every pair people would choose has a real choice of exercises, the counts on the buttons are what a tap
 * gives, the best match comes first, a routine made of them is varied and not too hard, and typed combinations work.
 * Run: npm run check:mix
 */
import { NO_MIX, PARTS, QUALITIES, anatomy, mixFromText, mixSize, mixTitle, mixer, qualitiesOf, type Mix, type PartId } from '../src/data';
import type { Quality } from '../src/domain/schema';

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✖'} ${what}`);
};
const of = (trains: Quality[], parts: PartId[] = []): Mix => ({ trains, parts });
const names = (m: Mix): string[] => mixer.find(m).map((f) => f.exercise.name);
const all = anatomy.exercises();

// ── One exercise that does it all ──
const mixes: Mix[] = [];
for (const q of QUALITIES) for (const r of [undefined, ...QUALITIES]) for (const p of [undefined, ...PARTS]) mixes.push(of(r && r !== q ? [q, r] : [q], p ? [p] : []));
check(mixes.every((m) => mixer.find(m).every((f) => m.trains.every((q) => qualitiesOf(f.exercise).includes(q)) && m.parts.every((p) => f.parts.includes(p)))), 'everything found has all of what was chosen');
check(mixer.find(NO_MIX).length === all.length, `nothing chosen: all ${all.length} exercises`);
check(all.every((e) => mixer.find(of([...qualitiesOf(e)])).some((f) => f.exercise === e)), 'every exercise is found by what it trains');
check(all.every((e) => mixer.find(NO_MIX).some((f) => f.exercise === e && f.parts.length > 0)), 'every exercise works a part of the body that can be chosen');
check(mixer.find(of(['release'])).length === all.filter((e) => e.category === 'release').length, 'Release finds every release');
const partsOf = (name: string): string => mixer.find(NO_MIX).find((f) => f.exercise.name === name)?.parts.join() ?? '';
check(
  partsOf('Strict Pull-Up').startsWith('back') && !partsOf('Strict Pull-Up').includes('shoulders') && partsOf('Bench Lat & Triceps Stretch').startsWith('back,shoulders'),
  'a pull-up is for the back; a tight lat is the back’s and the shoulders’',
);

// ── A real choice for what people ask for ──
const WANTED: [Mix, number][] = [
  [of(['strength', 'mobility']), 20],
  [of(['strength', 'stability']), 30],
  [of(['stability', 'mobility']), 10],
  [of(['strength', 'mobility', 'stability']), 5],
  [of(['stability'], ['back']), 15],
  [of(['stability'], ['core']), 15],
  [of(['stability'], ['shoulders']), 15],
  [of(['stability'], ['hips']), 15],
  [of(['stability'], ['legs']), 10],
  [of(['stability'], ['calves']), 4],
  [of(['strength', 'mobility'], ['back']), 8],
  [of(['strength', 'mobility'], ['shoulders']), 8],
  [of(['strength', 'mobility'], ['hips']), 8],
  [of(['strength', 'mobility'], ['legs']), 8],
  [of(['strength', 'mobility'], ['chest']), 5],
  [of(['strength', 'mobility'], ['core']), 4],
  [of(['strength', 'stability'], ['back']), 10],
  [of(['cardio'], ['core']), 4],
  [of(['power', 'cardio']), 3],
  [of([], ['back', 'core']), 10],
];
for (const [m, least] of WANTED) {
  const n = mixer.find(m).length;
  check(n >= least, `${mixTitle(m)}: ${n} (at least ${least})`);
}

// ── The best first ──
const both = mixer.find(of(['strength', 'mobility']));
const only = both.filter((f) => f.trains.length === 2).length;
check(both.slice(0, only).every((f) => f.trains.length === 2), 'mobility + strength: what trains just these two comes before what trains more');
const back = mixer.find(of(['stability'], ['back']));
check(back[0]?.exercise.name === 'Bird Dog' && back.slice(0, 5).every((f) => f.parts[0] === 'back'), `stability · back starts with the back: ${back.slice(0, 5).map((f) => f.exercise.name).join(', ')}`);

const order = QUALITIES.every((q) => {
  const found = mixer.find(of([q]));
  return found.every((f, i) => found.slice(i + 1).every((g) => f.trains.length !== g.trains.length || f.trains.indexOf(q) <= g.trains.indexOf(q)));
});
check(order, 'what an exercise is mainly for counts more than what it does besides');

// ── The numbers on the buttons ──
const wrong = mixes.flatMap((m) => {
  const counts = mixer.counts(m);
  return [
    ...QUALITIES.filter((q) => counts[q] !== mixer.find({ ...m, trains: [...new Set([...m.trains, q])] }).length),
    ...PARTS.filter((p) => counts[p] !== mixer.find({ ...m, parts: [...new Set([...m.parts, p])] }).length),
  ];
});
check(!wrong.length, `the number on each button is what a tap gives (${mixes.length} selections)`);

// ── A routine of them ──
let thin = 0;
let hard = 0;
for (const m of mixes) {
  const found = mixer.find(m);
  const routine = mixer.routine(m);
  if (routine.length !== Math.min(6, found.length) || new Set(routine).size !== routine.length || !routine.every((e) => found.some((f) => f.exercise === e))) thin++;
  if (routine.some((e) => e.prerequisite) && found.some((f) => !f.exercise.prerequisite && !routine.includes(f.exercise))) hard++;
}
check(!thin, 'a routine has up to six different exercises, all of them found');
check(!hard, 'advanced exercises stay out of it while there are others');
const varied = mixer.routine(of(['strength', 'mobility']));
const mainParts = new Set(varied.map((e) => both.find((f) => f.exercise === e)?.parts[0]));
check(mainParts.size >= 5, `mobility + strength: a routine for the whole body — ${varied.map((e) => e.name).join(', ')}`);

const hips = mixer.routine(of(['strength', 'mobility'], ['hips'])).map((e) => e.name);
check(!hips.includes('Strict Toes-to-Bar') && !hips.includes('Bridge (Back Bend)'), `nor what comes at the third level of a track: ${hips.join(', ')}`);

// ── Typed ──
const typed: [string, string | null][] = [
  ['mobility strength', 'Strength + Mobility'],
  ['Mobility and Strength', 'Strength + Mobility'],
  ['stability back', 'Stability · Back'],
  ['stability with back', 'Stability · Back'],
  ['balance hips', 'Stability · Hips & glutes'],
  ['cardio', 'Cardio'],
  ['mob str', 'Strength + Mobility'],
  ['back', null],
  ['pistol squat', null],
  ['mobility wheel', null],
  ['hindu push-up', null],
  ['', null],
];
for (const [text, want] of typed) {
  const m = mixFromText(text);
  check((m ? mixTitle(m) : null) === want, `“${text}” → ${m ? `${mixTitle(m)}, ${names(m).length} exercises` : 'an ordinary search'}`);
}
check(mixSize(NO_MIX) === 0 && mixTitle(NO_MIX) === '', 'nothing chosen has no title');

console.log(failures ? `\n${failures} failed` : '\nAll good');
if (failures) process.exit(1);
