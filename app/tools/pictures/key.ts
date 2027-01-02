/** What a demo's picture shows, as a short key: the pose, the camera, the props and the glowing area. When it differs
 *  from the one written with the pictures (assets/demos/keys.json), the picture is of an older version. */
import { frameAt, stillTime, type Clip } from '../../src/demo';
import { HUMAN_DATA } from '../../src/demo/human/data';

/** Raise this when the way demos are drawn changes (src/demo/gl), to have every picture drawn again. */
const LOOK = 1;

export function pictureKey(clip: Clip): string {
  const { body, props } = frameAt(clip, stillTime(clip));
  // Half a centimetre is less than a picture shows.
  const round = (v: unknown): unknown => (typeof v === 'number' ? Math.round(v * 2) : Array.isArray(v) ? v.map(round) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v);
  const joints = Object.entries(body.p)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, p]) => round(p));
  const text = JSON.stringify([LOOK, HUMAN_DATA.length, joints, props.map((p) => round(p.shapes)), clip.spec.view ?? null, clip.spec.focus, clip.spec.ghost ?? null, clip.spec.arrows ?? null, ...(clip.spec.blades ? ['blades'] : [])]);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(36);
}
