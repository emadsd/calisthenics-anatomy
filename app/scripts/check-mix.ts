/**
 * The Exercises tab's finder (src/data/mix.ts): several things chosen at once find the exercises that do all of them
 * in one. Every two things have a real choice of exercises, the counts on the buttons are what a tap gives, the best
 * match comes first, a routine made of them is varied and not too hard, and typed combinations work. What no single
 * exercise can do, a massage and hard work, comes as pairs in turns for the same muscle. From any of them the exercise
 * page goes on to the next (src/features/exercise/context.ts). With equipment — bands, a barbell, a band on the
 * barbell — everything found is done with it, here, on a muscle's page and under "Do it with".
 * Run: npm run check:mix
 */
import { GEAR, GEAR_LABEL, NO_MIX, PARTS, QUALITIES, anatomy, dataset, gearOf, gearPlan, mixFromText, mixSize, mixTitle, mixer, qualitiesOf, strengthGear, strengthPlan, versionsOf, type GearId, type Mix, type PartId } from '../src/data';
import type { ExerciseId, Quality, StructureId } from '../src/domain/schema';
import { mixContext, seriesIn } from '../src/features/exercise/context';

let failures = 0;
const check = (ok: boolean, what: string) => {
  if (!ok) failures++;
  console.log(`${ok ? '✔' : '✖'} ${what}`);
};
const of = (trains: Quality[], parts: PartId[] = [], gear: GearId[] = []): Mix => ({ trains, parts, gear });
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
  [of(['cardio'], ['core']), 8],
  [of(['cardio'], ['legs']), 8],
  [of(['power'], ['back']), 4],
  [of(['power'], ['legs']), 8],
  [of([], ['back', 'core']), 10],
];
for (const [m, least] of WANTED) {
  const n = mixer.find(m).length;
  check(n >= least, `${mixTitle(m)}: ${n} (at least ${least})`);
}

// ── Any two kinds, and any kind for any part of the body ──
for (const [i, q] of QUALITIES.entries())
  for (const r of QUALITIES.slice(i + 1)) {
    const [n, pairs] = [mixer.find(of([q, r])).length, mixer.turns(of([q, r])).length];
    check(n >= 10 || (!n && pairs >= 8), `${mixTitle(of([q, r]))}: ${n ? `${n} exercises` : `${pairs} pairs in turns`}`);
  }
const empty = QUALITIES.flatMap((q) => PARTS.filter((p) => !mixer.find(of([q], [p])).length).map((p) => mixTitle(of([q], [p]))));
check(empty.join() === 'Power · Neck & jaw,Cardio · Neck & jaw', `any kind for any part of the body, but for ${empty.join(' and ')}`);

// ── With equipment ──
const withGear: Mix[] = [];
for (const g of GEAR) for (const h of [undefined, ...GEAR]) for (const q of [undefined, ...QUALITIES]) for (const p of [undefined, ...PARTS]) withGear.push(of(q ? [q] : [], p ? [p] : [], h && h !== g ? [g, h] : [g]));
check(withGear.every((m) => mixer.find(m).every((f) => m.gear.every((g) => gearOf(f.exercise).includes(g)))), 'with equipment chosen, everything found is done with it');
check(all.every((e) => gearOf(e).length > 0 && (gearOf(e).length === 1 || !gearOf(e).includes('none'))), 'every exercise needs something, or nothing');
const GEAR_WANTED: [Mix, number][] = [
  [of([], [], ['none']), 100],
  [of([], [], ['bands']), 50],
  [of([], [], ['dumbbells']), 50],
  [of([], [], ['barbell']), 15],
  [of([], [], ['bands', 'barbell']), 8],
  [of([], [], ['bands', 'dumbbells']), 5],
  [of(['strength'], [], ['bands']), 40],
  [of(['stability'], [], ['bands']), 15],
  [of(['mobility'], [], ['bands']), 5],
  [of(['power'], [], ['bands']), 3],
  [of(['cardio'], [], ['bands']), 3],
];
for (const [m, least] of GEAR_WANTED) check(mixer.find(m).length >= least, `${mixTitle(m)}: ${mixer.find(m).length} (at least ${least})`);
for (const g of ['bands', 'dumbbells'] as const) {
  const thin = PARTS.filter((p) => mixer.find(of([], [p], [g])).length < 4);
  check(thin.join() === 'neck', `${GEAR_LABEL[g]}: a choice for every part of the body but the neck${thin.length > 1 ? ` — few for ${thin.join(', ')}` : ''}`);
}
const landmine = mixer.find(of([], ['shoulders'], ['bands', 'barbell'])).map((f) => f.exercise.name);
check(landmine.includes('Banded Landmine Press') && landmine.includes('Banded Military Press'), `a band on the barbell, for the shoulders: ${landmine.join(', ')}`);
const bandsFirst = mixer.find(of([], [], ['bands']));
check(
  bandsFirst.every((f, i) => i === 0 || f.gear.length >= bandsFirst[i - 1]!.gear.length),
  `Bands: what needs only a band first (${bandsFirst.filter((f) => f.gear.length === 1).length}), then a band with something else`,
);

