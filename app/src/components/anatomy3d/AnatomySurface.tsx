/**
 * The GL surface: expo-gl context + three.js. Runs its own animation loop and asks the parent
 * (via `frames`) whether anything needs drawing, so an idle view costs almost nothing, and no
 * faster than the phone can draw (lib/framePace).
 * The CI preview swaps this file for a WebGL2 canvas implementation (verify/preview).
 */
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AnatomyBundle } from '@/anatomy3d/bundle';
import type { CameraPose } from '@/anatomy3d/camera';
import type { DrawState } from '@/anatomy3d/drawState';
import { FramePace } from '@/lib/framePace';
import { palette } from '@/theme/semantic';
import { AnatomyThreeScene } from './threeScene';

export interface FrameSource {
  /** Called every display frame; return the pose to draw, or null to skip this frame. */
  next(nowMs: number): { pose: CameraPose; timeSec: number } | null;
  /** Ask for a redraw on the next frame (draw state changed). */
  invalidate(): void;
}

/** Render-time sample, reported about every 2 s while drawing (measure before changing the renderer). */
export interface SurfacePerf {
  /** Mean / worst CPU time of `scene.render` + `endFrameEXP` over the window, in ms. */
  avgMs: number;
  maxMs: number;
  /** Frames drawn in the window (idle frames are skipped and not counted). */
  frames: number;
}

interface Props {
  bundle: AnatomyBundle;
  draw: DrawState;
  frames: FrameSource;
  /** False while the screen is hidden: the loop stops (no frames, no battery) until it's true again. */
  active: boolean;
  /** The GL context or the scene failed; called once with a short reason. */
  onFailure?: (reason: string) => void;
  onPerf?: (perf: SurfacePerf) => void;
}

/** Multisampling for smooth edges. */
const MSAA_SAMPLES = 4;
const PERF_WINDOW_MS = 2000;

export function AnatomySurface({ bundle, draw, frames, active, onFailure, onPerf }: Props) {
  const sceneRef = useRef<AnatomyThreeScene | null>(null);
  const glRef = useRef<ExpoWebGLRenderingContext | null>(null);
  const paceRef = useRef<FramePace | null>(null);
  const rafRef = useRef(0);
  const mountedRef = useRef(true);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const activeRef = useRef(active);
  activeRef.current = active;
  const cbRef = useRef({ onFailure, onPerf });
  cbRef.current = { onFailure, onPerf };
  const perf = useRef({ start: 0, sum: 0, max: 0, n: 0 });
  // A GL failure is shown in place of the body instead of escaping as an uncaught error (which closes
  // a release build): the rest of the app keeps working, and the message says what went wrong.
  const [failure, setFailure] = useState<string | null>(null);

  const stopLoop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };
  const disposeScene = () => {
    const scene = sceneRef.current;
    sceneRef.current = null;
    try {
      scene?.dispose();
    } catch {
      // The context is already gone; its GPU resources went with it.
    }
  };
  const fail = (stage: string, e: unknown) => {
    stopLoop();
    disposeScene();
    const reason = `${stage}: ${e instanceof Error ? e.message : String(e)}`;
    if (!mountedRef.current) return;
    setFailure(reason);
    cbRef.current.onFailure?.(reason);
  };

  const loop = (now: number) => {
    const scene = sceneRef.current;
    const gl = glRef.current;
    const pace = paceRef.current;
    if (!scene || !gl || !pace || !activeRef.current || !mountedRef.current) {
      rafRef.current = 0; // stopped; `active` turning true restarts it
      return;
    }
    rafRef.current = requestAnimationFrame(loop);
    if (!pace.ready()) return;
    const frame = frames.next(now);
    if (!frame) return;
    const t0 = Date.now();
    try {
      scene.render(frame.pose, frame.timeSec);
      gl.endFrameEXP();
      pace.drew();
    } catch (e) {
      fail('3D drawing', e);
      return;
    }
    const p = perf.current;
    const ms = Date.now() - t0;
    if (!p.start) p.start = t0;
    p.sum += ms;
    p.max = Math.max(p.max, ms);
    p.n += 1;
    if (t0 - p.start >= PERF_WINDOW_MS) {
      const sample: SurfacePerf = { avgMs: p.sum / p.n, maxMs: p.max, frames: p.n };
      cbRef.current.onPerf?.(sample);
      if (typeof __DEV__ !== 'undefined' && __DEV__) console.log(`[anatomy3d] ${sample.frames} frames · avg ${sample.avgMs.toFixed(1)} ms · max ${sample.maxMs} ms`);
      perf.current = { start: 0, sum: 0, max: 0, n: 0 };
    }
  };
  const startLoop = () => {
    if (!rafRef.current && sceneRef.current && activeRef.current) rafRef.current = requestAnimationFrame(loop);
  };

  useEffect(() => {
    sceneRef.current?.apply(draw);
    frames.invalidate();
  }, [draw, frames]);

  useEffect(() => {
    if (active) {
      frames.invalidate();
      startLoop();
    } else stopLoop();
    // startLoop/stopLoop only touch refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, frames]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopLoop();
      disposeScene();
      glRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    // The view may be gone by the time the context arrives: build nothing that no one would dispose.
    if (!mountedRef.current) return;
    // A context can be recreated (e.g. Android after backgrounding): retire the old scene first.
    stopLoop();
    disposeScene();
    let scene: AnatomyThreeScene;
    try {
      scene = new AnatomyThreeScene(gl, bundle);
      scene.apply(drawRef.current);
    } catch (e) {
      fail('3D setup', e);
      return;
    }
    glRef.current = gl;
    paceRef.current = new FramePace(() => gl.flushEXP());
    sceneRef.current = scene;
    frames.invalidate();
    startLoop();
  };

  if (failure)
    return (
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 24, gap: 8 }]}>
        <Text style={{ color: palette.fg.DEFAULT, fontSize: 15, fontWeight: '700' }}>The 3D body couldn't start on this device</Text>
        <Text selectable style={{ color: palette.fg.faint, fontSize: 12, textAlign: 'center' }}>
          {failure}
        </Text>
        <Text style={{ color: palette.fg.muted, fontSize: 12, textAlign: 'center' }}>Meanwhile, the list view still works.</Text>
      </View>
    );
  return <GLView style={StyleSheet.absoluteFill} msaaSamples={MSAA_SAMPLES} onContextCreate={onContextCreate} />;
}
