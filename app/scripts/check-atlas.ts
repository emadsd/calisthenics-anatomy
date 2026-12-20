/**
 * Atlas-import QA without the real atlas: the app's own parametric body is exported in the format
 * tools/atlas/export_blend.py writes (Blender coordinates — Z up, metres, facing −Y — with
 * Z-Anatomy-style names, a skeleton of stand-in bones, nerves and vessels to skip, a whole trapezius
 * to split, and unmatched muscles), then imported, encoded and decoded. Checks that every structure is
 * matched, trigger points and pain zones land where the parametric body has them, the binary
 * round-trips, and picking / heat work on the result.  Run: npm run check:atlas
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildAnatomy } from '../src/anatomy3d/bundle';
import { decodeAtlas, encodeAtlas } from '../src/anatomy3d/atlas/format';
import { atlasSourceHash, importAtlas, type AtlasObject } from '../src/anatomy3d/atlas/importer';
import { SEGMENTS } from '../src/anatomy3d/body';
import { buildDrawState } from '../src/anatomy3d/drawState';
import { ellipsoidMesh, mergeMeshes, type MeshData } from '../src/anatomy3d/mesh';
import { pickNearest } from '../src/anatomy3d/picking';
import { cross, normalize, sub, type Vec3 } from '../src/anatomy3d/vec';
import type { SegmentId, StructureId } from '../src/domain/schema';
import { dataset } from '../src/data';
import { readExport } from './import-atlas';

let failures = 0;
const check = (ok: boolean, what: string, detail = '') => {
  console.log(`${ok ? '✔' : '✖'} ${what}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failures++;
};

/** One Z-Anatomy-style name per structure (grouped structures use one of their members). */
const NAMES: Record<string, string> = {
  mus_sternocleidomastoid: 'Sternocleidomastoid muscle', mus_scalenes: 'Anterior scalene muscle', mus_splenius_capitis: 'Splenius capitis muscle',
  mus_splenius_cervicis: 'Splenius cervicis muscle', mus_semispinalis: 'Semispinalis capitis muscle', mus_suboccipitals: 'Rectus capitis posterior major muscle',
  mus_deep_neck_flexors: 'Longus colli muscle', mus_levator_scapulae: 'Levator scapulae muscle', mus_masseter: 'Masseter muscle',
  mus_temporalis: 'Temporalis muscle', mus_pterygoids: 'Lateral pterygoid muscle', mus_occipitofrontalis: 'Frontal belly of occipitofrontalis muscle',
  mus_rhomboids: 'Rhomboid major muscle', mus_latissimus_dorsi: 'Latissimus dorsi muscle',
  mus_serratus_anterior: 'Serratus anterior muscle', mus_serratus_posterior_superior: 'Serratus posterior superior muscle',
  mus_serratus_posterior_inferior: 'Serratus posterior inferior muscle', mus_pectoralis_major: 'Pectoralis major muscle',
  mus_pectoralis_minor: 'Pectoralis minor muscle', mus_subclavius: 'Subclavius muscle', mus_deltoid: 'Deltoid muscle',
  mus_supraspinatus: 'Supraspinatus muscle', mus_infraspinatus: 'Infraspinatus muscle', mus_teres_minor: 'Teres minor muscle',
  mus_teres_major: 'Teres major muscle', mus_subscapularis: 'Subscapularis muscle', mus_biceps_brachii: 'Biceps brachii muscle',
  mus_brachialis: 'Brachialis muscle', mus_coracobrachialis: 'Coracobrachialis muscle', mus_triceps_brachii: 'Triceps brachii muscle',
  mus_anconeus: 'Anconeus muscle', mus_brachioradialis: 'Brachioradialis muscle', mus_supinator: 'Supinator muscle',
  mus_pronator_teres: 'Pronator teres muscle', mus_wrist_extensors: 'Extensor carpi radialis brevis muscle',
  mus_apl_epb: 'Abductor pollicis longus muscle', mus_wrist_flexors: 'Flexor digitorum superficialis muscle',
  mus_palmaris_longus: 'Palmaris longus muscle', mus_thenar: 'Abductor pollicis brevis muscle', mus_hypothenar: 'Abductor digiti minimi muscle of hand',
  mus_hand_interossei: 'Dorsal interosseous muscles of hand', mus_rectus_abdominis: 'Rectus abdominis muscle',
  mus_external_oblique: 'External oblique muscle', mus_internal_oblique: 'Internal oblique muscle',
  mus_transversus_abdominis: 'Transversus abdominis muscle', mus_diaphragm: 'Diaphragm', mus_intercostals: 'External intercostal muscles',
  mus_quadratus_lumborum: 'Quadratus lumborum muscle', mus_erector_spinae: 'Longissimus thoracis muscle', mus_multifidus: 'Multifidus muscle',
  mus_pelvic_floor: 'Levator ani muscle', mus_iliopsoas: 'Psoas major muscle', mus_gluteus_maximus: 'Gluteus maximus muscle',
  mus_gluteus_medius: 'Gluteus medius muscle', mus_gluteus_minimus: 'Gluteus minimus muscle', mus_tfl: 'Tensor fasciae latae muscle',
  mus_piriformis: 'Piriformis muscle', mus_deep_hip_rotators: 'Obturator internus muscle', mus_pectineus: 'Pectineus muscle',
  mus_adductor_longus: 'Adductor longus muscle', mus_adductor_magnus: 'Adductor magnus muscle', mus_gracilis: 'Gracilis muscle',
  mus_sartorius: 'Sartorius muscle', mus_rectus_femoris: 'Rectus femoris muscle', mus_vastus_lateralis: 'Vastus lateralis muscle',
  mus_vastus_medialis: 'Vastus medialis muscle', mus_vastus_intermedius: 'Vastus intermedius muscle', mus_biceps_femoris: 'Biceps femoris muscle',
  mus_medial_hamstrings: 'Semitendinosus muscle', mus_popliteus: 'Popliteus muscle', mus_gastrocnemius: 'Gastrocnemius muscle',
  mus_soleus: 'Soleus muscle', mus_plantaris: 'Plantaris muscle', mus_tibialis_anterior: 'Tibialis anterior muscle',
  mus_tibialis_posterior: 'Tibialis posterior muscle', mus_fibularis: 'Fibularis longus muscle', mus_long_toe_extensors: 'Extensor digitorum longus muscle',
  mus_long_toe_flexors: 'Flexor hallucis longus muscle', mus_short_toe_extensors: 'Extensor digitorum brevis muscle',
  mus_abductor_hallucis: 'Abductor hallucis muscle', mus_plantar_intrinsics: 'Quadratus plantae muscle',
  jnt_thoracic_spine: 'Thoracic vertebrae', jnt_lumbar_spine: 'Lumbar vertebrae', jnt_hip: 'Articular capsule of hip joint',
  jnt_ankle: 'Talus', jnt_wrist: 'Scaphoid',
};
const TRAPEZIUS = new Set(['mus_upper_trapezius', 'mus_middle_trapezius', 'mus_lower_trapezius']);

