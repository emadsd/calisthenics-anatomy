/**
 * Finds the spot on the human's skin for every named place ("the forearm, a third of the way down, at the
 * front") and writes the table src/demo/human/nodes.ts: a triangle and the place in it, so a ball, a hand or
 * a glow stays on that bit of skin however the body bends. Run after build_human.py:
 *   tsx tools/human/skin-nodes.ts
 */
import { writeFileSync } from 'node:fs';
import { madd, type Vec3 } from '../../src/anatomy3d/vec';
import { HUMAN_STRIDE, humanBones, humanMesh, newBoneArray } from '../../src/demo/human';
import { HUMAN_SEGMENTS } from '../../src/demo/human/data';
import { NODE_COLS, NODE_ROWS } from '../../src/demo/human/skin';
import { fk, flatten, rigSurfacePoint } from '../../src/demo/rig';
import type { BodyPart } from '../../src/demo/types';

const TRUNK = ['pelvis', 'lumbar', 'thorax', 'neck', 'girdleR', 'girdleL'];
/** Part → the segments whose skin it is; rays start `from` cm inside the simple shape and end `to` cm outside. */
const PARTS: [BodyPart, { of: string[]; from?: number; to?: number }][] = [
  ['pelvis', { of: [...TRUNK, 'thighR', 'thighL'], from: 9 }],
  ['glutes', { of: [...TRUNK, 'thighR'], from: 10 }],
  ['abdomen', { of: TRUNK, from: 8 }],
  ['chest', { of: TRUNK, from: 8, to: 6 }],
  ['neck', { of: ['neck', 'thorax', 'girdleR', 'girdleL'] }],
  ['head', { of: ['head', 'jaw', 'neck'], from: 7 }],
  ...(['R', 'L'] as const).flatMap((s): [BodyPart, { of: string[]; to?: number }][] => [
    [`upperArm${s}`, { of: [`upperArm1${s}`, `upperArm${s}`, `girdle${s}`, `forearm1${s}`, 'thorax'] }],
    [`forearm${s}`, { of: [`upperArm${s}`, `forearm1${s}`, `forearm${s}`, `hand${s}`] }],
    [`hand${s}`, { of: [`forearm${s}`, `hand${s}`, ...['index', 'middle', 'ring', 'little'].flatMap((f) => [`${f}1${s}`, `${f}2${s}`])] }],
    [`thigh${s}`, { of: [`thigh${s}`, `shank${s}`, 'pelvis'], to: 5 }],
    [`shank${s}`, { of: [`thigh${s}`, `shank${s}`, `foot${s}`], to: 5 }],
    [`foot${s}`, { of: [`shank${s}`, `foot${s}`, `toes${s}`] }],
  ]),
];

const arm = { abd: 28, el: 0, pron: 0, grip: 0 };
const body = fk(flatten({ armR: arm, armL: arm, legR: { abd: 6 }, legL: { abd: 6 } }));
const { vertices: V, indices, vertexCount: n } = humanMesh();
const B = humanBones(body, newBoneArray());
const pos = new Float32Array(n * 3);
const seg: string[] = [];
for (let i = 0; i < n; i++) {
  const o = i * HUMAN_STRIDE;
  let best = -1;
  let bone = 0;
  for (let j = 0; j < 4; j++) {
    const w = V[o + 10 + j]!;
    const b = V[o + 6 + j]! * 12;
    if (w > best) {
      best = w;
      bone = V[o + 6 + j]!;
    }
    for (let k = 0; k < 3; k++) pos[i * 3 + k]! += w * (B[b + k * 4]! * V[o]! + B[b + k * 4 + 1]! * V[o + 1]! + B[b + k * 4 + 2]! * V[o + 2]! + B[b + k * 4 + 3]!);
  }
  seg.push(V[o + 14]! > 0 ? 'eye' : HUMAN_SEGMENTS[bone]!);
}

interface Hit {
  t: number;
  tri: number;
  a: number;
  b: number;
}
/** Where a ray from inside first leaves the skin. */
function exit(tris: number[], o: Vec3, d: Vec3, max: number): Hit | null {
  let best: Hit | null = null;
  for (const tri of tris) {
    const a = indices[tri * 3]! * 3;
    const b = indices[tri * 3 + 1]! * 3;
    const c = indices[tri * 3 + 2]! * 3;
    const e1 = [pos[b]! - pos[a]!, pos[b + 1]! - pos[a + 1]!, pos[b + 2]! - pos[a + 2]!] as const;
    const e2 = [pos[c]! - pos[a]!, pos[c + 1]! - pos[a + 1]!, pos[c + 2]! - pos[a + 2]!] as const;
    const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]] as const;
    const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2];
    if (det > -1e-9) continue; // not leaving through this face
    const f = 1 / det;
    const s = [o[0] - pos[a]!, o[1] - pos[a + 1]!, o[2] - pos[a + 2]!] as const;
    const u = f * (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]);
    if (u < 0 || u > 1) continue;
    const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]] as const;
    const v = f * (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]);
    if (v < 0 || u + v > 1) continue;
    const t = f * (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]);
    if (t > 1e-6 && t < (best?.t ?? max)) best = { t, tri, a: 1 - u - v, b: u };
  }
  return best;
}

