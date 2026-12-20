/**
 * Compact, JSON-safe form of an AnatomyBundle. Only right-side / midline meshes are stored (left
 * sides are mirrored on load) and indices are regenerated from loft topology, so the shipped
 * scene is ~13 bytes per vertex: Int16 positions (0.01 cm) · Int16/Uint16 uv · Int8 normals.
 */
import type { Dataset, Layer, SegmentId } from '../domain/schema';
import { encodeBase64, decodeBase64 } from './base64';
import { SEGMENTS } from './body';
import type { AnatomyBundle, MarkerPose, ZoneShape } from './bundle';
import { LANDMARKS } from './landmarks';
import { boundsOf, loftIndices, mirrorMesh, unionBounds, type LoftInfo, type MeshData } from './mesh';
import { layerOf, type AnatomyScene, type ScenePart, type Side, type SkinPart } from './model';

/** Bump whenever forms.ts / mesh.ts / drape.ts / model.ts change what they generate. */
export const GENERATOR_VERSION = 4;

type PackedLoft = [rows: number, cols: number, caps: 0 | 1, flipped: 0 | 1, vStart: number];

interface PackedMesh {
  vStart: number;
  vCount: number;
  lofts: PackedLoft[];
}

export interface PackedScene {
  format: 1;
  sourceHash: string;
  vertexCount: number;
  skin: { key: string; segment: SegmentId; side: 'right' | 'mid'; mirror: boolean; mesh: PackedMesh }[];
  parts: { structureId: string; layer: Layer; kind: 'muscle' | 'joint'; mirror: boolean; mesh: PackedMesh }[];
  markers: Record<string, MarkerPose>;
  zones: Record<string, ZoneShape>;
  data: string;
}

// ─── Source hash ──────────────────────────────────────────────────────────────────────────

