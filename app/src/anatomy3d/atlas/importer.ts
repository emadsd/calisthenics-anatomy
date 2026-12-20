/**
 * Turns the objects exported from a 3D anatomy atlas (Z-Anatomy / BodyParts3D, via
 * tools/atlas/export_blend.py) into the app's AnatomyBundle: one mesh per structure and side,
 * bones and unmatched muscles as non-interactive context, trigger-point X's cast onto the right
 * muscle, pain-zone volumes placed on the new body, fibre direction and baked shading.
 * Pure TypeScript — runs in Node (scripts/import-atlas.ts) and is tested with a synthetic atlas
 * (scripts/check-atlas.ts).
 */
import type { Dataset, Layer, SegmentId, StructureId, SurfaceAnchor } from '../../domain/schema';
import type { AnatomyBundle, MarkerPose, ZoneShape } from '../bundle';
import type { LookKey } from '../drawState';
import { boundsOf, unionBounds, type MeshData } from '../mesh';
import { layerOf, type AnatomyScene, type ScenePart, type Side, type SkinPart } from '../model';
import { buildBVH } from '../bvh';
import { bakeSurfaceShading } from '../shading';
import { add, cross, dot, madd, normalize, scale, sub, type Vec3 } from '../vec';
import { addressRay, addressSample, framesFromBones, PARAMETRIC_HEIGHT, principalAxis, type BoneClouds } from './frames';
import {
  boneRolesOf,
  jointFor,
  nameSide,
  nameWords,
  ruleMatches,
  structureFor,
  tissueOf,
  TRAPEZIUS_WHOLE,
  type RuleRegion,
  type Tissue,
} from './names';

export interface AtlasObject {
  name: string;
  /** Collection path in the source file, outermost first (used to tell muscles from bones …). */
  collections: string[];
  /** cm, any orientation the exporter wrote (normalised here). */
  positions: Float32Array;
  indices: Uint32Array;
}

export interface ImportOptions {
  /** Ambient-occlusion rays per vertex (0 = skip the bake, much faster). */
  aoRays?: number;
  /** Keep unmatched muscles, tendons and ligaments as context (default true). */
  context?: boolean;
}

export interface ImportReport {
  height: number;
  orientation: string[];
  objects: { total: number; used: number; skipped: number };
  matched: Partial<Record<StructureId, string[]>>;
  missing: StructureId[];
  splitTrapezius: boolean;
  contextObjects: number;
  frames: Partial<Record<SegmentId, 'bones' | 'scaled'>>;
  markersByNearest: string[];
  triangles: number;
  vertices: number;
}

interface Prepared {
  name: string;
  /** A paired structure modelled as one object across the midline: keep only this side's half. */
  spans?: boolean;
  words: string[];
  tissue: Tissue;
  side: Side;
  region: RuleRegion | null;
  positions: Float32Array;
  indices: Uint32Array;
  centroid: Vec3;
}

const IMPORTER_VERSION = 1;

// ─── Geometry helpers ──────────────────────────────────────────────────────────────────────

type Mut3 = [number, number, number];

function centroidOf(p: Float32Array): Vec3 {
  const c: Mut3 = [0, 0, 0];
  const n = p.length / 3;
  for (let i = 0; i < p.length; i += 3) {
    c[0] += (p[i] as number) / n;
    c[1] += (p[i + 1] as number) / n;
    c[2] += (p[i + 2] as number) / n;
  }
  return c;
}

function transform(objs: Prepared[], fn: (x: number, y: number, z: number) => Vec3, flipWinding = false): void {
  for (const o of objs) {
    const p = o.positions;
    for (let i = 0; i < p.length; i += 3) {
      const q = fn(p[i] as number, p[i + 1] as number, p[i + 2] as number);
      p[i] = q[0];
      p[i + 1] = q[1];
      p[i + 2] = q[2];
    }
    if (flipWinding) {
      const idx = o.indices;
      for (let i = 0; i < idx.length; i += 3) {
        const t = idx[i + 1] as number;
        idx[i + 1] = idx[i + 2] as number;
        idx[i + 2] = t;
      }
    }
    o.centroid = centroidOf(p);
  }
}

