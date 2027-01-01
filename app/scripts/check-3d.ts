/**
 * 3D pipeline checks (CI): `npm run check:3d`
 *  1. the shipped packed scene unpacks to the same geometry the generator builds
 *  2. picking: a ray from the front through the navel hits the rectus abdominis, and a tap on the trapezius
 *     over the supraspinatus lists the supraspinatus under it
 *  3. heat: every pain zone lights up at least some body vertices
 *  4. timing of build vs unpack (the reason the scene is pre-generated)
 *  5. pace: on a phone that draws too slowly frames never pile up, and a fast one isn't slowed down
 */
import { buildAnatomy } from '../src/anatomy3d/bundle';
import { poseOf, rayFromNdc } from '../src/anatomy3d/camera';
import { buildDrawState } from '../src/anatomy3d/drawState';
import { PACKED_SCENE } from '../src/anatomy3d/generated/scene';
import { sceneSourceHash, unpackScene } from '../src/anatomy3d/pack';
import { pickNearest, structuresBeneath, zonesAt } from '../src/anatomy3d/picking';
import { dataset } from '../src/data';
import { FramePace } from '../src/lib/framePace';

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

// Pace: a made-up phone draws for 20 s, then its user leaves the page. As with expo-gl, frames go to a thread of their
// own, which takes everything that has piled up, draws it in one go and only then shows a picture.
{
  const SECONDS = 20;
  const phone = (display: number, js: number, gpu: (frame: number, ms: number) => number, paced = true) => {
    let now = 0;
    let free = 0;
    let drawing = 0;
    let pile: { at: number; cost: number }[] = [];
    let deepest = 0;
    let waited = 0;
    let asked = 0;
    const shown: number[] = [];
    const drawUntil = (t: number) => {
      for (;;) {
        if (drawing && free <= t) {
          shown.push(free);
          drawing = 0;
        }
        const first = pile[0];
        const start = first && Math.max(free, first.at);
        if (drawing || start === undefined || start > t) return;
        const taken = pile.filter((f) => f.at <= start);
        pile = pile.slice(taken.length);
        drawing = taken.length;
        free = start + taken.reduce((ms, f) => ms + f.cost, 0);
      }
    };
    const pace = new FramePace(
      () => {
        const from = now;
        for (drawUntil(now); drawing || pile.length; drawUntil(now)) now = Math.max(now, free);
        now += 0.2;
        waited += now - from;
      },
      () => Math.floor(now),
    );
    for (let beat = 1; now < SECONDS * 1000; beat = Math.max(beat + 1, Math.ceil(now / display))) {
      now = Math.max(now, beat * display);
      drawUntil(now);
      if (paced && !pace.ready()) continue;
      now += js;
      drawUntil(now);
      pile.push({ at: now, cost: gpu(asked++, now) });
      pace.drew();
      drawUntil(now);
      deepest = Math.max(deepest, drawing + pile.length);
    }
    drawUntil(now);
    const rate = shown.filter((t) => t > now - 5000).length / 5;
    return { rate, deepest, waited: waited / now, leaving: drawing ? free - now : 0 };
  };
  const told = (r: ReturnType<typeof phone>) => `${Math.round(r.rate)} pictures a second, ${r.deepest} on their way at most, ${Math.round(r.leaving)} ms to leave`;
  const HZ60 = 1000 / 60;
  const HZ120 = 1000 / 120;
  const before = phone(HZ60, 6, () => 40, false);
  check(before.leaving > 2000, 'unpaced, a slow phone stands still when its page is left (what this is for)', told(before));
  for (const [name, display, js, gpu, least, most] of [
    ['a fast phone at 120 Hz', HZ120, 3, () => 2, 118, 2],
    ['a fast phone with a slow start', HZ60, 4, (n: number) => (n ? 5 : 90), 59, 2],
    ['one that just keeps up', HZ60, 4, () => 14, 59, 2],
    ['one that is a little slow', HZ60, 4, () => 20, 30, 8],
    ['a slow one', HZ60, 6, () => 40, 18, 2],
    ['a very slow one', HZ60, 15, () => 350, 2, 2],
    ['one that gets hot', HZ120, 3, (_n: number, ms: number) => (ms > 10_000 ? 20 : 3), 35, 12],
    ['one that cools down', HZ60, 4, (_n: number, ms: number) => (ms > 10_000 ? 4 : 60), 58, 2],
  ] as const) {
    const r = phone(display, js, gpu);
    check(r.rate >= least && r.deepest <= most && r.leaving <= 400 && (least < 58 || r.waited < 0.08), `in step: ${name}`, told(r));
  }
}

process.exit(failures ? 1 : 0);
