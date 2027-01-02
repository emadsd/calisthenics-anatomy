/**
 * "Find me one exercise that does both": the exercises that train everything chosen — mobility and strength, stability
 * and the back — in one movement, done with the equipment chosen: a band, or a band on a barbell. Used by the
 * Exercises tab; pure, checked by scripts/check-mix.ts.
 */
import type { Exercise, Quality, RegionId, ReleaseExercise, StructureId } from '../domain/schema';
import { GEAR, gearOf, gearTitle, type GearId } from './gear';
import type { AnatomyRepository } from './repository';

export const QUALITIES: readonly Quality[] = ['strength', 'mobility', 'stability', 'power', 'cardio', 'release'];
export const QUALITY_LABEL: Record<Quality, string> = {
  strength: 'Strength',
  mobility: 'Mobility',
  stability: 'Stability',
  power: 'Power',
  cardio: 'Cardio',
  release: 'Release',
};
/** A sore spot held while the joint moves under it: the release gives range as well. */
const movesToo = (e: ReleaseExercise): boolean => e.technique === 'pin_and_move' || e.technique === 'segmental_mobilization' || !!e.pins;
/** What an exercise trains, the main thing first. */
export const qualitiesOf = (e: Exercise): readonly Quality[] => (e.category !== 'release' ? e.trains : movesToo(e) ? ['release', 'mobility'] : ['release']);

/** Parts of the body as people train them: broader than the regions of the atlas, and a muscle can belong to two. */
export type PartId = 'back' | 'core' | 'shoulders' | 'chest' | 'arms' | 'hips' | 'legs' | 'calves' | 'forearms' | 'neck';
export const PARTS: readonly PartId[] = ['back', 'core', 'shoulders', 'chest', 'arms', 'hips', 'legs', 'calves', 'forearms', 'neck'];
export const PART_LABEL: Record<PartId, string> = {
  back: 'Back',
  core: 'Core',
  shoulders: 'Shoulders',
  chest: 'Chest',
  arms: 'Arms',
  hips: 'Hips & glutes',
  legs: 'Legs',
  calves: 'Calves & feet',
  forearms: 'Forearms & hands',
  neck: 'Neck & jaw',
};

const REGION_PART: Record<string, PartId> = {
  rg_head: 'neck', rg_neck: 'neck', rg_shoulder: 'shoulders', rg_arm: 'arms', rg_wrist_hand: 'forearms', rg_chest: 'chest', rg_upper_back: 'back',
  rg_abdomen: 'core', rg_lower_back: 'back', rg_hip: 'hips', rg_thigh: 'legs', rg_knee: 'legs', rg_leg: 'calves', rg_ankle_foot: 'calves',
} satisfies Record<RegionId, PartId>;

/** Muscles that are trained somewhere else than their region says. */
function partsOfMuscle(id: StructureId, region: RegionId | undefined, e: Exercise): PartId[] {
  switch (id) {
    // On the shoulder blade and the arm bone, but it is the back that pulls with them. Tight, they stop the arm overhead.
    case 'mus_latissimus_dorsi':
    case 'mus_teres_major':
      return e.category === 'stability' ? ['back'] : ['back', 'shoulders'];
    // Lifts the shoulder blade in a press or a handstand; under a ball it is a stiff neck.
    case 'mus_upper_trapezius':
      return e.category === 'stability' ? ['shoulders'] : ['neck', 'back'];
    case 'mus_quadratus_lumborum':
      return ['back', 'core'];
    case 'mus_pelvic_floor':
    case 'mus_diaphragm':
    case 'mus_intercostals':
      return ['core'];
    default: {
      const part = region && REGION_PART[region];
      return part ? [part] : [];
    }
  }
}

/** The parts of the body an exercise works, the main one first. */
export const partsOf = (repo: AnatomyRepository, e: Exercise): PartId[] => [
  ...new Set(e.targets.structureIds.flatMap((id) => partsOfMuscle(id, repo.structure(id)?.regionId, e))),
];

/** What is looked for: one exercise has to have all of it. */
export interface Mix {
  trains: readonly Quality[];
  parts: readonly PartId[];
  gear: readonly GearId[];
}
export const NO_MIX: Mix = { trains: [], parts: [], gear: [] };
export const mixSize = (m: Mix): number => m.trains.length + m.parts.length + m.gear.length;

/** "Mobility + Strength", "Stability · Back", "Strength · Shoulders · Bands + Barbell" — in the order of the chips. */
export const mixTitle = (m: Mix): string =>
  [QUALITIES.filter((q) => m.trains.includes(q)).map((q) => QUALITY_LABEL[q]).join(' + '), PARTS.filter((p) => m.parts.includes(p)).map((p) => PART_LABEL[p]).join(' + '), gearTitle(m.gear)]
    .filter(Boolean)
    .join(' · ');

export interface Found {
  exercise: Exercise;
  trains: readonly Quality[];
  parts: readonly PartId[];
  /** What it is done with: ['none'], or all it needs. */
  gear: readonly GearId[];
}
/** Two exercises in a row for one muscle: a release, then the work. */
export interface Turn {
  muscle: StructureId;
  first: Exercise;
  then: Exercise;
}

