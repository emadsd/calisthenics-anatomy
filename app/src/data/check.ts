/**
 * Guided check — "Find your cause".
 *
 * A short run of questions, each with a demonstration: which side → safety screen → where it hurts
 * → movements that bring it on → pressing the likely trigger points → (pick the source) → a
 * self-test for every driver of that source. The answers are scored into a ranked, explained
 * result and a personal plan.
 *
 * Pure and deterministic: the question sequence is rebuilt from the answers on every call, so going
 * back and changing an answer simply re-routes the rest. Single answers only move the odds — the
 * result says "likely / possible / unlikely", never a diagnosis.
 */
import { anchorSample } from '../anatomy3d/body';
import type { Vec3 } from '../anatomy3d/vec';
import {
  isPainZoneId,
  isStructureId,
  type Assessment,
  type AssessmentId,
  type Condition,
  type ConditionId,
  type Dosage,
  type Exercise,
  type ExerciseCategory,
  type KineticLink,
  type PainZone,
  type PainZoneId,
  type ProvocationOption,
  type ProvocationTest,
  type RedFlag,
  type RedFlagId,
  type Structure,
  type StructureId,
  type TriggerPoint,
  type ZoneVolume,
} from '../domain/schema';
import type { AnatomyRepository } from './repository';
import { strengthPlanFor } from './strength';

// ─── Public types ───────────────────────────────────────────────────────────────────────

export type CheckSubjectId = StructureId | PainZoneId;
export type Answers = Readonly<Record<string, string>>;
export type CheckSide = 'right' | 'left' | 'both';
export type CheckStage = 'side' | 'safety' | 'where' | 'movement' | 'press' | 'source' | 'drivers';
export const CHECK_STAGES: readonly CheckStage[] = ['side', 'safety', 'where', 'movement', 'press', 'source', 'drivers'];

export type OptionTone = 'pain' | 'mob' | 'stab' | 'focus' | 'caution' | 'emergency' | 'neutral';
export interface CheckOption {
  id: string;
  label: string;
  detail?: string;
  tone?: OptionTone;
}

interface QBase {
  /** Answer key: 'side', 'safety', 'where', a pv_ id, `press:<trp id>`, 'source' or an as_ id. */
  id: string;
  title: string;
  prompt: string;
  options: CheckOption[];
  /** 1-based position inside its stage, and the stage's length. */
  index: number;
  count: number;
}
export type CheckQuestion =
  | (QBase & { stage: 'side' })
  | (QBase & { stage: 'safety'; flags: RedFlag[] })
  | (QBase & { stage: 'where'; zones: PainZone[] })
  | (QBase & { stage: 'movement'; test: ProvocationTest })
  | (QBase & { stage: 'press'; trp: TriggerPoint; structure: Structure })
  | (QBase & { stage: 'source'; ranking: SourceScore[] })
  | (QBase & { stage: 'drivers'; assessment: Assessment; links: KineticLink[]; driverOf: Structure });

export type Verdict = 'likely' | 'possible' | 'unlikely';
export interface Reason {
  text: string;
  /** What that answer means, in plain words. */
  detail?: string;
  /** + supports · − counts against. */
  weight: number;
  /** From the anatomy (where it lies, where it refers), not from an answer. */
  prior?: true;
}
export interface SourceScore {
  kind: 'structure' | 'condition';
  id: StructureId | ConditionId;
  name: string;
  score: number;
  verdict: Verdict;
  reasons: Reason[];
  /** At least one answer (movement or press) spoke for it — not just where it sits. */
  supported: boolean;
  structure?: Structure;
  condition?: Condition;
}

export type DriverVerdict = 'likely' | 'possible' | 'untested' | 'unlikely';
export type TestResult = 'pass' | 'fail' | 'skip';
export interface DriverResult {
  link: KineticLink;
  cause: Structure;
  verdict: DriverVerdict;
  tests: { assessment: Assessment; result: TestResult | null; viaMovement: boolean }[];
}

export type PlanKey = 'release' | 'calm' | 'fix' | 'rebuild';
export interface PlanItem {
  exercise: Exercise;
  dosage: Dosage;
}
export interface PlanBlock {
  key: PlanKey;
  title: string;
  why: string;
  items: PlanItem[];
}

