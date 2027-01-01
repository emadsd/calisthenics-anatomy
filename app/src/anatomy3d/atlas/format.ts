/**
 * Binary form of an imported atlas (assets/anatomy/atlas.bin), read on device:
 *   "ATL1" · uint32 header length · ASCII JSON header · 4-byte aligned sections per mesh:
 *   Int16 positions (0.01 cm) · Int8 normals · Int16 uv.x (0.01 cm) · Uint16 uv.y (packed shading)
 *   · Uint16 or Uint32 indices.
 * ~13 bytes per vertex + 2–4 bytes per index.
 */
import type { Layer, StructureId } from '../../domain/schema';
import type { AnatomyBundle, MarkerPose, ZoneShape } from '../bundle';
import { boundsOf, unionBounds, type MeshData } from '../mesh';
import type { AnatomyScene, ScenePart, Side, SkinPart } from '../model';

const MAGIC = [0x41, 0x54, 0x4c, 0x31]; // "ATL1"

interface MeshEntry {
  key: string;
  /** Set for structure parts; absent for context (bones, unmatched muscles). */
  structureId?: StructureId;
  structureKind?: 'muscle' | 'joint';
  side: Side;
  layer: Layer;
  look?: SkinPart['look'];
  vc: number;
  ic: number;
  idx32: boolean;
  off: { pos: number; nrm: number; uvx: number; uvy: number; idx: number };
}

interface Header {
  format: 1;
  sourceHash: string;
  credit: string;
  meshes: MeshEntry[];
  markers: Record<string, MarkerPose>;
  zones: Record<string, ZoneShape>;
  views?: Record<string, number>;
}

const align4 = (n: number) => (n + 3) & ~3;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** JSON with every non-ASCII character escaped, so the header decodes byte-for-char anywhere. */
const asciiJson = (value: unknown) => JSON.stringify(value).replace(/[\u007f-￿]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

export function encodeAtlas(bundle: AnatomyBundle, meta: { sourceHash: string; credit: string }): Uint8Array {
  const entries: { e: MeshEntry; mesh: MeshData }[] = [];
  for (const p of bundle.scene.parts) {
    entries.push({
      mesh: p.mesh,
      e: { key: p.key, structureId: p.structureId, structureKind: p.kind, side: p.side, layer: p.layer, vc: 0, ic: 0, idx32: false, off: { pos: 0, nrm: 0, uvx: 0, uvy: 0, idx: 0 } },
    });
  }
  for (const s of bundle.scene.skin) {
    entries.push({
      mesh: s.mesh,
      e: { key: s.key, side: s.side, layer: s.layer ?? 'deep', look: s.look ?? 'bone', vc: 0, ic: 0, idx32: false, off: { pos: 0, nrm: 0, uvx: 0, uvy: 0, idx: 0 } },
    });
  }
  // Lay out the sections (offsets relative to the start of the data block).
  let at = 0;
  for (const { e, mesh } of entries) {
    e.vc = mesh.positions.length / 3;
    e.ic = mesh.indices.length;
    e.idx32 = e.vc > 65535;
    e.off.pos = at;
    at = align4(at + e.vc * 6);
    e.off.nrm = at;
    at = align4(at + e.vc * 3);
    e.off.uvx = at;
    at = align4(at + e.vc * 2);
    e.off.uvy = at;
    at = align4(at + e.vc * 2);
    e.off.idx = at;
    at = align4(at + e.ic * (e.idx32 ? 4 : 2));
  }
  const markers: Record<string, MarkerPose> = {};
  for (const [id, m] of Object.entries(bundle.markers)) {
    markers[id] = { ...m, p: m.p.map(round2) as unknown as MarkerPose['p'], n: m.n.map((v) => Math.round(v * 1000) / 1000) as unknown as MarkerPose['n'] };
  }
  const header: Header = { format: 1, sourceHash: meta.sourceHash, credit: meta.credit, meshes: entries.map((x) => x.e), markers, zones: bundle.zones, views: bundle.views };
  const json = asciiJson(header);
  const headStart = 8;
  const dataStart = align4(headStart + json.length);
  const bytes = new Uint8Array(dataStart + at);
  bytes.set(MAGIC, 0);
  new DataView(bytes.buffer).setUint32(4, json.length, true);
  for (let i = 0; i < json.length; i++) bytes[headStart + i] = json.charCodeAt(i);
  const buf = bytes.buffer;
  for (const { e, mesh } of entries) {
    const pos = new Int16Array(buf, dataStart + e.off.pos, e.vc * 3);
    const nrm = new Int8Array(buf, dataStart + e.off.nrm, e.vc * 3);
    const uvx = new Int16Array(buf, dataStart + e.off.uvx, e.vc);
    const uvy = new Uint16Array(buf, dataStart + e.off.uvy, e.vc);
    for (let i = 0; i < e.vc * 3; i++) {
      pos[i] = Math.max(-32768, Math.min(32767, Math.round((mesh.positions[i] as number) * 100)));
      nrm[i] = Math.max(-127, Math.min(127, Math.round((mesh.normals[i] as number) * 127)));
    }
    for (let i = 0; i < e.vc; i++) {
      uvx[i] = Math.max(-32768, Math.min(32767, Math.round((mesh.uvs[i * 2] as number) * 100)));
      uvy[i] = Math.round(Math.max(0, Math.min(1, mesh.uvs[i * 2 + 1] as number)) * 65535);
    }
    const idx = e.idx32 ? new Uint32Array(buf, dataStart + e.off.idx, e.ic) : new Uint16Array(buf, dataStart + e.off.idx, e.ic);
    idx.set(mesh.indices);
  }
  return bytes;
}

export function isAtlas(bytes: Uint8Array): boolean {
  return bytes.length > 8 && MAGIC.every((b, i) => bytes[i] === b);
}

/** The same file with the best views written into its header. */
export function withViews(bytes: Uint8Array, views: Record<string, number>): Uint8Array {
  const json = asciiJson({ ...atlasHeader(bytes), views });
  const from = align4(8 + new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true));
  const to = align4(8 + json.length);
  const out = new Uint8Array(to + bytes.length - from);
  out.set(MAGIC, 0);
  new DataView(out.buffer).setUint32(4, json.length, true);
  for (let i = 0; i < json.length; i++) out[8 + i] = json.charCodeAt(i);
  out.set(bytes.subarray(from), to);
  return out;
}

