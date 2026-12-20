/**
 * The GL surface: expo-gl context + three.js. Runs its own animation loop and asks the parent
 * (via `frames`) whether anything needs drawing, so an idle view costs almost nothing.
 * The CI preview swaps this file for a WebGL2 canvas implementation (verify/preview).
 */
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { AnatomyBundle } from '@/anatomy3d/bundle';
import type { CameraPose } from '@/anatomy3d/camera';
import type { DrawState } from '@/anatomy3d/drawState';
import { palette } from '@/theme/semantic';
import { AnatomyThreeScene } from './threeScene';

export interface FrameSource {
  /** Called every display frame; return the pose to draw, or null to skip this frame. */
  next(nowMs: number): { pose: CameraPose; timeSec: number } | null;
  /** Ask for a redraw on the next frame (draw state changed). */
  invalidate(): void;
}

interface Props {
  bundle: AnatomyBundle;
  draw: DrawState;
  frames: FrameSource;
  /** False while the screen is hidden: the loop keeps ticking but never draws. */
  active: boolean;
}

/** Multisampling for smooth edges. */
const MSAA_SAMPLES = 4;

export function AnatomySurface({ bundle, draw, frames, active }: Props) {
  const sceneRef = useRef<AnatomyThreeScene | null>(null);
  const rafRef = useRef(0);
  const drawRef = useRef(draw);
  drawRef.current = draw;
  const activeRef = useRef(active);
  activeRef.current = active;
  // A GL failure is shown in place of the body instead of escaping as an uncaught error (which closes
  // a release build): the rest of the app keeps working, and the message says what went wrong.
  const [failure, setFailure] = useState<string | null>(null);
  const fail = (stage: string, e: unknown) => {
    cancelAnimationFrame(rafRef.current);
    sceneRef.current = null;
    setFailure(`${stage}: ${e instanceof Error ? e.message : String(e)}`);
  };

  useEffect(() => {
    sceneRef.current?.apply(draw);
    frames.invalidate();
  }, [draw, frames]);

  useEffect(() => {
    if (active) frames.invalidate();
  }, [active, frames]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      sceneRef.current?.dispose();
      sceneRef.current = null;
    },
    [],
  );

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    // A context can be recreated (e.g. Android after backgrounding): retire the old scene first.
    if (sceneRef.current) {
      try {
        sceneRef.current.dispose();
      } catch {
        // The old context is already gone; its GPU resources went with it.
      }
    }
    let scene: AnatomyThreeScene;
    try {
      scene = new AnatomyThreeScene(gl, bundle);
      scene.apply(drawRef.current);
    } catch (e) {
      fail('3D setup', e);
      return;
    }
    sceneRef.current = scene;
    frames.invalidate();
    const loop = (now: number) => {
      if (sceneRef.current !== scene) return; // unmounted or replaced
      rafRef.current = requestAnimationFrame(loop);
      if (!activeRef.current) return;
      const frame = frames.next(now);
      if (!frame) return;
      try {
        scene.render(frame.pose, frame.timeSec);
        gl.endFrameEXP();
      } catch (e) {
        fail('3D drawing', e);
      }
    };
    rafRef.current = requestAnimationFrame(loop);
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