function fnv1a(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/** Hash of everything the generated scene depends on (content + body + generator version). */
export function sceneSourceHash(ds: Dataset): string {
  return fnv1a(
    JSON.stringify({
      g: GENERATOR_VERSION,
      body: SEGMENTS,
      landmarks: LANDMARKS,
      structures: ds.structures.map((s) => [s.id, s.kind, layerOf(s), s.model]),
      trps: ds.triggerPoints.map((t) => [t.id, t.structureId, t.anchor]),
      zones: ds.painZones.map((z) => [z.id, z.volumes]),
    }),
  );
}

// ─── Pack ─────────────────────────────────────────────────────────────────────────────────

const round = (v: number, k = 100) => Math.round(v * k) / k;
const roundVec = (v: readonly number[]) => v.map((x) => round(x)) as unknown as [number, number, number];

export function packBundle(bundle: AnatomyBundle, sourceHash: string): PackedScene {
  const meshes: MeshData[] = [];
  const meta = (mesh: MeshData): PackedMesh => {
    const vStart = meshes.reduce((n, m) => n + m.positions.length / 3, 0);
    meshes.push(mesh);
    return {
      vStart,
      vCount: mesh.positions.length / 3,
      lofts: mesh.lofts.map((l) => [l.rows, l.cols, l.caps ? 1 : 0, l.flipped ? 1 : 0, l.vStart]),
    };
  };
  const skinKeys = new Set(bundle.scene.skin.map((s) => s.key));
  const skin = bundle.scene.skin
    .filter((s) => s.side !== 'left')
    .map((s) => ({
      key: s.key,
      segment: s.segment,
      side: s.side as 'right' | 'mid',
      mirror: s.side === 'right' && skinKeys.has(s.key.replace(/:right$/, ':left')),
      mesh: meta(s.mesh),
    }));
  const parts = bundle.scene.parts
    .filter((p) => p.side !== 'left')
    .map((p) => ({
      structureId: p.structureId,
      layer: p.layer,
      kind: p.kind,
      mirror: p.side === 'right',
      mesh: meta(p.mesh),
    }));

  const N = meshes.reduce((n, m) => n + m.positions.length / 3, 0);
  const buf = new ArrayBuffer(13 * N + 1);
  const pos = new Int16Array(buf, 0, 3 * N);
  const uvx = new Int16Array(buf, 6 * N, N);
  const uvy = new Uint16Array(buf, 8 * N, N);
  const nrm = new Int8Array(buf, 10 * N, 3 * N);
  let v = 0;
  for (const m of meshes) {
    const n = m.positions.length / 3;
    for (let i = 0; i < n; i++, v++) {
      for (let a = 0; a < 3; a++) {
        pos[v * 3 + a] = Math.round((m.positions[i * 3 + a] as number) * 100);
        nrm[v * 3 + a] = Math.round((m.normals[i * 3 + a] as number) * 127);
      }
      uvx[v] = Math.max(-32768, Math.min(32767, Math.round((m.uvs[i * 2] as number) * 100)));
      uvy[v] = Math.round(Math.max(0, Math.min(1, m.uvs[i * 2 + 1] as number)) * 65535);
    }
  }
  const markers: Record<string, MarkerPose> = {};
  for (const [id, mk] of Object.entries(bundle.markers)) {
    markers[id] = { structureId: mk.structureId, p: roundVec(mk.p), n: roundVec(mk.n), onMuscle: mk.onMuscle };
  }
  const zones: Record<string, ZoneShape> = {};
  for (const [id, z] of Object.entries(bundle.zones)) {
    zones[id] = {
      center: roundVec(z.center),
      normal: roundVec(z.normal),
      capsules: z.capsules.map((c) => ({ a: roundVec(c.a), b: roundVec(c.b), r: c.r })),
    };
  }
  return {
    format: 1,
    sourceHash,
    vertexCount: N,
    skin,
    parts,
    markers,
    zones,
    data: encodeBase64(new Uint8Array(buf, 0, 13 * N)),
  };
}

// ─── Unpack ───────────────────────────────────────────────────────────────────────────────

export function unpackScene(packed: PackedScene): AnatomyBundle {
  const N = packed.vertexCount;
  const bytes = decodeBase64(packed.data);
  // Copy into a fresh, aligned buffer (the decoder's subarray may not start at offset 0).
  const buf = new ArrayBuffer(13 * N + 1);
  new Uint8Array(buf).set(bytes.subarray(0, 13 * N));
  const pos = new Int16Array(buf, 0, 3 * N);
  const uvx = new Int16Array(buf, 6 * N, N);
  const uvy = new Uint16Array(buf, 8 * N, N);
  const nrm = new Int8Array(buf, 10 * N, 3 * N);

  const toMesh = (pm: PackedMesh): MeshData => {
    const n = pm.vCount;
    const positions = new Float32Array(n * 3);
    const normals = new Float32Array(n * 3);
    const uvs = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      const v = pm.vStart + i;
      let nx = (nrm[v * 3] as number) / 127;
      let ny = (nrm[v * 3 + 1] as number) / 127;
      let nz = (nrm[v * 3 + 2] as number) / 127;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      positions[i * 3] = (pos[v * 3] as number) / 100;
      positions[i * 3 + 1] = (pos[v * 3 + 1] as number) / 100;
      positions[i * 3 + 2] = (pos[v * 3 + 2] as number) / 100;
      normals[i * 3] = nx;
      normals[i * 3 + 1] = ny;
      normals[i * 3 + 2] = nz;
      uvs[i * 2] = (uvx[v] as number) / 100;
      uvs[i * 2 + 1] = (uvy[v] as number) / 65535;
    }
    const lofts: LoftInfo[] = pm.lofts.map(([rows, cols, caps, flipped, vStart]) => ({
      rows,
      cols,
      caps: caps === 1,
      flipped: flipped === 1,
      vStart,
    }));
    const tri: number[] = [];
    for (const l of lofts) for (const i of loftIndices(l)) tri.push(i);
    return { positions, normals, uvs, indices: Uint32Array.from(tri), lofts };
  };

  const skin: SkinPart[] = [];
  for (const s of packed.skin) {
    const mesh = toMesh(s.mesh);
    skin.push({ key: s.key, segment: s.segment, side: s.side as Side, mesh, bounds: boundsOf(mesh) });
    if (s.mirror) {
      const left = mirrorMesh(mesh);
      skin.push({ key: s.key.replace(/:right$/, ':left'), segment: s.segment, side: 'left', mesh: left, bounds: boundsOf(left) });
    }
  }
  const parts: ScenePart[] = [];
  const byStructure = new Map<string, ScenePart[]>();
  for (const p of packed.parts) {
    const mesh = toMesh(p.mesh);
    const list: ScenePart[] = [];
    if (p.mirror) {
      const left = mirrorMesh(mesh);
      list.push(
        { key: `${p.structureId}:right`, structureId: p.structureId as ScenePart['structureId'], side: 'right', layer: p.layer, kind: p.kind, mesh, bounds: boundsOf(mesh) },
        { key: `${p.structureId}:left`, structureId: p.structureId as ScenePart['structureId'], side: 'left', layer: p.layer, kind: p.kind, mesh: left, bounds: boundsOf(left) },
      );
    } else {
      list.push({ key: `${p.structureId}:mid`, structureId: p.structureId as ScenePart['structureId'], side: 'mid', layer: p.layer, kind: p.kind, mesh, bounds: boundsOf(mesh) });
    }
    parts.push(...list);
    byStructure.set(p.structureId, list);
  }
  const scene: AnatomyScene = {
    skin,
    parts,
    byStructure: byStructure as AnatomyScene['byStructure'],
    bounds: unionBounds([...skin.map((s) => s.bounds), ...parts.map((p) => p.bounds)]),
  };
  return { scene, markers: packed.markers, zones: packed.zones };
}