export interface CheckResult {
  side: CheckSide;
  zone: PainZone | null;
  stoppedBy: RedFlag | null;
  sources: SourceScore[];
  /** A likely source that needs assessing before any self-treatment (e.g. a stiff, frozen shoulder). */
  assessFirst: Condition | null;
  driverOf: Structure | null;
  drivers: DriverResult[];
  plan: PlanBlock[];
  /** The plan in session order (release → mobility → stability), each exercise once. */
  items: PlanItem[];
}

export interface CheckWalk {
  subjectId: CheckSubjectId;
  title: string;
  /** Answered questions, in order. */
  asked: CheckQuestion[];
  /** The question to show now; null when the check is finished or stopped. */
  next: CheckQuestion | null;
  stoppedBy: RedFlag | null;
  done: boolean;
}

// ─── Tunables ───────────────────────────────────────────────────────────────────────────

const MAX_WHERE = 8;
const MAX_MOVEMENT = 5;
const MAX_PRESS = 4;
const MAX_PRESS_STRUCTURES = 3;
const MAX_DRIVER_TESTS = 7;
/** A trigger point this close (cm) to a pain zone sits "right there". */
const NEAR_CM = 3;
const LIKELY = 3;
const POSSIBLE = 1;
const PRESS_POINTS = { yes: 3, tender: 0.5, no: -1 } as const;
/** Most drills per plan block — keeps a full plan around 20 minutes. */
const MAX_PLAN = { release: 2, calm: 1, fix: 3 } as const;
/** Flags the check handles itself (tendon irritation is one of its outcomes), so they don't stop it. */
const NOT_A_STOP = new Set<RedFlagId>(['rf_tendinopathy']);

export const isCheckSubjectId = (v: unknown): v is CheckSubjectId => isStructureId(v) || isPainZoneId(v);

// ─── Geometry: which zones a muscle sits under, which muscles sit under a zone ───────────

const geoCache = new WeakMap<AnatomyRepository, { zonesNear: Map<StructureId, [PainZoneId, number][]> }>();

function segmentDistance(p: Vec3, a: Vec3, b: Vec3): number {
  const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const ap = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const len2 = ab[0]! * ab[0]! + ab[1]! * ab[1]! + ab[2]! * ab[2]!;
  const t = len2 ? Math.max(0, Math.min(1, (ap[0]! * ab[0]! + ap[1]! * ab[1]! + ap[2]! * ab[2]!) / len2)) : 0;
  return Math.hypot(a[0] + ab[0]! * t - p[0], a[1] + ab[1]! * t - p[1], a[2] + ab[2]! * t - p[2]);
}
const volumeGap = (p: Vec3, v: ZoneVolume): number => {
  const a = anchorSample(v.from).p;
  const b = v.to ? anchorSample(v.to).p : a;
  return segmentDistance(p, a, b) - v.radius;
};

/** Zones within NEAR_CM of any of the structure's trigger points, nearest first. */
function zonesNear(repo: AnatomyRepository, id: StructureId): [PainZoneId, number][] {
  let cache = geoCache.get(repo);
  if (!cache) {
    cache = { zonesNear: new Map() };
    geoCache.set(repo, cache);
  }
  const hit = cache.zonesNear.get(id);
  if (hit) return hit;
  const points = repo.triggerPointsFor(id).map((t) => anchorSample(t.anchor).p);
  const out: [PainZoneId, number][] = [];
  if (points.length) {
    for (const z of repo.painZones()) {
      let gap = Infinity;
      for (const p of points) for (const v of z.volumes) gap = Math.min(gap, volumeGap(p, v));
      if (gap <= NEAR_CM) out.push([z.id, gap]);
    }
  }
  out.sort((a, b) => a[1] - b[1]);
  cache.zonesNear.set(id, out);
  return out;
}

const structuresNear = (repo: AnatomyRepository, zoneId: PainZoneId): Structure[] =>
  repo.structures().filter((s) => zonesNear(repo, s.id).some(([z]) => z === zoneId));

// ─── The walk ───────────────────────────────────────────────────────────────────────────

