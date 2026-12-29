/**
 * Every cross-screen jump goes through here, so route shapes live in one place.
 *
 * Four tabs — Train (/), Exercises, Body, Progress — and pages stacked over them in the root stack: a
 * program, track, skill, routine, exercise, muscle or joint. Pages can be pushed repeatedly ("chain hopping"
 * from one muscle's kinetic graph to the next) with full back history.
 */
import { router } from 'expo-router';
import type { ExerciseId, PainZoneId, SkillId, StructureId, TrackKind, TriggerPointId } from '../domain/schema';

type Href = Parameters<typeof router.navigate>[0];

/**
 * Shows a tab from anywhere, closing the pages stacked over the tabs. From a stacked page `navigate` would
 * put a second set of tabs — and a second 3D body — on top of it instead of going back to the first.
 */
function toTab(href: Href): void {
  if (router.canDismiss()) router.dismissTo(href);
  else router.navigate(href);
}

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

// ─── Tabs ───────────────────────────────────────────────────────────────────────────────

/** Links into a tab carry a fresh `at` stamp: a tab stays mounted, so going back to it with the same zone or
 *  structure as last time must still re-select it, and identical params wouldn't re-fire. */
const stamp = () => String(Date.now());

/** A pain zone on the 3D body, with the muscles that send pain there. */
export function openPainZone(id: PainZoneId): void {
  toTab({ pathname: '/body', params: { zone: id, at: stamp() } });
}

/** A structure on the 3D body (Explore mode), optionally with one trigger point selected. */
export function openInBodyMap(id: StructureId, triggerPointId?: TriggerPointId): void {
  toTab({ pathname: '/body', params: { structure: id, ...(triggerPointId ? { trp: triggerPointId } : {}), at: stamp() } });
}

/** The graphs of a session just finished: Progress, on its first part whatever was open there last. */
export function openProgress(): void {
  toTab({ pathname: '/progress', params: { at: stamp() } });
}

/** The exercise library. */
export function openExercises(): void {
  toTab('/exercises');
}

// ─── Pages ──────────────────────────────────────────────────────────────────────────────

export function openStructure(id: StructureId, triggerPointId?: TriggerPointId): void {
  router.push({ pathname: '/structure/[id]', params: triggerPointId ? { id, trp: triggerPointId } : { id } });
}

/** Where an exercise page was opened from — a track level ("tr_flex_pike:2"), skill (sk_…) or routine (rt_…) —
 *  so it shows that plan's dose and note instead of the general ones. */
export type ExerciseContext = string;

export function openExercise(id: ExerciseId, from?: ExerciseContext): void {
  router.push({ pathname: '/exercise/[id]', params: from ? { id, from } : { id } });
}

export function openSkill(id: SkillId): void {
  router.push({ pathname: '/skill/[id]', params: { id } });
}

export function openRoutine(id: string): void {
  router.push({ pathname: '/routine/[id]', params: { id } });
}

/** Every track of one kind: flexibility, isometric or strength. */
export function openProgram(kind: TrackKind): void {
  router.push({ pathname: '/program/[kind]', params: { kind } });
}

/** One track: its level test, levels and exercises. */
export function openTrack(id: string): void {
  router.push({ pathname: '/track/[id]', params: { id } });
}

/** The buzz on the watch, the heart-rate sensor and longer rests. A running session shows the same as a sheet. */
export function openWatch(): void {
  router.push('/watch');
}

/** The build, where data is kept, and who made the anatomy models. */
export function openAbout(): void {
  router.push('/about');
}

/** Start the guided set-by-set player: a routine (rt_…), skill prehab (sk_…), Strengthen (st_…), check
 *  plan (ck_…), Train track at the trainee's level (tr_…), every tested track of a kind (tk_<kind>) or one
 *  exercise (ex_…). `resume` goes straight to where a saved session stopped; without it the player asks first. */
export function startSession(id: string, opts: { resume?: boolean } = {}): void {
  router.push({ pathname: '/session/[id]', params: opts.resume ? { id, resume: '1' } : { id } });
}

/** The guided "Find your cause" check for a muscle/joint (mus_…/jnt_…) or a pain zone (pz_…). */
export function openCheck(subjectId: string, opts: { result?: boolean } = {}): void {
  router.push({ pathname: '/check/[id]', params: opts.result ? { id: subjectId, view: 'result' } : { id: subjectId } });
}
