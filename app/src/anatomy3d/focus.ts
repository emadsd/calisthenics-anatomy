/** Where the camera should go for a structure, a pain zone, a trigger point or the whole body. */
import type { Dataset, SegmentId } from '../domain/schema';
import { frameOf } from './body';
import type { AnatomyBundle } from './bundle';
import { fitDistance, yawFacing, type Orbit } from './camera';
import { boundsCenter, unionBounds, type Bounds } from './mesh';
import type { BodySide } from './picking';
import { dot, madd, sub, type Vec3 } from './vec';

export type FocusTarget =
  | { kind: 'body'; yaw?: number }
  /** `include`: pain zones to frame with it; `trp`: the selected trigger point, faced first. */
  | { kind: 'structure'; id: string; side: BodySide; include?: readonly string[]; trp?: string | null }
  | { kind: 'zone'; id: string; side: BodySide; includeTrps?: readonly string[] }
  | { kind: 'trp'; id: string; side: BodySide };

const BODY_FOCUS: Orbit = { yaw: 0, pitch: 0.04, distance: 380, target: [0, 92, 0] };

const mirrorX = (v: Vec3): Vec3 => [-v[0], v[1], v[2]];

function radiusOf(b: Bounds): number {
  return Math.hypot(b.max[0] - b.min[0], b.max[1] - b.min[1], b.max[2] - b.min[2]) / 2;
}

/** Most frequent segment among a structure's anchors — the limb (or trunk) it wraps around. */
function homeSegment(ds: Dataset, structureId: string): SegmentId {
  const s = ds.structures.find((x) => x.id === structureId);
  const counts = new Map<SegmentId, number>();
  for (const f of s?.model.forms ?? []) {
    const anchors =
      f.kind === 'strap' ? f.path : f.kind === 'sheet' ? [...f.origin, ...f.insertion] : f.kind === 'blob' ? [f.at] : [f.from, f.to];
    for (const a of anchors) counts.set(a.seg, (counts.get(a.seg) ?? 0) + 1);
  }
  let best: SegmentId = 'torso';
  let n = -1;
  for (const [seg, c] of counts) if (c > n) [best, n] = [seg, c];
  return best;
}

/** Horizontal direction from the segment's axis to a point (right-side geometry). */
function outwardYaw(seg: SegmentId, p: Vec3): number {
  const fr = frameOf(seg);
  const t = dot(sub(p, fr.o), fr.d);
  const axisPoint = madd(fr.o, fr.d, t);
  const dir = sub(p, axisPoint);
  if (Math.hypot(dir[0], dir[2]) < 1e-3) return 0;
  return yawFacing(dir);
}

/** Surfaces that face the floor (the sole) are seen from below, the crown from above. */
const pitchFacing = (normalY: number): number => (normalY < -0.6 ? -0.8 : normalY > 0.75 ? 0.9 : 0.06);

/** Where a structure's trigger-point X's (or only the selected one) face: a yaw, or null when they
 *  face all round a limb (mean ≈ 0), and their mean vertical facing. Null if it has no X's. */
function markerFacing(bundle: AnatomyBundle, structureId: string, trp: string | null): { yaw: number | null; ny: number } | null {
  let x = 0;
  let y = 0;
  let z = 0;
  let n = 0;
  for (const [id, m] of Object.entries(bundle.markers)) {
    if (m.structureId !== structureId || (trp !== null && id !== trp)) continue;
    x += m.n[0];
    y += m.n[1];
    z += m.n[2];
    n++;
  }
  if (n === 0) return null;
  return { yaw: Math.hypot(x, z) >= 0.35 * n ? Math.atan2(x, z) : null, ny: y / n };
}

/**
 * Turn a structure's camera yaw halfway toward the zones it refers into, when those zones face
 * round the side of the limb (calf → arch of the foot): both the X's and the heat stay in view.
 * Zones on the far side can't share the view, so there the structure keeps the camera.
 * Works on right-side geometry (the caller mirrors the result for the left side).
 */