/** A long-bone stand-in: an ellipsoid along a segment axis (from → to). */
function boneAlong(from: Vec3, to: Vec3, r: number): MeshData {
  const mid: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
  const d = normalize(sub(to, from));
  const len = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const a = normalize(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const b = normalize(cross(d, a));
  return ellipsoidMesh(mid, [a, b, d], [r, r, len / 2], 8, 12);
}
const blob = (c: Vec3, r: [number, number, number]) => ellipsoidMesh(c, [[1, 0, 0], [0, 0, 1], [0, 1, 0]], r, 8, 12);
const mirror = (m: MeshData): MeshData => {
  const p = m.positions.slice();
  for (let i = 0; i < p.length; i += 3) p[i] = -(p[i] as number);
  const idx = m.indices.slice();
  for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2] as number, idx[i + 1] as number];
  return { ...m, positions: p, indices: idx };
};

// ── 1. A synthetic atlas from the parametric body ─────────────────────────────────────────────
const proc = buildAnatomy(dataset, { occlusion: false });
const objects: AtlasObject[] = [];
const push = (name: string, collections: string[], m: MeshData) => objects.push({ name, collections, positions: m.positions.slice(), indices: m.indices.slice() });
const trap: Record<'right' | 'left', MeshData[]> = { right: [], left: [] };
for (const p of proc.scene.parts) {
  const suffix = p.side === 'right' ? '.r' : p.side === 'left' ? '.l' : '';
  if (TRAPEZIUS.has(p.structureId)) {
    if (p.side !== 'mid') trap[p.side].push(p.mesh);
    continue;
  }
  const name = NAMES[p.structureId];
  if (!name) throw new Error(`no synthetic name for ${p.structureId}`);
  push(`${name}${suffix}`, [p.kind === 'joint' ? 'Joints' : 'Muscular system', 'Muscles'], p.mesh);
}
push('Trapezius muscle.r', ['Muscular system'], mergeMeshes(trap.right));
push('Trapezius muscle.l', ['Muscular system'], mergeMeshes(trap.left));
// Bones: long bones on the segment axes, landmarks as blobs (right side; mirrored for the left).
const S = (seg: SegmentId) => SEGMENTS[seg];
const rightBones: [string, MeshData][] = [
  ['Humerus', boneAlong(S('upper_arm').from, S('upper_arm').to, 1.4)],
  ['Radius', boneAlong(S('forearm').from, S('forearm').to, 0.9)],
  ['Ulna', boneAlong(S('forearm').from, S('forearm').to, 0.8)],
  ['Third metacarpal bone', boneAlong(S('hand').from, S('hand').to, 0.6)],
  ['Femur', boneAlong(S('thigh').from, S('thigh').to, 1.8)],
  ['Tibia', boneAlong(S('shank').from, S('shank').to, 1.5)],
  ['Fibula', boneAlong(S('shank').from, S('shank').to, 0.7)],
  ['Calcaneus', blob([S('foot').from[0], 3, S('foot').from[2] + 1.5], [1.6, 1.8, 1.6])],
  ['First metatarsal bone', boneAlong([S('foot').from[0], 2, 4], S('foot').to, 0.8)],
  ['Hip bone', blob([-8, 95, 0], [5, 9, 11])],
];
for (const [name, mesh] of rightBones) {
  push(`${name}.r`, ['Skeletal system'], mesh);
  push(`${name}.l`, ['Skeletal system'], mirror(mesh));
}
push('Seventh cervical vertebra', ['Skeletal system', 'Vertebral column'], blob([0, 149, -5], [2, 1.5, 2]));
push('Skull', ['Skeletal system'], blob([0, 170, 2], [7.5, 9.5, 11.5]));
push('Mandible', ['Skeletal system'], blob([0, 158, 6], [5, 2, 3]));
// Things the importer must skip or keep as context.
push('Femoral nerve.r', ['Nervous system'], boneAlong([-9, 90, 6], [-9, 60, 6], 0.4));
push('Femoral artery.r', ['Cardiovascular system'], boneAlong([-8, 90, 7], [-8, 60, 7], 0.5));
push('Procerus muscle', ['Muscular system'], blob([0, 168, 9], [1, 1.5, 0.6]));
push('Iliotibial tract.r', ['Muscular system', 'Fasciae'], boneAlong([-15, 85, 0], [-13, 52, 0], 0.5));

