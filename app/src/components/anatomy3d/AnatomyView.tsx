/**
 * Interactive 3D anatomy viewer.
 *   full: 1 finger orbits · 2 fingers pinch-zoom and slide up/down the body · tap picks · double-tap resets
 *   card: a sideways drag turns it, and then follows the finger up and down too (a drag that starts up or down
 *         scrolls the page) · pinch zooms · tap picks
 * Picking, camera math and draw state are pure TypeScript (src/anatomy3d); only <AnatomySurface/>
 * touches GL.
 */
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import {
  ActivityIndicator,
  InteractionManager,
  PanResponder,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { AnatomyBundle } from '@/anatomy3d/bundle';
import {
  clampOrbit,
  FOV_DEG,
  lerpOrbit,
  poseOf,
  projectToScreen,
  rayFromNdc,
  type CameraPose,
  type Orbit,
} from '@/anatomy3d/camera';
import { buildDrawState, type DrawRequest, type DrawState } from '@/anatomy3d/drawState';
import { BODY_FOCUS, focusOrbit, type FocusTarget } from '@/anatomy3d/focus';
import { learnLimbs } from '@/anatomy3d/limbs';
import type { ScenePart } from '@/anatomy3d/model';
import { pickNearest, sideOf, structuresBeneath, zonesAt, type BodySide, type Pickable, type ZoneMatch } from '@/anatomy3d/picking';
import { loadAnatomyAsync } from '@/anatomy3d/runtime';
import type { Vec3 } from '@/anatomy3d/vec';
import { dataset } from '@/data';
import { palette } from '@/theme/semantic';
import { AnatomySurface, type FrameSource, type SurfacePerf } from './AnatomySurface';

export type ViewPreset = 'front' | 'back' | 'right' | 'left';
const PRESET_YAW: Record<ViewPreset, number> = { front: 0, back: Math.PI, right: -Math.PI / 2, left: Math.PI / 2 };

export interface AnatomyViewHandle {
  setView(preset: ViewPreset): void;
  /** Back to the current focus target. */
  reset(): void;
}

export interface StructureTap {
  structureId: string;
  side: BodySide;
  point: Vec3;
  /** Structures lying under the tapped spot, nearest first (e.g. trapezius → supraspinatus). */
  beneath: string[];
}
export interface BodyTap {
  point: Vec3;
  side: BodySide;
  zones: ZoneMatch[];
}

interface Props {
  request: DrawRequest;
  focus: FocusTarget;
  /** The camera flies to `focus` whenever this key changes. */
  focusKey: string;
  variant: 'full' | 'card';
  /** Mode B: tap a muscle. Called with null when the tap hits nothing pickable. */
  onTapStructure?: (tap: StructureTap | null) => void;
  /** Mode A: tap a spot on the body (skin or muscle). */
  onTapBody?: (tap: BodyTap | null) => void;
  onTapMarker?: (trpId: string) => void;
  /** False while the hosting screen is hidden (stops drawing). */
  active?: boolean;
  /** The 3D body can't run here (GL or scene failure) — the host can switch to a 2D/list view. */
  onUnavailable?: (reason: string) => void;
  /** Render timing, about every 2 s while drawing (see SurfacePerf). */
  onPerf?: (perf: SurfacePerf) => void;
  /** Height (px) of UI covering the bottom of the view; focus targets are framed above it. */
  bottomInset?: number;
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  ref?: Ref<AnatomyViewHandle>;
}

const TAP_SLOP = 9;
const DOUBLE_TAP_MS = 280;
const MARKER_HIT_PX = 24;
/** Mode B: when a tap misses every muscle, look again on these rings around the finger. */
const TAP_RINGS_PX = [10, 20] as const;

learnLimbs(dataset.structures);

type Gesture =
  | { kind: 'none' }
  | { kind: 'one'; start: Orbit; moved: boolean; t0: number; x: number; y: number }
  | { kind: 'two'; start: Orbit; dist: number; midY: number };

function touchPair(e: GestureResponderEvent): { dist: number; midY: number } | null {
  const t = e.nativeEvent.touches;
  const a = t[0];
  const b = t[1];
  if (!a || !b) return null;
  return { dist: Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY), midY: (a.pageY + b.pageY) / 2 };
}