/** Header only (credits, hash) without unpacking the meshes. */
export function atlasHeader(bytes: Uint8Array): Header {
  if (!isAtlas(bytes)) throw new Error('Not an atlas file (bad magic).');
  const len = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true);
  let json = '';
  for (let i = 0; i < len; i += 8192) json += String.fromCharCode(...bytes.subarray(8 + i, 8 + Math.min(len, i + 8192)));
  const header = JSON.parse(json) as Header;
  if (header.format !== 1) throw new Error(`Unsupported atlas format ${String(header.format)}.`);
  return header;
}

export function decodeAtlas(input: Uint8Array): AnatomyBundle & { credit: string; sourceHash: string } {
  // Typed views need 4-byte alignment: copy if the file landed at an odd offset.
  const bytes = input.byteOffset % 4 === 0 ? input : input.slice();
  const header = atlasHeader(bytes);
  const dataStart = bytes.byteOffset + align4(8 + new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true));
  const buf = bytes.buffer;
  const parts: ScenePart[] = [];
  const skin: SkinPart[] = [];
  const byStructure = new Map<StructureId, ScenePart[]>();
  for (const e of header.meshes) {
    const pos = new Int16Array(buf, dataStart + e.off.pos, e.vc * 3);
    const nrm = new Int8Array(buf, dataStart + e.off.nrm, e.vc * 3);
    const uvx = new Int16Array(buf, dataStart + e.off.uvx, e.vc);
    const uvy = new Uint16Array(buf, dataStart + e.off.uvy, e.vc);
    const positions = new Float32Array(e.vc * 3);
    const normals = new Float32Array(e.vc * 3);
    const uvs = new Float32Array(e.vc * 2);
    for (let i = 0; i < e.vc * 3; i++) {
      positions[i] = (pos[i] as number) / 100;
      normals[i] = (nrm[i] as number) / 127;
    }
    for (let i = 0; i < e.vc; i++) {
      uvs[i * 2] = (uvx[i] as number) / 100;
      uvs[i * 2 + 1] = (uvy[i] as number) / 65535;
    }
    const indices = Uint32Array.from(e.idx32 ? new Uint32Array(buf, dataStart + e.off.idx, e.ic) : new Uint16Array(buf, dataStart + e.off.idx, e.ic));
    const mesh: MeshData = { positions, normals, uvs, indices, lofts: [] };
    if (e.structureId && e.structureKind) {
      const part: ScenePart = { key: e.key, structureId: e.structureId, side: e.side, layer: e.layer, kind: e.structureKind, mesh, bounds: boundsOf(mesh) };
      parts.push(part);
      const list = byStructure.get(e.structureId) ?? [];
      list.push(part);
      byStructure.set(e.structureId, list);
    } else {
      skin.push({ key: e.key, segment: 'torso', side: e.side, mesh, bounds: boundsOf(mesh), look: e.look ?? 'bone', layer: e.layer });
    }
  }
  for (const list of byStructure.values()) list.sort((a, b) => (a.side === 'right' ? -1 : b.side === 'right' ? 1 : 0));
  const scene: AnatomyScene = {
    skin,
    parts,
    byStructure,
    bounds: unionBounds([...skin.map((s) => s.bounds), ...parts.map((p) => p.bounds)]),
  };
  return { scene, markers: header.markers, zones: header.zones, views: header.views, credit: header.credit, sourceHash: header.sourceHash };
}