// Blender space: metres, Z up, facing −Y (what an exporter that skipped the axis conversion writes).
for (const o of objects) {
  const p = o.positions;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i] as number, y = p[i + 1] as number, z = p[i + 2] as number;
    p[i] = x / 100;
    p[i + 1] = -z / 100;
    p[i + 2] = y / 100;
  }
}

// ── 2. Through the export file format ────────────────────────────────────────────────────────
// `--write-export <dir>` keeps the synthetic export (to try `npm run import:atlas -- <dir>`).
const keepAt = process.argv.indexOf('--write-export');
const dir = keepAt > 0 ? (process.argv[keepAt + 1] as string) : mkdtempSync(join(tmpdir(), 'atlas-export-'));
mkdirSync(dir, { recursive: true });
{
  let bytes = 0;
  const entries = objects.map((o) => {
    const e = { name: o.name, collections: o.collections, vertexCount: o.positions.length / 3, triangleCount: o.indices.length / 3, positionOffset: bytes, indexOffset: 0 };
    bytes += o.positions.byteLength;
    return e;
  });
  for (const [i, o] of objects.entries()) {
    (entries[i] as (typeof entries)[number]).indexOffset = bytes;
    bytes += o.indices.byteLength;
  }
  const bin = new Uint8Array(bytes);
  for (const [i, o] of objects.entries()) {
    const e = entries[i] as (typeof entries)[number];
    bin.set(new Uint8Array(o.positions.buffer, o.positions.byteOffset, o.positions.byteLength), e.positionOffset);
    bin.set(new Uint8Array(o.indices.buffer, o.indices.byteOffset, o.indices.byteLength), e.indexOffset);
  }
  writeFileSync(join(dir, 'geometry.bin'), bin);
  writeFileSync(join(dir, 'objects.json'), JSON.stringify({ format: 1, source: 'synthetic', objects: entries }));
}
const read = readExport(dir);
if (keepAt < 0) rmSync(dir, { recursive: true, force: true });
check(read.length === objects.length, 'export files round-trip', `${read.length} objects`);