const sideways = (e: GestureResponderEvent, g: { dx: number; dy: number }): boolean =>
  e.nativeEvent.touches.length > 1 || (Math.abs(g.dx) > 5 && Math.abs(g.dx) > Math.abs(g.dy));

export function AnatomyView(props: Props) {
  const { request, focusKey, variant, active = true, accessibilityLabel, style, children, ref } = props;
  const [bundle, setBundle] = useState<AnatomyBundle | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });

  // Unpacking the scene takes ~100 ms on device (an imported atlas a little longer, read from its
  // asset file): let the screen paint first.
  useEffect(() => {
    let alive = true;
    const task = InteractionManager.runAfterInteractions(() => {
      void loadAnatomyAsync(dataset).then((b) => {
        if (alive) setBundle(b);
      });
    });
    return () => {
      alive = false;
      task.cancel();
    };
  }, []);

  const draw: DrawState | null = useMemo(() => (bundle ? buildDrawState(bundle, request) : null), [bundle, request]);

  // ── Camera state (refs: updated at 60 fps without re-rendering React) ─────────────────
  const cam = useRef({ current: BODY_FOCUS, goal: BODY_FOCUS, dirty: true, placed: false, lastTick: 0 });
  const live = useRef({ props, draw, size, bundle });
  live.current = { props, draw, size, bundle };

  const aspect = size.h > 0 ? size.w / size.h : 0.6;
  const aspectRef = useRef(aspect);
  aspectRef.current = aspect;
  const ready = bundle !== null && size.w > 0;
  const framed = (b: AnatomyBundle): Orbit => {
    const goal = clampOrbit(focusOrbit(dataset, b, live.current.props.focus, aspectRef.current));
    const inset = live.current.props.bottomInset ?? 0;
    const h = live.current.size.h;
    if (inset <= 0 || h <= 0) return goal;
    // Lower the orbit target by half the covered height (in world units at the target's depth),
    // which raises the subject into the visible part of the view.
    const worldPerPx = (2 * goal.distance * Math.tan((FOV_DEG * Math.PI) / 360)) / h;
    const shift = Math.min(inset, h * 0.6) * 0.5 * worldPerPx;
    return { ...goal, target: [goal.target[0], goal.target[1] - shift, goal.target[2]] };
  };
  useEffect(() => {
    if (!bundle || !ready) return;
    const goal = framed(bundle);
    const c = cam.current;
    c.goal = goal;
    if (!c.placed) {
      c.current = goal;
      c.placed = true;
    }
    c.dirty = true;
    // Only the key decides when to fly (`focus` objects are recreated on every render, and a
    // layout change must not yank the camera away from where the user put it).
  }, [bundle, ready, focusKey]);

  const frames = useMemo<FrameSource>(
    () => ({
      invalidate: () => {
        cam.current.dirty = true;
      },
      next: (now: number) => {
        const c = cam.current;
        const dt = c.lastTick ? Math.min(0.05, (now - c.lastTick) / 1000) : 0.016;
        c.lastTick = now;
        const before = c.current;
        c.current = lerpOrbit(c.current, c.goal, 1 - Math.exp(-dt * 9));
        const moving =
          Math.abs(c.current.yaw - before.yaw) + Math.abs(c.current.pitch - before.pitch) > 1e-4 ||
          Math.abs(c.current.distance - before.distance) > 0.01 ||
          Math.abs(c.current.target[1] - before.target[1]) > 0.01;
        const d = live.current.draw;
        // Pulsing heat / markers: ~30 fps is plenty and halves the battery cost.
        const pulsing = !!d && (d.markers.length > 0 || [...d.parts.values()].some((p) => p.heat));
        const pulseFrame = pulsing && Math.floor(now / 33) !== Math.floor((now - dt * 1000) / 33);
        if (!moving && !c.dirty && !pulseFrame) return null;
        c.dirty = false;
        return { pose: poseOf(c.current), timeSec: now / 1000 };
      },
    }),
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      setView: (preset: ViewPreset) => {
        const c = cam.current;
        c.goal = { ...c.goal, yaw: PRESET_YAW[preset], pitch: 0.04 };
        c.dirty = true;
      },
      reset: () => {
        const b = live.current.bundle;
        if (!b) return;
        cam.current.goal = framed(b);
        cam.current.dirty = true;
      },
    }),
    [aspect],
  );

  // ── Picking ───────────────────────────────────────────────────────────────────────────
  const handleTap = (x: number, y: number) => {
    const { props: p, draw: d, size: s, bundle: b } = live.current;
    if (!b || !d || s.w === 0) return;
    const pose: CameraPose = poseOf(cam.current.current);
    for (const m of d.markers) {
      const sp = projectToScreen(pose, s.w, s.h, m.p);
      if (sp.visible && Math.hypot(sp.x - x, sp.y - y) <= MARKER_HIT_PX && p.onTapMarker) {
        p.onTapMarker(m.trpId);
        return;
      }
    }
    const rayAt = (px: number, py: number) => rayFromNdc(pose, s.w / s.h, (px / s.w) * 2 - 1, 1 - (py / s.h) * 2);
    const pickable = <T,>(items: readonly { key: string; mesh: ScenePart['mesh']; bounds: ScenePart['bounds'] }[], wrap: (i: number) => T) =>
      items.flatMap((it, i) => (d.parts.get(it.key)?.pickable ? [{ item: wrap(i), mesh: it.mesh, bounds: it.bounds }] : []));
    const parts = b.scene.parts;
    const candidates: Pickable<ScenePart | null>[] = [
      ...pickable(parts, (i) => parts[i] ?? null),
      ...pickable(b.scene.skin, () => null),
    ];
    const tapRay = rayAt(x, y);
    const hit = pickNearest(tapRay, candidates);
    if (p.onTapStructure) {
      // Forgiving taps: thin muscles leave skin showing between them, so a finger that lands on
      // skin (or just off the body) takes the nearest muscle within ~a fingertip.
      let structureHit = hit?.item ? hit : null;
      let hitRay = tapRay;
      for (let ring = 0; !structureHit && ring < TAP_RINGS_PX.length; ring++) {
        const r = TAP_RINGS_PX[ring] ?? 0;
        for (let k = 0; k < 8 && !structureHit; k++) {
          const a = (k / 8) * Math.PI * 2;
          const ray = rayAt(x + r * Math.cos(a), y + r * Math.sin(a));
          const h = pickNearest(ray, candidates);
          if (h?.item) {
            structureHit = h;
            hitRay = ray;
          }
        }
      }
      const item = structureHit?.item;
      p.onTapStructure(
        item && structureHit
          ? {
              structureId: item.structureId,
              side: item.side === 'left' ? 'left' : 'right',
              point: structureHit.hit.p,
              beneath: structuresBeneath(hitRay, parts, item, structureHit.hit.t),
            }
          : null,
      );
    }
    if (p.onTapBody) {
      p.onTapBody(hit ? { point: hit.hit.p, side: sideOf(hit.hit.p), zones: zonesAt(b.zones, hit.hit.p) } : null);
    }
  };

  // ── Gestures ──────────────────────────────────────────────────────────────────────────
  const gesture = useRef<Gesture>({ kind: 'none' });
  const lastTap = useRef(0);
  const responder = useMemo(
    () =>
      PanResponder.create({
        // In a card the touch is taken only once it goes sideways (or a second finger comes down), and then kept from
        // the page: Android's scroll view would otherwise take it away in the middle of a turn. Taps: see `taps`.
        onStartShouldSetPanResponder: () => variant === 'full',
        onMoveShouldSetPanResponder: (e, g) => variant === 'full' || sideways(e, g),
        onMoveShouldSetPanResponderCapture: (e, g) => variant === 'card' && sideways(e, g),
        onPanResponderTerminationRequest: () => false,
        onShouldBlockNativeResponder: () => true,
        onPanResponderGrant: (e) => {
          const pair = touchPair(e);
          gesture.current = pair
            ? { kind: 'two', start: cam.current.current, ...pair }
            : {
                kind: 'one',
                start: cam.current.current,
                moved: false,
                t0: Date.now(),
                x: e.nativeEvent.locationX,
                y: e.nativeEvent.locationY,
              };
        },
        onPanResponderMove: (e, g) => {
          const c = cam.current;
          const pair = touchPair(e);
          if (pair) {
            if (gesture.current.kind !== 'two') gesture.current = { kind: 'two', start: c.current, ...pair };
            const gs = gesture.current;
            const scale = pair.dist / Math.max(1, gs.dist);
            const distance = gs.start.distance / Math.max(0.2, scale);
            const dy = variant === 'full' ? ((pair.midY - gs.midY) * gs.start.distance) / 600 : 0;
            c.current = c.goal = clampOrbit({
              ...gs.start,
              distance,
              target: [gs.start.target[0], Math.min(185, Math.max(5, gs.start.target[1] + dy)), gs.start.target[2]],
            });
            c.dirty = true;
            return;
          }
          const gs = gesture.current;
          if (gs.kind !== 'one') return;
          if (!gs.moved && Math.hypot(g.dx, g.dy) < TAP_SLOP) return;
          gs.moved = true;
          c.current = c.goal = clampOrbit({
            ...gs.start,
            yaw: gs.start.yaw - g.dx * 0.0085,
            pitch: gs.start.pitch + g.dy * 0.006,
          });
          c.dirty = true;
        },
        onPanResponderRelease: () => {
          const gs = gesture.current;
          gesture.current = { kind: 'none' };
          if (gs.kind !== 'one' || gs.moved || Date.now() - gs.t0 > 350) return;
          const now = Date.now();
          if (variant === 'full' && now - lastTap.current < DOUBLE_TAP_MS) {
            lastTap.current = 0;
            const b = live.current.bundle;
            if (b) cam.current.goal = framed(b);
            cam.current.dirty = true;
            return;
          }
          lastTap.current = now;
          handleTap(gs.x, gs.y);
        },
        onPanResponderTerminate: () => {
          gesture.current = { kind: 'none' };
        },
      }),
    // handleTap reads everything through refs; only the variant and aspect change behaviour.
    [variant, aspect],
  );

  const taps = useMemo(() => {
    let t0 = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => variant === 'card',
      onPanResponderTerminationRequest: () => true,
      onShouldBlockNativeResponder: () => false,
      onPanResponderGrant: () => {
        t0 = Date.now();
      },
      onPanResponderRelease: (e, g) => {
        if (Date.now() - t0 <= 350 && Math.hypot(g.dx, g.dy) < TAP_SLOP) handleTap(e.nativeEvent.locationX, e.nativeEvent.locationY);
      },
    });
  }, [variant, aspect]);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize({ w: Math.round(width), h: Math.round(height) });
  };

  // The canvas layer is the accessible element, not the root: an `accessible` root would swallow
  // the overlay controls passed as children (x-ray, view presets) for screen readers.
  return (
    <View style={[styles.root, style]} onLayout={onLayout}>
      <View
        style={StyleSheet.absoluteFill}
        pointerEvents={variant === 'full' ? 'box-only' : 'auto'}
        accessible
        accessibilityRole="image"
        accessibilityLabel={accessibilityLabel}
        {...responder.panHandlers}
      >
        {bundle && draw && size.w > 0 ? (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <AnatomySurface bundle={bundle} draw={draw} frames={frames} active={active} onFailure={props.onUnavailable} onPerf={props.onPerf} />
          </View>
        ) : (
          <View style={styles.loading} pointerEvents="none">
            <ActivityIndicator color={palette.focus.DEFAULT} />
            <Text style={styles.loadingText}>Building the 3D body…</Text>
          </View>
        )}
        {variant === 'card' ? <View style={StyleSheet.absoluteFill} {...taps.panHandlers} /> : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { overflow: 'hidden', backgroundColor: palette.ink['950'] },
  loading: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 8 },
  loadingText: { color: palette.fg.faint, fontSize: 12 },
});
