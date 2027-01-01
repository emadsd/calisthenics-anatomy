/**
 * What the 3D view should look like, as plain data. Screens describe intent (highlights, referral
 * heat, markers, x-ray depth); this module turns it into per-mesh render state. Both the device
 * renderer (three.js) and the CI preview consume the same DrawState, so screenshots exercise the
 * real selection logic.
 */
import type { Dataset, Layer, PainZoneId, StructureId, TriggerPointId } from '../domain/schema';
import type { AnatomyBundle } from './bundle';
import { computeHeat, mirrorCapsules, type HeatSource } from './heat';
import { markerMesh } from './markerMesh';
import { ligamentRegion, ligamentsNear } from './ligaments';
import type { MeshData } from './mesh';
import { partsInView, SHOULDER_CAP, type Limb } from './limbs';
import { layerOf, type ScenePart, type SkinPart } from './model';
import type { BodySide } from './picking';
import type { LOOKS } from './shaders';
import type { Vec3 } from './vec';

export type XrayLevel = 'surface' | 'middle' | 'deep';
export const XRAY_LEVELS: readonly XrayLevel[] = ['surface', 'middle', 'deep'];
export const XRAY_LABEL: Record<XrayLevel, string> = { surface: 'Surface', middle: 'Middle', deep: 'Deep' };

const LAYER_DEPTH: Record<Layer, number> = { superficial: 0, intermediate: 1, deep: 2 };
const XRAY_DEPTH: Record<XrayLevel, number> = { surface: 0, middle: 1, deep: 2 };
const XRAY_FOR_DEPTH: readonly XrayLevel[] = ['surface', 'middle', 'deep'];

export type MarkerState = 'normal' | 'selected' | 'dimmed';

export interface DrawRequest {
  xray: XrayLevel;
  /** Side that carries the highlights, heat and markers (zones/anchors are mirrored for 'left'). */
  side: BodySide;
  highlights: readonly { structureId: StructureId; amount: number }[];
  heat: readonly { zoneId: PainZoneId; intensity: 'essential' | 'spillover' }[];
  markers: readonly { trpId: TriggerPointId; state: MarkerState }[];
  /** Only this limb (and what hurts beyond it), so that nothing stands in front of it however it is turned. */
  limb?: Limb | null;
  /** The ligaments around what is highlighted; every other muscle turns to glass. */
  ligaments?: boolean;
}

export type LookKey = keyof typeof LOOKS;

export interface PartState {
  ghost: boolean;
  /** Not drawn at all. */
  hidden?: boolean;
  focus: number;
  /** 1 = step back (something else is selected), 0 = normal. */
  dim: number;
  look: LookKey;
  opacity: number;
  pickable: boolean;
  heat: Float32Array | null;
  /** Bone covers it from every side: draw it through what lies in front. */
  through?: boolean;
}

export interface MarkerDraw {
  trpId: TriggerPointId;
  structureId: string;
  state: MarkerState;
  p: Vec3;
  n: Vec3;
  mesh: MeshData;
}

export interface DrawState {
  /** Keyed by ScenePart.key / SkinPart.key. */
  parts: Map<string, PartState>;
  markers: MarkerDraw[];
}

export const EMPTY_REQUEST: DrawRequest = { xray: 'surface', side: 'right', highlights: [], heat: [], markers: [] };

/** The x-ray depth needed so every listed structure is visible. */
export function xrayFor(ds: Dataset, structureIds: readonly string[]): XrayLevel {
  let depth = 0;
  for (const id of structureIds) {
    const s = ds.structures.find((x) => x.id === id);
    if (s) depth = Math.max(depth, LAYER_DEPTH[layerOf(s)]);
  }
  return XRAY_FOR_DEPTH[depth] ?? 'surface';
}

/** The main area of referred pain (not just spillover) is clearly seen on it. */
const hurts = (heat: Float32Array | null): boolean => !!heat && heat.some((h, i) => i % 2 === 0 && h > 0.5);

const mirror = (v: Vec3): Vec3 => [-v[0], v[1], v[2]];

