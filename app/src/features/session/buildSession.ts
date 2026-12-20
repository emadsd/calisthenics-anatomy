/**
 * Turns a routine (or a skill's prehab routine) into a flat list of guided steps: every spot, set,
 * side and rest, in session order (release → active mobility → stability). Pure — unit-testable.
 *
 * Ranges resolve to their lower bound (the minimum effective dose); the player shows the full
 * prescription and lets the user extend a timer.
 */
import type { Amount, Condition, Dosage, Exercise, ExerciseCategory, ExerciseId, RedFlag, RegionId, StructureId } from '../../domain/schema';

export type Side = 'right' | 'left';

export interface SessionItem {
  exercise: Exercise;
  dosage: Dosage;
}

interface WorkBase {
  kind: 'work';
  exerciseId: ExerciseId;
  category: ExerciseCategory;
  /** Index of the exercise in the session (0-based) and how many exercises there are. */
  item: number;
  side?: Side;
  /** "spot", "level" or "set" — what n/of count. */
  unit: 'spot' | 'level' | 'set';
  n: number;
  of: number;
}
export type WorkStep =
  | (WorkBase & { mode: 'timer'; seconds: number })
  | (WorkBase & { mode: 'reps'; reps: Amount; tempo?: string })
  /** Repeated short holds: `reps` × (`hold` s on, `relax` s off). */
  | (WorkBase & { mode: 'cycle'; reps: number; hold: number; relax: number });

export interface RestStep {
  kind: 'rest';
  seconds: number;
  /** set = between sets · side = switch sides · spot = move the ball · exercise = get ready for the next one */
  reason: 'set' | 'side' | 'spot' | 'exercise';
  /** The exercise the user is getting ready for. */
  exerciseId: ExerciseId;
}

export type SessionStep = WorkStep | RestStep;

export const CATEGORY_ORDER: ExerciseCategory[] = ['release', 'active_mobility', 'stability'];

export const lo = (a: Amount): number => (typeof a === 'number' ? a : a.min);

const DEFAULT_SET_REST: Record<ExerciseCategory, number> = { release: 0, active_mobility: 20, stability: 45 };
const SPOT_MOVE = 6;
const SIDE_SWITCH = 5;
const NEXT_EXERCISE = 15;
const CYCLE_RELAX = 2;
/** Rough seconds per rep, for time estimates only. */
const SECONDS_PER_REP = 3.5;

/** Release → mobility → stability, keeping the user's order inside each block. */
export function orderItems(items: SessionItem[]): SessionItem[] {
  return CATEGORY_ORDER.flatMap((c) => items.filter((i) => i.exercise.category === c));
}

export function buildSession(items: SessionItem[]): SessionStep[] {
  const steps: SessionStep[] = [];
  items.forEach(({ exercise, dosage }, item) => {
    const base = { kind: 'work', exerciseId: exercise.id, category: exercise.category, item } as const;
    if (item > 0) steps.push({ kind: 'rest', seconds: NEXT_EXERCISE, reason: 'exercise', exerciseId: exercise.id });
    const sides: (Side | undefined)[] = dosage.perSide ? ['right', 'left'] : [undefined];

    if (dosage.kind === 'release') {
      const unit = exercise.category === 'release' && exercise.technique === 'segmental_mobilization' ? 'level' : 'spot';
      const of = Math.max(1, lo(dosage.spots));
      sides.forEach((side, si) => {
        if (si > 0) steps.push({ kind: 'rest', seconds: SIDE_SWITCH, reason: 'side', exerciseId: exercise.id });
        for (let n = 1; n <= of; n++) {
          if (n > 1) steps.push({ kind: 'rest', seconds: SPOT_MOVE, reason: 'spot', exerciseId: exercise.id });
          const w = { ...base, side, unit, n, of } as const;
          if (dosage.secondsPerSpot !== undefined) steps.push({ ...w, mode: 'timer', seconds: lo(dosage.secondsPerSpot) });
          else steps.push({ ...w, mode: 'reps', reps: dosage.repsPerSpot ?? 5 });
        }
      });
      return;
    }

    const of = Math.max(1, lo(dosage.sets));
    const rest = dosage.restSec ?? DEFAULT_SET_REST[exercise.category];
    for (let n = 1; n <= of; n++) {
      if (n > 1 && rest > 0) steps.push({ kind: 'rest', seconds: rest, reason: 'set', exerciseId: exercise.id });
      sides.forEach((side, si) => {
        if (si > 0) steps.push({ kind: 'rest', seconds: SIDE_SWITCH, reason: 'side', exerciseId: exercise.id });
        const w = { ...base, side, unit: 'set', n, of } as const;
        if (dosage.kind === 'reps') steps.push({ ...w, mode: 'reps', reps: dosage.reps, ...(dosage.tempo ? { tempo: dosage.tempo } : {}) });
        else if (dosage.reps !== undefined) steps.push({ ...w, mode: 'cycle', reps: Math.max(1, lo(dosage.reps)), hold: lo(dosage.holdSec), relax: CYCLE_RELAX });
        else steps.push({ ...w, mode: 'timer', seconds: lo(dosage.holdSec) });
      });
    }
  });
  return steps;
}

