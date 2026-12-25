/**
 * Every cross-screen jump goes through here, so route shapes live in one place.
 * Structure detail is a ROOT stack route: it can be opened from any tab and pushed repeatedly
 * ("chain hopping" from one muscle's kinetic graph to the next) with full back history.
 */
import { router } from 'expo-router';
import type { PainZoneId, SkillId, StructureId, TriggerPointId } from '../domain/schema';

export function openStructure(id: StructureId, triggerPointId?: TriggerPointId): void {
  router.push({ pathname: '/structure/[id]', params: triggerPointId ? { id, trp: triggerPointId } : { id } });
}

export function openSkill(id: SkillId): void {
  router.navigate({ pathname: '/skills', params: { skill: id } });
}

/**
 * Body Map deep links carry a fresh `at` stamp: navigating back to the (still mounted) Body Map with the
 * same zone or structure as last time must still re-select it, and identical params wouldn't re-fire.
 */
const stamp = () => String(Date.now());

export function openPainZone(id: PainZoneId): void {
  router.navigate({ pathname: '/', params: { zone: id, at: stamp() } });
}

export function goBack(): void {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

/** Show a structure on the 3D Body Map (Explore mode), optionally with one trigger point selected. */
export function openInBodyMap(id: StructureId, triggerPointId?: TriggerPointId): void {
  router.navigate({
    pathname: '/',
    params: triggerPointId ? { structure: id, trp: triggerPointId, at: stamp() } : { structure: id, at: stamp() },
  });
}

/** A Train track: its level test, levels and exercises. Root stack route, like structure detail. */
export function openTrack(id: string): void {
  router.push({ pathname: '/track/[id]', params: { id } });
}

/** Graphs over time and the session history. `replace` puts it in place of the current screen (a finished session). */
export function openProgress(opts: { replace?: boolean } = {}): void {
  if (opts.replace) router.replace('/progress');
  else router.push('/progress');
}

/** The buzz on the watch, the heart-rate sensor and longer rests. A running session shows the same as a sheet. */
export function openWatch(): void {
  router.push('/watch');
}

/** Start the guided set-by-set player: a routine (rt_…), skill prehab (sk_…), Strengthen (st_…), check
 *  plan (ck_…), Train track at the trainee's level (tr_…) or every tested track of a kind (tk_<kind>).
 *  `resume` goes straight to where a saved session stopped; without it the player asks first. */
export function startSession(id: string, opts: { resume?: boolean } = {}): void {
  router.push({ pathname: '/session/[id]', params: opts.resume ? { id, resume: '1' } : { id } });
}

/** The guided "Find your cause" check for a muscle/joint (mus_…/jnt_…) or a pain zone (pz_…). */
export function openCheck(subjectId: string, opts: { result?: boolean } = {}): void {
  router.push({ pathname: '/check/[id]', params: opts.result ? { id: subjectId, view: 'result' } : { id: subjectId } });
}