export function buildDrawState(bundle: AnatomyBundle, req: DrawRequest): DrawState {
  const xrayDepth = XRAY_DEPTH[req.xray];
  const highlight = new Map(req.highlights.map((h) => [h.structureId as string, h.amount]));
  const anySelected = req.highlights.some((h) => h.amount > 0);

  const sources: HeatSource[] = req.heat.flatMap((h) => {
    const z = bundle.zones[h.zoneId];
    if (!z) return [];
    return [{ capsules: req.side === 'left' ? mirrorCapsules(z.capsules) : z.capsules, channel: h.intensity === 'essential' ? 0 : 1 }];
  });

  // Ligaments of the joints that the highlighted structures cross or touch.
  const around = new Set(req.ligaments ? req.highlights.filter((h) => h.amount > 0).flatMap((h) => ligamentsNear(bundle, h.structureId)) : []);
  const near = (s: SkinPart) => (s.side === 'mid' || s.side === req.side) && around.has(ligamentRegion(s.key) ?? '');

  const parts = new Map<string, PartState>();
  const partState = (p: ScenePart): PartState => {
    const onSide = p.side === 'mid' || p.side === req.side;
    const focus = onSide ? (highlight.get(p.structureId) ?? 0) : 0;
    const ghost = focus === 0 && (LAYER_DEPTH[p.layer] < xrayDepth || (!!req.ligaments && p.kind === 'muscle'));
    // Joints read as quiet bone context unless they are the thing being looked at.
    const look: LookKey = p.kind === 'joint' ? (focus > 0 ? 'joint' : 'bone') : p.layer === 'superficial' ? 'muscle' : 'muscleDeep';
    return {
      ghost,
      focus,
      dim: anySelected && focus === 0 ? 1 : 0,
      look,
      opacity: ghost ? 0.7 : 1,
      pickable: !ghost,
      heat: sources.length ? computeHeat(p.mesh, p.bounds, sources) : null,
      through: focus > 0 && bundle.views?.[`${p.structureId}:covered`] === 1,
    };
  };
  const skinState = (s: SkinPart): PartState => {
    const bone = s.look === 'bone' || s.key.startsWith('bone:');
    // Atlas context (unmatched muscles, tendons) peels away with its layer like any muscle. The
    // parametric skin turns to glass at any x-ray depth, so structures lying just under it
    // (internal oblique, semispinalis) show in Middle as well as Deep.
    if (s.look === 'ligament') return { ghost: false, hidden: !near(s), focus: 0, dim: 0, look: 'ligament', opacity: 1, pickable: false, heat: null };
    const ghost = s.layer ? !bone && (LAYER_DEPTH[s.layer] < xrayDepth || !!req.ligaments) : !bone && xrayDepth >= 1;
    const look: LookKey = bone ? 'bone' : s.look === 'joint' ? 'joint' : s.look === 'muscle' ? (s.layer === 'superficial' ? 'muscle' : 'muscleDeep') : 'skin';
    return {
      ghost,
      focus: 0,
      dim: anySelected ? 1 : 0,
      look,
      opacity: ghost ? (s.look ? 0.7 : 0.5) : 1,
      pickable: !ghost,
      heat: sources.length ? computeHeat(s.mesh, s.bounds, sources) : null,
    };
  };
  for (const s of bundle.scene.skin) parts.set(s.key, skinState(s));
  for (const p of bundle.scene.parts) parts.set(p.key, partState(p));
  if (req.limb) {
    const inView = partsInView(req.limb, req.side);
    for (const item of [...bundle.scene.skin, ...bundle.scene.parts]) {
      const st = parts.get(item.key);
      if (!st || st.focus > 0 || inView(item)) continue;
      if ('structureId' in item && item.side === req.side && SHOULDER_CAP.has(item.structureId) && hurts(st.heat)) continue;
      st.hidden = true;
      st.pickable = false;
    }
  }

  const markers: MarkerDraw[] = req.markers.flatMap((m) => {
    const pose = bundle.markers[m.trpId];
    if (!pose) return [];
    const p = req.side === 'left' ? mirror(pose.p) : pose.p;
    const n = req.side === 'left' ? mirror(pose.n) : pose.n;
    return [
      {
        trpId: m.trpId,
        structureId: pose.structureId,
        state: m.state,
        p,
        n,
        mesh: markerMesh(p, n, m.state === 'selected' ? { size: 2.1, ring: 2.4 } : { size: 1.7 }),
      },
    ];
  });

  return { parts, markers };
}
