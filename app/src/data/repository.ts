/**
 * Read-side repository over a Dataset: builds every reverse index once, exposes intention-revealing
 * queries. The UI depends on the AnatomyRepository interface only, so the backing store can move
 * to SQLite (expo-sqlite) without touching screens.
 */
import type {
  Assessment,
  BodyRegion,
  CalisthenicsSkill,
  Dataset,
  DeficitState,
  Equipment,
  EquipmentId,
  EvidenceLevel,
  Exercise,
  ExerciseCategory,
  ExerciseId,
  KineticLink,
  PainZone,
  PainZoneId,
  RedFlag,
  RedFlagId,
  ReferralIntensity,
  RegionId,
  ReleaseExercise,
  SkillId,
  Structure,
  StructureId,
  TriggerPoint,
  TriggerPointId,
  AssessmentId,
  Condition,
  ConditionId,
  ProvocationId,
  ProvocationTest,
  TrackId,
  TrackKind,
  TrainingTrack,
  Urgency,
} from '../domain/schema';

// ─── Query result types ──────────────────────────────────────────────────────────────────

export interface ReferralSource {
  structure: Structure;
  /** This structure's trigger points that refer into the zone. */
  triggerPoints: TriggerPoint[];
  /** primary = at least one essential referral; secondary = spillover only. */
  tier: 'primary' | 'secondary';
  score: number;
}

export type ChainDirection = 'upstream' | 'downstream';

export interface ChainNode {
  link: KineticLink;
  direction: ChainDirection;
  /** Structure on the far side of the link. */
  other: Structure;
  otherState: DeficitState;
  selfState: DeficitState;
  /** The other structure appears in both directions → feedback loop. */
  loop: boolean;
}

export interface KineticChain {
  upstream: ChainNode[];
  downstream: ChainNode[];
}

export type SkillRole = 'stabilizer' | 'restriction' | 'demand';

export interface SkillInvolvement {
  skill: CalisthenicsSkill;
  roles: SkillRole[];
  detail: string;
}

/** `fuzzy`: nothing matched as typed, so this is a close spelling (e.g. “suprasonatus” → Supraspinatus). */
export type SearchHit =
  | { kind: 'structure'; item: Structure; score: number; fuzzy?: true }
  | { kind: 'painZone'; item: PainZone; score: number; fuzzy?: true }
  | { kind: 'exercise'; item: Exercise; score: number; fuzzy?: true }
  | { kind: 'skill'; item: CalisthenicsSkill; score: number; fuzzy?: true }
  | { kind: 'track'; item: TrainingTrack; score: number; fuzzy?: true };

export interface AnatomyRepository {
  readonly version: string;
  regions(): readonly BodyRegion[];
  region(id: RegionId): BodyRegion | undefined;
  structures(): readonly Structure[];
  structure(id: StructureId): Structure | undefined;
  triggerPoint(id: TriggerPointId): TriggerPoint | undefined;
  triggerPointsFor(structureId: StructureId): readonly TriggerPoint[];
  painZones(): readonly PainZone[];
  painZone(id: PainZoneId): PainZone | undefined;
  /** Merged referral map for a structure (or one of its trigger points). Essential beats spillover. */
  referralMap(structureId: StructureId, triggerPointId?: TriggerPointId | null): ReadonlyMap<PainZoneId, ReferralIntensity>;
  /** Mode A — "Where does it hurt?": ranked structures whose trigger points refer into the zone. */
  referralSources(painZoneId: PainZoneId): ReferralSource[];
  /** "What affects what": upstream drivers and downstream consequences of a structure. */
  kineticChain(structureId: StructureId): KineticChain;
  exercises(): readonly Exercise[];
  exercise(id: ExerciseId): Exercise | undefined;
  exercisesFor(structureId: StructureId, category?: ExerciseCategory): Exercise[];
  releaseFor(triggerPointId: TriggerPointId): ReleaseExercise[];
  equipment(id: EquipmentId): Equipment | undefined;
  assessment(id: AssessmentId): Assessment | undefined;
  assessmentsFor(structureId: StructureId): Assessment[];
  redFlag(id: RedFlagId): RedFlag | undefined;
  /** Red flags for a set of body regions, most urgent first. */
  redFlagsIn(regionIds: readonly RegionId[]): RedFlag[];
  /** Guided check: movement questions (authoring order) and non-muscle sources. */
  provocations(): readonly ProvocationTest[];
  provocation(id: ProvocationId): ProvocationTest | undefined;
  condition(id: ConditionId): Condition | undefined;
  /** Training tracks (Train tab), authoring order; optionally one kind. */
  tracks(kind?: TrackKind): readonly TrainingTrack[];
  track(id: TrackId): TrainingTrack | undefined;
  /** Tracks whose levels use this exercise. */
  tracksUsing(exerciseId: ExerciseId): TrainingTrack[];
  /** Red flags for the structure's own region AND every region it refers pain into. */
  redFlagsFor(structureId: StructureId): RedFlag[];
  skills(): readonly CalisthenicsSkill[];
  skill(id: SkillId): CalisthenicsSkill | undefined;
  skillsInvolving(structureId: StructureId): SkillInvolvement[];
  search(query: string, limit?: number): SearchHit[];
}