/** A stretch of the list under one heading. */
export interface Group {
  key: string;
  /** '' = no heading. */
  title: string;
  exercises: Exercise[];
}

export interface Mixer {
  /** Everything that fits, best first: what is looked for is the main thing it does, and it does little else. */
  find: (mix: Mix) => Found[];
  /** What the Exercises tab lists, in its order: what does all of it; or pairs in turns, each under its muscle's name;
   *  or, with nothing chosen but parts of the body and equipment, everything for them by the main thing it trains. */
  groups: (mix: Mix) => Group[];
  /** How many there would be with one more choice (or with this one alone, for what is chosen already). */
  counts: (mix: Mix) => Record<Quality | PartId | GearId, number>;
  /** What no single exercise can do, pressure on a sore spot and hard work: in turns then, a release of a muscle and the
   *  best exercise for the same one. Nothing while one exercise does it all. */
  turns: (mix: Mix) => Turn[];
  /** A session's worth of it: the best ones that each work another part of the body too, the advanced ones last. Of
   *  pairs in turns it takes whole ones. */
  routine: (mix: Mix, max?: number) => Exercise[];
}

export function createMixer(repo: AnatomyRepository): Mixer {
  const all: Found[] = repo
    .exercises()
    .map((exercise) => ({ exercise, trains: qualitiesOf(exercise), parts: partsOf(repo, exercise), gear: gearOf(exercise) }))
    .sort((a, b) => QUALITIES.indexOf(a.trains[0]!) - QUALITIES.indexOf(b.trains[0]!) || a.exercise.name.localeCompare(b.exercise.name));
  const fits = (f: Found, m: Mix) => m.trains.every((q) => f.trains.includes(q)) && m.parts.every((p) => f.parts.includes(p)) && m.gear.every((g) => f.gear.includes(g));
  /** 0 = exactly this. What needs more than the equipment chosen comes after what doesn't. */
  const distance = (f: Found, m: Mix) =>
    m.trains.reduce((n, q) => n + f.trains.indexOf(q), 0) +
    m.parts.reduce((n, p) => n + f.parts.indexOf(p), 0) +
    (m.trains.length ? f.trains.length - m.trains.length : 0) +
    (m.gear.length ? 2 * (f.gear.length - m.gear.length) : 0);
  /** Things to fetch for it that weren't asked for. */
  const fetch = (f: Found, m: Mix): number => f.gear.filter((g) => g !== 'none' && !m.gear.includes(g)).length;
  const ranked = (mix: Mix) =>
    all
      .filter((f) => fits(f, mix))
      .map((f, i) => ({ f, i, d: distance(f, mix), fetch: fetch(f, mix) }))
      // Of equals the one that needs less.
      .sort((a, b) => a.d - b.d || a.fetch - b.fetch || a.i - b.i);

  // The first level of a track that has it: the third is for those who have been through the other two.
  const firstLevel = new Map<string, number>();
  for (const t of repo.tracks())
    for (const l of t.levels) for (const x of l.exercises) firstLevel.set(x.exerciseId, Math.min(firstLevel.get(x.exerciseId) ?? l.level, l.level));
  /** An advanced one only when nothing else is left. */
  const harder = (e: Exercise): number => (e.prerequisite ? 100 : firstLevel.get(e.id) === 3 ? 3 : 0);

  const turns = (mix: Mix): Turn[] => {
    const work = mix.trains.filter((q) => q !== 'release');
    if (!work.length || work.length === mix.trains.length || all.some((f) => fits(f, mix))) return [];
    // A ball is for the release, all other equipment for the work.
    const forRelease = mix.gear.filter((g) => g === 'ball');
    const then = ranked({ trains: work, parts: mix.parts, gear: mix.gear.filter((g) => g !== 'ball') });
    const used = new Map<Exercise, number>();
    const seen = new Set<StructureId>();
    return ranked({ trains: ['release'], parts: mix.parts, gear: forRelease })
      .flatMap(({ f }): (Turn & { cost: number; choice: number })[] => {
        const muscle = f.exercise.targets.structureIds[0]!;
        if (seen.has(muscle)) return [];
        // The muscle is what it works, or close to that; and not the same one again and again.
        const of = then.flatMap((x) => {
          const rank = x.f.exercise.targets.structureIds.indexOf(muscle);
          return rank < 0 || rank > 2 ? [] : [{ e: x.f.exercise, cost: rank + x.d + harder(x.f.exercise) + x.fetch + (used.get(x.f.exercise) ?? 0) * 3 }];
        });
        if (!of.length) return [];
        const best = of.reduce((a, b) => (b.cost < a.cost ? b : a));
        seen.add(muscle);
        used.set(best.e, (used.get(best.e) ?? 0) + 1);
        return [{ muscle, first: f.exercise, then: best.e, cost: best.cost, choice: of.length }];
      })
      // The closest first; of equals the big muscles, those with the most exercises.
      .sort((a, b) => a.cost - b.cost || b.choice - a.choice)
      .map(({ muscle, first, then: e }) => ({ muscle, first, then: e }));
  };

  return {
    find: (mix) => ranked(mix).map((x) => x.f),
    groups: (mix) => {
      const found = ranked(mix).map((x) => x.f);
      if (!mix.trains.length)
        return QUALITIES.map((q) => ({ key: q, title: QUALITY_LABEL[q], exercises: found.filter((f) => f.trains[0] === q).map((f) => f.exercise) })).filter((g) => g.exercises.length);
      if (found.length) return [{ key: 'all', title: '', exercises: found.map((f) => f.exercise) }];
      return turns(mix).map((t) => ({ key: t.muscle, title: repo.structure(t.muscle)?.name ?? '', exercises: [t.first, t.then] }));
    },
    turns,
    counts: (mix) => {
      const count = (m: Mix) => all.reduce((n, f) => n + Number(fits(f, m)), 0);
      const plus = <T,>(list: readonly T[], x: T) => (list.includes(x) ? list : [...list, x]);
      return Object.fromEntries([
        ...QUALITIES.map((q) => [q, count({ ...mix, trains: plus(mix.trains, q) })]),
        ...PARTS.map((p) => [p, count({ ...mix, parts: plus(mix.parts, p) })]),
        ...GEAR.map((g) => [g, count({ ...mix, gear: plus(mix.gear, g) })]),
      ]) as Record<Quality | PartId | GearId, number>;
    },
    routine: (mix, max = 6) => {
      const pairs = turns(mix);
      if (pairs.length) {
        const parts = new Set<PartId | undefined>();
        const part = (t: Turn) => partsOf(repo, t.first)[0];
        // One muscle of every part first.
        const spread = [...pairs.filter((t) => !parts.has(part(t)) && parts.add(part(t))), ...pairs];
        const chosen: Exercise[] = [];
        for (const t of spread) if (chosen.length + 2 <= max && !chosen.includes(t.first) && !chosen.includes(t.then)) chosen.push(t.first, t.then);
        return chosen;
      }
      const left = ranked(mix).map((x) => ({ ...x, also: x.f.parts.find((p) => !mix.parts.includes(p)), cost: x.d + harder(x.f.exercise) + x.fetch }));
      const picked: Exercise[] = [];
      const taken = new Map<PartId | undefined, number>();
      while (picked.length < max && left.length) {
        const cost = (x: (typeof left)[number]) => x.cost + 2 * (taken.get(x.also) ?? 0);
        const best = left.reduce((a, b) => (cost(b) < cost(a) ? b : a));
        left.splice(left.indexOf(best), 1);
        taken.set(best.also, (taken.get(best.also) ?? 0) + 1);
        picked.push(best.f.exercise);
      }
      return picked;
    },
  };
}