// ── The same on a muscle's page ──
const muscles = dataset.structures.filter((s) => s.kind === 'muscle');
const choices = muscles.flatMap((s) => strengthGear(s.id).map((c) => ({ id: s.id, gear: c.gear, adds: c.adds })));
check(
  choices.every(({ id, gear, adds }) => {
    const plan = gearPlan(id, [gear]);
    return adds === plan.length > 0 && plan.every((e) => gearOf(e).join() === gear && e.targets.structureIds.includes(id) && e.category === 'stability' && !e.trains.some((q) => q === 'power' || q === 'cardio'));
  }),
  `a muscle with what is at hand: done with that alone, or dimmed (${choices.length} choices for ${muscles.length} muscles)`,
);
const onTheBar = (['mus_deltoid', 'mus_latissimus_dorsi', 'mus_biceps_brachii', 'mus_vastus_lateralis', 'mus_gluteus_maximus'] as StructureId[]).map((id) => gearPlan(id, ['bands', 'barbell'])[0]!);
check(onTheBar.every((e) => gearOf(e).join() === 'bands,barbell'), `bands and a barbell at hand: the band on the bar comes first (${onTheBar.map((e) => e.name).join(', ')})`);
const shoulders = gearPlan('mus_deltoid', ['bands', 'barbell']);
check(shoulders.length === 3 && new Set(shoulders.map((e) => versionsOf(e.id) ?? e)).size === 3, `then other movements, not the same one again: ${shoulders.map((e) => e.name).join(', ')}`);
check(muscles.every((s) => strengthPlan(s.id).drills.every((e) => e.category === 'stability' && e.drill === undefined)), 'unasked, a muscle’s page suggests none of these');

// ── Do it with ──
const families = [...new Set(all.flatMap((e) => versionsOf(e.id) ?? []).map((v) => versionsOf(v.id)!))];
check(families.every((f) => f.every((v) => versionsOf(v.id) === f)), `${families.length} movements with a choice of equipment, ${families.flat().length} versions: each leads to all the others`);
const landminePress = versionsOf('ex_bar_landmine_press' as ExerciseId)!.map((v) => v.label);
check(landminePress.includes('Landmine + band') && landminePress.includes('Dumbbells + band'), `like a press overhead: ${landminePress.join(', ')}`);

