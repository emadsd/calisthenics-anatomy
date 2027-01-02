/**
 * Exercise-demo QA, on the body as the app draws it (the skinned human, src/demo/human), over every demo's
 * whole loop. Every exercise and every test has a demo, its cues fit on screen, and in it
 *   · nothing goes through the floor, a ball, a roller, a bench or a wall
 *   · hands, feet and knees that hold a place stay on it, and planted palms point their fingers the right way
 *   · hands, a bar and dumbbells don't go into the trunk, the head or the legs
 *   · shoulders and wrists stay within what a joint can do
 *   · nothing jumps from one frame to the next, and a jump goes up and comes down without stopping in the air.
 * Its two pictures (tools/pictures) exist and show it as it is now.
 * Small excesses are warnings; what a person would see as a mistake is an error. Run: npm run check:demos
 * (npm run check:demos -- id,id for some of them alone).
 */
import { existsSync, readFileSync } from 'node:fs';
import { dataset } from '../src/data';
import { BLADES, DEMOS, TEST_DEMOS } from '../src/data/seed/demos';
import { frameAt, keyAt, keyTimes, prepareClip, stepKeys, type Clip } from '../src/demo';
import { endDistance, type End } from '../src/demo/contact';
import { newBoneArray, humanBones } from '../src/demo/human';
import { SKIN_PARTS, skinOf } from '../src/demo/human/skin';
import { bodyPrims, type Body, type Prim } from '../src/demo/rig';
import { jointPoint, type PropShape } from '../src/demo/solve';
import { pictureKey } from '../tools/pictures/key';

type V3 = readonly [number, number, number];

const MAX_CUE = 52;
/** The step buttons under a demo fit on one line of a narrow phone. */
const MAX_STEPS = 9;
/** [warn, error] — cm, degrees or cm per second. */
const LIMIT = {
  floor: [1.6, 3.6],
  float: [2.5, 5],
  prop: [5, 9],
  iron: [1.5, 3.5],
  band: [3.5, 5],
  askew: [12, 20],
  circle: [2.5, 5],
  contact: [2.6, 5],
  trunk: [5, 8.5],
  fingers: [50, 75],
  shoulder: [2, 6],
  wrist: [116, 125],
  speed: [300, 420],
  jolt: [230, 330],
} as const;
/** Moves done as fast as they go: a jump throws the hands at 5–6 m/s, and feet stop when they land. */
const FAST = { speed: [600, 680], jolt: [420, 500] } as const;
const FAST_ONES = new Set<string>(['as_burpees_2min', ...dataset.exercises.flatMap((e) => (e.category !== 'release' && e.trains.some((q) => q === 'power' || q === 'cardio') ? [e.id] : []))]);
const isFast = (id: string): boolean => FAST_ONES.has(id);
/** What a bar or a dumbbell must stay out of: all but the arms that hold it. */
const ARM_PART = /^(upperArm|forearm|hand)/;
/** Positions that are the point of the exercise, although a shoulder or a palm rarely goes there. */
const BEHIND_IS_THE_EXERCISE = new Set(['ex_mob_reverse_tabletop', 'ex_str_bench_dip', 'ex_flex_bench_shoulder_extension', 'ex_flex_german_hang_feet_down', 'ex_mix_skin_the_cat', 'ex_mix_crab_reach']);
const FINGERS_ELSEWHERE = new Set(['ex_mob_wrist_flexion_rocks', 'ex_mob_reverse_tabletop', 'ex_flex_deep_dip_hold' /* along the bars */]);

const errors: string[] = [];
const warnings: string[] = [];
const only = process.argv[2] ? new Set(process.argv[2].split(',')) : undefined;

const ids = new Set(dataset.exercises.map((e) => e.id));
for (const e of dataset.exercises) if (!DEMOS[e.id]) errors.push(`${e.id}: no demo`);
for (const id of Object.keys(DEMOS)) if (!ids.has(id as never)) errors.push(`${id}: demo for an unknown exercise`);
// The guided check shows a demo for every movement question and every self-test.
const testIds = new Set<string>([...dataset.provocations.map((t) => t.id), ...dataset.assessments.map((a) => a.id)]);
for (const id of testIds) if (!TEST_DEMOS[id]) errors.push(`${id}: no demo for the guided check`);
for (const id of Object.keys(TEST_DEMOS)) if (!testIds.has(id)) errors.push(`${id}: check demo for an unknown test`);

