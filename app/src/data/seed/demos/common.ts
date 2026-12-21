/** Shared demo building blocks. */
import { flatDorsi, pose, sitChair, sp, standBent } from '../../../demo/poses';
import type { DemoSpec, PointRef, Pose, PropSpec } from '../../../demo/types';

export const ball = (at: PointRef, id = 'ball'): PropSpec => ({ kind: 'ball', id, at });
export const WALL_BEHIND_BALL: PropSpec = { kind: 'wall', touch: { prop: 'ball' } };
/** Back to the wall, knees soft, leaning onto a ball. */
export const wallLean = (...o: Pose[]) => standBent(26, 20, -5, ...o);

/** Sitting on a bench: seat height 41 cm puts the feet flat with hips and knees at 90°. */
export const BENCH_SEAT: Pick<DemoSpec, 'support' | 'supportY'> = { support: ['butt'], supportY: 41 };
export const benchUnder = (parts: string[] = ['butt']): PropSpec => ({ kind: 'box', top: { below: parts as never }, size: [42, 34] });
/** Table top under a prop or body part. */
export const tableUnder = (what: string[]): PropSpec => ({ kind: 'box', top: { below: what as never }, size: [80, 50], height: 4 });

export const UPPER = ['chest', 'head', 'neck', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL'] as const;
export const HEAD = ['head', 'neck', 'jaw'] as const;

/** Seated, forearm forward on a table: palm up (pron 0) or palm down (pron 170). */
/** Split stance, right foot forward, left heel up. */
export const splitStance = (frontFlex: number, frontKn: number, backFlex: number, backKn: number, backDorsi: number): Pose => ({
  legR: { flex: frontFlex, kn: frontKn, dorsi: flatDorsi(frontKn, frontFlex), abd: 4 },
  legL: { flex: backFlex, kn: backKn, dorsi: backDorsi, toe: 55, abd: 4 },
});

export const seatedTable = (pron: number, ...o: Pose[]) =>
  sitChair({ armR: { flex: 32, abd: 8, el: 62, pron }, armL: { flex: 25, el: 50 } }, ...o);

export { pose, sp };
