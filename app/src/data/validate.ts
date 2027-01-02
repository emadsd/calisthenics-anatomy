/**
 * Referential-integrity + content-sanity checks for a Dataset.
 * Runs in CI (`npm run validate:data`) and once at app start in development.
 */
import { SEGMENTS, segmentRange } from '../anatomy3d/body';
import type { Dataset, Form3D, Model3D, Range, SurfaceAnchor, ZoneVolume } from '../domain/schema';
import { isWarmUp } from './train';

export interface ValidationIssue {
  level: 'error' | 'warning';
  path: string;
  message: string;
}

export interface ValidationReport {
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

type Collection = Exclude<keyof Dataset, 'version'>;

const PREFIX: Record<Collection, string[]> = {
  regions: ['rg_'],
  structures: ['mus_', 'jnt_'],
  triggerPoints: ['trp_'],
  painZones: ['pz_'],
  kineticLinks: ['kl_'],
  exercises: ['ex_'],
  skills: ['sk_'],
  equipment: ['eq_'],
  assessments: ['as_'],
  redFlags: ['rf_'],
  provocations: ['pv_'],
  conditions: ['cd_'],
  tracks: ['tr_'],
};

const isRange = (v: unknown): v is Range =>
  typeof v === 'object' && v !== null && 'min' in v && 'max' in v && Object.keys(v).length === 2;

export function validateDataset(ds: Dataset): ValidationReport {
  const issues: ValidationIssue[] = [];
  const error = (path: string, message: string) => issues.push({ level: 'error', path, message });
  const warn = (path: string, message: string) => issues.push({ level: 'warning', path, message });

  // ── IDs: unique (globally) and correctly prefixed ──────────────────────────────────────
  const allIds = new Map<string, string>();
  for (const collection of Object.keys(PREFIX) as Collection[]) {
    const prefixes = PREFIX[collection];
    const items: readonly { id: string }[] = ds[collection];
    items.forEach((item, i) => {
      const path = `${collection}[${i}]`;
      if (!prefixes.some((p) => item.id.startsWith(p))) error(path, `id "${item.id}" should start with ${prefixes.join(' | ')}`);
      const prev = allIds.get(item.id);
      if (prev) error(path, `duplicate id "${item.id}" (also at ${prev})`);
      else allIds.set(item.id, path);
    });
  }
  // The same exercise written twice would be in every list twice.
  const names = new Map<string, string>();
  for (const e of ds.exercises) {
    const name = e.name.toLowerCase();
    if (names.has(name)) error(`exercises.${e.id}`, `another exercise is called "${e.name}" too: ${names.get(name)}`);
    else names.set(name, e.id);
  }

  const has = {
    region: new Set<string>(ds.regions.map((r) => r.id)),
    structure: new Set<string>(ds.structures.map((s) => s.id)),
    trp: new Set<string>(ds.triggerPoints.map((t) => t.id)),
    zone: new Set<string>(ds.painZones.map((z) => z.id)),
    exercise: new Set<string>(ds.exercises.map((e) => e.id)),
    skill: new Set<string>(ds.skills.map((s) => s.id)),
    equipment: new Set<string>(ds.equipment.map((e) => e.id)),
    assessment: new Set<string>(ds.assessments.map((a) => a.id)),
    redFlag: new Set<string>(ds.redFlags.map((f) => f.id)),
    condition: new Set<string>(ds.conditions.map((c) => c.id)),
    track: new Set<string>(ds.tracks.map((t) => t.id)),
  };
  const ref = (path: string, kind: keyof typeof has, id: string | undefined) => {
    if (id !== undefined && !has[kind].has(id)) error(path, `unknown ${kind} "${id}"`);
  };
  const structureById = new Map(ds.structures.map((s) => [s.id as string, s]));
  const trpById = new Map(ds.triggerPoints.map((t) => [t.id as string, t]));
  const exerciseById = new Map(ds.exercises.map((e) => [e.id as string, e]));

  // ── 3D geometry ────────────────────────────────────────────────────────────────────────
  const checkAnchor = (path: string, a: SurfaceAnchor) => {
    if (!(a.seg in SEGMENTS)) {
      error(path, `unknown body segment "${a.seg}"`);
      return;
    }
    const [s0, s1] = segmentRange(a.seg);
    if (!(a.s >= s0 - 0.01 && a.s <= s1 + 0.01)) error(path, `s=${a.s} is outside ${a.seg} (${s0}…${s1})`);
    if (!(a.deg >= 0 && a.deg < 360)) error(path, `deg=${a.deg} must be in [0, 360)`);
    if (a.depth !== undefined && (a.depth < -12 || a.depth > 4)) error(path, `depth ${a.depth} cm is implausible`);
  };
  const checkForm = (path: string, f: Form3D) => {
    switch (f.kind) {
      case 'strap':
        if (f.path.length < 2) error(path, 'a strap needs at least 2 anchors');
        f.path.forEach((a, i) => checkAnchor(`${path}.path[${i}]`, a));
        break;
      case 'sheet':
        if (!f.origin.length || !f.insertion.length) error(path, 'a sheet needs origin and insertion anchors');
        f.origin.forEach((a, i) => checkAnchor(`${path}.origin[${i}]`, a));
        f.insertion.forEach((a, i) => checkAnchor(`${path}.insertion[${i}]`, a));
        if (f.bridge !== undefined && !(f.bridge > 0 && f.bridge < 1)) error(path, 'bridge must be between 0 and 1');
        break;
      case 'blob':
        checkAnchor(`${path}.at`, f.at);
        if (f.radii.some((r) => !(r > 0 && r < 15))) error(path, 'blob radii must be 0–15 cm');
        break;
      case 'column':
        checkAnchor(`${path}.from`, f.from);
        checkAnchor(`${path}.to`, f.to);
        if (!(f.count >= 1 && Number.isInteger(f.count))) error(path, 'column count must be a positive integer');
        break;
    }
  };
  const checkModel = (path: string, m: Model3D | undefined) => {
    if (!m || !m.forms.length) {
      error(path, 'no 3D model');
      return;
    }
    m.forms.forEach((f, i) => checkForm(`${path}.model.forms[${i}]`, f));
  };
  const checkVolumes = (path: string, volumes: ZoneVolume[] | undefined) => {
    if (!volumes || !volumes.length) {
      error(path, 'no 3D volumes');
      return;
    }
    volumes.forEach((v, i) => {
      checkAnchor(`${path}.volumes[${i}].from`, v.from);
      if (v.to) checkAnchor(`${path}.volumes[${i}].to`, v.to);
      if (!(v.radius > 0.5 && v.radius <= 8)) error(`${path}.volumes[${i}]`, `radius ${v.radius} cm is outside 0.5–8`);
    });
  };

  // ── Structures ─────────────────────────────────────────────────────────────────────────
  ds.structures.forEach((s) => {
    const path = `structures.${s.id}`;
    ref(path, 'region', s.regionId);
    checkModel(path, s.model);
    if (s.kind === 'muscle') {
      s.partners.forEach((p, j) => {
        ref(`${path}.partners[${j}]`, 'structure', p.structureId);
        if (p.structureId === s.id) error(`${path}.partners[${j}]`, 'a muscle cannot partner itself');
      });
      if (s.coverage === 'full' && !ds.triggerPoints.some((t) => t.structureId === s.id))
        error(path, 'full-coverage muscle has no trigger points');
    } else {
      s.benchmarks.forEach((b, j) => ref(`${path}.benchmarks[${j}]`, 'assessment', b.assessmentId));
    }
  });

  // ── Trigger points ─────────────────────────────────────────────────────────────────────
  for (const t of ds.triggerPoints) {
    const path = `triggerPoints.${t.id}`;
    const owner = structureById.get(t.structureId);
    if (!owner) error(path, `unknown structure "${t.structureId}"`);
    else if (owner.kind !== 'muscle') error(path, 'trigger points can only belong to muscles');
    if (!t.referrals.some((r) => r.intensity === 'essential')) error(path, 'needs at least one essential referral zone');
    const zones = new Set<string>();
    t.referrals.forEach((r, j) => {
      ref(`${path}.referrals[${j}]`, 'zone', r.painZoneId);
      if (zones.has(r.painZoneId)) error(`${path}.referrals[${j}]`, `zone "${r.painZoneId}" listed twice`);
      zones.add(r.painZoneId);
    });
    if (!t.anchor) error(path, 'no 3D anchor');
    else checkAnchor(`${path}.anchor`, t.anchor);
    const hasRelease = ds.exercises.some((e) => e.category === 'release' && e.targets.triggerPointIds?.includes(t.id));
    if (owner?.coverage === 'full' && !hasRelease && !t.releaseNote)
      warn(path, 'no release exercise and no releaseNote — the UI will show an empty protocol');
  }

  // ── Pain zones ─────────────────────────────────────────────────────────────────────────
  for (const z of ds.painZones) {
    const path = `painZones.${z.id}`;
    ref(path, 'region', z.regionId);
    checkVolumes(path, z.volumes);
    if (!ds.triggerPoints.some((t) => t.referrals.some((r) => r.painZoneId === z.id)))
      warn(path, 'no trigger point refers to this zone (Mode A would return nothing)');
  }

  // ── Kinetic links ──────────────────────────────────────────────────────────────────────
  const pairs = new Set<string>();
  for (const l of ds.kineticLinks) {
    const path = `kineticLinks.${l.id}`;
    ref(`${path}.cause`, 'structure', l.cause.structureId);
    ref(`${path}.effect`, 'structure', l.effect.structureId);
    if (l.cause.structureId === l.effect.structureId) error(path, 'cause and effect are the same structure');
    const pair = `${l.cause.structureId}→${l.effect.structureId}`;
    if (pairs.has(pair)) error(path, `duplicate link ${pair}`);
    pairs.add(pair);
    l.skillIds.forEach((id) => ref(`${path}.skillIds`, 'skill', id));
    l.assessmentIds.forEach((id) => ref(`${path}.assessmentIds`, 'assessment', id));
    l.fixExerciseIds.forEach((id) => ref(`${path}.fixExerciseIds`, 'exercise', id));
    if (!l.fixExerciseIds.length) warn(path, 'no fix exercises');
    if (!l.assessmentIds.length && l.evidence !== 'heuristic' && l.strength > 1)
      warn(path, 'no self-test — the guided check can’t tell whether it applies');
    if (l.summary.length > 100) warn(path, `summary is ${l.summary.length} chars (keep ≤ 100 for compact UI)`);
    if (l.evidence === 'research' && !l.references.length) warn(path, 'evidence "research" without references');
  }

  // ── Exercises ──────────────────────────────────────────────────────────────────────────
  for (const e of ds.exercises) {
    const path = `exercises.${e.id}`;
    if (!e.targets.structureIds.length) error(path, 'targets no structure');
    e.targets.structureIds.forEach((id) => ref(`${path}.targets`, 'structure', id));
    e.targets.triggerPointIds?.forEach((id) => {
      ref(`${path}.targets`, 'trp', id);
      const trp = trpById.get(id);
      if (trp && !e.targets.structureIds.includes(trp.structureId))
        error(`${path}.targets`, `trigger point "${id}" belongs to a structure the exercise doesn't target`);
    });
    e.equipment.forEach((u) => ref(`${path}.equipment`, 'equipment', u.equipmentId));
    if (!e.steps.length) error(path, 'no steps');
    if (e.category === 'release') {
      if (e.pressure.min < 0 || e.pressure.max > 10) error(`${path}.pressure`, 'pressure must sit on the 0–10 scale');
      if (e.dosage.secondsPerSpot === undefined && e.dosage.repsPerSpot === undefined)
        error(`${path}.dosage`, 'release dosage needs secondsPerSpot or repsPerSpot');
    } else {
      // What it trains, the main thing first: the Exercises tab finds it by this.
      if (!e.trains.length || new Set(e.trains).size !== e.trains.length) error(`${path}.trains`, 'needs each thing it trains once');
      if (e.category === 'active_mobility' && e.trains[0] !== 'mobility') error(`${path}.trains`, 'an active-mobility exercise trains mobility first');
      if (e.category === 'stability' && e.trains[0] === 'mobility') error(`${path}.trains`, 'mobility first: that is an active-mobility exercise');
    }
    for (const a of e.aliases ?? []) if (!a.trim() || ds.exercises.some((x) => x.name === a)) error(`${path}.aliases`, `"${a}" is the name of an exercise, or empty`);
    if (e.prerequisite !== undefined && !/^[A-Z0-9].{10,}\.$/.test(e.prerequisite)) error(`${path}.prerequisite`, 'say what to be able to do first, as a sentence');
  }

  // ── Skills ─────────────────────────────────────────────────────────────────────────────
  for (const s of ds.skills) {
    const path = `skills.${s.id}`;
    s.mobilityDemands.forEach((d, j) => {
      ref(`${path}.mobilityDemands[${j}]`, 'structure', d.structureId);
      ref(`${path}.mobilityDemands[${j}]`, 'assessment', d.assessmentId);
    });
    s.keyStabilizers.forEach((k, j) => ref(`${path}.keyStabilizers[${j}]`, 'structure', k.structureId));
    s.commonRestrictions.forEach((r, j) => {
      ref(`${path}.commonRestrictions[${j}]`, 'structure', r.structureId);
      r.triggerPointIds.forEach((id) => {
        ref(`${path}.commonRestrictions[${j}]`, 'trp', id);
        const trp = trpById.get(id);
        if (trp && trp.structureId !== r.structureId)
          error(`${path}.commonRestrictions[${j}]`, `trigger point "${id}" belongs to another structure`);
      });
    });
    s.commonComplaints.forEach((c, j) => {
      const p = `${path}.commonComplaints[${j}]`;
      ref(p, 'zone', c.painZoneId);
      c.likelyTriggerPointIds.forEach((id) => {
        ref(p, 'trp', id);
        const trp = trpById.get(id);
        if (trp && !trp.referrals.some((r) => r.painZoneId === c.painZoneId))
          error(p, `trigger point "${id}" does not refer to "${c.painZoneId}"`);
      });
    });
    const blocks = [
      ['release', s.routine.release],
      ['active_mobility', s.routine.activeMobility],
      ['stability', s.routine.stability],
    ] as const;
    for (const [category, entries] of blocks) {
      entries.forEach((entry, j) => {
        const p = `${path}.routine.${category}[${j}]`;
        ref(p, 'exercise', entry.exerciseId);
        const ex = exerciseById.get(entry.exerciseId);
        if (ex && ex.category !== category) error(p, `"${ex.id}" is a ${ex.category} exercise`);
        if (entry.dosage && (entry.dosage.kind === 'release') !== (category === 'release'))
          error(p, `dosage kind "${entry.dosage.kind}" doesn't fit a ${category} block`);
      });
    }
    s.redFlagIds.forEach((id) => ref(`${path}.redFlagIds`, 'redFlag', id));
  }

  // ── Assessments & red flags ────────────────────────────────────────────────────────────
  for (const a of ds.assessments) {
    a.structureIds.forEach((id) => ref(`assessments.${a.id}`, 'structure', id));
    a.equipment.forEach((u) => ref(`assessments.${a.id}`, 'equipment', u.equipmentId));
  }
  for (const f of ds.redFlags) f.regionIds.forEach((id) => ref(`redFlags.${f.id}`, 'region', id));

  // ── Guided check: movement questions & conditions ──────────────────────────────────────
  const pointedConditions = new Set<string>();
  for (const t of ds.provocations) {
    const path = `provocations.${t.id}`;
    t.zoneIds.forEach((id) => ref(`${path}.zoneIds`, 'zone', id));
    t.structureIds.forEach((id) => ref(`${path}.structureIds`, 'structure', id));
    if (!t.zoneIds.length && !t.structureIds.length) error(path, 'never asked: no zoneIds and no structureIds');
    if (!t.steps.length) error(path, 'no steps');
    if (t.options.length < 2) error(path, 'needs at least 2 options');
    const optionIds = new Set<string>();
    t.options.forEach((o, j) => {
      const p = `${path}.options[${j}]`;
      if (optionIds.has(o.id)) error(p, `duplicate option id "${o.id}"`);
      optionIds.add(o.id);
      if (o.id === 'skip') error(p, '"skip" is reserved for the check’s own "Not sure" answer');
      if (!o.label.trim()) error(p, 'empty label');
      o.points.forEach((pt, k) => {
        const pp = `${p}.points[${k}]`;
        if (!!pt.structureId === !!pt.conditionId) error(pp, 'set exactly one of structureId / conditionId');
        ref(pp, 'structure', pt.structureId);
        ref(pp, 'condition', pt.conditionId);
        if (pt.conditionId) pointedConditions.add(pt.conditionId);
        if (!pt.weight || Math.abs(pt.weight) > 3 || !Number.isInteger(pt.weight)) error(pp, `weight ${pt.weight} must be a non-zero integer in −3…3`);
      });
      ref(`${p}.stop`, 'redFlag', o.stop);
      ref(`${p}.answers`, 'assessment', o.answers?.assessmentId);
      if (!o.points.length && !o.stop && !o.answers && t.options.length > 2) warn(p, 'answer changes nothing');
    });
    if (t.options.every((o) => o.points.every((pt) => pt.weight < 0))) warn(path, 'no answer points toward anything');
  }
  for (const c of ds.conditions) {
    const path = `conditions.${c.id}`;
    c.structureIds.forEach((id) => ref(`${path}.structureIds`, 'structure', id));
    c.exerciseIds.forEach((id) => ref(`${path}.exerciseIds`, 'exercise', id));
    c.redFlagIds.forEach((id) => ref(`${path}.redFlagIds`, 'redFlag', id));
    c.regionIds.forEach((id) => ref(`${path}.regionIds`, 'region', id));
    if (!c.advice.length) error(path, 'no advice');
    // An assess-first condition with no exerciseIds makes sessions skip (not swap) the exercises for its
    // structures — intended for e.g. a suspected frozen shoulder (see applyCheckRules).
    if (!pointedConditions.has(c.id)) warn(path, 'no movement question points to it');
  }

  // ── Doses and loads ────────────────────────────────────────────────────────────────────
  for (const e of ds.exercises) {
    const path = `exercises.${e.id}`;
    const needs = (id: string) => e.equipment.some((u) => u.equipmentId === id && !u.optional);
    const weight = e.category === 'stability' ? e.weight : undefined;
    if (needs('eq_dumbbells') !== (weight === 'each' || weight === 'one') || needs('eq_barbell') !== (weight === 'bar'))
      error(path, 'done with dumbbells or a barbell: needs both the equipment and `weight` (sessions ask how heavy)');
    if (e.dosage.kind === 'hold' && e.dosage.moving && e.dosage.reps !== undefined) error(path, 'moving work is timed, it has no reps');
  }

  // ── Training tracks ────────────────────────────────────────────────────────────────────
  for (const t of ds.tracks) {
    const path = `tracks.${t.id}`;
    if (!t.structureIds.length) error(path, 'targets no structure');
    t.structureIds.forEach((id) => ref(`${path}.structureIds`, 'structure', id));
    t.skillIds.forEach((id) => ref(`${path}.skillIds`, 'skill', id));
    ref(`${path}.test`, 'assessment', t.test.assessmentId);
    const levels = t.levels.map((l) => l.level).join(',');
    if (levels !== '1,2,3') error(`${path}.levels`, `needs levels 1, 2 and 3 in order (has ${levels})`);
    const answered = new Set(t.test.options.map((o) => o.level));
    if (answered.size !== 3 || t.test.options.length !== 3) error(`${path}.test`, 'needs exactly one answer per level');
    if (!(t.retestWeeks >= 1)) error(`${path}.retestWeeks`, 'must be at least 1');
    t.levels.forEach((l) => {
      const lp = `${path}.levels[${l.level}]`;
      if (!l.exercises.length) error(lp, 'no exercises');
      const seen = new Set<string>();
      // Blocks: every exercise of a training day has one, a letter is used once, and release work has none (sessions do it first).
      const closed = new Set<string>();
      l.exercises.forEach((entry, i) => {
        const [block, before] = [entry.block, l.exercises[i - 1]];
        if ((block !== undefined) !== (t.kind === 'hybrid')) error(`${lp}.exercises`, `"${entry.exerciseId}" ${block === undefined ? 'has no block' : 'has a block: this kind of track has none'}`);
        if (before && before.block !== block && before.block !== undefined) closed.add(before.block);
        if (block !== undefined && closed.has(block)) error(`${lp}.exercises`, `block ${block} comes back after another one`);
        if (block !== undefined && exerciseById.get(entry.exerciseId)?.category === 'release') error(`${lp}.exercises`, `"${entry.exerciseId}" is release work: sessions do that first, not in block ${block}`);
      });
      l.exercises.forEach((entry) => {
        ref(`${lp}.exercises`, 'exercise', entry.exerciseId);
        if (seen.has(entry.exerciseId)) error(`${lp}.exercises`, `"${entry.exerciseId}" twice`);
        seen.add(entry.exerciseId);
        const e = exerciseById.get(entry.exerciseId);
        // A track exercise should load at least one structure the track is about (a warm-up is for all of you).
        if (e && !isWarmUp(entry.block) && !e.targets.structureIds.some((id) => t.structureIds.includes(id)))
          warn(`${lp}.exercises`, `"${entry.exerciseId}" targets none of the track's structures`);
        // A dose of the plan's own still says what counts as one rep.
        const [own, dose] = [e?.dosage, entry.dosage];
        if (own?.kind === 'reps' && dose?.kind === 'reps' && own.note && /\bcounts?\b/i.test(own.note) && dose.note !== own.note)
          error(`${lp}.exercises`, `"${entry.exerciseId}" leaves out how its reps are counted: ${own.note}`);
      });
    });
  }

  // ── Ranges: min ≤ max everywhere ───────────────────────────────────────────────────────
  const walk = (value: unknown, path: string) => {
    if (isRange(value)) {
      if (value.min > value.max) error(path, `range min ${value.min} > max ${value.max}`);
      return;
    }
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${path}[${i}]`));
    else if (value && typeof value === 'object')
      for (const [k, v] of Object.entries(value)) walk(v, `${path}.${k}`);
  };
  walk(ds, 'dataset');

  // ── Orphans ────────────────────────────────────────────────────────────────────────────
  const usedEquipment = new Set([
    ...ds.exercises.flatMap((e) => e.equipment.map((u) => u.equipmentId)),
    ...ds.assessments.flatMap((a) => a.equipment.map((u) => u.equipmentId)),
  ]);
  for (const e of ds.equipment) if (!usedEquipment.has(e.id)) warn(`equipment.${e.id}`, 'never used');
  const usedAssessments = new Set<string>([
    ...ds.kineticLinks.flatMap((l) => l.assessmentIds),
    ...ds.skills.flatMap((s) => s.mobilityDemands.flatMap((d) => (d.assessmentId ? [d.assessmentId] : []))),
    ...ds.structures.flatMap((s) => (s.kind === 'joint' ? s.benchmarks.flatMap((b) => (b.assessmentId ? [b.assessmentId] : [])) : [])),
    ...ds.provocations.flatMap((t) => t.options.flatMap((o) => (o.answers ? [o.answers.assessmentId] : []))),
    ...ds.tracks.map((t) => t.test.assessmentId),
  ]);
  for (const a of ds.assessments) if (!usedAssessments.has(a.id)) warn(`assessments.${a.id}`, 'never referenced');

  return {
    errors: issues.filter((i) => i.level === 'error'),
    warnings: issues.filter((i) => i.level === 'warning'),
  };
}