// ── 3. Import ────────────────────────────────────────────────────────────────────────────────
const t0 = Date.now();
const { bundle, report } = importAtlas(read, dataset, { aoRays: 4 });
console.log(`  import ${Date.now() - t0} ms · ${(report.triangles / 1000).toFixed(0)}k triangles · height ${report.height.toFixed(1)} cm · ${report.orientation.join('; ')}`);
check(Math.abs(report.height - 181.5) < 3, 'units and up axis normalised', `${report.height.toFixed(1)} cm`);
check(report.missing.length === 0, 'every structure matched a mesh', report.missing.join(', '));
check(report.splitTrapezius && ['mus_upper_trapezius', 'mus_middle_trapezius', 'mus_lower_trapezius'].every((id) => (bundle.scene.byStructure.get(id as StructureId)?.length ?? 0) === 2), 'a whole trapezius splits into upper / middle / lower, both sides');
check(report.objects.skipped >= 2, 'nerves and vessels are skipped', `${report.objects.skipped} skipped`);
check(bundle.scene.skin.some((s) => s.key.startsWith('bone:')) && bundle.scene.skin.some((s) => s.key.startsWith('ctx:muscle')) && bundle.scene.skin.some((s) => s.key.startsWith('ctx:tendon')), 'bones, unmatched muscles and tendons stay as context');
const fromBones = Object.entries(report.frames).filter(([, v]) => v === 'bones').map(([k]) => k);
check(fromBones.length === Object.keys(SEGMENTS).length, 'every segment placed from the skeleton', `scaled: ${Object.entries(report.frames).filter(([, v]) => v === 'scaled').map(([k]) => k).join(', ') || 'none'}`);

// Trigger points land on their muscle, close to where the parametric body has them.
let worst = { id: '', d: 0 };
let off = 0;
for (const [id, m] of Object.entries(bundle.markers)) {
  const ref = proc.markers[id];
  if (!ref) continue;
  const d = Math.hypot(m.p[0] - ref.p[0], m.p[1] - ref.p[1], m.p[2] - ref.p[2]);
  if (d > worst.d) worst = { id, d };
  if (d > 4) off++;
}
check(Object.values(bundle.markers).every((m) => m.onMuscle), 'every trigger point lands on its muscle');
check(off <= Math.ceil(dataset.triggerPoints.length * 0.03), 'trigger points sit where the parametric body has them', `${off} over 4 cm · worst ${worst.id} ${worst.d.toFixed(1)} cm · ${report.markersByNearest.length} by nearest point`);
let zoneWorst = 0;
for (const [id, z] of Object.entries(bundle.zones)) {
  const ref = proc.zones[id];
  if (!ref) continue;
  zoneWorst = Math.max(zoneWorst, Math.hypot(z.center[0] - ref.center[0], z.center[1] - ref.center[1], z.center[2] - ref.center[2]));
}
check(zoneWorst < 6, 'pain zones sit where the parametric body has them', `worst centre offset ${zoneWorst.toFixed(1)} cm`);