function turnTowardZones(yaw: number, bundle: AnatomyBundle, zoneIds: readonly string[]): number {
  let zx = 0;
  let zz = 0;
  let n = 0;
  for (const id of zoneIds) {
    const z = bundle.zones[id];
    if (!z) continue;
    zx += z.normal[0];
    zz += z.normal[2];
    n++;
  }
  const len = Math.hypot(zx, zz);
  // Mostly up/down-facing zones (scalp, sole) say little about which side to look from.
  if (n === 0 || len < 0.35 * n) return yaw;
  const vx = Math.sin(yaw) + zx / len;
  const vz = Math.cos(yaw) + zz / len;
  // |s + z| = 2·cos(θ/2): beyond θ = 100° (e.g. infraspinatus → front of shoulder) a halfway view
  // would hide the trigger points, so keep facing the structure.
  return Math.hypot(vx, vz) < 2 * Math.cos((50 * Math.PI) / 180) ? yaw : Math.atan2(vx, vz);
}

/** The camera for a target. A structure is seen from its best side when the atlas knows it (bundle.views). */
export function focusOrbit(ds: Dataset, bundle: AnatomyBundle, target: FocusTarget, aspect: number): Orbit {
  if (target.kind === 'body') {
    return { ...BODY_FOCUS, yaw: target.yaw ?? 0, distance: fitDistance(96, aspect, 1.08) };
  }
  const flip = target.side === 'left';
  if (target.kind === 'zone') {
    const z = bundle.zones[target.id];
    if (!z) return BODY_FOCUS;
    const normal = flip ? mirrorX(z.normal) : z.normal;
    // Frame the painful zone together with the trigger points that refer into it.
    const boxes: Bounds[] = z.capsules.map((c) => {
      const a = flip ? mirrorX(c.a) : c.a;
      const b = flip ? mirrorX(c.b) : c.b;
      return {
        min: [Math.min(a[0], b[0]) - c.r, Math.min(a[1], b[1]) - c.r, Math.min(a[2], b[2]) - c.r],
        max: [Math.max(a[0], b[0]) + c.r, Math.max(a[1], b[1]) + c.r, Math.max(a[2], b[2]) + c.r],
      };
    });
    for (const id of target.includeTrps ?? []) {
      const m = bundle.markers[id];
      if (!m) continue;
      const p = flip ? mirrorX(m.p) : m.p;
      boxes.push({ min: [p[0] - 3, p[1] - 3, p[2] - 3], max: [p[0] + 3, p[1] + 3, p[2] + 3] });
    }
    const box = unionBounds(boxes);
    return { yaw: yawFacing(normal), pitch: pitchFacing(normal[1]), distance: fitDistance(Math.max(18, radiusOf(box)), aspect), target: boundsCenter(box) };
  }
  if (target.kind === 'trp') {
    const m = bundle.markers[target.id];
    if (!m) return BODY_FOCUS;
    const center = flip ? mirrorX(m.p) : m.p;
    const normal = flip ? mirrorX(m.n) : m.n;
    return { yaw: yawFacing(normal), pitch: pitchFacing(normal[1]), distance: fitDistance(24, aspect), target: center };
  }
  const parts = bundle.scene.byStructure.get(target.id as never) ?? [];
  const part = parts.find((p) => p.side === (flip ? 'left' : 'right')) ?? parts[0];
  if (!part) return BODY_FOCUS;
  const boxes: Bounds[] = [part.bounds];
  for (const zoneId of target.include ?? []) {
    const z = bundle.zones[zoneId];
    if (!z) continue;
    for (const c of z.capsules) {
      const a = flip ? mirrorX(c.a) : c.a;
      const b = flip ? mirrorX(c.b) : c.b;
      boxes.push({
        min: [Math.min(a[0], b[0]) - c.r, Math.min(a[1], b[1]) - c.r, Math.min(a[2], b[2]) - c.r],
        max: [Math.max(a[0], b[0]) + c.r, Math.max(a[1], b[1]) + c.r, Math.max(a[2], b[2]) + c.r],
      });
    }
  }
  const box = unionBounds(boxes);
  const center = boundsCenter(box);
  const partCenter = boundsCenter(part.bounds);
  const rightCenter = flip ? mirrorX(partCenter) : partCenter;
  // Face the X's (they are what the user taps), else the muscle's outer surface; then turn toward
  // its referral zones when they share the view.
  const facing = markerFacing(bundle, target.id, target.trp ?? null);
  const base = facing?.yaw ?? outwardYaw(homeSegment(ds, target.id), rightCenter);
  let yaw = bundle.views?.[target.trp ?? target.id] ?? turnTowardZones(base, bundle, target.include ?? []);
  if (flip) yaw = -yaw;
  const pitch = facing ? pitchFacing(facing.ny) : 0.06;
  return { yaw, pitch, distance: fitDistance(Math.max(16, radiusOf(box)), aspect), target: center };
}

export { BODY_FOCUS };