const SKIP: CheckOption = { id: 'skip', label: 'Not sure / skip', tone: 'neutral' };

interface Ctx {
  repo: AnatomyRepository;
  subjectId: CheckSubjectId;
  structure: Structure | null;
  zone: PainZone | null;
  answers: Answers;
}

function whereZones(repo: AnatomyRepository, s: Structure): PainZone[] {
  const ids: PainZoneId[] = [];
  const add = (id: PainZoneId) => {
    if (!ids.includes(id)) ids.push(id);
  };
  if (repo.triggerPointsFor(s.id).length) {
    for (const [id] of zonesNear(repo, s.id)) add(id);
    const referral = [...repo.referralMap(s.id)];
    for (const [id, i] of referral) if (i === 'essential') add(id);
    for (const [id, i] of referral) if (i === 'spillover') add(id);
  } else {
    for (const z of repo.painZones()) if (z.regionId === s.regionId) add(z.id);
  }
  return ids
    .slice(0, MAX_WHERE)
    .map((id) => repo.painZone(id))
    .filter((z): z is PainZone => !!z);
}

function movementTests(ctx: Ctx, zone: PainZone | null): ProvocationTest[] {
  const all = ctx.repo.provocations();
  const scored = all
    .map((t, i) => ({
      t,
      i,
      rel: (zone && t.zoneIds.includes(zone.id) ? 2 : 0) + (ctx.structure && t.structureIds.includes(ctx.structure.id) ? 1 : 0),
    }))
    .filter((x) => x.rel > 0)
    .sort((a, b) => b.rel - a.rel || a.t.rank - b.t.rank || a.i - b.i)
    .slice(0, MAX_MOVEMENT);
  return scored.sort((a, b) => a.i - b.i).map((x) => x.t);
}

/** The chosen (or given) pain zone. */
function zoneOf(ctx: Ctx): PainZone | null {
  if (ctx.zone) return ctx.zone;
  const w = ctx.answers.where;
  return w && isPainZoneId(w) ? (ctx.repo.painZone(w) ?? null) : null;
}

function verdictOf(score: number): Verdict {
  return score >= LIKELY ? 'likely' : score >= POSSIBLE ? 'possible' : 'unlikely';
}

/** Ranked possible sources, with the reasons behind every point. */
function scoreSources(ctx: Ctx, tests: ProvocationTest[], pressed: TriggerPoint[]): SourceScore[] {
  const { repo, answers } = ctx;
  const zone = zoneOf(ctx);
  const map = new Map<string, SourceScore>();
  const entry = (kind: 'structure' | 'condition', id: StructureId | ConditionId): SourceScore | null => {
    let e = map.get(id);
    if (!e) {
      const structure = kind === 'structure' ? repo.structure(id as StructureId) : undefined;
      const condition = kind === 'condition' ? repo.condition(id as ConditionId) : undefined;
      if (!structure && !condition) return null;
      e = { kind, id, name: structure?.name ?? condition?.name ?? id, score: 0, verdict: 'unlikely', reasons: [], supported: false, structure, condition };
      map.set(id, e);
    }
    return e;
  };
  const prior = (id: StructureId, value: number, text?: string) => {
    const e = entry('structure', id);
    if (!e || e.score >= value) return;
    e.score = value;
    if (text) e.reasons = [{ text, weight: value, prior: true }];
  };

  if (ctx.structure) prior(ctx.structure.id, 2);
  if (zone) {
    for (const src of repo.referralSources(zone.id)) {
      const value = src.tier === 'primary' ? 1.5 : 0.5;
      prior(src.structure.id, value, `Its trigger points refer pain to the ${zone.name.toLowerCase()}`);
    }
    for (const s of structuresNear(repo, zone.id)) prior(s.id, 1, `It lies right under the ${zone.name.toLowerCase()}`);
  }

  for (const t of tests) {
    const opt = t.options.find((o) => o.id === answers[t.id]);
    if (!opt) continue;
    for (const pt of opt.points) {
      const e = pt.structureId ? entry('structure', pt.structureId) : pt.conditionId ? entry('condition', pt.conditionId) : null;
      if (!e) continue;
      e.score += pt.weight;
      e.reasons.push({ text: `${t.name} — “${opt.label}”`, detail: opt.meaning, weight: pt.weight });
    }
  }
  const yesSeen = new Set<string>();
  for (const trp of pressed) {
    const a = answers[`press:${trp.id}`];
    if (a !== 'yes' && a !== 'tender' && a !== 'no') continue;
    const e = entry('structure', trp.structureId);
    if (!e) continue;
    // A second point of the same muscle confirms rather than doubles the evidence.
    const points = a === 'yes' && yesSeen.has(trp.structureId) ? 1 : PRESS_POINTS[a];
    if (a === 'yes') yesSeen.add(trp.structureId);
    e.score += points;
    const where = `${trp.code} (${trp.name.toLowerCase()})`;
    e.reasons.push({
      text:
        a === 'yes'
          ? `Pressing ${where} brought on your familiar pain`
          : a === 'tender'
            ? `${where} was tender, but it isn’t your pain`
            : `Pressing ${where} didn’t bring it on`,
      weight: points,
    });
  }
  const order = [...map.keys()];
  const out = [...map.values()].filter((e) => e.score > 0 || e.reasons.length);
  for (const e of out) {
    e.score = Math.round(e.score * 10) / 10;
    e.verdict = verdictOf(e.score);
    e.supported = e.reasons.some((r) => !r.prior && r.weight > 0);
  }
  const kindRank = (e: SourceScore) => (e.kind === 'structure' ? 0 : 1);
  return out.sort((a, b) => b.score - a.score || kindRank(a) - kindRank(b) || order.indexOf(a.id) - order.indexOf(b.id));
}