// The shoulder blades show through the skin where an exercise trains what moves them, and nowhere else.
const BLADE_MUSCLES = new Set(['mus_serratus_anterior', 'mus_upper_trapezius', 'mus_middle_trapezius', 'mus_lower_trapezius', 'mus_rhomboids', 'mus_levator_scapulae', 'mus_pectoralis_minor']);
const movesBlades = (clip: Clip): boolean => clip.keys.some((k) => ['armR', 'armL'].some((a) => Math.abs(k.flat[`${a}.pro`] ?? 0) >= 2 || Math.abs(k.flat[`${a}.elev`] ?? 0) >= 3));
for (const e of dataset.exercises) {
  const demo = DEMOS[e.id];
  const about = !!demo && movesBlades(prepareClip(demo)) && e.targets.structureIds.slice(0, 2).some((id) => BLADE_MUSCLES.has(id));
  if (about !== BLADES.includes(e.id)) errors.push(`${e.id}: ${about ? 'is' : 'isn’t'} about the shoulder blades — BLADES in src/data/seed/demos/index.ts`);
}

const D = 180 / Math.PI;
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Column i of a 3×3 matrix (row-major): 0 left, 1 up, 2 front in a segment's own frame. */
const axis = (M: readonly number[], i: 0 | 1 | 2): V3 => [M[i] as number, M[3 + i] as number, M[6 + i] as number];

/** How deep a point is inside a simple shape (cm; negative = outside). */
function depthIn(pr: Prim, p: V3): number {
  if (pr.k === 'sph') return pr.r - Math.hypot(p[0] - pr.c[0], p[1] - pr.c[1], p[2] - pr.c[2]);
  if (pr.k === 'cap') return capsule(pr.a, pr.b, pr.ra, pr.rb, p);
  let rho = 0;
  let least = Infinity;
  for (const a of pr.ax) {
    const l2 = dot(a, a);
    const q = ((p[0] - pr.c[0]) * a[0] + (p[1] - pr.c[1]) * a[1] + (p[2] - pr.c[2]) * a[2]) / l2;
    rho += q * q;
    least = Math.min(least, Math.sqrt(l2));
  }
  return (1 - Math.sqrt(rho)) * least;
}
function capsule(a: V3, b: V3, ra: number, rb: number, p: V3): number {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const q: V3 = [p[0] - a[0], p[1] - a[1], p[2] - a[2]];
  const t = Math.min(1, Math.max(0, dot(q, d) / (dot(d, d) || 1e-6)));
  return ra + (rb - ra) * t - Math.hypot(q[0] - d[0] * t, q[1] - d[1] * t, q[2] - d[2] * t);
}
function depthInProp(s: PropShape, p: V3): number {
  if (s.k === 'sph') return s.r - Math.hypot(p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]);
  if (s.k === 'cap') return capsule(s.a, s.b, s.r, s.r, p);
  if (s.k === 'disc') {
    const q: V3 = [p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]];
    const along = dot(q, s.n);
    return Math.min(s.h - Math.abs(along), s.r - Math.sqrt(Math.max(0, dot(q, q) - along * along)));
  }
  if (s.k !== 'box') return -Infinity;
  let d = Infinity;
  for (const i of [0, 1, 2] as const) d = Math.min(d, (s.half[i] as number) - Math.abs(dot([p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]], axis(s.R, i))));
  return d;
}

/** How far past the face of a wall a point is — right through it, not only as deep as the wall is thick. */
function pastWall(s: PropShape, p: V3): number {
  if (s.k !== 'box') return -Infinity;
  const d: V3 = [p[0] - s.c[0], p[1] - s.c[1], p[2] - s.c[2]];
  if (Math.abs(dot(d, axis(s.R, 0))) > s.half[0] || Math.abs(dot(d, axis(s.R, 1))) > s.half[1]) return -Infinity;
  return dot(d, axis(s.R, 2)) + s.half[2];
}