// ─── Check-aware substitution rules ─────────────────────────────────────────────────────

/** What a saved guided check found that a session must respect (from `check.result`, see ResultView). */
export interface CheckFinding {
  subjectId: string;
  subjectName: string;
  completedAt: number;
  /** The check stopped on this red flag (ResultView's "Stop here" card). */
  stoppedBy: RedFlag | null;
  /** A likely source to get assessed before self-treatment (ResultView's assess-first card). */
  assessFirst: Condition | null;
}

export interface SessionChange {
  kind: 'skipped' | 'replaced';
  exerciseId: ExerciseId;
  replacementId?: ExerciseId;
  /** Plain-language reason shown in the session. */
  reason: string;
}

export interface RuleContext {
  now: number;
  regionOf: (id: StructureId) => RegionId | undefined;
  exercise: (id: ExerciseId) => Exercise | undefined;
  /** A check-plan session (ck_<subject>) — that check's own assess-first result already shaped its plan. */
  planSubjectId?: string;
}

/** Findings older than this no longer change sessions (redo the check to refresh them). */
export const FINDING_MAX_AGE_DAYS = 14;

const touches = (e: Exercise, ids: ReadonlySet<string>, ctx: RuleContext, byRegion: boolean): boolean =>
  e.targets.structureIds.some((id) => (byRegion ? ids.has(ctx.regionOf(id) ?? '') : ids.has(id)));

/**
 * Rule 1 — red flag: a recent check that stopped on a red flag removes every exercise loading a
 * structure in that flag's regions (the flag says stop aggravating training and get it seen).
 * Rule 2 — assess first: exercises aimed at the structures of a condition to get assessed first are
 * replaced by that condition's own exercises (once each), or skipped if none is left.
 * Pure: the caller decides what to show. Order is re-applied (release → mobility → stability).
 */
export function applyCheckRules(items: SessionItem[], findings: CheckFinding[], ctx: RuleContext): { items: SessionItem[]; changes: SessionChange[] } {
  const recent = findings.filter((f) => ctx.now - f.completedAt <= FINDING_MAX_AGE_DAYS * 86_400_000);
  const changes: SessionChange[] = [];
  const stopRegions = new Map<string, CheckFinding>();
  for (const f of recent) if (f.stoppedBy) for (const r of f.stoppedBy.regionIds) stopRegions.set(r, f);
  const blocked = (e: Exercise) => touches(e, new Set(stopRegions.keys()), ctx, true);

  let out: SessionItem[] = [];
  for (const it of items) {
    if (!blocked(it.exercise)) {
      out.push(it);
      continue;
    }
    const f = stopRegions.get(it.exercise.targets.structureIds.map(ctx.regionOf).find((r) => r && stopRegions.has(r)) ?? '');
    changes.push({ kind: 'skipped', exerciseId: it.exercise.id, reason: `Your ${f?.subjectName ?? ''} check stopped on “${f?.stoppedBy?.title ?? 'a warning sign'}” — skip loading that area until it's seen.` });
  }

  for (const f of recent) {
    const cond = f.assessFirst;
    if (!cond || f.subjectId === ctx.planSubjectId) continue;
    const targets = new Set<string>(cond.structureIds);
    const next: SessionItem[] = [];
    for (const it of out) {
      if (!touches(it.exercise, targets, ctx, false)) {
        next.push(it);
        continue;
      }
      const used = new Set([...out, ...next].map((x) => x.exercise.id));
      const swap = cond.exerciseIds.map(ctx.exercise).find((e): e is Exercise => !!e && !used.has(e.id) && !blocked(e));
      if (swap) {
        next.push({ exercise: swap, dosage: swap.dosage });
        changes.push({ kind: 'replaced', exerciseId: it.exercise.id, replacementId: swap.id, reason: `Swapped while “${cond.shortName}” needs assessing (your ${f.subjectName} check).` });
      } else {
        changes.push({ kind: 'skipped', exerciseId: it.exercise.id, reason: `Left out while “${cond.shortName}” needs assessing (your ${f.subjectName} check).` });
      }
    }
    out = next;
  }
  return { items: orderItems(out), changes };
}

/** Seconds a step takes (estimated for rep steps). */
export function stepSeconds(s: SessionStep): number {
  if (s.kind === 'rest') return s.seconds;
  switch (s.mode) {
    case 'timer':
      return s.seconds;
    case 'cycle':
      return s.reps * (s.hold + s.relax) - s.relax;
    case 'reps':
      return Math.round(lo(s.reps) * SECONDS_PER_REP);
  }
}

export const sessionSeconds = (steps: SessionStep[], from = 0): number =>
  steps.slice(from).reduce((sum, s) => sum + stepSeconds(s), 0);

export const formatClock = (seconds: number): string => {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export const formatMinutes = (seconds: number): string => {
  const m = Math.round(seconds / 60);
  return m < 1 ? '< 1 min' : `${m} min`;
};
