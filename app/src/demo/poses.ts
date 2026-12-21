/** Authoring helpers: base postures and a merge that keeps demo specs short. */
import type { ArmPose, Key, LegPose, Pose, Reach, SpineRot, SurfacePoint } from './types';

type Nested = 'armR' | 'armL' | 'legR' | 'legL' | 'lumbar' | 'thorax' | 'neck';
const NESTED: Nested[] = ['armR', 'armL', 'legR', 'legL', 'lumbar', 'thorax', 'neck'];

/** `base` with `over` applied — limb and spine objects are merged field by field. */
export function pose(base: Pose, ...overs: Pose[]): Pose {
  let out: Pose = { ...base };
  for (const over of overs) {
    const next: Pose = { ...out, ...over };
    for (const k of NESTED) {
      const a = out[k] as (ArmPose & LegPose & SpineRot) | undefined;
      const b = over[k] as (ArmPose & LegPose & SpineRot) | undefined;
      if (a || b) (next as Record<string, unknown>)[k] = { ...(a ?? {}), ...(b ?? {}) };
    }
    if (out.at || over.at) next.at = { ...(out.at ?? {}), ...(over.at ?? {}) };
    out = next;
  }
  return out;
}

/** Same limb pose on both sides. */
export const arms = (a: ArmPose): Pose => ({ armR: a, armL: a });
export const legs = (l: LegPose): Pose => ({ legR: l, legL: l });
/** Spine flexion/side/rotation split over the lumbar and thoracic segments (40/60). */
export const spine = (s: SpineRot): Pose => ({
  lumbar: { flex: (s.flex ?? 0) * 0.4, side: (s.side ?? 0) * 0.4, rot: (s.rot ?? 0) * 0.3 },
  thorax: { flex: (s.flex ?? 0) * 0.6, side: (s.side ?? 0) * 0.6, rot: (s.rot ?? 0) * 0.7 },
});
export const key = (p: Pose, dur: number, hold = 0, cue?: string): Key => ({ pose: p, dur, hold, ...(cue ? { cue } : {}) });
export const sp = (part: SurfacePoint['part'], s: number, deg: number, out?: number): SurfacePoint => ({
  part,
  s,
  deg,
  ...(out !== undefined ? { out } : {}),
});
export const reach = (part: SurfacePoint['part'], s: number, deg: number, opts: Partial<Reach> = {}): Reach => ({ part, s, deg, ...opts });

// ─── Base postures ──────────────────────────────────────────────────────────────────────
const RELAXED_ARM: ArmPose = { abd: 5, el: 10, pron: 80 };

export const STAND: Pose = { armR: RELAXED_ARM, armL: RELAXED_ARM, legR: { abd: 2 }, legL: { abd: 2 } };
/** Feet hip-width, soft knees. */
export const stand = (...o: Pose[]) => pose(STAND, ...o);

/** Sitting tall on a bench / chair: hips and knees at 90°. */
export const sitChair = (...o: Pose[]) =>
  pose(STAND, legs({ flex: 90, kn: 90, abd: 6 }), arms({ abd: 5, el: 40, pron: 85 }), ...o);

/** Long sit on the floor, legs straight, hands behind. */
export const sitLong = (...o: Pose[]) =>
  pose(STAND, legs({ flex: 90, kn: 0, dorsi: -15 }), arms({ flex: -25, abd: 12, el: 0, ext: 80, pron: 90 }), ...o);

/** Lying on the back, arms by the sides. */
export const supine = (...o: Pose[]) =>
  pose({ pitch: -90 }, arms({ abd: 12, el: 5, pron: 90 }), legs({ dorsi: -25, abd: 3 }), ...o);

/** On the back, knees bent, feet flat. */
export const hooklying = (...o: Pose[]) => supine(legs({ flex: 50, kn: 100, dorsi: 10, abd: 5 }), ...o);

/** Face down. */
export const prone = (...o: Pose[]) => pose({ pitch: 90 }, arms({ abd: 12, el: 5, pron: 90 }), legs({ dorsi: -40 }), ...o);

/** Hands and knees. */
export const quadruped = (...o: Pose[]) =>
  pose({ pitch: 90 }, arms({ flex: 90, abd: 4, el: 0, pron: 90, ext: 88 }), legs({ flex: 90, kn: 90, dorsi: -60, toe: -25, abd: 4 }), ...o);

/** Straight-arm plank on the hands. */
export const plank = (...o: Pose[]) =>
  pose({ pitch: 90 }, arms({ flex: 90, abd: 5, el: 0, pron: 90, ext: 88 }), legs({ dorsi: 10, toe: 50 }), ...o);

/** Tall kneeling. */
export const kneel = (...o: Pose[]) => pose(STAND, legs({ kn: 90, dorsi: -40, abd: 4 }), ...o);

/** Half kneeling, right foot forward. */
export const halfKneel = (...o: Pose[]) =>
  pose(STAND, { legR: { flex: 90, kn: 90, abd: 4 }, legL: { flex: -8, kn: 92, dorsi: -40, abd: 4 } }, ...o);

/** Lying on the left side, head toward screen-right in a front view. */
export const sideLyingL = (...o: Pose[]) =>
  pose({ roll: -90 }, arms({ abd: 4, el: 10, pron: 80 }), legs({ flex: 20, kn: 30 }), ...o);

/** Lying on the right side. */
export const sideLyingR = (...o: Pose[]) =>
  pose({ roll: 90 }, arms({ abd: 4, el: 10, pron: 80 }), legs({ flex: 20, kn: 30 }), ...o);

/** Dead hang, shoulder-width overhand grip. */
export const hang = (...o: Pose[]) =>
  pose(STAND, arms({ flex: 178, abd: 10, el: 0, pron: 90, grip: 0.85 }), legs({ dorsi: -20 }), ...o);

/** Deep squat, heels down. */
export const squat = (...o: Pose[]) =>
  pose(STAND, legs({ flex: 125, kn: 140, dorsi: 30, abd: 18, rot: 18 }), spine({ flex: 25 }), arms({ flex: 70, el: 30, pron: 60 }), ...o);

/** Ankle dorsiflexion that keeps the foot flat on level ground (sagittal angles; pitch = root pitch).
 *  Root pitch tips the pelvis forward and swings the legs back with it, so it adds to the knee bend. */
export const flatDorsi = (kn: number, hipFlex: number, pitch = 0): number => kn - hipFlex + pitch;

/** Standing with soft knees, feet flat. */
export const standBent = (kn: number, hipFlex = kn * 0.8, pitch = 0, ...o: Pose[]) =>
  stand({ pitch }, legs({ flex: hipFlex, kn, dorsi: flatDorsi(kn, hipFlex, pitch), abd: 3 }), ...o);
