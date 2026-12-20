/**
 * Layer draping. Deep forms are built first and stamp their height above the base body into a
 * per-segment height field; more superficial forms then sit on top of that field. This is what
 * makes the trapezius lie over the supraspinatus or the gastrocnemius over the soleus without
 * hand-tuning every offset.
 */
import type { SegmentId } from '../domain/schema';
import { frameOf, projectRadial, radiiAt, SEGMENT_IDS, segmentRange } from './body';
import type { MeshData } from './mesh';
import { clamp, type Vec3 } from './vec';

const CELL_CM = 0.8;

interface Grid {
  s0: number;
  ds: number;
  rows: number;
  cols: number;
  h: Float32Array;
}

export class DrapeMap {
  private readonly grids = new Map<SegmentId, Grid>();

  constructor() {
    for (const seg of SEGMENT_IDS) {
      const [s0, s1] = segmentRange(seg);
      const len = frameOf(seg).len;
      const rows = Math.max(2, Math.ceil(((s1 - s0) * len) / CELL_CM) + 1);
      const mid = radiiAt(seg, (s0 + s1) / 2);
      const r = (mid.f + mid.b + mid.l + mid.m) / 4;
      const cols = clamp(Math.round((2 * Math.PI * r) / CELL_CM), 16, 140);
      this.grids.set(seg, { s0, ds: (s1 - s0) / (rows - 1), rows, cols, h: new Float32Array(rows * cols) });
    }
  }

  private cell(g: Grid, s: number, deg: number): { r: number; c: number; fr: number; fc: number } {
    const rf = clamp((s - g.s0) / g.ds, 0, g.rows - 1);
    const cf = ((((deg % 360) + 360) % 360) / 360) * g.cols;
    const r = Math.min(g.rows - 2, Math.floor(rf));
    const c = Math.floor(cf) % g.cols;
    return { r, c, fr: rf - r, fc: cf - Math.floor(cf) };
  }

  /** Raise the field to at least `h` around (s, deg). */
  splat(seg: SegmentId, s: number, deg: number, h: number): void {
    const g = this.grids.get(seg);
    if (!g || h <= 0) return;
    const { r, c } = this.cell(g, s, deg);
    for (let dr = -1; dr <= 2; dr++) {
      const rr = r + dr;
      if (rr < 0 || rr >= g.rows) continue;
      for (let dc = -1; dc <= 2; dc++) {
        const cc = (c + dc + g.cols) % g.cols;
        const i = rr * g.cols + cc;
        if ((g.h[i] as number) < h) g.h[i] = h;
      }
    }
  }

  /** Bilinear height of the field at (s, deg). */
  sample(seg: SegmentId, s: number, deg: number): number {
    const g = this.grids.get(seg);
    if (!g) return 0;
    const { r, c, fr, fc } = this.cell(g, s, deg);
    const c2 = (c + 1) % g.cols;
    const at = (rr: number, cc: number) => g.h[rr * g.cols + cc] as number;
    const top = at(r, c) * (1 - fc) + at(r, c2) * fc;
    const bot = at(r + 1, c) * (1 - fc) + at(r + 1, c2) * fc;
    return top * (1 - fr) + bot * fr;
  }

  /** Stamp every vertex of a mesh that stands proud of the base surface (blobs, odd forms). */
  splatMesh(mesh: MeshData, home: SegmentId): void {
    const p = mesh.positions;
    for (let v = 0; v < p.length; v += 3) {
      const X: Vec3 = [p[v] as number, p[v + 1] as number, p[v + 2] as number];
      const pr = projectRadial(home, X);
      const h = (X[0] - pr.p[0]) * pr.n[0] + (X[1] - pr.p[1]) * pr.n[1] + (X[2] - pr.p[2]) * pr.n[2];
      if (h > 0) this.splat(home, pr.s, pr.deg, h);
    }
  }
}
