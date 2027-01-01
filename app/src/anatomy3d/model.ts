/**
 * Builds the renderable scene (skin + one mesh per structure and side) from the dataset.
 * Pure TypeScript: the same output feeds three.js on device and the WebGL preview in CI.
 */
import type { Layer, SegmentId, Structure, StructureId } from '../domain/schema';
import { isPaired, SEGMENT_IDS, segmentRange, surfaceAt, frameOf } from './body';
import { DrapeMap } from './drape';
import { LANDMARKS } from './landmarks';
import { buildForm } from './forms';
import { bakeSurfaceShading } from './shading';
import {
  boundsOf,
  loftRings,
  mergeMeshes,
  mirrorMesh,
  unionBounds,
  type Bounds,
  type MeshData,
  type RingVertex,
} from './mesh';

export type Side = 'right' | 'left' | 'mid';

export interface ScenePart {
  key: string;
  structureId: StructureId;
  side: Side;
  layer: Layer;
  kind: Structure['kind'];
  mesh: MeshData;
  bounds: Bounds;
}

export interface SkinPart {
  key: string;
  segment: SegmentId;
  side: Side;
  mesh: MeshData;
  bounds: Bounds;
  /** Context from an imported atlas (bones, unmatched muscles): how to draw it and which x-ray
   *  depth peels it away. Absent on the parametric body's skin and bony landmarks. */
  look?: 'bone' | 'joint' | 'muscle' | 'ligament';
  layer?: Layer;
}

export interface AnatomyScene {
  skin: SkinPart[];
  parts: ScenePart[];
  /** Quick lookup: structure → its parts (right first). */
  byStructure: Map<StructureId, ScenePart[]>;
  bounds: Bounds;
}

const LAYER_ORDER: Record<Layer, number> = { deep: 0, intermediate: 1, superficial: 2 };

export const layerOf = (s: Structure): Layer => (s.kind === 'muscle' ? s.layer : 'deep');

function skinMesh(seg: SegmentId): MeshData {
  const [s0, s1] = segmentRange(seg);
  const len = frameOf(seg).len * (s1 - s0);
  const rows = Math.max(6, Math.round(len / 1.1));
  const cols = 40;
  const rings: RingVertex[][] = [];
  for (let r = 0; r < rows; r++) {
    const s = s0 + ((s1 - s0) * r) / (rows - 1);
    const ring: RingVertex[] = [];
    for (let c = 0; c < cols; c++) {
      const deg = (360 * c) / cols;
      ring.push({ p: surfaceAt(seg, s, deg).p, uv: [deg / 10, 0] });
    }
    rings.push(ring);
  }
  return loftRings(rings, true);
}

/**
 * Deterministic build. Joints first (never stamped), then deep → intermediate → superficial
 * muscles; within a layer `stackOrder` (then dataset order) decides who lies on top of whom.
 */
export function buildScene(structures: readonly Structure[], opts: { occlusion?: boolean } = {}): AnatomyScene {
  const skin: SkinPart[] = [];
  for (const seg of SEGMENT_IDS) {
    const mesh = skinMesh(seg);
    if (isPaired(seg)) {
      skin.push({ key: `skin:${seg}:right`, segment: seg, side: 'right', mesh, bounds: boundsOf(mesh) });
      const left = mirrorMesh(mesh);
      skin.push({ key: `skin:${seg}:left`, segment: seg, side: 'left', mesh: left, bounds: boundsOf(left) });
    } else {
      skin.push({ key: `skin:${seg}:mid`, segment: seg, side: 'mid', mesh, bounds: boundsOf(mesh) });
    }
  }

  const drape = new DrapeMap();
  // Bony landmarks first: they read as part of the skin and every muscle drapes over them.
  for (const lm of LANDMARKS) {
    const built = buildForm(lm.form, { drape });
    for (const sp of built.stamps) drape.splat(sp.seg, sp.s, sp.deg, sp.h);
    const left = mirrorMesh(built.mesh);
    skin.push(
      { key: `bone:${lm.key}:right`, segment: lm.form.kind === 'blob' ? lm.form.at.seg : 'torso', side: 'right', mesh: built.mesh, bounds: boundsOf(built.mesh) },
      { key: `bone:${lm.key}:left`, segment: lm.form.kind === 'blob' ? lm.form.at.seg : 'torso', side: 'left', mesh: left, bounds: boundsOf(left) },
    );
  }
  const ordered = structures
    .map((s, i) => ({ s, i }))
    .sort((a, b) => {
      const ja = a.s.kind === 'joint' ? -1 : LAYER_ORDER[layerOf(a.s)];
      const jb = b.s.kind === 'joint' ? -1 : LAYER_ORDER[layerOf(b.s)];
      return ja - jb || (a.s.model.stackOrder ?? 0) - (b.s.model.stackOrder ?? 0) || a.i - b.i;
    })
    .map((x) => x.s);

  const parts: ScenePart[] = [];
  const byStructure = new Map<StructureId, ScenePart[]>();
  for (const st of ordered) {
    const built = st.model.forms.map((form) => buildForm(form, { drape }));
    // Stamp only after every form of the structure is built, so its own parts never stack.
    if (st.kind === 'muscle') {
      for (const b of built) for (const sp of b.stamps) drape.splat(sp.seg, sp.s, sp.deg, sp.h);
    }
    const mesh = built.length === 1 ? (built[0] as (typeof built)[number]).mesh : mergeMeshes(built.map((b) => b.mesh));
    const layer = layerOf(st);
    const list: ScenePart[] = [];
    if (st.model.midline) {
      list.push({ key: `${st.id}:mid`, structureId: st.id, side: 'mid', layer, kind: st.kind, mesh, bounds: boundsOf(mesh) });
    } else {
      const left = mirrorMesh(mesh);
      list.push(
        { key: `${st.id}:right`, structureId: st.id, side: 'right', layer, kind: st.kind, mesh, bounds: boundsOf(mesh) },
        { key: `${st.id}:left`, structureId: st.id, side: 'left', layer, kind: st.kind, mesh: left, bounds: boundsOf(left) },
      );
    }
    parts.push(...list);
    byStructure.set(st.id, list);
  }

  // Ambient occlusion against the whole body, packed with each form's tendon ends (shading.ts).
  bakeSurfaceShading([...new Set([...skin.map((s) => s.mesh), ...parts.map((p) => p.mesh)])], {
    rays: opts.occlusion === false ? 0 : undefined,
  });

  return {
    skin,
    parts,
    byStructure,
    bounds: unionBounds([...skin.map((s) => s.bounds), ...parts.map((p) => p.bounds)]),
  };
}

const sceneCache = new WeakMap<readonly Structure[], AnatomyScene>();

/** Memoised per structures array (the dataset is immutable at runtime). */
export function getScene(structures: readonly Structure[]): AnatomyScene {
  const hit = sceneCache.get(structures);
  if (hit) return hit;
  const scene = buildScene(structures);
  sceneCache.set(structures, scene);
  return scene;
}