/** Trigger points to press: the best-scoring muscles' points nearest the complaint. */
function pressList(ctx: Ctx, ranking: SourceScore[]): TriggerPoint[] {
  const { repo } = ctx;
  const zone = zoneOf(ctx);
  const muscles = ranking
    .filter((r) => r.kind === 'structure' && r.score > 0 && repo.triggerPointsFor(r.id as StructureId).length)
    .slice(0, MAX_PRESS_STRUCTURES);
  // The page the check was opened from is pressed first — even if movements spoke against it.
  if (ctx.structure && repo.triggerPointsFor(ctx.structure.id).length) {
    const at = muscles.findIndex((m) => m.id === ctx.structure!.id);
    const own = at >= 0 ? muscles.splice(at, 1)[0] : ranking.find((r) => r.id === ctx.structure!.id);
    if (own) {
      muscles.unshift(own);
      muscles.length = Math.min(muscles.length, MAX_PRESS_STRUCTURES);
    }
  }
  const out: TriggerPoint[] = [];
  muscles.forEach((m, i) => {
    const trps = [...repo.triggerPointsFor(m.id as StructureId)].sort((a, b) => trpRank(a, zone) - trpRank(b, zone));
    const take = i === 0 || m.id === ctx.structure?.id ? 2 : 1;
    for (const t of trps.slice(0, take)) if (out.length < MAX_PRESS) out.push(t);
  });
  return out;
}
function trpRank(t: TriggerPoint, zone: PainZone | null): number {
  let r = t.prevalence === 'common' ? 0 : 2;
  if (zone) {
    const ref = t.referrals.find((x) => x.painZoneId === zone.id);
    if (ref?.intensity === 'essential') r -= 4;
    else if (ref) r -= 2;
    else if (zone.volumes.some((v) => volumeGap(anchorSample(t.anchor).p, v) <= NEAR_CM)) r -= 3;
  }
  return r;
}

/** Muscles whose drivers are worth checking, best first (a likely tendon problem counts for its muscles). */
function driverCandidates(ctx: Ctx, ranking: SourceScore[]): { structure: Structure; score: number }[] {
  const { repo } = ctx;
  const out: { structure: Structure; score: number }[] = [];
  const add = (s: Structure | undefined, score: number) => {
    if (!s || !repo.kineticChain(s.id).upstream.length) return;
    const hit = out.find((x) => x.structure.id === s.id);
    if (hit) hit.score = Math.max(hit.score, score);
    else out.push({ structure: s, score });
  };
  for (const r of ranking) {
    if (r.verdict === 'unlikely') continue;
    // Another muscle needs an answer in its favour; the one the check was opened from may stand on its own.
    if (r.kind === 'structure' && (r.supported || r.id === ctx.structure?.id)) add(r.structure, r.score);
    else if (r.verdict === 'likely') for (const id of r.condition?.structureIds ?? []) if (ranking.some((x) => x.id === id && x.verdict !== 'unlikely')) add(repo.structure(id), r.score);
  }
  return out.sort((a, b) => b.score - a.score);
}
/** A clear winner (2+ points ahead) is checked without asking. */
const CLEAR_LEAD = 2;

