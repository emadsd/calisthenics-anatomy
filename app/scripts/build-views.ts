/**
 * The side each structure and each trigger point is seen best from, worked out on the real meshes and written into
 * assets/anatomy/atlas.bin. For every structure the body is turned all the way round: the ✕s have to be in plain sight,
 * then as much as possible of the muscle and of where it hurts. Run again after the atlas, the trigger points or the
 * pain zones change: npx tsx scripts/build-views.ts   (--check: only say what can't be seen)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeAtlas, withViews } from '../src/anatomy3d/atlas/format';
import { buildBVH } from '../src/anatomy3d/bvh';
import { poseOf } from '../src/anatomy3d/camera';
import { buildDrawState, xrayFor } from '../src/anatomy3d/drawState';
import { focusOrbit } from '../src/anatomy3d/focus';
import { learnLimbs, limbOfRegion } from '../src/anatomy3d/limbs';
import type { MeshData } from '../src/anatomy3d/mesh';
import { add, dot, normalize, scale, sub, type Vec3 } from '../src/anatomy3d/vec';
import { anatomy, dataset } from '../src/data';

const FILE = join(dirname(fileURLToPath(import.meta.url)), '../assets/anatomy/atlas.bin');
const bytes = new Uint8Array(readFileSync(FILE));
const bundle = decodeAtlas(bytes);
const old = bundle.views ?? {};
const check = process.argv.includes('--check');
if (!check) bundle.views = undefined;
learnLimbs(dataset.structures);

type Spot = { p: Vec3; n: Vec3 };
/** About `max` vertices spread over the mesh, of those `want` picks. */
const spots = (m: MeshData, want: (i: number) => boolean, max = 70): Spot[] => {
  const all: number[] = [];
  for (let i = 0; i < m.positions.length / 3; i++) if (want(i)) all.push(i);
  const step = Math.max(1, all.length / max);
  const at = (a: Float32Array, i: number): Vec3 => [a[i * 3] as number, a[i * 3 + 1] as number, a[i * 3 + 2] as number];
  const out: Spot[] = [];
  for (let k = 0; k < all.length; k += step) out.push({ p: at(m.positions, all[Math.floor(k)] as number), n: at(m.normals, all[Math.floor(k)] as number) });
  return out;
};

const views: Record<string, number> = {};
const hiddenX: string[] = [];
const covered: string[] = [];
const STEPS = 48;
for (const s of dataset.structures) {
  const trps = dataset.triggerPoints.filter((t) => t.structureId === s.id);
  for (const trp of [null, ...(trps.length > 1 ? trps.map((t) => t.id) : [])]) {
    const referral = [...anatomy.referralMap(s.id, trp)];
    const draw = buildDrawState(bundle, {
      xray: xrayFor(dataset, [s.id]), side: 'right', highlights: [{ structureId: s.id, amount: 1 }], limb: limbOfRegion(s.regionId),
      heat: referral.map(([zoneId, intensity]) => ({ zoneId, intensity })), markers: [],
    });
    const all = [...bundle.scene.skin, ...bundle.scene.parts];
    const solid = all.filter((p) => { const st = draw.parts.get(p.key); return !!st && !st.ghost && !st.hidden; });
    const bvh = buildBVH(solid.map((p) => p.mesh));
    const own = bundle.scene.parts.filter((p) => p.structureId === s.id && p.side !== 'left').flatMap((p) => spots(p.mesh, () => true));
    const sore = solid.flatMap((p) => { const h = draw.parts.get(p.key)?.heat; return h ? spots(p.mesh, (i) => (h[i * 2] as number) > 0.5, 25) : []; });
    const xs = trps.filter((t) => trp === null || t.id === trp).flatMap((t) => bundle.markers[t.id] ?? []);
    const include = referral.filter(([, i]) => i === 'essential').map(([z]) => z);
    const orbit = focusOrbit(dataset, bundle, { kind: 'structure', id: s.id, side: 'right', include, trp }, 1);
    const seen = (eye: Vec3, q: Spot, lift: number): number => {
      const from = add(q.p, scale(q.n, lift));
      const to = sub(eye, from);
      const d = normalize(to);
      const facing = dot(q.n, d);
      if (facing <= 0.05) return 0;
      const reach = Math.hypot(to[0], to[1], to[2]);
      return bvh.nearest(from, d, reach) < reach - 0.5 ? 0 : Math.min(1, facing * 1.3);
    };
    const mean = (list: readonly Spot[], eye: Vec3, lift: number) => (list.length ? list.reduce((n, q) => n + seen(eye, q, lift), 0) / list.length : 0);
    const score = (yaw: number) => {
      const eye = poseOf({ ...orbit, yaw }).eye;
      const x = mean(xs, eye, 0.8);
      return { x, total: 2.2 * x + 1.6 * mean(own, eye, 0.1) + 1.1 * mean(sore, eye, 0.1) + 0.08 * Math.cos(yaw - orbit.yaw) };
    };
    const key = trp ?? s.id;
    let yaw = old[key] ?? orbit.yaw;
    if (!check) {
      let best = -1;
      for (let k = 0; k < STEPS; k++) {
        const y = -Math.PI + (k / STEPS) * Math.PI * 2;
        const v = score(y).total;
        if (v > best) [best, yaw] = [v, y];
      }
    }
    views[key] = Math.round(yaw * 1000) / 1000;
    if (!trp) {
      const shown = mean(own, poseOf({ ...orbit, yaw }).eye, 0.1);
      if (shown < 0.1) {
        views[`${s.id}:covered`] = 1;
        covered.push(`${s.name} ${shown.toFixed(2)}`);
      }
    }
    if (trps.length === 1 || trp) if (score(yaw).x < 0.25) hiddenX.push(`${anatomy.structure(s.id)?.name} ${trp ?? trps[0]?.id} (${score(yaw).x.toFixed(2)}, before ${score(orbit.yaw).x.toFixed(2)})`);
  }
}
if (!check) writeFileSync(FILE, withViews(bytes, views));
const missing = Object.keys(views).filter((k) => old[k] === undefined);
console.log(`drawn through what covers them: ${covered.join(', ')}`);
console.log(`${Object.keys(views).length} views${check ? ' checked' : ' written'} · ${hiddenX.length} ✕ not in plain sight${hiddenX.length ? `:\n  ${hiddenX.join('\n  ')}` : ''}`);
if (check && missing.length) {
  console.error(`✖ no view for ${missing.join(', ')}`);
  process.exit(1);
}
