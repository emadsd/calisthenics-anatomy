/** Shared demo building blocks. */
import { PALM_DOWN, arms, flatDorsi, legs, pose, sideLyingR, sitChair, sp, stand, standBent } from '../../../demo/poses';
import type { DemoSpec, PointRef, Pose, PropSpec, SurfacePoint } from '../../../demo/types';

/** A demo done with more gear: `props` on top of its own, and other words under some of its keys. */
export const plus = (demo: DemoSpec, props: PropSpec[], cues: Readonly<Record<number, string>> = {}, over: Partial<DemoSpec> = {}): DemoSpec => ({
  ...demo,
  ...over,
  props: [...(demo.props ?? []), ...props],
  keys: demo.keys.map((k, i) => (cues[i] ? { ...k, cue: cues[i] } : k)),
});

/** The same movement with something else in the hands. */
export const instead = (demo: DemoSpec, props: PropSpec[], cues: Readonly<Record<number, string>> = {}, over: Partial<DemoSpec> = {}): DemoSpec => plus({ ...demo, props: [] }, props, cues, over);
/** The same demo with other arms (or anything else of the pose) in every key. */
export const posed = (demo: DemoSpec, ...over: Pose[]): DemoSpec => ({ ...demo, keys: demo.keys.map((k) => ({ ...k, pose: pose(k.pose, ...over) })) });
/** Points round a part of the body for a band to run over, `from`° to `to`°. */
export const round = (part: SurfacePoint['part'], s: number, from: number, to: number, out = 0.8): SurfacePoint[] => {
  const n = Math.max(1, Math.round(Math.abs(to - from) / 22));
  return Array.from({ length: n + 1 }, (_, i) => sp(part, s, from + ((to - from) * i) / n, out));
};

export const ball = (at: PointRef, id = 'ball'): PropSpec => ({ kind: 'ball', id, at });
export const WALL_BEHIND_BALL: PropSpec = { kind: 'wall', touch: { prop: 'ball' } };
/** Back to the wall, knees soft, leaning onto a ball. */
export const wallLean = (...o: Pose[]) => standBent(24, 18, -3, ...o);
/** On the right side, hip and legs on the floor, the trunk bent up onto a roller (degrees of side bend: low back, ribs). */
export const onRoller = (low: number, ribs: number, ...o: Pose[]) =>
  sideLyingR({ lumbar: { side: low }, thorax: { side: ribs }, neck: { side: 8 }, armL: { flex: 40, el: 40, abd: 0 }, legR: { abd: 1.5 }, legL: { abd: -11.7 } }, ...o);

/** Sitting on a bench: seat height 46 cm puts the feet flat with hips and knees at 90°. */
export const BENCH_SEAT: Pick<DemoSpec, 'support' | 'supportY'> = { support: ['butt'], supportY: 46 };
export const benchUnder = (parts: string[] = ['butt']): PropSpec => ({ kind: 'box', top: { below: parts }, size: [42, 34] });
/** Table top under a prop or body part. */
export const tableUnder = (what: string[]): PropSpec => ({ kind: 'box', top: { below: what }, size: [80, 50], height: 4 });

export const UPPER = ['chest', 'head', 'neck', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL'] as const;
export const HEAD = ['head', 'neck', 'jaw'] as const;

/** Split stance, right foot forward, left heel up. */
export const splitStance = (frontFlex: number, frontKn: number, backFlex: number, backKn: number, backDorsi: number): Pose => ({
  legR: { flex: frontFlex, kn: frontKn, dorsi: flatDorsi(frontKn, frontFlex), abd: 4 },
  legL: { flex: backFlex, kn: backKn, dorsi: backDorsi, toe: 55, abd: 4 },
});

/** Long split stance, back heel up — and its bottom, back knee just off the floor. */
export const SPLIT_TALL = stand(splitStance(26, 6, -12, 34, -9));
export const SPLIT_LOW = stand(splitStance(93.5, 100, 8, 103.5, 4), { pitch: 4 });
/** Push-ups on the toes: hands a little wider than the shoulders and just behind them; at the bottom the forearms
 *  stay upright, elbows 35° out, a fist between the chest and the floor. */
export const PUSH_TOP: Pose = { pitch: 73.4, ...pose(arms({ flex: 64.8, abd: 8.8, el: 3, ext: 88 }), legs({ dorsi: 9 })) };
export const PUSH_BOTTOM: Pose = { pitch: 92.2, ...pose(arms({ flex: -29.4, abd: 31.1, rot: 4.4, el: 127, ext: 100 }), legs({ dorsi: 0 })) };

/** Standing at arm's length from a wall, palm on it. */
export const HAND_ON_WALL = { ...PALM_DOWN, flex: 62, abd: 4, el: 38, ext: 78 };

/** Seated, forearm forward on a table: palm up (pron 0) or palm down (pron 170). */
export const seatedTable = (pron: number, ...o: Pose[]) =>
  sitChair({ armR: { flex: 32, abd: 8, el: 62, pron } }, ...o);

export { pose, sp };