/** Merge triangle soups; optionally keep only triangles whose centroid passes `keep`. */
function merge(list: { positions: Float32Array; indices: Uint32Array }[], keep?: (c: Vec3) => boolean): { positions: Float32Array; indices: Uint32Array } {
  const pos: number[] = [];
  const idx: number[] = [];
  for (const m of list) {
    const remap = new Int32Array(m.positions.length / 3).fill(-1);
    for (let i = 0; i < m.indices.length; i += 3) {
      const a = m.indices[i] as number, b = m.indices[i + 1] as number, c = m.indices[i + 2] as number;
      if (keep) {
        const cx = ((m.positions[a * 3] as number) + (m.positions[b * 3] as number) + (m.positions[c * 3] as number)) / 3;
        const cy = ((m.positions[a * 3 + 1] as number) + (m.positions[b * 3 + 1] as number) + (m.positions[c * 3 + 1] as number)) / 3;
        const cz = ((m.positions[a * 3 + 2] as number) + (m.positions[b * 3 + 2] as number) + (m.positions[c * 3 + 2] as number)) / 3;
        if (!keep([cx, cy, cz])) continue;
      }
      for (const v of [a, b, c]) {
        if ((remap[v] as number) < 0) {
          remap[v] = pos.length / 3;
          pos.push(m.positions[v * 3] as number, m.positions[v * 3 + 1] as number, m.positions[v * 3 + 2] as number);
        }
        idx.push(remap[v] as number);
      }
    }
  }
  return { positions: Float32Array.from(pos), indices: Uint32Array.from(idx) };
}

/** Area-weighted smooth normals. */
function normalsOf(positions: Float32Array, indices: Uint32Array): Float32Array {
  const n = new Float32Array(positions.length);
  for (let i = 0; i < indices.length; i += 3) {
    const a = (indices[i] as number) * 3, b = (indices[i + 1] as number) * 3, c = (indices[i + 2] as number) * 3;
    const e1: Vec3 = [(positions[b] as number) - (positions[a] as number), (positions[b + 1] as number) - (positions[a + 1] as number), (positions[b + 2] as number) - (positions[a + 2] as number)];
    const e2: Vec3 = [(positions[c] as number) - (positions[a] as number), (positions[c + 1] as number) - (positions[a + 1] as number), (positions[c + 2] as number) - (positions[a + 2] as number)];
    const f = cross(e1, e2);
    for (const v of [a, b, c]) {
      n[v] = (n[v] as number) + f[0];
      n[v + 1] = (n[v + 1] as number) + f[1];
      n[v + 2] = (n[v + 2] as number) + f[2];
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i] as number, n[i + 1] as number, n[i + 2] as number) || 1;
    n[i] = (n[i] as number) / l;
    n[i + 1] = (n[i + 1] as number) / l;
    n[i + 2] = (n[i + 2] as number) / l;
  }
  return n;
}

/**
 * Mesh with fibre coordinates: striations run along the part's longest axis, so uv.x is the
 * position across it (cm). uv.y starts as the tendon value (baked later with occlusion).
 */
function toMesh(soup: { positions: Float32Array; indices: Uint32Array }, tendon: Float32Array | number, fibres: boolean): MeshData {
  const { positions, indices } = soup;
  const count = positions.length / 3;
  const uvs = new Float32Array(count * 2);
  if (fibres && count >= 3) {
    const pts: Vec3[] = [];
    for (let i = 0; i < positions.length; i += 3) pts.push([positions[i] as number, positions[i + 1] as number, positions[i + 2] as number]);
    const { mean, axis } = principalAxis(pts);
    const ref: Vec3 = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const across = normalize(cross(axis, ref));
    for (let i = 0; i < count; i++) uvs[i * 2] = dot(sub(pts[i] as Vec3, mean), across);
  }
  for (let i = 0; i < count; i++) uvs[i * 2 + 1] = typeof tendon === 'number' ? tendon : (tendon[i] ?? 0);
  return { positions, normals: normalsOf(positions, indices), uvs, indices, lofts: [] };
}