/**
 * One test per driver: each link's own (first) test; a later one only if the earlier was skipped.
 * Tests already answered by a movement question, or already on the list for another driver, cover it.
 */
function driverTests(ctx: Ctx, of: Structure, preAnswered: Map<AssessmentId, 'pass' | 'fail'>): { a: Assessment; links: KineticLink[] }[] {
  const { repo, answers } = ctx;
  const links = repo.kineticChain(of.id).upstream.map((n) => n.link);
  const out: { a: Assessment; links: KineticLink[] }[] = [];
  for (const l of links) {
    for (const id of l.assessmentIds) {
      if (preAnswered.has(id)) break;
      const hit = out.find((x) => x.a.id === id);
      if (hit) hit.links.push(l);
      else {
        const a = repo.assessment(id);
        if (!a) continue;
        out.push({ a, links: [l] });
      }
      if (answers[id] !== 'skip') break;
    }
  }
  return out.slice(0, MAX_DRIVER_TESTS);
}

function preAnsweredTests(tests: ProvocationTest[], answers: Answers): Map<AssessmentId, 'pass' | 'fail'> {
  const out = new Map<AssessmentId, 'pass' | 'fail'>();
  for (const t of tests) {
    const opt: ProvocationOption | undefined = t.options.find((o) => o.id === answers[t.id]);
    if (opt?.answers) out.set(opt.answers.assessmentId, opt.answers.result);
  }
  return out;
}

const URGENCY_TONE = { emergency: 'emergency', urgent: 'caution', soon: 'caution' } as const;

