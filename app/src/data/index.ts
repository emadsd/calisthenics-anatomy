/**
 * Content entry point. The dataset ships inside the bundle, so every screen works offline from
 * the first launch; `anatomy` is the single read-side repository the UI talks to.
 */
import type { StructureId } from '../domain/schema';
import { checkResult, driverVerdictsFor, walkCheck, type Answers, type CheckSubjectId } from './check';
import { dataset } from './dataset';
import { createRepository } from './repository';
import { strengthPlanFor } from './strength';

export { CONTENT_VERSION, dataset } from './dataset';
export type { AnatomyRepository, ChainNode, KineticChain, ReferralSource, SearchHit, SkillInvolvement } from './repository';
export { validateDataset, type ValidationReport } from './validate';

export const anatomy = createRepository(dataset);

export { validateStrength, type StrengthPlan } from './strength';
/** Strengthening drills for a muscle, or why it isn't a strength target and what to train instead. */
export const strengthPlan = (id: StructureId) => strengthPlanFor(anatomy, id);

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
