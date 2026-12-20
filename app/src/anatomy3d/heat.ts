/** Referred-pain heat per vertex: x = essential, y = spillover (Travell & Simons solid / stipple). */
import type { ZoneCapsule } from './bundle';
import type { Bounds, MeshData } from './mesh';
import { smoothstep, type Vec3 } from './vec';

export interface HeatSource {
  capsules: readonly ZoneCapsule[];
  channel: 0 | 1;
}

const FEATHER = 1.6;

export function segmentDistance(p: Vec3, a: Vec3, b: Vec3): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = len2 > 1e-9 ? ((p[0] - a[0]) * abx + (p[1] - a[1]) * aby + (p[2] - a[2]) * abz) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(p[0] - a[0] - abx * t, p[1] - a[1] - aby * t, p[2] - a[2] - abz * t);
}

/** 1 in the core of the volume, fading to 0 just past its radius. */
export const falloff = (d: number, r: number): number => 1 - smoothstep(0.55 * r, r + FEATHER, d);

export const mirrorCapsules = (caps: readonly ZoneCapsule[]): ZoneCapsule[] =>
  caps.map((c) => ({ a: [-c.a[0], c.a[1], c.a[2]], b: [-c.b[0], c.b[1], c.b[2]], r: c.r }));

function boxDistance(b: Bounds, p: Vec3): number {
  const dx = Math.max(b.min[0] - p[0], 0, p[0] - b.max[0]);
  const dy = Math.max(b.min[1] - p[1], 0, p[1] - b.max[1]);
  const dz = Math.max(b.min[2] - p[2], 0, p[2] - b.max[2]);
  return Math.hypot(dx, dy, dz);
}

/** Can this capsule touch anything inside the box? (cheap cull) */
function capsuleNearBox(c: ZoneCapsule, b: Bounds): boolean {
  const reach = c.r + FEATHER;
  const mid: Vec3 = [(c.a[0] + c.b[0]) / 2, (c.a[1] + c.b[1]) / 2, (c.a[2] + c.b[2]) / 2];
  const half = Math.hypot(c.b[0] - c.a[0], c.b[1] - c.a[1], c.b[2] - c.a[2]) / 2;
  return boxDistance(b, mid) <= reach + half;
}

/**
 * Heat attribute for one mesh, or null when no source can reach it (callers keep a zero buffer).
 * `out` is reused when given (length = vertexCount × 2).
 */
export function computeHeat(mesh: MeshData, bounds: Bounds, sources: readonly HeatSource[], out?: Float32Array): Float32Array | null {
  const live = sources
    .map((s) => ({ channel: s.channel, capsules: s.capsules.filter((c) => capsuleNearBox(c, bounds)) }))
    .filter((s) => s.capsules.length > 0);
  if (live.length === 0) return null;
  const n = mesh.positions.length / 3;
  const heat = out && out.length === n * 2 ? out : new Float32Array(n * 2);
  heat.fill(0);
  const p = mesh.positions;
  let any = false;
  for (let v = 0; v < n; v++) {
    const P: Vec3 = [p[v * 3] as number, p[v * 3 + 1] as number, p[v * 3 + 2] as number];
    for (const s of live) {
      for (const c of s.capsules) {
        const f = falloff(segmentDistance(P, c.a, c.b), c.r);
        const i = v * 2 + s.channel;
        if (f > (heat[i] as number)) {
          heat[i] = f;
          any = true;
        }
      }
    }
  }
  return any ? heat : null;
}
