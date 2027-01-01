/**
 * The 3D demo on an expo-gl context (src/demo/gl): lit mannequin, floor shadows, glowing target
 * areas, drawn every display frame while playing. Lifecycle as the anatomy view's surface: nothing
 * is built for a view that's gone, a recreated context retires the old renderer, and any GL failure
 * is reported once (the player then keeps the 2D drawing) instead of escaping as a crash. A phone that
 * can't draw as fast as its display gets fewer frames, not a pile of them (lib/framePace).
 * The web build swaps this file for a WebGL canvas (verify/web/demo-surface-web.tsx).
 */
import '@/lib/polyfills';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { DemoDriver, type DriverProps } from '@/demo/gl/driver';
import { DemoGLRenderer, type GL } from '@/demo/gl/renderer';
import { FramePace } from '@/lib/framePace';

export interface DemoSurfaceProps extends DriverProps {
  /** The first frame is on screen (the 2D drawing underneath can be hidden). */
  onReady?: () => void;
  /** GL or drawing failed; called once with a short reason. */
  onFailure?: (reason: string) => void;
}

export function DemoSurface(props: DemoSurfaceProps) {
  const propsRef = useRef(props);
  propsRef.current = props;
  const driverRef = useRef<DemoDriver | null>(null);
  const rendererRef = useRef<DemoGLRenderer | null>(null);
  const paceRef = useRef<FramePace | null>(null);
  const rafRef = useRef(0);
  const mountedRef = useRef(true);
  const readyRef = useRef(false);
  const failedRef = useRef(false);

  const stop = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };
  const retire = () => {
    stop();
    driverRef.current = null;
    const r = rendererRef.current;
    rendererRef.current = null;
    try {
      r?.dispose();
    } catch {
      // The context is already gone.
    }
  };
  const fail = (stage: string, e: unknown) => {
    retire();
    if (failedRef.current || !mountedRef.current) return;
    failedRef.current = true;
    propsRef.current.onFailure?.(`${stage}: ${e instanceof Error ? e.message : String(e)}`);
  };
  const loop = (now: number) => {
    rafRef.current = 0;
    const driver = driverRef.current;
    const pace = paceRef.current;
    if (!driver || !pace || !mountedRef.current) return;
    try {
      if (pace.ready() && driver.frame(now) && !readyRef.current) {
        readyRef.current = true;
        propsRef.current.onReady?.();
      }
    } catch (e) {
      fail('3D demo drawing', e);
      return;
    }
    // Keep going while playing; a paused demo sleeps until something changes.
    if (driver.busy) rafRef.current = requestAnimationFrame(loop);
  };
  const kick = () => {
    if (!rafRef.current && driverRef.current) rafRef.current = requestAnimationFrame(loop);
  };

  const { clip, view, tone, cam, mirror, playing, time, speed, detailHands, background } = props;
  useEffect(() => {
    driverRef.current?.update(propsRef.current);
    kick();
    // kick only touches refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clip, view, tone, cam, mirror, playing, time, speed, detailHands, background]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      retire();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onContextCreate = (gl: ExpoWebGLRenderingContext) => {
    if (!mountedRef.current || failedRef.current) return;
    retire();
    try {
      const renderer = new DemoGLRenderer(gl as unknown as GL);
      rendererRef.current = renderer;
      const pace = new FramePace(() => gl.flushEXP());
      const driver = new DemoDriver(
        renderer,
        () => {
          gl.endFrameEXP();
          pace.drew();
        },
        () => ({ width: gl.drawingBufferWidth, height: gl.drawingBufferHeight }),
      );
      driver.update(propsRef.current);
      driverRef.current = driver;
      paceRef.current = pace;
    } catch (e) {
      fail('3D demo setup', e);
      return;
    }
    kick();
  };

  return <GLView style={StyleSheet.absoluteFill} msaaSamples={4} onContextCreate={onContextCreate} />;
}