// ─── Typed instead of chosen ─────────────────────────────────────────────────────────────

const WORDS: Record<Quality | PartId | GearId, readonly string[]> = {
  strength: ['strength', 'strong', 'strengthening'],
  mobility: ['mobility', 'flexibility', 'stretch', 'stretches', 'stretching'],
  stability: ['stability', 'balance', 'control'],
  power: ['power', 'explosive', 'plyometrics'],
  cardio: ['cardio', 'conditioning', 'endurance'],
  release: ['release', 'massage'],
  back: ['back', 'lats', 'spine'],
  core: ['core', 'abs', 'trunk'],
  shoulders: ['shoulders', 'delts'],
  chest: ['chest', 'pecs'],
  arms: ['arms', 'biceps', 'triceps'],
  hips: ['hips', 'glutes'],
  legs: ['legs', 'thighs', 'quads', 'hamstrings'],
  calves: ['calf', 'calves', 'ankles', 'foot', 'feet'],
  forearms: ['forearms', 'wrists', 'hands', 'grip'],
  neck: ['neck', 'jaw', 'head'],
  none: ['bodyweight', 'equipment'],
  bands: ['bands', 'banded', 'resistance', 'elastic'],
  dumbbells: ['dumbbells', 'weights'],
  barbell: ['barbell', 'landmine'],
  bar: ['bar', 'pullup'],
  dips: ['dips', 'parallettes'],
  bench: ['bench', 'chair'],
  ball: ['ball', 'roller'],
};
const JOINING = ['and', 'with', 'plus', 'for', 'the', 'on', 'no', 'without', 'exercise', 'exercises'];

/** "stability back", "strength with bands": a search made only of what an exercise can train, where, and with what. */
export function mixFromText(text: string): Mix | null {
  const words = text.toLowerCase().split(/[^a-z]+/).filter((w) => w && !JOINING.includes(w));
  const all = [...QUALITIES, ...PARTS, ...GEAR];
  const named = words.map((w) => all.find((k) => WORDS[k].includes(w)) ?? all.find((k) => w.length >= 3 && WORDS[k].some((x) => x.startsWith(w))));
  if (!words.length || named.includes(undefined)) return null;
  const mix: Mix = { trains: QUALITIES.filter((q) => named.includes(q)), parts: PARTS.filter((p) => named.includes(p)), gear: GEAR.filter((g) => named.includes(g)) };
  // "Back" alone is the name of other things.
  return mix.trains.length || mix.gear.length ? mix : null;
}