// ─── Implementation ──────────────────────────────────────────────────────────────────────

const URGENCY_RANK: Record<Urgency, number> = { emergency: 0, urgent: 1, soon: 2 };
const EVIDENCE_RANK: Record<EvidenceLevel, number> = { research: 0, clinical: 1, heuristic: 2 };
const CATEGORY_RANK: Record<ExerciseCategory, number> = { release: 0, active_mobility: 1, stability: 2 };

function byId<T extends { id: string }>(items: readonly T[]): Map<T['id'], T> {
  return new Map(items.map((item) => [item.id as T['id'], item]));
}

function groupBy<K, T>(items: readonly T[], keysOf: (item: T) => readonly K[]): Map<K, T[]> {
  const map = new Map<K, T[]>();
  for (const item of items) {
    for (const key of keysOf(item)) {
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
  }
  return map;
}

const normalize = (s: string): string =>
  s.toLowerCase().replace(/[’‘`]/g, "'").replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();

function matchScore(query: string, candidates: readonly string[]): number {
  let best = 0;
  for (const raw of candidates) {
    const text = normalize(raw);
    if (!text) continue;
    let score = 0;
    if (text === query) score = 100;
    else if (text.startsWith(query)) score = 80;
    else if (text.split(' ').some((w) => w.startsWith(query))) score = 60;
    else if (text.includes(query)) score = 40;
    if (score > best) best = score;
  }
  return best;
}

/**
 * Edit distance with adjacent transpositions (optimal string alignment), stopping early: any result
 * above `cap` comes back as `cap + 1`.
 */
export function editDistance(a: string, b: string, cap: number): number {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let before = new Array<number>(b.length + 1).fill(0);
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  let cur = new Array<number>(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      let v = Math.min((prev[j] as number) + 1, (cur[j - 1] as number) + 1, (prev[j - 1] as number) + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (before[j - 2] as number) + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > cap) return cap + 1;
    [before, prev, cur] = [prev, cur, before];
  }
  return Math.min(prev[b.length] as number, cap + 1);
}

/** Typos allowed for a query of this many letters (spaces ignored). */
const typoBudget = (letters: number) => (letters < 4 ? 0 : letters < 6 ? 1 : letters < 9 ? 2 : 3);

/**
 * Spelling-tolerant score (0 = no match), used only when nothing matches as typed. The query, spaces
 * removed, is compared with every word of each name and with the whole name run together
 * (“supra spinatus”, “rectus abdominus”), and with the start of each word while the user is still typing.
 */
function fuzzyScore(query: string, candidates: readonly string[]): number {
  const q = query.replace(/ /g, '');
  const cap = typoBudget(q.length);
  if (!cap) return 0;
  let best = 0;
  for (const raw of candidates) {
    const text = normalize(raw);
    if (!text) continue;
    for (const target of [text.replace(/ /g, ''), ...text.split(' ')]) {
      if (target.length < 3) continue;
      const whole = editDistance(q, target, cap);
      if (whole <= cap) best = Math.max(best, 30 - 8 * whole);
      for (const k of [q.length - 1, q.length, q.length + 1]) {
        if (k < 4 || k >= target.length) continue;
        const start = editDistance(q, target.slice(0, k), cap);
        if (start <= cap) best = Math.max(best, 26 - 8 * start);
      }
    }
  }
  return Math.max(0, best);
}

export function createRepository(ds: Dataset): AnatomyRepository {
  const regions = byId(ds.regions);
  const structures = byId(ds.structures);
  const triggerPoints = byId(ds.triggerPoints);
  const painZones = byId(ds.painZones);
  const exercises = byId(ds.exercises);
  const equipment = byId(ds.equipment);
  const assessments = byId(ds.assessments);
  const redFlags = byId(ds.redFlags);
  const skills = byId(ds.skills);
  const provocations = byId(ds.provocations);
  const conditions = byId(ds.conditions);
  const tracks = byId(ds.tracks);
  const tracksByExercise = groupBy(ds.tracks, (t) => [...new Set(t.levels.flatMap((l) => l.exercises.map((e) => e.exerciseId)))]);

  const trpsByStructure = groupBy(ds.triggerPoints, (t) => [t.structureId as StructureId]);
  const trpsByZone = groupBy(ds.triggerPoints, (t) => t.referrals.map((r) => r.painZoneId));
  const linksByCause = groupBy(ds.kineticLinks, (l) => [l.cause.structureId]);
  const linksByEffect = groupBy(ds.kineticLinks, (l) => [l.effect.structureId]);
  const exercisesByStructure = groupBy(ds.exercises, (e) => e.targets.structureIds);
  const exercisesByTrp = groupBy(ds.exercises, (e) => e.targets.triggerPointIds ?? []);
  const assessmentsByStructure = groupBy(ds.assessments, (a) => a.structureIds);
  const flagsByRegion = groupBy(ds.redFlags, (f) => f.regionIds);

  const sortChain = (nodes: ChainNode[]): ChainNode[] =>
    nodes.sort(
      (a, b) =>
        b.link.strength - a.link.strength ||
        EVIDENCE_RANK[a.link.evidence] - EVIDENCE_RANK[b.link.evidence] ||
        a.other.name.localeCompare(b.other.name),
    );

  /** Names of what an exercise works: its muscles and joints, and their parts of the body. */
  const workedBy = (e: Exercise): string[] =>
    e.targets.structureIds.flatMap((id) => {
      const s = structures.get(id);
      return s ? [s.name, ...s.aliases, regions.get(s.regionId)?.name ?? ''] : [];
    });

  const repo: AnatomyRepository = {
    version: ds.version,
    regions: () => ds.regions,
    region: (id) => regions.get(id),
    structures: () => ds.structures,
    structure: (id) => structures.get(id),
    triggerPoint: (id) => triggerPoints.get(id),
    triggerPointsFor: (structureId) => trpsByStructure.get(structureId) ?? [],
    painZones: () => ds.painZones,
    painZone: (id) => painZones.get(id),

    referralMap(structureId, triggerPointId) {
      const source = triggerPointId
        ? [triggerPoints.get(triggerPointId)].filter((t): t is TriggerPoint => t?.structureId === structureId)
        : (trpsByStructure.get(structureId) ?? []);
      const map = new Map<PainZoneId, ReferralIntensity>();
      for (const trp of source) {
        for (const ref of trp.referrals) {
          if (map.get(ref.painZoneId) !== 'essential') map.set(ref.painZoneId, ref.intensity);
        }
      }
      return map;
    },

    referralSources(painZoneId) {
      const grouped = new Map<StructureId, TriggerPoint[]>();
      for (const trp of trpsByZone.get(painZoneId) ?? []) {
        const list = grouped.get(trp.structureId) ?? [];
        list.push(trp);
        grouped.set(trp.structureId, list);
      }
      const sources: ReferralSource[] = [];
      for (const [structureId, trps] of grouped) {
        const structure = structures.get(structureId);
        if (!structure) continue;
        let score = 0;
        let primary = false;
        for (const trp of trps) {
          const ref = trp.referrals.find((r) => r.painZoneId === painZoneId);
          if (!ref) continue;
          if (ref.intensity === 'essential') primary = true;
          score += (ref.intensity === 'essential' ? 10 : 4) * (trp.prevalence === 'common' ? 1 : 0.6);
        }
        if (primary) score += 100;
        if (structure.coverage === 'full') score += 1;
        sources.push({ structure, triggerPoints: trps, tier: primary ? 'primary' : 'secondary', score });
      }
      return sources.sort((a, b) => b.score - a.score || a.structure.name.localeCompare(b.structure.name));
    },

    kineticChain(structureId) {
      const toNodes = (links: readonly KineticLink[], direction: ChainDirection): ChainNode[] =>
        links.flatMap((link) => {
          const far = direction === 'upstream' ? link.cause : link.effect;
          const near = direction === 'upstream' ? link.effect : link.cause;
          const other = structures.get(far.structureId);
          return other
            ? [{ link, direction, other, otherState: far.state, selfState: near.state, loop: false }]
            : [];
        });
      const upstream = toNodes(linksByEffect.get(structureId) ?? [], 'upstream');
      const downstream = toNodes(linksByCause.get(structureId) ?? [], 'downstream');
      const upIds = new Set(upstream.map((n) => n.other.id));
      const downIds = new Set(downstream.map((n) => n.other.id));
      for (const n of upstream) n.loop = downIds.has(n.other.id);
      for (const n of downstream) n.loop = upIds.has(n.other.id);
      return { upstream: sortChain(upstream), downstream: sortChain(downstream) };
    },

    exercises: () => ds.exercises,
    exercise: (id) => exercises.get(id),
    exercisesFor(structureId, category) {
      return (exercisesByStructure.get(structureId) ?? [])
        .filter((e) => !category || e.category === category)
        .sort((a, b) => CATEGORY_RANK[a.category] - CATEGORY_RANK[b.category]);
    },
    releaseFor: (triggerPointId) =>
      (exercisesByTrp.get(triggerPointId) ?? []).filter((e): e is ReleaseExercise => e.category === 'release'),

    equipment: (id) => equipment.get(id),
    assessment: (id) => assessments.get(id),
    assessmentsFor: (structureId) => assessmentsByStructure.get(structureId) ?? [],

    redFlag: (id) => redFlags.get(id),
    redFlagsIn(regionIds) {
      const flags = new Map<RedFlagId, RedFlag>();
      for (const regionId of regionIds) for (const f of flagsByRegion.get(regionId) ?? []) flags.set(f.id, f);
      return [...flags.values()].sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]);
    },
    provocations: () => ds.provocations,
    provocation: (id) => provocations.get(id),
    condition: (id) => conditions.get(id),
    tracks: (kind) => (kind ? ds.tracks.filter((t) => t.kind === kind) : ds.tracks),
    track: (id) => tracks.get(id),
    tracksUsing: (exerciseId) => tracksByExercise.get(exerciseId) ?? [],
    redFlagsFor(structureId) {
      const structure = structures.get(structureId);
      if (!structure) return [];
      const regionIds = new Set<RegionId>([structure.regionId]);
      for (const trp of trpsByStructure.get(structureId) ?? []) {
        // Essential zones only: spillover zones are too variable to drive the safety list.
        for (const ref of trp.referrals.filter((r) => r.intensity === 'essential')) {
          const zone = painZones.get(ref.painZoneId);
          if (zone) regionIds.add(zone.regionId);
        }
      }
      const flags = new Map<RedFlagId, RedFlag>();
      for (const regionId of regionIds) {
        for (const flag of flagsByRegion.get(regionId) ?? []) flags.set(flag.id, flag);
      }
      return [...flags.values()].sort((a, b) => URGENCY_RANK[a.urgency] - URGENCY_RANK[b.urgency]);
    },

    skills: () => ds.skills,
    skill: (id) => skills.get(id),
    skillsInvolving(structureId) {
      const result: SkillInvolvement[] = [];
      for (const skill of ds.skills) {
        const roles: SkillRole[] = [];
        let detail = '';
        const stab = skill.keyStabilizers.find((s) => s.structureId === structureId);
        const restr = skill.commonRestrictions.find((r) => r.structureId === structureId);
        const demand = skill.mobilityDemands.find((d) => d.structureId === structureId);
        if (stab) {
          roles.push('stabilizer');
          detail ||= stab.role;
        }
        if (restr) {
          roles.push('restriction');
          detail ||= restr.effect;
        }
        if (demand) {
          roles.push('demand');
          detail ||= demand.requirement;
        }
        if (roles.length) result.push({ skill, roles, detail });
      }
      return result;
    },

    search(query, limit = 20) {
      const q = normalize(query);
      if (q.length < 2) return [];
      const collect = (score: (q: string, names: readonly string[]) => number, fuzzy: boolean): SearchHit[] => {
        const hits: SearchHit[] = [];
        const tag = fuzzy ? ({ fuzzy: true } as const) : {};
        for (const item of ds.structures) {
          const names = [item.name, ...item.aliases, ...(item.kind === 'muscle' ? [item.latinName] : [])];
          const s = score(q, names);
          if (s) hits.push({ kind: 'structure', item, score: s + 5, ...tag });
        }
        for (const item of ds.painZones) {
          const s = score(q, [item.name, item.clinicalName, ...item.searchTerms]);
          if (s) hits.push({ kind: 'painZone', item, score: s + 3, ...tag });
        }
        for (const item of ds.exercises) {
          // By its own name, else by the muscles and the part of the body it works.
          const s = score(q, [item.name, ...(item.aliases ?? [])]) || Math.round(score(q, workedBy(item)) / 4);
          if (s) hits.push({ kind: 'exercise', item, score: s, ...tag });
        }
        for (const item of ds.skills) {
          const s = score(q, [item.name]);
          if (s) hits.push({ kind: 'skill', item, score: s + 4, ...tag });
        }
        for (const item of ds.tracks) {
          const s = score(q, [item.name]);
          if (s) hits.push({ kind: 'track', item, score: s + 2, ...tag });
        }
        return hits;
      };
      // Exact, prefix and substring matches first; only when there are none, forgive a few typos.
      const exact = collect(matchScore, false);
      const hits = exact.length ? exact : collect(fuzzyScore, true);
      return hits.sort((a, b) => b.score - a.score).slice(0, limit);
    },
  };
  return repo;
}
