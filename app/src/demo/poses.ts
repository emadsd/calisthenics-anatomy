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
/** A straight arm turned palm down: fingers forward on the floor, up on a wall in front, an overhand grip on a bar
 *  (a bit of it from the shoulder, so the elbow points back and out, as in a push-up). */
export const PALM_DOWN: ArmPose = { rot: -35, pron: 140 };

export const STAND: Pose = { armR: RELAXED_ARM, armL: RELAXED_ARM, legR: { abd: 2 }, legL: { abd: 2 } };
/** Feet hip-width, soft knees. */
export const stand = (...o: Pose[]) => pose(STAND, ...o);

/** Sitting tall on a bench / chair: hips and knees at 90°. An arm the demo says nothing about rests its palm on the
 *  thigh, however the trunk leans. */
export const sitChair = (...o: Pose[]) => {
  const rests = (side: 'R' | 'L'): Pose =>
    o.some((p) => p[`arm${side}`] || p[`reach${side}`])
      ? {}
      : { [`arm${side}`]: { flex: 4, abd: 9, el: 68, pron: 165 }, [`reach${side}`]: reach(`thigh${side}`, 0.52, 12, { tool: 'palm', elbow: 'back' }) };
  return pose(STAND, legs({ flex: 90, kn: 90, abd: 6 }), arms({ abd: 5, el: 40, pron: 85 }), rests('R'), rests('L'), ...o);
};

/** Long sit on the floor, legs straight, hands behind, fingers back and out. */
export const sitLong = (...o: Pose[]) =>
  pose(STAND, legs({ flex: 93, kn: 2, dorsi: -15 }), arms({ flex: -28, abd: 14, el: 0, ext: 71, pron: 45 }), ...o);

/** Lying on the back, arms by the sides: heels, buttocks, upper back, head and hands on the floor. */
export const supine = (...o: Pose[]) =>
  pose({ pitch: -90, lumbar: { flex: 7.5 }, neck: { flex: -12.5 } }, arms({ abd: 12, el: 3.5, pron: 90 }), legs({ dorsi: -25, abd: 3, kn: 1 }), ...o);

/** On the back, knees bent, feet flat. */
export const hooklying = (...o: Pose[]) => supine(arms({ flex: -2.5, el: 8 }), legs({ flex: 53, kn: 112, dorsi: -27, abd: 5 }), ...o);

/** Bridging: shoulders, head and hands on the floor, hips up, feet flat where hooklying has them. */
export const hipsUp = (...o: Pose[]) =>
  hooklying({ pitch: -108, lumbar: { flex: -5 }, neck: { flex: 31 } }, arms({ flex: -31 }), legs({ flex: 8.5, kn: 101.5, dorsi: -15 }), ...o);

/** Face down, on the insteps. */
export const prone = (...o: Pose[]) =>
  pose({ pitch: 90, lumbar: { flex: 4.5 }, thorax: { flex: -4.5 }, neck: { flex: -1 }, nod: -12 }, arms({ abd: 12, el: 9, pron: 90 }), legs({ flex: 3.5, kn: 4, dorsi: -51 }), ...o);

/** Hands and knees: arms and thighs upright, shins and insteps on the floor (the back slopes, arms being longer than thighs). */
export const quadruped = (...o: Pose[]) =>
  pose({ pitch: 77 }, arms({ ...PALM_DOWN, flex: 77, abd: 4, el: 0, ext: 89 }), legs({ flex: 75.8, kn: 89.3, dorsi: -58, abd: 4 }), ...o);

/** Straight-arm plank on the hands. */
export const plank = (...o: Pose[]) =>
  pose({ pitch: 90 }, arms({ ...PALM_DOWN, flex: 90, abd: 5, el: 0, ext: 88 }), legs({ dorsi: 10, toe: 50 }), ...o);

/** Tall kneeling, on the shins and insteps. */
export const kneel = (...o: Pose[]) => pose(STAND, legs({ kn: 91, dorsi: -59, abd: 4 }), ...o);

/** Half kneeling, right foot forward. */
export const halfKneel = (...o: Pose[]) =>
  pose(STAND, { legR: { flex: 96, kn: 95.5, abd: 4 }, legL: { flex: -2, kn: 92, dorsi: -51, abd: 4 } }, ...o);

/** Lying on the left side, head on the outstretched lower arm (toward screen-right in a front view). */
export const sideLyingL = (...o: Pose[]) =>
  pose(
    { roll: -90, lumbar: { side: 7 }, neck: { side: -8 }, armL: { flex: 168, abd: 6, el: 0, rot: -85, pron: 60 }, armR: { abd: -2, el: 14, pron: 80 } },
    { legL: { flex: 22, kn: 34, abd: 1, rot: 6, dorsi: -8 }, legR: { flex: 22, kn: 34, abd: -11, dorsi: -8 } },
    ...o,
  );

/** Lying on the right side. */
export const sideLyingR = (...o: Pose[]) =>
  pose(
    { roll: 90, lumbar: { side: -7 }, neck: { side: 8 }, armR: { flex: 168, abd: 6, el: 0, rot: -85, pron: 60 }, armL: { abd: -2, el: 14, pron: 80 } },
    { legR: { flex: 22, kn: 34, abd: 1, rot: 6, dorsi: -8 }, legL: { flex: 22, kn: 34, abd: -11, dorsi: -8 } },
    ...o,
  );

/** Dead hang, shoulder-width overhand grip. */
export const hang = (...o: Pose[]) =>
  pose(STAND, arms({ ...PALM_DOWN, flex: 178, abd: 10, el: 0, grip: 0.85 }), legs({ dorsi: -20 }), ...o);

/** Deep squat, heels down, weight over the middle of the feet. */
export const squat = (...o: Pose[]) =>
  pose(STAND, { pitch: 25 }, legs({ flex: 123, kn: 140, dorsi: 40, inv: -15, abd: 18, rot: 18 }), spine({ flex: 25 }), arms({ flex: 95, el: 50, pron: 60 }), ...o);

/** Ankle dorsiflexion that keeps the foot flat on level ground (sagittal angles; pitch = root pitch).
 *  Root pitch tips the pelvis forward and swings the legs back with it, so it adds to the knee bend. */
export const flatDorsi = (kn: number, hipFlex: number, pitch = 0): number => kn - hipFlex + pitch;

/** Standing with soft knees, feet flat. */
export const standBent = (kn: number, hipFlex = kn * 0.8, pitch = 0, ...o: Pose[]) =>
  stand({ pitch }, legs({ flex: hipFlex, kn, dorsi: flatDorsi(kn, hipFlex, pitch), abd: 3 }), ...o);