/** Fingers of a palm planted on something level: 0 = where the body faces (face down: the head's way), + outward. */
function fingerDirection(clip: Clip, key: number, b: Body, side: 'R' | 'L'): number | null {
  const c = clip.keys[key]?.contacts[`hand${side}`];
  if (!c || c.kind !== 'flat' || Math.abs(clip.surfaces[c.on]?.n[1] ?? 0) < 0.7) return null;
  const [left, up, front] = [axis(b.R.thorax, 0), axis(b.R.thorax, 1), axis(b.R.thorax, 2)];
  // Only over the hands: planks, push-ups, hands and knees. Sitting or lying with a hand beside or behind is free.
  if (front[1] > -0.45) return null;
  const fingers = axis(b.R[`hand${side}`], 1).map((x) => -x) as unknown as V3;
  const h = Math.hypot(up[0], up[2]) || 1;
  const l = Math.hypot(left[0], left[2]) || 1;
  const out = side === 'R' ? -1 : 1;
  return Math.atan2(out * dot(fingers, [left[0] / l, 0, left[2] / l]), dot(fingers, [up[0] / h, 0, up[2] / h])) * D;
}

// The pictures: read as text, since only the app's bundler can load what the module names.
const pictureKeys = (existsSync('assets/demos/keys.json') ? JSON.parse(readFileSync('assets/demos/keys.json', 'utf8')) : {}) as Record<string, string>;
const pictureModule = readFileSync('src/components/exercise/pictures.ts', 'utf8');
const outdated: string[] = [];

let frames = 0;
let checkedKeys = 0;
const bones = newBoneArray();