/** Everything decided by the answers so far: the questions asked, the next one, or the end. */
export function walkCheck(repo: AnatomyRepository, subjectId: CheckSubjectId, answers: Answers): CheckWalk | null {
  const structure = isStructureId(subjectId) ? (repo.structure(subjectId) ?? null) : null;
  const zone = isPainZoneId(subjectId) ? (repo.painZone(subjectId) ?? null) : null;
  if (!structure && !zone) return null;
  const ctx: Ctx = { repo, subjectId, structure, zone, answers };
  const title = structure ? structure.name : zone!.name;
  const asked: CheckQuestion[] = [];
  const result = (next: CheckQuestion | null, stoppedBy: RedFlag | null = null): CheckWalk => ({
    subjectId,
    title,
    asked,
    next,
    stoppedBy,
    done: !next,
  });
  /** Ask `q` unless it's answered with one of its own options; returns false when the walk stops here. */
  const step = (q: CheckQuestion): boolean => {
    const a = answers[q.id];
    if (a === undefined || !q.options.some((o) => o.id === a)) return false;
    asked.push(q);
    return true;
  };

  // 1 · Side
  const side: CheckQuestion = {
    stage: 'side',
    id: 'side',
    title: 'Which side hurts?',
    prompt: 'The demonstrations will show that side.',
    options: [
      { id: 'right', label: 'Right' },
      { id: 'left', label: 'Left' },
      { id: 'both', label: 'Both sides' },
    ],
    index: 1,
    count: 1,
  };
  if (!step(side)) return result(side);

  // 2 · Safety
  const regionFlags = structure ? repo.redFlagsFor(structure.id) : repo.redFlagsIn([zone!.regionId]);
  const flags = regionFlags.filter((f) => !NOT_A_STOP.has(f.id));
  if (flags.length) {
    const safety: CheckQuestion = {
      stage: 'safety',
      id: 'safety',
      title: 'First, a safety check',
      prompt: 'Does any of these describe your pain?',
      flags,
      options: [
        { id: 'none', label: 'None of these', tone: 'mob' },
        ...flags.map((f): CheckOption => ({ id: f.id, label: f.title, detail: f.signs.join(' · '), tone: URGENCY_TONE[f.urgency] })),
      ],
      index: 1,
      count: 1,
    };
    if (!step(safety)) return result(safety);
    if (answers.safety !== 'none') return result(null, repo.redFlag(answers.safety as RedFlagId) ?? null);
  }

  // 3 · Where (opened from a muscle or joint)
  if (structure) {
    const zones = whereZones(repo, structure);
    if (zones.length) {
      const where: CheckQuestion = {
        stage: 'where',
        id: 'where',
        title: 'Where do you feel it most?',
        prompt: 'Pick the area closest to your pain.',
        zones,
        options: [...zones.map((z): CheckOption => ({ id: z.id, label: z.name, detail: z.clinicalName })), { id: 'other', label: 'Somewhere else' }],
        index: 1,
        count: 1,
      };
      if (!step(where)) return result(where);
    }
  }
  const z = zoneOf(ctx);

  // 4 · Movements
  const tests = movementTests(ctx, z);
  for (const [i, t] of tests.entries()) {
    const q: CheckQuestion = {
      stage: 'movement',
      id: t.id,
      title: t.name,
      prompt: t.question,
      test: t,
      options: [...t.options.map((o): CheckOption => ({ id: o.id, label: o.label, tone: o.stop ? 'emergency' : undefined })), SKIP],
      index: i + 1,
      count: tests.length,
    };
    if (!step(q)) return result(q);
    const opt = t.options.find((o) => o.id === answers[t.id]);
    if (opt?.stop) return result(null, repo.redFlag(opt.stop) ?? null);
  }

  // 5 · Press the trigger points
  const afterMovement = scoreSources(ctx, tests, []);
  const pressed = pressList(ctx, afterMovement);
  for (const [i, trp] of pressed.entries()) {
    const s = repo.structure(trp.structureId);
    if (!s) continue;
    const q: CheckQuestion = {
      stage: 'press',
      id: `press:${trp.id}`,
      title: `Press ${s.name} ${trp.code}`,
      prompt: 'Press the X firmly for 10–15 s. Does it bring on YOUR familiar pain — here, or where you usually feel it?',
      trp,
      structure: s,
      options: [
        { id: 'yes', label: 'Yes — that’s my pain', tone: 'pain' },
        { id: 'tender', label: 'Tender, but not my pain' },
        { id: 'no', label: 'Nothing much' },
        { id: 'skip', label: 'Can’t find it / skip', tone: 'neutral' },
      ],
      index: i + 1,
      count: pressed.length,
    };
    if (!step(q)) return result(q);
  }
  const ranking = scoreSources(ctx, tests, pressed);

  // A likely source that needs a clinician first ends the check here.
  if (ranking.some((r) => r.condition?.assessFirst && r.verdict === 'likely')) return result(null);

  // 6 · Whose drivers?
  const candidates = driverCandidates(ctx, ranking);
  const [first, second] = candidates;
  let driverOf: Structure | null = first && (!second || first.score - second.score >= CLEAR_LEAD) ? first.structure : null;
  if (!driverOf && candidates.length > 1) {
    const q: CheckQuestion = {
      stage: 'source',
      id: 'source',
      title: 'Most likely source',
      prompt: 'Check what overloads it?',
      ranking,
      options: [
        ...candidates.map(({ structure: s }): CheckOption => {
          const r = ranking.find((x) => x.id === s.id);
          return { id: s.id, label: s.name, detail: r ? `${r.verdict === 'likely' ? 'Likely' : 'Possible'} source` : 'Linked to the likely source', tone: 'focus' };
        }),
        { id: 'none', label: 'Skip this part', tone: 'neutral' },
      ],
      index: 1,
      count: 1,
    };
    if (!step(q)) return result(q);
    driverOf = answers.source && isStructureId(answers.source) ? (candidates.find((c) => c.structure.id === answers.source)?.structure ?? null) : null;
  }

  // 7 · Driver self-tests
  if (driverOf) {
    const pre = preAnsweredTests(tests, answers);
    const list = driverTests(ctx, driverOf, pre);
    for (const [i, { a, links }] of list.entries()) {
      const q: CheckQuestion = {
        stage: 'drivers',
        id: a.id,
        title: a.name,
        prompt: a.purpose,
        assessment: a,
        links,
        driverOf,
        options: [
          { id: 'pass', label: 'Passed', detail: a.pass, tone: 'mob' },
          { id: 'fail', label: 'Didn’t pass', detail: a.ifFail, tone: 'pain' },
          { id: 'skip', label: 'Can’t do it now / not sure', tone: 'neutral' },
        ],
        index: i + 1,
        count: list.length,
      };
      if (!step(q)) return result(q);
    }
  }
  return result(null);
}

