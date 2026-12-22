/**
 * Exercise-demo QA: every exercise has a demo, and every demo solves to a sane pose over its whole
 * loop — no NaNs, nothing through the floor, planted hands/feet stay planted, cues fit on screen —
 * and the 3D human body (src/demo/human) follows every key pose: finite bone matrices, its lowest
 * point near the mannequin's floor contact. Run: npm run check:demos
 */
import { dataset } from '../src/data';
import { DEMOS, TEST_DEMOS } from '../src/data/seed/demos';
import { frameAt, keyTimes, prepareClip } from '../src/demo';
import { HUMAN_STRIDE, humanBones, humanMesh, newBoneArray } from '../src/demo/human';
import { bodyPrims, primMinY } from '../src/demo/rig';
import type { Limb } from '../src/demo/types';

const errors: string[] = [];
const warnings: string[] = [];
const MAX_CUE = 52;

const ids = new Set(dataset.exercises.map((e) => e.id));
for (const e of dataset.exercises) if (!DEMOS[e.id]) errors.push(`${e.id}: no demo`);
for (const id of Object.keys(DEMOS)) if (!ids.has(id as never)) errors.push(`${id}: demo for an unknown exercise`);
// The guided check shows a demo for every movement question and every self-test.
const testIds = new Set<string>([...dataset.provocations.map((t) => t.id), ...dataset.assessments.map((a) => a.id)]);
for (const id of testIds) if (!TEST_DEMOS[id]) errors.push(`${id}: no demo for the guided check`);
for (const id of Object.keys(TEST_DEMOS)) if (!testIds.has(id)) errors.push(`${id}: check demo for an unknown test`);

let frames = 0;
// The skinned human at each key pose: its lowest point (y) given the bone matrices.
const human = humanMesh();
const bones = newBoneArray();
function humanMinY(): number {
  const V = human.vertices;
  let min = Infinity;
  for (let i = 0; i < human.vertexCount; i++) {
    const o = i * HUMAN_STRIDE;
    let y = 0;
    for (let j = 0; j < 4; j++) {
      const w = V[o + 10 + j] as number;
      if (w <= 0) continue;
      const b = (V[o + 6 + j] as number) * 12;
      y += w * ((bones[b + 4] as number) * (V[o] as number) + (bones[b + 5] as number) * (V[o + 1] as number) + (bones[b + 6] as number) * (V[o + 2] as number) + (bones[b + 7] as number));
    }
    if (y < min) min = y;
  }
  return min;
}
let humanKeys = 0;
let gapLo = 0;
let gapHi = 0;
for (const [id, spec] of [...Object.entries(DEMOS), ...Object.entries(TEST_DEMOS)]) {
  if (!spec) continue;
  let clip;
  try {
    clip = prepareClip(spec);
  } catch (err) {
    errors.push(`${id}: ${(err as Error).message}`);
    continue;
  }
  if (clip.duration < 2 || clip.duration > 20) warnings.push(`${id}: loop is ${clip.duration.toFixed(1)} s`);
  spec.keys.forEach((k, i) => {
    if (!k.cue) warnings.push(`${id}: key ${i} has no cue`);
    else if (k.cue.length > MAX_CUE) errors.push(`${id}: key ${i} cue is ${k.cue.length} chars (max ${MAX_CUE}): "${k.cue}"`);
  });
  if (!spec.focus.length) errors.push(`${id}: no focus area`);
  if (spec.ghost !== undefined && !(spec.ghost >= 0 && spec.ghost < spec.keys.length)) errors.push(`${id}: ghost key ${spec.ghost} doesn't exist`);
  for (const a of spec.arrows ?? []) {
    for (const k of a.keys ?? []) if (!(k >= 0 && k < spec.keys.length)) errors.push(`${id}: arrow shown on key ${k}, which doesn't exist`);
    if (Math.hypot(...a.dir) < 1e-6) errors.push(`${id}: arrow with no direction`);
  }

  let worstFloor = 0;
  let worstPart = '';
  let worstLock = 0;
  let worstLockLimb = '';
  const steps = 48;
  for (let i = 0; i < steps; i++) {
    const t = (clip.duration * i) / steps;
    const fr = frameAt(clip, t);
    frames++;
    for (const p of Object.values(fr.body.p))
      if (!p.every(Number.isFinite)) {
        errors.push(`${id}: non-finite joint at t=${t.toFixed(2)}`);
        break;
      }
    if (spec.ground !== 'none') {
      for (const pr of bodyPrims(fr.body)) {
        const y = primMinY(pr) - (spec.supportY && spec.support?.length ? 0 : 0);
        if (y < worstFloor) {
          worstFloor = y;
          worstPart = pr.part;
        }
      }
    }
    for (const limb of spec.lock ?? []) {
      const target = clip.ref.locks[limb as Limb];
      if (!target) continue;
      const side = limb.endsWith('R') ? 'R' : 'L';
      const end = limb.startsWith('arm') ? fr.body.p[`wrist${side}`] : fr.body.p[`ankle${side}`];
      const d = Math.hypot(end[0] - target.pos[0], end[1] - target.pos[1], end[2] - target.pos[2]);
      if (d > worstLock) {
        worstLock = d;
        worstLockLimb = limb;
      }
    }
  }
  // The human body at each key: finite bones, and on the floor where the mannequin is.
  for (const [k, t] of keyTimes(clip).entries()) {
    const body = frameAt(clip, t).body;
    humanBones(body, bones);
    if (!bones.every(Number.isFinite)) {
      errors.push(`${id}: human body bones not finite at key ${k}`);
      continue;
    }
    humanKeys++;
    if (spec.ground === 'none') continue;
    const gap = humanMinY() - Math.min(...bodyPrims(body).map(primMinY));
    gapLo = Math.min(gapLo, gap);
    gapHi = Math.max(gapHi, gap);
    if (gap > 6) warnings.push(`${id}: the human body floats ${gap.toFixed(1)} cm above the floor at key ${k}`);
    else if (gap < -8) warnings.push(`${id}: the human body sinks ${(-gap).toFixed(1)} cm into the floor at key ${k}`);
  }

  if (worstFloor < -4) errors.push(`${id}: ${worstPart} goes ${(-worstFloor).toFixed(1)} cm through the floor`);
  else if (worstFloor < -1.5) warnings.push(`${id}: ${worstPart} dips ${(-worstFloor).toFixed(1)} cm into the floor`);
  if (worstLock > 2.5) errors.push(`${id}: planted ${worstLockLimb} drifts ${worstLock.toFixed(1)} cm (out of reach)`);
  else if (worstLock > 1) warnings.push(`${id}: planted ${worstLockLimb} drifts ${worstLock.toFixed(1)} cm`);
}

for (const w of warnings) console.warn(`⚠ ${w}`);
for (const e of errors) console.error(`✖ ${e}`);
console.log(`human body: ${humanKeys} key poses skinned · lowest point within ${gapLo.toFixed(1)}…+${gapHi.toFixed(1)} cm of the mannequin's floor contact`);
console.log(
  `${Object.keys(DEMOS).length} drill demos · ${Object.keys(TEST_DEMOS).length} check demos (${testIds.size} tests) · ${frames} frames solved · ${errors.length} errors · ${warnings.length} warnings`,
);
if (errors.length) process.exit(1);
