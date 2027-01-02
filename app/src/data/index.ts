/**
 * Content entry point. The dataset ships inside the bundle, so every screen works offline from
 * the first launch; `anatomy` is the single read-side repository the UI talks to.
 */
import type { StructureId, TrackKind, TrackLevelNo } from '../domain/schema';
import { checkResult, driverVerdictsFor, walkCheck, type Answers, type CheckSubjectId } from './check';
import { dataset } from './dataset';
import type { GearId } from './gear';
import { createMixer } from './mix';
import { createRepository } from './repository';
import { gearPlanFor, strengthGearFor, strengthPlanFor } from './strength';
import { daysFor, kindPlanFor, trackPlanFor } from './train';

export { CONTENT_VERSION, dataset } from './dataset';
export type { AnatomyRepository, ChainNode, KineticChain, ReferralSource, SearchHit, SkillInvolvement } from './repository';
export { validateDataset, type ValidationReport } from './validate';

export const anatomy = createRepository(dataset);

export { NO_MIX, PARTS, PART_LABEL, QUALITIES, QUALITY_LABEL, mixFromText, mixSize, mixTitle, qualitiesOf, type Found, type Group, type Mix, type PartId, type Turn } from './mix';
export { GEAR, GEAR_LABEL, gearOf, gearTitle, type GearId } from './gear';
export { validateVersions, versionsOf } from './versions';
export type { Family, Version } from './seed/versions';
/** Exercises by what they train, where and with what, several things at once — see src/data/mix.ts. */
export const mixer = createMixer(anatomy);

export { validateStrength, type StrengthPlan } from './strength';
/** Strengthening drills for a muscle, or why it isn't a strength target and what to train instead. */
export const strengthPlan = (id: StructureId) => strengthPlanFor(anatomy, id);
/** Up to three strengthening drills for a muscle with the equipment at hand, and the kinds it has exercises with. */
export const gearPlan = (id: StructureId, gear: readonly GearId[]) => gearPlanFor(anatomy, id, gear);
export const strengthGear = (id: StructureId, atHand: readonly GearId[] = []) => strengthGearFor(anatomy, id, atHand);

export { TRACK_KINDS, isTrackKind, isWarmUp, retestDueAt, type TrackItem, type TrackPlan, type TrainingDay } from './train';
/** Train tab over the bundled content — see src/data/train.ts. */
export const train = {
  /** One level of a track. */
  plan: (trackId: string, level: TrackLevelNo) => trackPlanFor(anatomy, trackId, level),
  /** All tracks of a kind at the trainee's levels, as one session. */
  kindPlan: (kind: TrackKind, levels: Readonly<Record<string, { level: TrackLevelNo }>>) => kindPlanFor(anatomy, kind, levels),
  /** The training days of the Hybrid program, and which one is next. */
  days: (kind: TrackKind, levels: Readonly<Record<string, { level: TrackLevelNo }>>, sessions: Parameters<typeof daysFor>[3], now = Date.now()) =>
    daysFor(anatomy, kind, levels, sessions, now),
};

export {
  CHECK_STAGES,
  isCheckSubjectId,
  type Answers,
  type CheckOption,
  type CheckQuestion,
  type CheckResult,
  type CheckSide,
  type CheckStage,
  type CheckSubjectId,
  type CheckWalk,
  type DriverResult,
  type DriverVerdict,
  type OptionTone,
  type PlanBlock,
  type PlanItem,
  type Reason,
  type SourceScore,
  type Verdict,
} from './check';
/** Guided check over the bundled content — see src/data/check.ts. */
export const check = {
  walk: (subjectId: CheckSubjectId, answers: Answers) => walkCheck(anatomy, subjectId, answers),
  result: (subjectId: CheckSubjectId, answers: Answers) => checkResult(anatomy, subjectId, answers),
  driverVerdicts: (subjectId: CheckSubjectId, answers: Answers, structureId: StructureId) =>
    driverVerdictsFor(anatomy, subjectId, answers, structureId),
};
