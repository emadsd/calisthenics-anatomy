/** Terse constructors for authoring 3D anatomy (see src/domain/schema.ts for the conventions). */
import type {
  BlobForm,
  ColumnForm,
  Profile,
  SegmentId,
  SheetForm,
  StrapForm,
  SurfaceAnchor,
  ZoneVolume,
} from '../../../domain/schema';

export const at = (seg: SegmentId, s: number, deg: number, depth?: number): SurfaceAnchor =>
  depth === undefined ? { seg, s, deg } : { seg, s, deg, depth };

export const strap = (path: SurfaceAnchor[], width: Profile, thickness: Profile): StrapForm => ({
  kind: 'strap',
  path,
  width,
  thickness,
});

export const sheet = (
  origin: SurfaceAnchor[],
  insertion: SurfaceAnchor[],
  thickness: Profile,
  bridge?: number,
): SheetForm =>
  bridge === undefined
    ? { kind: 'sheet', origin, insertion, thickness }
    : { kind: 'sheet', origin, insertion, thickness, bridge };

export const blob = (anchor: SurfaceAnchor, radii: readonly [number, number, number]): BlobForm => ({
  kind: 'blob',
  at: anchor,
  radii,
});

export const column = (
  from: SurfaceAnchor,
  to: SurfaceAnchor,
  count: number,
  size: readonly [number, number, number],
): ColumnForm => ({ kind: 'column', from, to, count, size });

export const sphere = (anchor: SurfaceAnchor, radius: number): ZoneVolume => ({ from: anchor, radius });
export const capsule = (from: SurfaceAnchor, to: SurfaceAnchor, radius: number): ZoneVolume => ({ from, to, radius });