// ── In turns ──
const withTurns = mixes.filter((m) => mixer.turns(m).length);
check(withTurns.every((m) => m.trains.includes('release') && m.trains.length > 1 && !mixer.find(m).length), `in turns only where no one exercise does it all (${withTurns.length} selections)`);
check(
  withTurns.every((m) => {
    const turns = mixer.turns(m);
    const rest = m.trains.filter((q) => q !== 'release');
    const fits = (e: (typeof all)[number], trains: readonly Quality[]) => mixer.find({ trains, parts: m.parts, gear: [] }).some((f) => f.exercise === e);
    return (
      new Set(turns.map((t) => t.muscle)).size === turns.length &&
      turns.every((t) => t.first.targets.structureIds[0] === t.muscle && t.then.targets.structureIds.slice(0, 3).includes(t.muscle) && fits(t.first, ['release']) && fits(t.then, rest))
    );
  }),
  'each pair is a release of a muscle, then work for the same one, both with the parts that were chosen',
);
const lats = mixer.turns(of(['release', 'strength'])).find((t) => t.muscle === 'mus_latissimus_dorsi');
check(lats?.first.name === 'Lat Foam Roll' && qualitiesOf(lats.then).includes('strength'), `like the lats: ${lats?.first.name}, then ${lats?.then.name}`);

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
const wrong = [...mixes, ...withGear].flatMap((m) => {
  const counts = mixer.counts(m);
  return [
    ...GEAR.filter((g) => counts[g] !== mixer.find({ ...m, gear: [...new Set([...m.gear, g])] }).length),
    ...QUALITIES.filter((q) => counts[q] !== mixer.find({ ...m, trains: [...new Set([...m.trains, q])] }).length),
    ...PARTS.filter((p) => counts[p] !== mixer.find({ ...m, parts: [...new Set([...m.parts, p])] }).length),
  ];
});
check(!wrong.length, `the number on each button is what a tap gives (${mixes.length + withGear.length} selections)`);

// ── One after the other ──
const lists = [...mixes, ...PARTS.map((p) => of([], [p])), ...withGear].map((m) => ({ m, list: mixer.groups(m).flatMap((g) => g.exercises) }));
check(
  lists.every(({ m, list }) => {
    const found = mixer.find(m).map((f) => f.exercise);
    if (!found.length) return list.length === mixer.turns(m).length * 2;
    return list.length === found.length && (m.trains.length ? list.every((e, i) => e === found[i]) : new Set(list).size === list.length && list.every((e) => found.includes(e)));
  }),
  'the list is everything found, best first, or every pair in turns',
);
check(
  lists.every(({ m, list }) =>
    list.every((e, i) => {
      const s = seriesIn(mixContext(m, i), e.id);
      return list.length < 2 ? s === null : s?.at === i && s.title === mixTitle(m) && s.exercises.length === list.length && s.exercises.every((x, j) => x === list[j]);
    }),
  ),
  `opened from any place in the list, the page knows which one it is and what comes next (${lists.reduce((n, l) => n + l.list.length, 0)} places)`,
);
const squat = 'ex_mix_pistol_squat' as ExerciseId;
check(
  seriesIn(mixContext(of(['strength', 'mobility']), 999), squat)?.exercises[seriesIn(mixContext(of(['strength', 'mobility']), 999), squat)!.at]?.id === squat &&
    [undefined, '', 'tr_flex_pike~2', 'rt_1', 'mx_', 'mx_~~~0', 'mx_flying~~~0', mixContext(of(['release']), 0)].every((c) => seriesIn(c, squat) === null),
  'it finds its place when the list has changed, and there is none when it was opened from somewhere else',
);

// ── A routine of them ──
let thin = 0;
let hard = 0;
for (const m of [...mixes, ...withGear]) {
  const found = mixer.find(m);
  const routine = mixer.routine(m);
  const turns = mixer.turns(m);
  if (turns.length) {
    // Whole pairs, the release first.
    const pairs = Array.from({ length: routine.length / 2 }, (_, i) => [routine[2 * i], routine[2 * i + 1]]);
    if (!routine.length || routine.length > 6 || new Set(routine).size !== routine.length || !pairs.every(([a, b]) => turns.some((t) => t.first === a && t.then === b))) thin++;
    continue;
  }
  if (routine.length !== Math.min(6, found.length) || new Set(routine).size !== routine.length || !routine.every((e) => found.some((f) => f.exercise === e))) thin++;
  if (routine.some((e) => e.prerequisite) && found.some((f) => !f.exercise.prerequisite && !routine.includes(f.exercise))) hard++;
}
check(!thin, 'a routine has up to six different exercises, all of them found, or up to three whole pairs');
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
  ['massage and strength', 'Strength + Release'],
  ['strength with bands', 'Strength · Bands'],
  ['shoulders dumbbells', 'Shoulders · Dumbbells'],
  ['band barbell', 'Bands + Barbell'],
  ['core no equipment', 'Core · No equipment'],
  ['landmine', 'Barbell'],
  ['stability back band', 'Stability · Back · Bands'],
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
