/** Axis maths for the charts. Pure, so scripts/check-progress.ts can run it in Node. */

/** Clean steps for seconds (15, 30, 60 …) and for counts. */
export const SECOND_STEPS = [5, 10, 15, 20, 30, 60, 120, 300, 600, 1200, 1800] as const;
export const COUNT_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000] as const;

/** Ticks from 0 to just above `max`, at most five of them. */
export function ticksFor(max: number, steps: readonly number[]): number[] {
  const step = steps.find((s) => max / s <= 4) ?? Math.ceil(max / 4);
  const count = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}

/** Ticks around values that never get near zero (a heart rate): from just below the lowest to just above the highest. */
export function ticksAround(min: number, max: number, steps: readonly number[]): number[] {
  const count = (s: number) => Math.ceil(max / s) - Math.floor(min / s);
  const step = steps.find((s) => count(s) <= 4) ?? Math.ceil((max - min) / 3);
  const from = Math.floor(min / step) * step;
  return Array.from({ length: Math.max(1, Math.ceil(max / step) - Math.floor(min / step)) + 1 }, (_, i) => from + i * step);
}
/** Steps for beats per minute. */
export const BPM_STEPS = [10, 20, 30, 40, 50] as const;

export interface Scale {
  x: (v: number) => number;
  y: (v: number) => number;
}

/** Maps data to pixels inside a plot box. A single x value sits in the middle. */
export function scaleFor(xDomain: readonly [number, number], yDomain: readonly [number, number], box: { left: number; right: number; top: number; bottom: number }): Scale {
  const [x0, x1] = xDomain;
  const [y0, y1] = yDomain;
  return {
    x: (v) => (x1 > x0 ? box.left + ((v - x0) / (x1 - x0)) * (box.right - box.left) : (box.left + box.right) / 2),
    y: (v) => (y1 > y0 ? box.bottom - ((v - y0) / (y1 - y0)) * (box.bottom - box.top) : box.bottom),
  };
}

/** The index of the x value nearest to a touch. */
export function nearest(xs: readonly number[], px: number, scale: Scale): number {
  let best = 0;
  xs.forEach((x, i) => {
    if (Math.abs(scale.x(x) - px) < Math.abs(scale.x(xs[best] as number) - px)) best = i;
  });
  return best;
}

/** A line through the points; `step` holds each value until the next one, then on to `until`. */
export function linePath(points: readonly { x: number; y: number }[], scale: Scale, step = false, until?: number): string {
  const n = (v: number) => v.toFixed(1);
  let d = '';
  points.forEach((p, i) => {
    const x = n(scale.x(p.x));
    const y = n(scale.y(p.y));
    d += i === 0 ? `M${x} ${y}` : step ? `H${x}V${y}` : `L${x} ${y}`;
  });
  if (step && until !== undefined && points.length) d += `H${n(scale.x(until))}`;
  return d;
}