// ─── Result ─────────────────────────────────────────────────────────────────────────────

const CATEGORY_ORDER: ExerciseCategory[] = ['release', 'active_mobility', 'stability'];

function driverVerdicts(repo: AnatomyRepository, of: Structure, answers: Answers, pre: Map<AssessmentId, 'pass' | 'fail'>): DriverResult[] {
  const rank: Record<DriverVerdict, number> = { likely: 0, possible: 1, untested: 2, unlikely: 3 };
  return repo
    .kineticChain(of.id)
    .upstream.map((n): DriverResult => {
      const tests = n.link.assessmentIds
        .map((id) => repo.assessment(id))
        .filter((a): a is Assessment => !!a)
        .map((assessment) => {
          const viaMovement = pre.has(assessment.id);
          const raw = viaMovement ? pre.get(assessment.id) : answers[assessment.id];
          const result: TestResult | null = raw === 'pass' || raw === 'fail' || raw === 'skip' ? raw : null;
          return { assessment, result, viaMovement };
        });
      // The link's own (first) test decides; the shared ones only add or break ties.
      const [own, ...shared] = tests;
      const sharedFail = shared.some((t) => t.result === 'fail');
      const sharedPass = shared.some((t) => t.result === 'pass');
      let verdict: DriverVerdict;
      if (own?.result === 'fail') verdict = 'likely';
      else if (own?.result === 'pass') verdict = sharedFail ? 'possible' : 'unlikely';
      else if (sharedFail) verdict = 'possible';
      else if (sharedPass) verdict = 'unlikely';
      else verdict = 'untested';
      return { link: n.link, cause: n.other, verdict, tests };
    })
    .sort((a, b) => rank[a.verdict] - rank[b.verdict] || b.link.strength - a.link.strength);
}