// ── 4. Binary round-trip and use ───────────────────────────────────────────────────────────
const bytes = encodeAtlas(bundle, { sourceHash: atlasSourceHash(dataset), credit: 'synthetic test — Z-Anatomy credit goes here' });
const decoded = decodeAtlas(bytes);
let maxErr = 0;
let same = decoded.scene.parts.length === bundle.scene.parts.length && decoded.scene.skin.length === bundle.scene.skin.length;
for (const [i, p] of bundle.scene.parts.entries()) {
  const q = decoded.scene.parts[i];
  if (!q || q.key !== p.key || q.mesh.indices.length !== p.mesh.indices.length) same = false;
  else for (let k = 0; k < p.mesh.positions.length; k++) maxErr = Math.max(maxErr, Math.abs((p.mesh.positions[k] as number) - (q.mesh.positions[k] as number)));
}
check(same && maxErr <= 0.006, 'atlas file round-trips', `${(bytes.length / 1048576).toFixed(2)} MB · max error ${maxErr.toFixed(4)} cm`);
check(decoded.credit.startsWith('synthetic') && decoded.sourceHash === atlasSourceHash(dataset), 'credit and content hash travel with the file');

const draw = buildDrawState(decoded, { xray: 'surface', side: 'right', highlights: [], heat: [], markers: [] });
const navel = pickNearest(
  { origin: [-4, 112, 60], dir: [0, 0, -1] },
  decoded.scene.parts.filter((p) => draw.parts.get(p.key)?.pickable !== false).map((p) => ({ item: p.structureId, mesh: p.mesh, bounds: p.bounds })),
);
check(navel?.item === 'mus_rectus_abdominis', 'tap on the abdomen picks the rectus abdominis', `got ${navel?.item ?? 'nothing'}`);
const dark = dataset.painZones.filter((z) => {
  const s = buildDrawState(decoded, { xray: 'surface', side: 'right', highlights: [], heat: [{ zoneId: z.id, intensity: 'essential' }], markers: [] });
  return ![...s.parts.values()].some((p) => p.heat?.some((v) => v > 0.5));
});
check(dark.length === 0, 'every pain zone heats the atlas body', dark.map((z) => z.id).join(', '));
const ctxLooks = [...draw.parts.entries()].filter(([k]) => k.startsWith('bone:') || k.startsWith('ctx:')).map(([, s]) => s.look);
check(ctxLooks.includes('bone') && ctxLooks.includes('muscle'), 'context draws as bone and muscle');

// ── 5. Robustness: another body size, words instead of suffixes, and no skeleton at all ─────
{
  const k = 0.94;
  const resized = read.map((o) => ({
    ...o,
    // "Supraspinatus muscle.r" → "Right supraspinatus muscle" (side written as a word).
    name: o.name.endsWith('.r') ? `Right ${o.name.slice(0, -2).toLowerCase()}` : o.name.endsWith('.l') ? `Left ${o.name.slice(0, -2).toLowerCase()}` : o.name,
    positions: o.positions.map((v) => v * k),
  }));
  const small = importAtlas(resized, dataset, { aoRays: 0 });
  let far = 0;
  for (const [id, m] of Object.entries(small.bundle.markers)) {
    const ref = proc.markers[id];
    if (ref && Math.hypot(m.p[0] - ref.p[0] * k, m.p[1] - ref.p[1] * k, m.p[2] - ref.p[2] * k) > 4) far++;
  }
  check(small.report.missing.length === 0 && far <= Math.ceil(dataset.triggerPoints.length * 0.03), 'a smaller body with "Right …" names imports the same way', `${small.report.height.toFixed(0)} cm · ${far} trigger points over 4 cm`);

  const noBones = importAtlas(read.filter((o) => !o.collections.includes('Skeletal system')), dataset, { aoRays: 0 });
  check(
    Object.values(noBones.report.frames).every((v) => v === 'scaled') && Object.values(noBones.bundle.markers).every((m) => m.onMuscle),
    'without a skeleton the scaled body still puts every trigger point on its muscle',
    `${noBones.report.markersByNearest.length} by nearest point${noBones.report.missing.length ? ` · missing ${noBones.report.missing.join(', ')}` : ''}${Object.entries(noBones.bundle.markers).filter(([, m]) => !m.onMuscle).map(([id]) => ` · off: ${id}`).join('')}`,
  );
}

process.exit(failures ? 1 : 0);
