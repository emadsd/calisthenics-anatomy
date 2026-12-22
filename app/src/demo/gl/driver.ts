/**
 * Runs a demo on the GL renderer: keeps its own clock while playing (smooth, every display frame,
 * no React re-render per frame), draws a still when paused, and reports the time a few times a
 * second so the cue and the step buttons can follow. Used by the app's expo-gl surface and by the
 * web build's canvas, so both run the same loop.
 */
import type { CamView, ViewBox } from '../draw';
import type { Clip } from '../solve';
import { frameAt } from '../solve';
import { scene3d, type RGB } from '../scene3d';
import type { Tone } from '../types';
import type { DemoGLRenderer } from './renderer';

export interface DriverProps {
  clip: Clip;
  view: ViewBox;
  tone: Tone;
  cam: CamView | null;
  mirror: boolean;
  playing: boolean;
  /** The time to show while paused, and to start from when playing starts. */
  time: number;
  speed: number;
  detailHands: boolean;
  background: RGB;
  onTime?: (t: number) => void;
}

const REPORT_MS = 160;

export class DemoDriver {
  private props: DriverProps | null = null;
  private t = 0;
  private last = 0;
  private lastReport = 0;
  private dirty = true;
  private wasPlaying = false;

  constructor(
    private readonly renderer: DemoGLRenderer,
    private readonly present: () => void,
    private readonly size: () => { width: number; height: number },
  ) {}

  update(next: DriverProps): void {
    const prev = this.props;
    this.props = next;
    if (!next.playing || !this.wasPlaying || prev?.clip !== next.clip) this.t = next.time;
    if (next.playing && !this.wasPlaying) this.last = 0;
    this.wasPlaying = next.playing;
    this.dirty = true;
  }

  /** True while there's something to draw (playing, or a change since the last frame). */
  get busy(): boolean {
    return !!this.props && (this.props.playing || this.dirty);
  }

  /** One display frame. Throws if drawing fails (the surface falls back to the 2D drawing). */
  frame(nowMs: number): boolean {
    const p = this.props;
    if (!p) return false;
    if (p.playing) {
      const dt = this.last ? Math.min((nowMs - this.last) / 1000, 0.1) : 0;
      this.last = nowMs;
      this.t = (this.t + dt * p.speed) % p.clip.duration;
      this.dirty = true;
      if (p.onTime && nowMs - this.lastReport >= REPORT_MS) {
        this.lastReport = nowMs;
        p.onTime(this.t);
      }
    }
    if (!this.dirty) return false;
    this.dirty = false;
    const { width, height } = this.size();
    if (width < 2 || height < 2) return false;
    const frame = frameAt(p.clip, this.t);
    const scene = scene3d(p.clip, frame, this.t, p.tone, { cam: p.cam ?? undefined, detailHands: p.detailHands });
    this.renderer.render(scene, p.view, { width, height, mirror: p.mirror, background: p.background });
    this.present();
    return true;
  }
}
