/**
 * One limb on its own: the forearm hangs beside the thigh and the thighs stand side by side, so a muscle of a limb is
 * shown without what would stand in front of it when it is turned.
 */
import type { RegionId, Structure } from '../domain/schema';
import type { ScenePart, SkinPart } from './model';
import type { BodySide } from './picking';

export type Limb = 'arm' | 'leg';

const ARM: ReadonlySet<RegionId> = new Set<RegionId>(['rg_arm', 'rg_wrist_hand']);
const LEG: ReadonlySet<RegionId> = new Set<RegionId>(['rg_hip', 'rg_thigh', 'rg_knee', 'rg_leg', 'rg_ankle_foot']);

export const limbOfRegion = (r: RegionId): Limb | null => (ARM.has(r) ? 'arm' : LEG.has(r) ? 'leg' : null);

const limbs = new Map<string, Limb | null>();
/** Tells the 3D body which limb each structure belongs to (its meshes only carry IDs). */
export function learnLimbs(structures: readonly Structure[]): void {
  if (limbs.size) return;
  for (const s of structures) limbs.set(s.id, limbOfRegion(s.regionId));
}

const ARM_CONTEXT = /bone-arm|-hand:|ligament-(elbow|wrist)|skin:(upper_?arm|forearm|hand)/i;
const LEG_CONTEXT = /bone-foot|-leg:|ligament-(hip|knee|ankle)|skin:(thigh|shank|leg|foot)/i;

const limbOfPart = (p: ScenePart | SkinPart): Limb | null =>
  'structureId' in p ? (limbs.get(p.structureId) ?? null) : ARM_CONTEXT.test(p.key) ? 'arm' : LEG_CONTEXT.test(p.key) ? 'leg' : null;

/** What an arm's pain is seen on where it reaches the shoulder. */
export const SHOULDER_CAP: ReadonlySet<string> = new Set(['mus_deltoid', 'mus_supraspinatus', 'mus_infraspinatus', 'mus_teres_minor']);

/** The arm alone; or the leg with the trunk it hangs from, without the arms and the other leg. */
export function partsInView(limb: Limb, side: BodySide): (p: ScenePart | SkinPart) => boolean {
  return (p) => {
    const of = limbOfPart(p);
    return limb === 'arm' ? of === 'arm' && p.side === side : of === null || (of === 'leg' && (p.side === side || p.side === 'mid'));
  };
}
