/**
 * Exercise demos, keyed by exercise ID — one looping animation of the mannequin per exercise
 * (see src/demo) — plus the guided check's demos, keyed by movement-question (pv_…) and self-test
 * (as_…) ID. Every exercise, movement question and self-test must have one (scripts/check-demos.ts).
 */
import type { DemoSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { bandedBarbellDemos, barbellDemos } from './barbell';
import { bandDemos } from './bands';
import { checkDemos } from './checks';
import { combinedDemos } from './combined';
import { completeDemos } from './complete';
import { hybridDemos } from './hybrid';
import { lowerDemos } from './lower';
import { quickDemos } from './quick';
import { shoulderDemos } from './shoulder';
import { sportsDemos } from './sports';
import { strengthDemos } from './strength';
import { trainDemos } from './train';
import { trainMoreDemos } from './trainMore';
import { trainShoulderDemos } from './trainShoulder';
import { trunkDemos } from './trunk';
import { upperDemos } from './upper';
import { weightDemos } from './weights';

export const DEMOS: Partial<Record<ExerciseId, DemoSpec>> = {
  ...shoulderDemos,
  ...upperDemos,
  ...trunkDemos,
  ...lowerDemos,
  ...completeDemos,
  ...sportsDemos,
  ...strengthDemos,
  ...trainDemos,
  ...trainMoreDemos,
  ...trainShoulderDemos,
  ...hybridDemos,
  ...combinedDemos,
  ...quickDemos,
  ...barbellDemos,
  ...bandedBarbellDemos,
  ...bandDemos,
  ...weightDemos,
};

/** Demos of the guided check's movement questions and self-tests. */
export const TEST_DEMOS: Readonly<Record<string, DemoSpec>> = checkDemos;

/** The demo for an exercise, a movement question or a self-test. */
export const demoFor = (id: string): DemoSpec | undefined => DEMOS[id as ExerciseId] ?? TEST_DEMOS[id];