/** The human's face sits lower on the skull than the mannequin's, so the head has its own rays: s runs from the
 *  crown to the chin (level rays below the hairline, fanning up over the crown). */
const CROWN = 8;
const CHIN = -15.4;
function headRay(s: number, deg: number): { from: Vec3; dir: Vec3 } {
  const c = body.p.headC;
  const a = (deg * Math.PI) / 180;
  const y = CROWN + (CHIN - CROWN) * s;
  const level = 0.3;
  const up = s < level ? Math.cos((s / level) * (Math.PI / 2)) : 0;
  const flat = Math.sqrt(1 - up * up);
  const at = s < level ? CROWN + (CHIN - CROWN) * level : y;
  return { from: [c[0], c[1] + at, c[2] - 1.2 + Math.max(0, -8 - at) * 0.35], dir: [-Math.sin(a) * flat, up, Math.cos(a) * flat] };
}

const out = Buffer.alloc(PARTS.length * NODE_ROWS * NODE_COLS * 4);
PARTS.forEach(([part, { of, from, to = 4.5 }], at) => {
  const mine = new Set(of);
  const tris: number[] = [];
  for (let i = 0; i < indices.length / 3; i++) if ([0, 1, 2].some((k) => mine.has(seg[indices[i * 3 + k]!]!))) tris.push(i);
  const hits: (Hit | null)[] = [];
  const aim: { pos: Vec3; n: Vec3; L: number }[] = [];
  for (let i = 0; i < NODE_ROWS; i++)
    for (let k = 0; k < NODE_COLS; k++) {
      const s = i / (NODE_ROWS - 1);
      const deg = (k * 360) / NODE_COLS;
      if (part === 'head') {
        const { from: o, dir } = headRay(s, deg);
        hits.push(exit(tris, o, dir, 20));
        aim.push({ pos: madd(o, dir, 9), n: dir, L: 9 });
        continue;
      }
      const { pos: p, n: nn, depth } = rigSurfacePoint(body, { part, s, deg });
      const L = from ?? depth * 0.8;
      const h = exit(tris, madd(p, nn, -L), nn, L + 12);
      // Farther out than `to` is another part's skin (the belly above the pelvis, the arm beside the ribs).
      hits.push(h && h.t - L <= to ? h : null);
      aim.push({ pos: p, n: nn, L });
    }
  // A ray that slips between the fingers, or past the end of the part: the nearest skin to the aimed-at place.
  let far = 0;
  const all = hits.map((h, idx) => {
    if (h) return h;
    const p = aim[idx]!.pos;
    let best: Hit = { t: Infinity, tri: tris[0]!, a: 1, b: 0 };
    for (const tri of tris) {
      const c = [0, 1, 2].map((k) => indices[tri * 3 + k]! * 3);
      const mid = [0, 1, 2].map((j) => (pos[c[0]! + j]! + pos[c[1]! + j]! + pos[c[2]! + j]!) / 3);
      const d = Math.hypot(mid[0]! - p[0], mid[1]! - p[1], mid[2]! - p[2]);
      if (d < best.t) best = { t: d, tri, a: 1 / 3, b: 1 / 3 };
    }
    far = Math.max(far, best.t);
    return best;
  });
  all.forEach((h, k) => {
    const o = (at * NODE_ROWS * NODE_COLS + k) * 4;
    out.writeUInt16LE(h.tri, o);
    out.writeUInt8(Math.round(Math.max(0, Math.min(1, h.a)) * 255), o + 2);
    out.writeUInt8(Math.round(Math.max(0, Math.min(1, h.b)) * 255), o + 3);
  });
  const d = hits.flatMap((h, k) => (h ? [h.t - aim[k]!.L] : []));
  console.log(part.padEnd(10), `rays that missed ${hits.filter((h) => !h).length}/${hits.length}`.padEnd(28), `skin ${Math.min(...d).toFixed(1)} … ${Math.max(...d).toFixed(1)} cm from the simple shape`);
});

const b64 = out.toString('base64').match(/.{1,120}/g)!;
writeFileSync(
  new URL('../../src/demo/human/nodes.ts', import.meta.url),
  `/**
 * ⚙ Generated by tools/human/skin-nodes.ts — do not edit.
 * Named places on the human's skin: per part ${NODE_ROWS} rows along it (s 0 … 1) × ${NODE_COLS} columns round it (deg 0 … ${360 - 360 / NODE_COLS}), each a
 * triangle of the mesh (uint16) and the weights of its first two corners (uint8 × 2, / 255).
 */
export const SKIN_NODES: { parts: readonly string[]; data: string } = {
  parts: [${PARTS.map(([p]) => `'${p}'`).join(', ')}],
  data:
${b64.map((l) => `    '${l}'`).join(' +\n')},
};
`,
);