// ─── Import ────────────────────────────────────────────────────────────────────────────────

export function importAtlas(objects: readonly AtlasObject[], ds: Dataset, opts: ImportOptions = {}): { bundle: AnatomyBundle; report: ImportReport } {
  const orientation: string[] = [];
  let skipped = 0;
  const prepared: Prepared[] = [];
  for (const o of objects) {
    const tissue = tissueOf(o.name, o.collections);
    if (tissue === 'skip' || tissue === 'skin' || o.indices.length < 3) {
      skipped++;
      continue;
    }
    prepared.push({
      name: o.name,
      words: nameWords(o.name),
      tissue,
      side: 'mid',
      region: null,
      positions: Float32Array.from(o.positions),
      indices: Uint32Array.from(o.indices),
      centroid: centroidOf(o.positions),
    });
  }
  if (!prepared.length) throw new Error('No usable meshes in the atlas export.');

  // ── Orientation & units: y up, feet at 0, cm, facing +z, the body's right on −x ─────────────
  const ext = () => {
    const lo: Mut3 = [Infinity, Infinity, Infinity];
    const hi: Mut3 = [-Infinity, -Infinity, -Infinity];
    for (const o of prepared) {
      const p = o.positions;
      for (let i = 0; i < p.length; i += 3) {
        for (let a = 0; a < 3; a++) {
          const v = p[i + a] as number;
          if (v < (lo[a] as number)) lo[a] = v;
          if (v > (hi[a] as number)) hi[a] = v;
        }
      }
    }
    return { lo, hi };
  };
  let { lo, hi } = ext();
  if (hi[2] - lo[2] > 1.5 * (hi[1] - lo[1])) {
    transform(prepared, (x, y, z) => [x, z, -y]);
    orientation.push('converted Z-up to Y-up');
    ({ lo, hi } = ext());
  }
  const rawHeight = hi[1] - lo[1];
  const unit = rawHeight < 4 ? 100 : rawHeight < 30 ? 10 : rawHeight > 1000 ? 0.1 : 1;
  if (unit !== 1) orientation.push(`scaled ×${unit} to centimetres`);
  const cx = (lo[0] + hi[0]) / 2;
  transform(prepared, (x, y, z) => [(x - cx) * unit, (y - lo[1]) * unit, z * unit]);
  ({ lo, hi } = ext());
  const height = hi[1] - lo[1];
  // Centre the trunk front-to-back.
  {
    let zmin = Infinity, zmax = -Infinity;
    for (const o of prepared) {
      const p = o.positions;
      for (let i = 0; i < p.length; i += 3) {
        const y = p[i + 1] as number;
        if (y < height * 0.55 || y > height * 0.72 || Math.abs(p[i] as number) > height * 0.06) continue;
        zmin = Math.min(zmin, p[i + 2] as number);
        zmax = Math.max(zmax, p[i + 2] as number);
      }
    }
    if (Number.isFinite(zmin)) {
      const cz = (zmin + zmax) / 2;
      transform(prepared, (x, y, z) => [x, y, z - cz]);
    }
  }
  // Facing: the front muscles must sit at +z.
  const frontWords = (o: Prepared) => ruleMatches({ all: ['rectus', 'abdominis'] }, o.words) || ruleMatches({ all: ['pectoralis', 'major'] }, o.words);
  const fronts = prepared.filter(frontWords);
  if (fronts.length && fronts.reduce((a, o) => a + o.centroid[2], 0) / fronts.length < 0) {
    transform(prepared, (x, y, z) => [-x, y, -z]);
    orientation.push('turned 180° to face +z');
  }
  // Right side on −x (named sides decide; a mirror flips the winding too).
  let votes = 0;
  for (const o of prepared) {
    const s = nameSide(o.name);
    if (!s || Math.abs(o.centroid[0]) < 2) continue;
    votes += (s === 'right') === o.centroid[0] < 0 ? 1 : -1;
  }
  if (votes < 0) {
    transform(prepared, (x, y, z) => [-x, y, z], true);
    orientation.push('mirrored so the right side is on −x');
  }

  // ── Classify: side, region ────────────────────────────────────────────────────────────────
  for (const o of prepared) {
    const p = o.positions;
    let minX = Infinity, maxX = -Infinity;
    for (let i = 0; i < p.length; i += 3) {
      minX = Math.min(minX, p[i] as number);
      maxX = Math.max(maxX, p[i] as number);
    }
    const named = nameSide(o.name);
    const spans = minX < -1.5 && maxX > 1.5 && Math.abs(o.centroid[0]) < 3;
    o.side = spans ? 'mid' : named ?? (o.centroid[0] < 0 ? 'right' : 'left');
    const y = o.centroid[1] / height;
    const ax = Math.abs(o.centroid[0]) / height;
    o.region = y < 0.1 ? 'foot' : y > 0.3 && y < 0.6 && ax > 0.1 ? 'hand' : null;
  }

  // ── Bones → segment frames ────────────────────────────────────────────────────────────────
  const bones: BoneClouds = {};
  const allPoints: Vec3[] = [];
  for (const o of prepared) {
    const p = o.positions;
    for (let i = 0; i < p.length; i += 9) allPoints.push([p[i] as number, p[i + 1] as number, p[i + 2] as number]);
    if (o.tissue !== 'bone' && o.tissue !== 'joint') continue;
    if (o.side === 'left') continue;
    for (const role of boneRolesOf(o.words, o.region)) (bones[role] ??= []).push({ positions: o.positions });
  }
  const { frames, missing: frameMissing } = framesFromBones(bones, allPoints, height);
  const frameReport: ImportReport['frames'] = {};
  for (const seg of Object.keys(frames) as SegmentId[]) frameReport[seg] = frameMissing.includes(seg) ? 'scaled' : frames[seg].source;

  // ── Assign objects to structures / context ────────────────────────────────────────────────
  const structures = new Map(ds.structures.map((s) => [s.id, s]));
  const groups = new Map<string, { list: Prepared[]; structureId?: StructureId; tendon: boolean[] }>();
  const matched: ImportReport['matched'] = {};
  const trapeziusWhole: Prepared[] = [];
  let contextObjects = 0;
  const add2 = (key: string, o: Prepared, structureId?: StructureId) => {
    const g = groups.get(key) ?? { list: [], structureId, tendon: [] };
    g.list.push(o);
    g.tendon.push(o.tissue === 'tendon');
    groups.set(key, g);
  };
  const keyFor = (id: StructureId, side: Side) => {
    const st = structures.get(id);
    const midline = st?.model.midline ?? false;
    return midline ? `${id}:mid` : side === 'mid' ? null : `${id}:${side}`;
  };
  for (const o of prepared) {
    let id: StructureId | null = null;
    if (o.tissue === 'muscle' || o.tissue === 'tendon') id = structureFor(o.words, o.region);
    else id = jointFor(o.words);
    if (id && structures.has(id)) {
      (matched[id] ??= []).push(o.name);
      const key = keyFor(id, o.side);
      if (key) add2(key, o, id);
      else {
        // A paired structure in one object that spans the midline: split it at x = 0.
        add2(`${id}:right`, { ...o, side: 'right', spans: true }, id);
        add2(`${id}:left`, { ...o, side: 'left', spans: true }, id);
      }
      continue;
    }
    if ((o.tissue === 'muscle' || o.tissue === 'tendon') && ruleMatches(TRAPEZIUS_WHOLE, o.words)) {
      trapeziusWhole.push(o);
      continue;
    }
    if (opts.context === false && o.tissue !== 'bone') continue;
    const ctx = o.tissue === 'bone' ? 'bone' : o.tissue === 'joint' ? 'ctx:joint' : o.tissue === 'tendon' ? 'ctx:tendon' : 'ctx:muscle';
    add2(`${ctx}:${o.side}`, o);
    contextObjects++;
  }

  // A whole trapezius splits into upper / middle / lower by height along the torso (C7 → crest).
  const splitTrapezius = trapeziusWhole.length > 0 && !['mus_upper_trapezius', 'mus_middle_trapezius', 'mus_lower_trapezius'].some((id) => matched[id as StructureId]);
  if (splitTrapezius) {
    const torso = frames.torso;
    const sOf = (c: Vec3) => dot(sub(c, torso.o), torso.d) / torso.len;
    for (const o of trapeziusWhole) {
      const sides: Side[] = o.side === 'mid' ? ['right', 'left'] : [o.side];
      for (const side of sides) {
        const onSide = (c: Vec3) => (side === 'right' ? c[0] <= 0 : c[0] >= 0);
        const parts: [StructureId, (s: number) => boolean][] = [
          ['mus_upper_trapezius', (s) => s < 0.06],
          ['mus_middle_trapezius', (s) => s >= 0.06 && s < 0.24],
          ['mus_lower_trapezius', (s) => s >= 0.24],
        ];
        for (const [id, inRange] of parts) {
          const piece = merge([o], (c) => onSide(c) && inRange(sOf(c)));
          if (!piece.indices.length) continue;
          (matched[id] ??= []).push(`${o.name} (${id.replace('mus_', '').replace('_trapezius', '')} part)`);
          add2(`${id}:${side}`, { ...o, side, spans: false, positions: piece.positions, indices: piece.indices }, id);
        }
      }
    }
  } else {
    for (const o of trapeziusWhole) {
      add2(`ctx:muscle:${o.side}`, o);
      contextObjects++;
    }
  }

  // ── Meshes ────────────────────────────────────────────────────────────────────────────────
  const parts: ScenePart[] = [];
  const skin: SkinPart[] = [];
  const byStructure = new Map<StructureId, ScenePart[]>();
  const keepSide = (key: string) => (c: Vec3) => (key.endsWith(':right') ? c[0] <= 0.5 : key.endsWith(':left') ? c[0] >= -0.5 : true);
  for (const [key, g] of groups) {
    // Compact each object (spanning ones cut to this side), then concatenate; tendon objects are
    // white over their whole surface (tendon = 1), muscle bellies start at 0.
    const soups = g.list.map((o, i) => ({ soup: merge([o], o.spans ? keepSide(key) : undefined), tendon: g.tendon[i] ?? false }));
    const merged = merge(soups.map((x) => x.soup));
    const tendon = new Float32Array(merged.positions.length / 3);
    {
      let v = 0;
      for (const x of soups) {
        const n = x.soup.positions.length / 3;
        if (x.tendon) tendon.fill(1, v, v + n);
        v += n;
      }
    }
    if (!merged.indices.length) continue;
    const side = (key.split(':').pop() ?? 'mid') as Side;
    if (g.structureId) {
      const st = structures.get(g.structureId);
      if (!st) continue;
      const mesh = toMesh(merged, tendon, st.kind === 'muscle');
      const part: ScenePart = { key, structureId: g.structureId, side, layer: layerOf(st), kind: st.kind, mesh, bounds: boundsOf(mesh) };
      parts.push(part);
      const list = byStructure.get(g.structureId) ?? [];
      list.push(part);
      list.sort((a, b) => (a.side === 'right' ? -1 : b.side === 'right' ? 1 : 0));
      byStructure.set(g.structureId, list);
    } else {
      const kind = key.split(':')[0] === 'bone' ? 'bone' : key.split(':')[1] ?? 'muscle';
      const look: LookKey = kind === 'bone' ? 'bone' : kind === 'joint' ? 'joint' : 'muscle';
      const layer: Layer = kind === 'bone' ? 'deep' : 'superficial';
      const mesh = toMesh(merged, kind === 'tendon' ? 1 : tendon, look === 'muscle');
      skin.push({ key, segment: 'torso', side, mesh, bounds: boundsOf(mesh), look, layer });
    }
  }

  const missing = ds.structures.map((s) => s.id).filter((id) => !byStructure.has(id));

  // ── Shading: occlusion against the whole atlas, packed with the tendon value ──────────────
  bakeSurfaceShading(
    [...new Set([...skin.map((s) => s.mesh), ...parts.map((p) => p.mesh)])],
    { rays: opts.aoRays ?? 12 },
  );

  // ── Trigger points: the same address, cast onto the muscle in the new body ────────────────
  const k = height / PARAMETRIC_HEIGHT;
  const markers: Record<string, MarkerPose> = {};
  const markersByNearest: string[] = [];
  const rightMesh = (id: StructureId) => byStructure.get(id)?.find((p) => p.side !== 'left')?.mesh ?? null;
  for (const trp of ds.triggerPoints) {
    const a = trp.anchor;
    const seed = addressSample(frames, a.seg, a.s, a.deg, k);
    const { axis, dir } = addressRay(frames, a.seg, a.s, a.deg);
    const mesh = rightMesh(trp.structureId);
    if (!mesh) {
      markers[trp.id] = { structureId: trp.structureId, p: madd(seed.p, seed.n, 0.6), n: seed.n, onMuscle: false };
      continue;
    }
    // Like the parametric body: in along the surface normal from just outside the seed point;
    // then straight in toward the segment axis; then the closest point of the muscle.
    const bvh = buildBVH([mesh]);
    const inward = (from: Vec3, n: Vec3, reach: number) => {
      const t = bvh.nearest(from, scale(n, -1), reach);
      return Number.isFinite(t) ? madd(from, n, -t) : null;
    };
    const hit = inward(madd(seed.p, seed.n, 14 * k), seed.n, 40 * k) ?? inward(madd(axis, dir, 70), dir, 112);
    if (hit) markers[trp.id] = { structureId: trp.structureId, p: hit, n: seed.n, onMuscle: true };
    else {
      const near = nearestToRay(mesh, axis, dir);
      markers[trp.id] = { structureId: trp.structureId, p: madd(near.p, near.n, 0.1), n: near.n, onMuscle: true };
      markersByNearest.push(trp.id);
    }
  }

  // ── Pain zones: the parametric surface point carried over, snapped onto the new body ─────
  const grid = new PointGrid([...parts.map((p) => p.mesh), ...skin.map((s) => s.mesh)], 2);
  const onSurface = (a: SurfaceAnchor): { p: Vec3; n: Vec3 } => {
    const seed = addressSample(frames, a.seg, a.s, a.deg, k);
    const snapped = grid.nearest(seed.p, 6 * k) ?? seed.p;
    return { p: madd(snapped, seed.n, (a.depth ?? 0) * k), n: seed.n };
  };
  const zones: Record<string, ZoneShape> = {};
  for (const z of ds.painZones) {
    let center: Vec3 = [0, 0, 0];
    let normal: Vec3 = [0, 0, 0];
    const capsules = z.volumes.map((v) => {
      const from = onSurface(v.from);
      const to = v.to ? onSurface(v.to) : from;
      center = add(center, scale(add(from.p, to.p), 0.5));
      normal = add(normal, add(from.n, to.n));
      return { a: from.p, b: to.p, r: v.radius * k };
    });
    zones[z.id] = { capsules, center: scale(center, 1 / Math.max(1, capsules.length)), normal: normalize(normal) };
  }

  const scene: AnatomyScene = {
    skin,
    parts,
    byStructure,
    bounds: unionBounds([...skin.map((s) => s.bounds), ...parts.map((p) => p.bounds)]),
  };
  let triangles = 0;
  let vertices = 0;
  for (const m of [...parts.map((p) => p.mesh), ...skin.map((s) => s.mesh)]) {
    triangles += m.indices.length / 3;
    vertices += m.positions.length / 3;
  }
  return {
    bundle: { scene, markers, zones },
    report: {
      height,
      orientation,
      objects: { total: objects.length, used: prepared.length, skipped },
      matched,
      missing,
      splitTrapezius,
      contextObjects,
      frames: frameReport,
      markersByNearest,
      triangles,
      vertices,
    },
  };
}

