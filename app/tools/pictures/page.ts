/** Runs in a headless browser (render.mjs): draws every demo with the app's own 3D renderer, twice. */
import { DEMOS, TEST_DEMOS } from '../../src/data/seed/demos';
import { dataset } from '../../src/data';
import { frameAt, frameView, prepareClip, stillTime, type Tone } from '../../src/demo';
import { DemoGLRenderer } from '../../src/demo/gl/renderer';
import { scene3d } from '../../src/demo/scene3d';
import type { DemoSpec } from '../../src/demo';
import { categoryTone } from '../../src/theme/semantic';
import { pictureKey } from './key';

/** As in the player (ExerciseDemo). */
const BACKGROUND: [number, number, number] = [0x0f / 255, 0x14 / 255, 0x1d / 255];
const STILL = { w: 640, h: 400 };
const THUMB = { w: 396, h: 297 };
/** Drawn this much larger, then scaled down. */
const OVER = 2;

declare global {
  interface Window {
    ids: () => string[];
    picture: (id: string) => { still: string; thumb: string; key: string };
  }
}

const canvas = document.createElement('canvas');
const gl = canvas.getContext('webgl', { alpha: false, antialias: true, preserveDrawingBuffer: true }) as WebGLRenderingContext;
const renderer = new DemoGLRenderer(gl);
const out = document.createElement('canvas');
const categories = new Map<string, Tone>(dataset.exercises.map((e) => [e.id, (categoryTone[e.category] === 'pain' ? 'pain' : categoryTone[e.category] === 'mob' ? 'mob' : 'stab') as Tone]));

window.ids = () => [...Object.keys(DEMOS), ...Object.keys(TEST_DEMOS)];
window.picture = (id) => {
  const spec = (DEMOS as Record<string, DemoSpec | undefined>)[id] ?? (TEST_DEMOS as Record<string, DemoSpec | undefined>)[id];
  if (!spec) throw new Error(`no demo ${id}`);
  const clip = prepareClip(spec);
  const t = stillTime(clip);
  const draw = ({ w, h }: { w: number; h: number }, tight: boolean, quality: number): string => {
    const view = tight ? frameView(clip, w / h, undefined, t) : frameView(clip, w / h);
    canvas.width = w * OVER;
    canvas.height = h * OVER;
    renderer.render(scene3d(clip, frameAt(clip, t), t, categories.get(id) ?? 'stab', { detailHands: view.h < 95 }), view, { width: canvas.width, height: canvas.height, background: BACKGROUND });
    out.width = w;
    out.height = h;
    const c = out.getContext('2d') as CanvasRenderingContext2D;
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    c.drawImage(canvas, 0, 0, w, h);
    return out.toDataURL('image/webp', quality);
  };
  return { still: draw(STILL, false, 0.8), thumb: draw(THUMB, true, 0.78), key: pictureKey(clip) };
};