for (const [id, spec] of [...Object.entries(DEMOS), ...Object.entries(TEST_DEMOS)]) {
  if (!spec || (only && !only.has(id))) continue;
  let clip: Clip;
  try {
    clip = prepareClip(spec);
  } catch (err) {
    errors.push(`${id}: ${(err as Error).message}`);
    continue;
  }
  // ── The spec itself ──
  if (clip.duration < 2 || clip.duration > 20) warnings.push(`${id}: loop is ${clip.duration.toFixed(1)} s`);
  spec.keys.forEach((k, i) => {
    if (!k.cue) warnings.push(`${id}: key ${i} has no cue`);
    if (((k.pose.air ?? 0) > 0 || (k.pose.lift ?? 0) > 0) && k.hold) errors.push(`${id}: key ${i} stops in the air`);
    if (k.cue && k.cue.length > MAX_CUE) errors.push(`${id}: key ${i} cue is ${k.cue.length} chars (max ${MAX_CUE}): "${k.cue}"`);
  });
  if (stepKeys(clip).length > MAX_STEPS) errors.push(`${id}: ${stepKeys(clip).length} steps to stop at (at most ${MAX_STEPS}): say the same over moves that belong together`);
  if (!spec.focus.length) errors.push(`${id}: no focus area`);
  if (spec.ghost !== undefined && !(spec.ghost >= 0 && spec.ghost < spec.keys.length)) errors.push(`${id}: ghost key ${spec.ghost} doesn't exist`);
  for (const a of spec.arrows ?? []) {
    for (const k of a.keys ?? []) if (!(k >= 0 && k < spec.keys.length)) errors.push(`${id}: arrow shown on key ${k}, which doesn't exist`);
    if (Math.hypot(...a.dir) < 1e-6) errors.push(`${id}: arrow with no direction`);
  }

  // ── Its pictures ──
  if (![`assets/demos/still/${id}.webp`, `assets/demos/thumb/${id}.webp`].every((f) => existsSync(f)) || !pictureModule.includes(`  ${id}: picture(`))
    errors.push(`${id}: no picture — node tools/pictures/render.mjs ${id}`);
  else if (pictureKeys[id] !== pictureKey(clip)) outdated.push(id);

  // ── The motion ──
  const worst = new Map<string, { over: number; amount: number; t: number; say: string }>();
  /** Keeps the worst moment of each kind of fault. `say` gets the amount in place of %. */
  const note = (kind: keyof typeof LIMIT, amount: number, t: number, say: string) => {
    const [fine, most] = (kind === 'speed' || kind === 'jolt') && isFast(id) ? FAST[kind] : LIMIT[kind];
    if (amount <= fine) return;
    const w = worst.get(kind);
    if (!w || amount > w.amount) worst.set(kind, { over: amount - most, amount, t, say });
  };

  let before: Body | null = null;
  let speedBefore: Partial<Record<string, V3>> = {};
  const count = Math.round(clip.duration * 60);
  let broken = false;
  for (let f = 0; f <= count && !broken; f++) {
    const t = (f / 60) % clip.duration;
    const b = frameAt(clip, t).body;
    frames++;
    const speeds: Partial<Record<string, V3>> = {};
    for (const [joint, p] of Object.entries(b.p) as [string, V3][]) {
      if (!p.every(Number.isFinite)) {
        errors.push(`${id}: non-finite ${joint} at ${t.toFixed(2)} s`);
        broken = true;
        break;
      }
      const q = before?.p[joint as keyof Body['p']];
      if (!q) continue;
      const v: V3 = [(p[0] - q[0]) * 60, (p[1] - q[1]) * 60, (p[2] - q[2]) * 60];
      note('speed', Math.hypot(...v), t, `${joint} moves at % cm/s`);
      const u = speedBefore[joint];
      if (u) note('jolt', Math.hypot(v[0] - u[0], v[1] - u[1], v[2] - u[2]), t, `${joint} jolts (% cm/s in one frame)`);
      speeds[joint] = v;
    }
    before = b;
    speedBefore = speeds;
  }
  if (broken) continue;

  // ── The body, eight times a second ──
  const steps = Math.max(12, Math.round(clip.duration * 8));
  for (let i = 0; i < steps; i++) {
    const t = (clip.duration * i) / steps;
    const fr = frameAt(clip, t);
    const b = fr.body;
    const skin = skinOf(b);
    if (spec.ground !== 'none') {
      let lowest = Infinity;
      for (const part of SKIN_PARTS) {
        const y = skin.low(part);
        lowest = Math.min(lowest, y);
        note('floor', -y, t, `${part} is % cm through the floor`);
      }
      if (!spec.supportY && !fr.props.some((p) => p.minY < 1)) note('float', lowest - (b.pose.air ?? 0), t, 'the body floats % cm above the floor');
    }
    const all = bodyPrims(b);
    for (const pr of fr.props) {
      const { kind } = pr.spec;
      // A band runs over the body, never through it. (Hands and feet hold its ends.)
      if (kind === 'band')
        for (const s of pr.shapes) {
          if (s.k !== 'line') continue;
          const pts = s.closed ? [...s.pts, s.pts[0]!] : s.pts;
          for (let k = 0; k + 1 < pts.length; k++) {
            const [from, to] = [pts[k]!, pts[k + 1]!];
            const n = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / 3);
            for (let j = 0; j <= n; j++) {
              const at = from.map((x, i) => x + ((to[i]! - x) * j) / Math.max(1, n)) as unknown as V3;
              // An arm that holds it may press on it a little.
              for (const p of all) if (!/^(hand|foot|toes)/.test(p.part)) note('band', depthIn(p, at) - (ARM_PART.test(p.part) ? 1.2 : 0), t, `the band goes % cm into the ${p.part}`);
            }
          }
        }
      // One straight bar in both hands: each has to hold it square. And the end of a landmine goes round its holder.
      if (kind === 'barbell') for (const side of ['R', 'L'] as const) note('askew', Math.acos(Math.min(1, Math.abs(dot(axis(b.R[`hand${side}`], 0), pr.axis!.dir)))) * D, t, `hand${side} holds the bar % ° askew`);
      if (pr.spec.kind === 'landmine') {
        const hand = jointPoint(b, pr.spec.hold);
        note('circle', Math.hypot(hand[0] - pr.axis!.c[0], hand[1] - pr.axis!.c[1], hand[2] - pr.axis!.c[2]), t, 'the hands are % cm off the end of the bar');
      }
      if (kind === 'band' || kind === 'cuff' || (kind === 'dumbbell' && !pr.spec.heavy)) continue;
      const held = kind === 'bar' || kind === 'dumbbell' || kind === 'goblet' || kind === 'barbell' || kind === 'landmine' || kind === 'hung';
      for (const part of SKIN_PARTS) {
        if (held && ARM_PART.test(part)) continue;
        const pts = skin.points(part);
        for (let k = 0; k < pts.length; k += 3) {
          const p: V3 = [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number];
          for (const s of pr.shapes) note(held ? 'iron' : 'prop', kind === 'wall' ? pastWall(s, p) : depthInProp(s, p), t, `${part} is % cm inside the ${kind === 'goblet' ? 'dumbbell' : kind}`);
        }
      }
    }
    const prims = all.filter((p) => p.part === 'chest' || p.part === 'abdomen' || p.part === 'pelvis' || p.part === 'head' || p.part === 'neck');
    for (const side of ['R', 'L'] as const) {
      const pts = skin.points(`hand${side}`);
      for (let k = 0; k < pts.length; k += 3) for (const pr of prims) note('trunk', depthIn(pr, [pts[k] as number, pts[k + 1] as number, pts[k + 2] as number]), t, `hand${side} goes % cm into the ${pr.part}`);
      const bend = Math.acos(Math.min(1, Math.max(-1, dot(axis(b.R[`forearm${side}`], 1), axis(b.R[`hand${side}`], 1))))) * D;
      note('wrist', bend, t, `wrist${side} bends %°`);
      // Behind the chest: far by the side, less with the arm raised.
      if (!BEHIND_IS_THE_EXERCISE.has(id)) {
        const d = axis(b.R[`upperArm${side}`], 1).map((x) => -x) as unknown as V3;
        const back = -dot(d, axis(b.R.thorax, 2));
        const hang = Math.min(1, Math.max(0, (-dot(d, axis(b.R.thorax, 1)) - 0.1) / 0.5));
        const allowed = 0.72 + 0.2 * hang;
        note('shoulder', (Math.asin(Math.min(1, back)) - Math.asin(allowed)) * D, t, `the ${side === 'R' ? 'right' : 'left'} arm points %° further behind the chest than a shoulder goes`);
      }
    }
    // Ends that hold a place from one key to the next stay on it.
    const { index } = keyAt(clip, t);
    const now = clip.keys[index]?.contacts ?? {};
    const last = clip.keys[(index + clip.keys.length - 1) % clip.keys.length]?.contacts ?? {};
    for (const [end, c] of Object.entries(now)) {
      const surface = c && clip.surfaces[c.on];
      if (!surface || last[end as End]?.on !== c.on) continue;
      if (end.startsWith('hand') && now[`forearm${end.slice(-1)}` as End]) continue;
      const d = endDistance(b, end as End, surface);
      note('contact', Math.abs(d), t, `${end} is % cm ${d > 0 ? 'off' : 'inside'} what it rests on`);
    }
  }
  keyTimes(clip).forEach((t, k) => {
    const { body } = frameAt(clip, t);
    humanBones(body, bones);
    if (!bones.every(Number.isFinite)) errors.push(`${id}: human body bones not finite at key ${k}`);
    checkedKeys++;
    if (FINGERS_ELSEWHERE.has(id)) return;
    for (const side of ['R', 'L'] as const) {
      const a = fingerDirection(clip, k, body, side);
      if (a !== null) note('fingers', Math.abs(a), t, `the planted hand${side} points its fingers %° to the side`);
    }
  });
  for (const w of worst.values()) (w.over > 0 ? errors : warnings).push(`${id}: ${w.say.replace('%', w.amount.toFixed(w.amount < 20 ? 1 : 0))} (${w.t.toFixed(1)} s)`);
}

if (outdated.length) warnings.push(`pictures of an older version — node tools/pictures/render.mjs ${outdated.length > 20 ? '' : outdated.join(',')} (${outdated.length})`);
const unique = (list: string[]) => [...new Set(list)];
for (const w of unique(warnings)) console.warn(`⚠ ${w}`);
for (const e of unique(errors)) console.error(`✖ ${e}`);
console.log(
  `${Object.keys(DEMOS).length} drill demos · ${Object.keys(TEST_DEMOS).length} check demos (${testIds.size} tests) · ${frames} frames, ${checkedKeys} key poses on the human body · ${unique(errors).length} errors · ${unique(warnings).length} warnings`,
);
if (errors.length) process.exit(1);
