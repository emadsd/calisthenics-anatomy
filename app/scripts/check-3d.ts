/**
 * 3D pipeline checks (CI): `npm run check:3d`
 *  1. the shipped packed scene unpacks to the same geometry the generator builds
 *  2. picking: a ray from the front through the navel hits the rectus abdominis, and a tap on the trapezius
 *     over the supraspinatus lists the supraspinatus under it
 *  3. heat: every pain zone lights up at least some body vertices
 *  4. timing of build vs unpack (the reason the scene is pre-generated)
 */
import { buildAnatomy } from '../src/anatomy3d/bundle';
import { poseOf, rayFromNdc } from '../src/anatomy3d/camera';
import { buildDrawState } from '../src/anatomy3d/drawState';
import { PACKED_SCENE } from '../src/anatomy3d/generated/scene';
import { sceneSourceHash, unpackScene } from '../src/anatomy3d/pack';
import { pickNearest, structuresBeneath, zonesAt } from '../src/anatomy3d/picking';
import { dataset } from '../src/data';

let failures = 0;
const check = (ok: boolean, label: string, detail = '') => {
  console.log(`${ok ? '✔' : '✖'} ${label}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

const t0 = performance.now();
const built = buildAnatomy(dataset);
const buildMs = performance.now() - t0;

if (!PACKED_SCENE) {
  check(false, 'packed scene present', 'run npm run build:scene');
} else {
  check(PACKED_SCENE.sourceHash === sceneSourceHash(dataset), 'packed scene is up to date');
  const t1 = performance.now();
  const unpacked = unpackScene(PACKED_SCENE);
  const unpackMs = performance.now() - t1;
  let maxErr = 0;
  let indexMismatch = 0;
  for (const part of built.scene.parts) {
    const other = unpacked.scene.parts.find((p) => p.key === part.key);
    if (!other) {
      indexMismatch++;
      continue;
    }
    const a = part.mesh.positions;
    const b = other.mesh.positions;
    for (let i = 0; i < a.length; i++) maxErr = Math.max(maxErr, Math.abs((a[i] as number) - (b[i] as number)));
    if (part.mesh.indices.length !== other.mesh.indices.length || part.mesh.indices.some((v, i) => v !== other.mesh.indices[i])) {
      indexMismatch++;
    }
  }
  check(maxErr < 0.006, 'pack round-trip keeps vertices within 0.006 cm', `max error ${maxErr.toFixed(4)} cm`);
  check(indexMismatch === 0, 'pack round-trip regenerates identical triangles', `${indexMismatch} meshes differ`);
  console.log(`  build ${buildMs.toFixed(0)} ms vs unpack ${unpackMs.toFixed(0)} ms (Node/V8)`);
}

// Picking: camera in front of the body, ray straight through the right side of the navel.
const pose = poseOf({ yaw: 0, pitch: 0, distance: 200, target: [-4, 112, 0] });
const ray = rayFromNdc(pose, 0.6, 0, 0);
const draw = buildDrawState(built, { xray: 'surface', side: 'right', highlights: [], heat: [], markers: [] });
const candidates = [
  ...built.scene.parts.map((p) => ({ item: p.structureId as string, mesh: p.mesh, bounds: p.bounds })),
  ...built.scene.skin.map((s) => ({ item: 'skin', mesh: s.mesh, bounds: s.bounds })),
].filter((c) => c.item === 'skin' || draw.parts.get(`${c.item}:right`)?.pickable !== false);
const hit = pickNearest(ray, candidates);
check(hit?.item === 'mus_rectus_abdominis', 'tap on the abdomen picks the rectus abdominis', `got ${hit?.item ?? 'nothing'}`);
if (hit) {
  const zones = zonesAt(built.zones, hit.hit.p).map((z) => z.zoneId);
  check(zones.length > 0, 'the tapped point resolves to a pain zone', zones.join(', ') || 'none');
}

// "Under it here": a tap straight onto the supraspinatus X lands on the trapezius covering it (Surface
// depth), and the card must offer the supraspinatus underneath.
{
  const m = built.markers['trp_supraspinatus_medial'];
  if (!m) check(false, 'supraspinatus marker exists', 'missing');
  else {
    const tapRay = { origin: [m.p[0] + m.n[0] * 40, m.p[1] + m.n[1] * 40, m.p[2] + m.n[2] * 40] as [number, number, number], dir: [-m.n[0], -m.n[1], -m.n[2]] as [number, number, number] };
    const parts = built.scene.parts.filter((p) => draw.parts.get(p.key)?.pickable !== false);
    const top = pickNearest(tapRay, parts.map((p) => ({ item: p, mesh: p.mesh, bounds: p.bounds })));
    const under = top ? structuresBeneath(tapRay, built.scene.parts, top.item, top.hit.t) : [];
    check(
      !!top && top.item.structureId !== 'mus_supraspinatus' && under.includes('mus_supraspinatus'),
      'a tap on the trapezius over the supraspinatus offers it underneath',
      `tap → ${top?.item.structureId ?? 'nothing'} · under: ${under.join(', ') || 'none'}`,
    );
  }
}

// Heat: every zone must colour something.
const dark = dataset.painZones.filter((z) => {
  const state = buildDrawState(built, { xray: 'surface', side: 'right', highlights: [], heat: [{ zoneId: z.id, intensity: 'essential' }], markers: [] });
  return ![...state.parts.values()].some((p) => p.heat?.some((v) => v > 0.5));
});
check(dark.length === 0, 'every pain zone heats the body surface', dark.map((z) => z.id).join(', '));

process.exit(failures ? 1 : 0);