/** The scored result of a (finished or stopped) walk. */
export function checkResult(repo: AnatomyRepository, subjectId: CheckSubjectId, answers: Answers): CheckResult | null {
  const walk = walkCheck(repo, subjectId, answers);
  if (!walk) return null;
  const structure = isStructureId(subjectId) ? (repo.structure(subjectId) ?? null) : null;
  const ctx: Ctx = { repo, subjectId, structure, zone: isPainZoneId(subjectId) ? (repo.painZone(subjectId) ?? null) : null, answers };
  const zone = zoneOf(ctx);
  const side: CheckSide = answers.side === 'left' || answers.side === 'both' ? answers.side : 'right';
  const tests = walk.asked.flatMap((q) => (q.stage === 'movement' ? [q.test] : []));
  const pressed = walk.asked.flatMap((q) => (q.stage === 'press' ? [q.trp] : []));
  const sources = walk.stoppedBy ? [] : scoreSources(ctx, tests, pressed);
  const assessFirst = sources.find((r) => r.condition?.assessFirst && r.verdict === 'likely')?.condition ?? null;
  const driverQ = walk.asked.find((q): q is Extract<CheckQuestion, { stage: 'drivers' }> => q.stage === 'drivers');
  const candidates = driverCandidates(ctx, sources);
  const [c1, c2] = candidates;
  const driverOf =
    driverQ?.driverOf ??
    (answers.source && isStructureId(answers.source)
      ? candidates.find((c) => c.structure.id === answers.source)?.structure
      : c1 && (!c2 || c1.score - c2.score >= CLEAR_LEAD) && answers.source !== 'none'
        ? c1.structure
        : undefined) ??
    null;
  const pre = preAnsweredTests(tests, answers);
  const drivers = driverOf && !assessFirst ? driverVerdicts(repo, driverOf, answers, pre) : [];

  const plan: PlanBlock[] = [];
  if (!walk.stoppedBy && !assessFirst) {
    const used = new Set<string>();
    const take = (list: (Exercise | undefined)[], max: number): Exercise[] => {
      const out: Exercise[] = [];
      for (const e of list) {
        if (!e || used.has(e.id) || out.length >= max) continue;
        used.add(e.id);
        out.push(e);
      }
      return out;
    };
    // A one-sided complaint: release and calming work on that side only (strength work stays as written).
    const oneSide = (e: Exercise): PlanItem =>
      side !== 'both' && e.dosage.perSide && (e.category === 'release' || e.dosage.kind === 'hold')
        ? { exercise: e, dosage: { ...e.dosage, perSide: false } as Dosage }
        : { exercise: e, dosage: e.dosage };
    const asIs = (e: Exercise): PlanItem => ({ exercise: e, dosage: e.dosage });

    const yes = pressed.filter((t) => answers[`press:${t.id}`] === 'yes');
    const release = take(yes.map((t) => repo.releaseFor(t.id)[0]), MAX_PLAN.release);
    if (release.length)
      plan.push({
        key: 'release',
        title: 'Release',
        why: `The trigger point${yes.length > 1 ? 's' : ''} that brought on your pain: ${yes.map((t) => `${repo.structure(t.structureId)?.name ?? ''} ${t.code}`).join(', ')}.`,
        items: release.map(oneSide),
      });
    const conditions = sources.filter((r) => r.kind === 'condition' && r.verdict === 'likely' && r.condition);
    const calm = take(conditions.map((r) => repo.exercise(r.condition!.exerciseIds[0]!)), MAX_PLAN.calm);
    if (calm.length)
      plan.push({
        key: 'calm',
        title: 'Calm it down',
        why: `Gentle loading for ${conditions.map((r) => r.condition!.shortName.toLowerCase()).join(' and ')} pain.`,
        items: calm.map(oneSide),
      });
    // One drill per positive driver first (strongest drivers first), then their second drills.
    const likely = drivers.filter((d) => d.verdict === 'likely');
    const rounds = [0, 1].flatMap((i) => likely.map((d) => (d.link.fixExerciseIds[i] ? repo.exercise(d.link.fixExerciseIds[i]!) : undefined)));
    const fix = take(rounds, MAX_PLAN.fix);
    if (fix.length)
      plan.push({
        key: 'fix',
        title: 'Fix what overloads it',
        why: `For the driver${likely.length > 1 ? 's' : ''} you tested positive for: ${likely.map((d) => `${d.cause.name.toLowerCase()} (${d.link.cause.state})`).join(', ')}.`,
        items: fix.map(asIs),
      });
    const top = sources.find((r) => r.kind === 'structure' && r.verdict === 'likely' && r.structure?.kind === 'muscle');
    if (top?.structure && !calm.length) {
      const sp = strengthPlanFor(repo, top.structure.id);
      const rebuild = take([sp.drills[0] ?? sp.instead[0]], 1);
      if (rebuild.length)
        plan.push({
          key: 'rebuild',
          title: 'Rebuild',
          why: `Once it’s calm, load the ${top.structure.name.toLowerCase()} again so it copes next time.`,
          items: rebuild.map(asIs),
        });
    }
  }
  const items = CATEGORY_ORDER.flatMap((c) => plan.flatMap((b) => b.items).filter((i) => i.exercise.category === c));

  return { side, zone, stoppedBy: walk.stoppedBy, sources, assessFirst, driverOf, drivers, plan, items };
}

/** The verdict for each upstream link of `structureId` from a stored check, if that check reached its drivers. */
export function driverVerdictsFor(
  repo: AnatomyRepository,
  subjectId: CheckSubjectId,
  answers: Answers,
  structureId: StructureId,
): Map<string, DriverVerdict> | null {
  const r = checkResult(repo, subjectId, answers);
  if (!r?.driverOf || r.driverOf.id !== structureId) return null;
  return new Map(r.drivers.map((d) => [d.link.id, d.verdict]));
}

