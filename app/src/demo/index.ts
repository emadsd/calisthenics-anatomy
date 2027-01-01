/** Animated exercise demos — a jointed 3D mannequin drawn as SVG paths (see ARCHITECTURE.md). */
export { prepareClip, frameAt, cueAt, keyAt, keyTimes, stepKeys, stillTime, type Clip, type Frame } from './solve';
export { drawFrame, frameView, svgDocument, svgItems, DEMO_COLORS, type CamView, type DrawItem, type Gradient, type ViewBox } from './draw';
export type { DemoSpec, Tone } from './types';