/** The vertex of `mesh` closest to the outward half-line from the axis (fallback placement). */
function nearestToRay(mesh: MeshData, axis: Vec3, dir: Vec3): { p: Vec3; n: Vec3 } {
  const p = mesh.positions;
  let best = Infinity;
  let bi = 0;
  for (let i = 0; i < p.length; i += 3) {
    const v: Vec3 = [p[i] as number, p[i + 1] as number, p[i + 2] as number];
    const t = Math.max(0, dot(sub(v, axis), dir));
    const off = sub(v, madd(axis, dir, t));
    // Prefer the outer side: distance to the line, minus a little for being further out.
    const score = Math.hypot(off[0], off[1], off[2]) - 0.05 * t;
    if (score < best) {
      best = score;
      bi = i;
    }
  }
  const n = mesh.normals;
  return { p: [p[bi] as number, p[bi + 1] as number, p[bi + 2] as number], n: normalize([n[bi] as number, n[bi + 1] as number, n[bi + 2] as number]) };
}

/** Uniform grid over mesh vertices for nearest-point queries. */
class PointGrid {
  private readonly cells = new Map<string, number[]>();
  private readonly pts: number[] = [];
  constructor(meshes: readonly MeshData[], private readonly size: number) {
    for (const m of meshes) {
      const p = m.positions;
      for (let i = 0; i < p.length; i += 3) {
        const id = this.pts.length / 3;
        this.pts.push(p[i] as number, p[i + 1] as number, p[i + 2] as number);
        const key = this.key(p[i] as number, p[i + 1] as number, p[i + 2] as number);
        const cell = this.cells.get(key);
        if (cell) cell.push(id);
        else this.cells.set(key, [id]);
      }
    }
  }
  private key(x: number, y: number, z: number): string {
    return `${Math.floor(x / this.size)},${Math.floor(y / this.size)},${Math.floor(z / this.size)}`;
  }
  nearest(q: Vec3, maxDist: number): Vec3 | null {
    const r = Math.ceil(maxDist / this.size);
    const [cx, cy, cz] = [Math.floor(q[0] / this.size), Math.floor(q[1] / this.size), Math.floor(q[2] / this.size)];
    let best = maxDist * maxDist;
    let bi = -1;
    for (let x = cx - r; x <= cx + r; x++)
      for (let y = cy - r; y <= cy + r; y++)
        for (let z = cz - r; z <= cz + r; z++) {
          for (const id of this.cells.get(`${x},${y},${z}`) ?? []) {
            const dx = (this.pts[id * 3] as number) - q[0], dy = (this.pts[id * 3 + 1] as number) - q[1], dz = (this.pts[id * 3 + 2] as number) - q[2];
            const d = dx * dx + dy * dy + dz * dz;
            if (d < best) {
              best = d;
              bi = id;
            }
          }
        }
    return bi < 0 ? null : [this.pts[bi * 3] as number, this.pts[bi * 3 + 1] as number, this.pts[bi * 3 + 2] as number];
  }
}

/** Everything the import depends on in the dataset — the runtime warns when it changes. */
export function atlasSourceHash(ds: Dataset): string {
  const text = JSON.stringify({
    v: IMPORTER_VERSION,
    structures: ds.structures.map((s) => [s.id, s.kind, layerOf(s), s.model.midline ?? false]),
    trps: ds.triggerPoints.map((t) => [t.id, t.structureId, t.anchor]),
    zones: ds.painZones.map((z) => [z.id, z.volumes]),
  });
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
