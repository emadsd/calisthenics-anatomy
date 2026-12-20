/**
 * Bony landmarks that belong to the base body rather than to any structure: they give the
 * mannequin its readable "bones" (collarbones, shoulder blade spine, kneecaps…) and muscles drape
 * over them. Right side; mirrored by the scene builder.
 */
import type { Form3D, SurfaceAnchor } from '../domain/schema';

const at = (seg: SurfaceAnchor['seg'], s: number, deg: number, depth?: number): SurfaceAnchor =>
  depth === undefined ? { seg, s, deg } : { seg, s, deg, depth };

export const LANDMARKS: readonly { key: string; form: Form3D }[] = [
  {
    key: 'clavicle',
    form: {
      kind: 'strap',
      path: [at('torso', 0.095, 7), at('torso', 0.075, 30), at('torso', 0.07, 55), at('upper_arm', -0.13, 70)],
      width: [1.5, 1.3, 1.2, 1.4],
      thickness: [0.7, 0.6, 0.5, 0.5],
    },
  },
  {
    key: 'scapular_spine',
    form: {
      kind: 'strap',
      path: [at('torso', 0.21, 153), at('torso', 0.15, 135), at('torso', 0.1, 118), at('upper_arm', -0.13, 115)],
      width: [1.2, 1.3, 1.5, 2.2],
      thickness: [0.5, 0.8, 0.8, 0.7],
    },
  },
  { key: 'patella', form: { kind: 'blob', at: at('thigh', 1.0, 0, 0.2), radii: [2.6, 2.3, 0.9] } },
  { key: 'olecranon', form: { kind: 'blob', at: at('upper_arm', 1.02, 180, -0.2), radii: [1.6, 1.3, 0.8] } },
  { key: 'tibia_crest', form: { kind: 'strap', path: [at('shank', 0.12, 352), at('shank', 0.5, 350), at('shank', 0.9, 345)], width: [2.6, 2.0, 1.8], thickness: [0.5, 0.4, 0.3] } },
];
