/**
 * Demos for the guided check: every movement question (pv_…) and every self-test (as_…).
 * Working side = right; the check mirrors them for a left-sided complaint. Where a self-test is the
 * same movement as a drill, the drill's demo is reused with the test's own cues.
 */
import { arms, flatDorsi, hipsUp, hooklying, key, legs, plank, prone, quadruped, reach, sitChair, sitLong, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { AssessmentId, ProvocationId } from '../../../domain/schema';
import { BENCH_SEAT, HEAD, PUSH_BOTTOM, PUSH_TOP, UPPER, benchUnder } from './common';
import { completeDemos } from './complete';
import { lowerDemos } from './lower';
import { shoulderDemos } from './shoulder';
import { strengthDemos } from './strength';
import { hybridDemos } from './hybrid';
import { trainDemos } from './train';
import { trainMoreDemos } from './trainMore';
import { trainShoulderDemos } from './trainShoulder';
import { trunkDemos } from './trunk';

/** A drill's demo with the test's cues (one per key; undefined keeps the drill's cue). */
function retell(spec: DemoSpec | undefined, cues: (string | undefined)[], over: Partial<DemoSpec> = {}): DemoSpec {
  if (!spec) throw new Error('retell: missing base demo');
  return { ...spec, ...over, keys: spec.keys.map((k, i) => ({ ...k, cue: cues[i] ?? k.cue })) };
}

/** Standing forward fold, knees straight, arms hanging (`fold` at the hips, `round` through the spine). */
const toeTouch = (fold: number, round: number) =>
  stand({ pitch: fold }, legs({ flex: fold, kn: 0, dorsi: flatDorsi(0, fold, fold), abd: 1 }), spine({ flex: round }), { neck: { flex: 12 } }, arms({ flex: fold + round, abd: 5, el: 3, pron: 80 }));

const SEAT: Pick<DemoSpec, 'support' | 'supportY' | 'props'> = { ...BENCH_SEAT, props: [benchUnder()] };
const NECK_CROP = [...HEAD, 'chest', 'abdomen', 'upperArmR', 'upperArmL'] as const;
const dumbbell = (hand: 'R' | 'L' = 'R'): PropSpec => ({ kind: 'dumbbell', hand });

// ─── Shared movements ───────────────────────────────────────────────────────────────────

/** Back of the hand slides up the spine (internal rotation + extension). */
const HAND_UP_BACK: DemoSpec = {
  view: { yaw: 158, elev: 10, crop: [...UPPER] },
  ghost: 0,
  focus: [{ at: sp('upperArmR', 0.08, 20), len: 7, wid: 5 }],
  keys: [
    key(stand({ reachR: reach('pelvis', 0.25, 178, { tool: 'back', elbow: 'out' }) }), 1.2, 0.6, 'Back of the hand on your lower back'),
    key(stand({ reachR: reach('chest', 0.78, 178, { tool: 'back', elbow: 'out' }) }), 2, 1.4, 'Slide it up your spine — how high?'),
    key(stand({ reachR: reach('pelvis', 0.25, 178, { tool: 'back', elbow: 'out' }) }), 1.6, 0.4, 'Then the other side — compare'),
  ],
};

/** Elbows at the sides, forearms turning out (external rotation). */
const TURN_OUT: DemoSpec = {
  view: { yaw: -12, elev: 48, crop: [...UPPER] },
  ghost: 0,
  focus: [{ at: sp('chest', 0.22, 62), len: 8, wid: 6 }],
  keys: [
    key(stand(arms({ abd: 4, el: 90, rot: 0, pron: 90 })), 1.2, 0.6, 'Elbows tucked in, forearms forward'),
    key(stand(arms({ abd: 4, el: 90, rot: 72, pron: 90 })), 1.8, 1.4, 'Turn both forearms out — compare the sides'),
    key(stand(arms({ abd: 4, el: 90, rot: 0, pron: 90 })), 1.4, 0.4, 'and back'),
  ],
};

/** The left knee hugged to the chest, by the left hand on its shin or by both. */
const HUGGED = { flex: 118, kn: 130, dorsi: 0, abd: 4 };
const HUG = reach('shankL', 0.14, 300, { tool: 'palm', elbow: 'out' });
const HUG_BOTH: Pose = { reachL: reach('shankL', 0.14, 60, { tool: 'palm', elbow: 'out' }), reachR: reach('shankL', 0.24, 330, { tool: 'palm', elbow: 'out' }) };
/** Seated, the hands beside the hips on the edge of the bench. */
const BY_THE_HIPS = arms({ flex: -4, abd: 8, el: 24, pron: 100, ext: 46 });
/** Seated, the left foot drawn back under the bench, out of the other leg's way. */
const TUCKED_LEG = { flex: 90, kn: 118, abd: 8, dorsi: -4, toe: 28 };

const sitTall = (...o: Pose[]) => sitChair(...o);

// ─── Movement questions ─────────────────────────────────────────────────────────────────

const provocationDemos: Record<ProvocationId, DemoSpec> = {
  pv_side_raise: {
    view: { yaw: 0, elev: 6, crop: [...UPPER] },
    focus: [{ at: sp('upperArmR', 0.06, 90), len: 8, wid: 6 }],
    gauges: [{ joint: 'shoulderR', plane: 0, ticks: [90], bands: [{ from: 60, to: 120, tone: 'pain' }, { from: 160, to: 180, tone: 'warn' }] }],
    keys: [
      key(stand({ armR: { abd: 6, el: 4, pron: 90, rot: 10 } }), 1, 0.6, 'Arm by your side, thumb forward'),
      key(stand({ armR: { abd: 60, el: 3, pron: 90, rot: 25 } }), 1.2, 0.2, '0–60°: usually easy'),
      key(stand({ armR: { abd: 120, el: 3, pron: 90, rot: 45 } }), 2.2, 0.4, '60–120° (red): your pain here?'),
      key(stand({ armR: { abd: 172, el: 2, pron: 90, rot: 60 } }), 1.4, 0.9, 'Top (amber): only up here?'),
      key(stand({ armR: { abd: 6, el: 4, pron: 90, rot: 10 } }), 3, 0.5, 'Lower slowly — where did it hurt?'),
    ],
  },

  pv_full_can: {
    view: { yaw: -30, elev: 8, crop: [...UPPER] },
    props: [dumbbell()],
    arrows: [{ at: sp('forearmR', 0.6, 0), dir: [0, -1, 0], tone: 'warn', keys: [1] }],
    focus: [{ at: sp('chest', 0.08, 150), len: 8, wid: 5 }],
    keys: [
      key(stand({ armR: { abd: 6, el: 4, pron: 90, grip: 0.9 } }), 1, 0.5, 'Light weight, thumb forward'),
      key(stand({ armR: { plane: 30, abd: 90, el: 3, pron: 90, rot: 20, grip: 0.9 } }), 1.5, 2.6, 'Shoulder height, 30° forward · hold'),
      key(stand({ armR: { abd: 6, el: 4, pron: 90, grip: 0.9 } }), 1.8, 0.4, 'Pain, or weaker than the other side?'),
    ],
  },

  pv_push_out: {
    view: { yaw: 32, elev: 26, crop: [...UPPER] },
    free: ['armR'],
    props: [{ kind: 'box', top: { rel: [-29.5, 128, 26] }, size: [5, 9] }],
    arrows: [{ at: sp('handR', 0.45, 180), dir: [-1, 0, 0], frame: 'thorax', len: 18, tone: 'stab', keys: [1] }],
    focus: [{ at: sp('chest', 0.32, 148), len: 9, wid: 7 }],
    keys: [
      key(stand({ armR: { abd: 8, el: 90, rot: -4, pron: 90 } }), 1.2, 0.6, 'Elbow at your side, hand on the frame'),
      key(stand({ armR: { abd: 8, el: 90, rot: -2, pron: 90 } }), 0.8, 2.6, 'Push out for 5 s — the arm doesn’t move'),
      key(stand({ armR: { abd: 8, el: 90, rot: -4, pron: 90 } }), 1, 0.6, 'Relax · then the other side'),
    ],
  },

  pv_palm_up_raise: {
    view: { yaw: -58, elev: 8, crop: [...UPPER] },
    arrows: [{ at: sp('forearmR', 0.65, 0), dir: [0, -1, 0], tone: 'warn', keys: [1] }],
    focus: [{ at: sp('upperArmR', 0.12, 10), len: 7, wid: 4 }],
    keys: [
      key(stand({ armR: { abd: 6, el: 4, pron: 0 } }), 1, 0.5, 'Palm facing forward'),
      key(stand({ armR: { flex: 88, abd: 4, el: 2, pron: 0 } }), 1.4, 2.6, 'Straight arm forward, palm up · push up'),
      key(stand({ armR: { abd: 6, el: 4, pron: 0 } }), 1.6, 0.4, 'Pain in the front groove?'),
    ],
  },

  pv_cross_body: {
    view: { yaw: -24, elev: 14, crop: [...UPPER] },
    arrows: [{ at: sp('upperArmR', 0.92, 90), dir: [1, 0, 0.15], frame: 'thorax', len: 18, style: 'pull', tone: 'stab', keys: [1] }],
    focus: [{ at: sp('chest', 0.02, 106), len: 6, wid: 5 }],
    keys: [
      key(stand({ armR: { plane: 90, abd: 88, el: 10, pron: 90 } }), 1.4, 0.4, 'Arm up to shoulder height'),
      key(
        stand({ armR: { plane: 138, abd: 88, el: 12, pron: 90 }, armL: { flex: 62, abd: -6, el: 118, pron: 150 }, reachL: reach('upperArmR', 0.9, 90, { tool: 'palm', elbow: 'down' }) }),
        1.8,
        2.4,
        'Pull the elbow across · hold 5 s',
      ),
      key(stand({ armR: { plane: 90, abd: 88, el: 10, pron: 90 } }), 1.6, 0.4, 'Where did you feel it?'),
    ],
  },

  pv_hand_up_back: HAND_UP_BACK,
  pv_turn_out: TURN_OUT,

  pv_neck_tilt_away: {
    view: { yaw: 0, elev: 18, crop: [...NECK_CROP] },
    ghost: 0,
    ...SEAT,
    focus: [{ at: sp('neck', 0.82, 100), len: 7, wid: 4 }],
    keys: [
      key(sitTall(), 1, 0.6, 'Sit tall, shoulders relaxed'),
      key(sitTall({ neck: { side: -34 } }), 1.6, 2.6, 'Ear toward the OTHER shoulder — no hands'),
      key(sitTall(), 1.4, 0.4, 'Back to the middle'),
    ],
  },

  pv_look_into_armpit: {
    view: { yaw: -30, elev: 8, crop: [...NECK_CROP] },
    ghost: 0,
    ...SEAT,
    focus: [{ at: sp('neck', 0.85, 140), len: 6, wid: 4 }],
    keys: [
      key(sitTall(), 1, 0.5, 'Sit tall'),
      key(sitTall({ neck: { rot: -40 } }), 1.2, 0.3, 'Turn 45° away from the painful side'),
      key(sitTall({ neck: { rot: -40, flex: 24 }, nod: 12 }), 1.4, 2.4, 'Nod down toward that armpit · hold 5 s'),
      key(sitTall(), 1.6, 0.4, 'Back to the middle'),
    ],
  },

  pv_look_up_over: {
    view: { yaw: -150, elev: 10, crop: [...NECK_CROP] },
    ghost: 0,
    ...SEAT,
    focus: [{ at: sp('chest', 0.06, 158), len: 8, wid: 5 }],
    keys: [
      key(sitTall(), 1, 0.5, 'Sit tall'),
      key(sitTall({ neck: { rot: 38 } }), 1.2, 0.3, 'Turn toward the painful side'),
      key(sitTall({ neck: { rot: 38, flex: -18 }, nod: -10 }), 1.4, 2, 'Look up over that shoulder · gently'),
      key(sitTall(), 1.6, 0.4, 'Back to the middle'),
    ],
  },
};

// ─── Self-tests ─────────────────────────────────────────────────────────────────────────

const assessmentDemos: Record<AssessmentId, DemoSpec> = {
  as_serratus_raise: {
    blades: true,
    // From behind on the tested side: the blade, the raised arm and the partner's push all in view.
    view: { yaw: -145, elev: 14, crop: [...UPPER] },
    props: [dumbbell()],
    focus: [{ at: sp('chest', 0.52, 112), len: 9, wid: 5 }],
    arrows: [{ at: sp('forearmR', 0.6, 0), dir: [0, -1, 0], tone: 'warn', keys: [1, 2] }],
    keys: [
      key(stand({ armR: { abd: 6, el: 4, pron: 90, grip: 0.9 } }), 1, 0.5, 'A partner or phone watches your back'),
      key(stand({ armR: { flex: 100, abd: 2, el: 2, pron: 90, grip: 0.9 } }), 1.4, 2.4, 'Just above shoulder height · resist 5 s'),
      key(stand({ armR: { flex: 100, abd: 2, el: 2, pron: 90, grip: 0.9, wing: 2.8 } }), 0.9, 2.2, 'Fail: the blade’s edge lifts off (amber)'),
      key(stand({ armR: { abd: 6, el: 4, pron: 90, grip: 0.9 } }), 1.6, 0.4, 'Compare with the other side'),
    ],
  },

  as_lower_trap_lift: {
    blades: true,
    view: { yaw: -62, elev: 24 },
    arrows: [{ at: { joint: 'wristR' }, dir: [0, 1, 0], len: 16, style: 'pull', tone: 'stab', keys: [2] }],
    focus: [{ at: sp('chest', 0.66, 168), len: 10, wid: 6 }],
    keys: [
      key(prone({ neck: { flex: 8 }, armR: { plane: 0, abd: 145, el: 0, pron: 5, rot: 85 } }), 1, 0.5, 'One arm in a Y (145°), thumb up'),
      key(prone({ neck: { flex: 8 }, armR: { plane: 0, abd: 145, el: 0, pron: 5, rot: 85, pro: -2, elev: -2 } }), 0.8, 0.3, 'Blade down and back'),
      key(prone({ neck: { flex: 8 }, armR: { plane: -14, abd: 147, el: 0, pron: 5, rot: 85, pro: -2, elev: -2 } }), 1.2, 3, 'Lift 3–5 cm · hold 10 s'),
      key(prone({ neck: { flex: 8 }, armR: { plane: 0, abd: 145, el: 0, pron: 5, rot: 85 } }), 1.4, 0.4, 'Shrugging or sagging? Compare sides'),
    ],
  },

  as_full_can_hold: retell(shoulderDemos.ex_stab_full_can_scaption, [
    'Thumbs forward, 1–2 kg each hand',
    'Shoulder height, 30° forward · hold 20 s',
    'Pain, a sagging arm or a shrug?',
  ]),

  as_er_at_side: TURN_OUT,
  as_hand_behind_back: HAND_UP_BACK,

  as_pec_major_supine: {
    view: { yaw: -128, elev: 34, crop: ['head', 'chest', 'abdomen', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL'] },
    focus: [{ at: sp('chest', 0.32, 38), len: 10, wid: 7 }],
    keys: [
      key(hooklying(), 1, 0.5, 'Knees bent, low back gently flat'),
      key(hooklying(arms({ abd: 88, el: 90, rot: 88, pron: 90 })), 2.2, 2, 'Goalpost · let the elbows sink'),
      key(hooklying(arms({ abd: 132, el: 40, rot: 80, pron: 90 })), 1.6, 2, 'Slide up into a Y · elbows to the floor?'),
      key(hooklying(), 2.4, 0.4, 'Back arching? That doesn’t count'),
    ],
  },

  as_breathing_pattern: {
    view: { yaw: -90, elev: 16 },
    focus: [{ at: sp('abdomen', 0.4, 0), len: 12, wid: 9 }],
    keys: [
      key(
        hooklying({ reachR: reach('chest', 0.42, 12, { tool: 'palm', elbow: 'out' }), reachL: reach('abdomen', 0.4, 350, { tool: 'palm', elbow: 'out' }) }),
        1.2,
        0.6,
        'One hand on the chest, one on the belly',
      ),
      key(
        hooklying({ breath: 1, reachR: reach('chest', 0.42, 12, { tool: 'palm', elbow: 'out' }), reachL: reach('abdomen', 0.4, 350, { tool: 'palm', elbow: 'out' }) }),
        2.4,
        0.5,
        'Breathe in — does the belly hand rise first?',
      ),
      key(
        hooklying({ breath: 0, reachR: reach('chest', 0.42, 12, { tool: 'palm', elbow: 'out' }), reachL: reach('abdomen', 0.4, 350, { tool: 'palm', elbow: 'out' }) }),
        3,
        0.6,
        'Chest, shoulders and neck stay quiet?',
      ),
    ],
  },

  as_hollow_hold: retell(trunkDemos.ex_stab_hollow_body_hold, [
    'Press the low back into the floor',
    'Arms and legs long · start the clock',
    'Stop when the low back lifts — 30 s?',
  ]),

  as_dead_bug_control: retell(trunkDemos.ex_stab_dead_bug, [
    'Hand under the low back · press gently',
    'Lower the opposite arm and leg slowly',
    'Same pressure on the hand?',
    'Other side',
    'Breathing normally — 5 each side',
  ]),

  as_single_leg_bridge_test: {
    ...lowerDemos.ex_stab_single_leg_bridge!,
    lock: ['legR', 'armR'],
    rest: ['footR', 'handR'],
    keys: [
      key(hooklying({ legL: HUGGED, reachL: HUG }), 1.2, 0.5, 'Hug one knee, the other foot planted'),
      key(hipsUp({ legL: HUGGED, reachL: HUG }), 1.4, 2.6, 'Hips up level · hold 10 s'),
      key(hooklying({ legL: HUGGED, reachL: HUG }), 1.6, 0.4, 'Felt in the buttock — or the hamstring?'),
    ],
  },

  as_single_leg_stance: {
    view: { yaw: 0, elev: 4 },
    support: ['footR', 'toesR'],
    pin: ['footR', 'toesR'],
    focus: [{ at: sp('pelvis', 0.42, 118), len: 9, wid: 7 }],
    keys: [
      key(stand({ reachR: reach('pelvis', 0.35, 92, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.35, 268, { tool: 'palm', elbow: 'out' }) }), 1, 0.6, 'Hands on hips, facing a mirror'),
      key(
        stand({ legL: { flex: 30, kn: 70, dorsi: 30 }, reachR: reach('pelvis', 0.35, 92, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.35, 268, { tool: 'palm', elbow: 'out' }) }),
        1.2,
        3,
        'Stand on one leg · 30 s — hips level?',
      ),
      key(stand({ reachR: reach('pelvis', 0.35, 92, { tool: 'palm', elbow: 'out' }), reachL: reach('pelvis', 0.35, 268, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.4, 'Then the other leg'),
    ],
  },

  as_straddle_sit: {
    view: { yaw: 0, elev: 42 },
    support: ['butt'],
    rest: ['hands'],
    focus: [{ at: sp('thighR', 0.4, 270), len: 14, wid: 6 }],
    keys: [
      key(sitLong({ pitch: 7.5 }, arms({ flex: -24 }), legs({ flex: 101.7, abd: 8 })), 1, 0.5, 'Sit tall, legs straight'),
      key(sitLong({ pitch: 9.4 }, arms({ flex: -23.7 }), legs({ flex: 106.2, abd: 46, rot: 10 })), 1.8, 2.4, 'Legs wide — 90° between them?'),
      key(sitLong({ pitch: 12 }, arms({ flex: -21 }), legs({ flex: 108.5, abd: 46, rot: 10 })), 0.8, 1.2, 'Pelvis upright, not on the tailbone'),
      key(sitLong({ pitch: 7.5 }, arms({ flex: -24 }), legs({ flex: 101.7, abd: 8 })), 1.6, 0.4, 'and back'),
    ],
  },

  as_wall_flexion: {
    view: { yaw: -90, elev: 6, crop: ['head', 'neck', 'chest', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR', 'thighR'], pad: 0.16 },
    props: [{ kind: 'wall', touch: { against: ['chest', 'glutes', 'head'] }, face: 'back' }],
    focus: [{ at: sp('chest', 0.55, 150), len: 12, wid: 7 }],
    gauges: [{ joint: 'shoulderR', plane: 90, ticks: [90], bands: [{ from: 168, to: 180, tone: 'mob' }] }],
    keys: [
      key(stand(arms({ abd: 4, el: 2, pron: 90 })), 1, 0.6, 'Head, upper back and buttocks on the wall'),
      key(stand(arms({ flex: 176, abd: 4, el: 0, pron: 90, rot: 20 })), 2.2, 1.6, 'Straight arms up — thumbs to the wall?'),
      key(stand(arms({ abd: 4, el: 2, pron: 90 })), 1.8, 0.4, 'Low back stays flat the whole time'),
    ],
  },

  as_lumbar_locked_rotation: retell(shoulderDemos.ex_mob_quadruped_tspine_rotation, [
    'Sit back toward your heels · hand behind head',
    'Elbow down toward the other wrist',
    'Rotate up — hips still · measure the angle',
  ]),

  as_wrist_extension: {
    view: { yaw: -90, elev: 10 },
    support: ['knees', 'shankR', 'shankL'],
    rest: ['hands'],
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('forearmR', 0.85, 0), len: 8, wid: 4 }],
    keys: [
      key(quadruped({ pitch: 77.7 }, arms({ flex: 94.5, ext: 72 }), legs({ flex: 100, kn: 113.9 })), 1, 0.5, 'Palm flat, fingers forward, elbow straight'),
      key(quadruped({ pitch: 75.8 }, arms({ flex: 66.9, ext: 98 }), legs({ flex: 63.8, kn: 79.7 })), 1.8, 2.2, 'Lean until the forearm is vertical'),
      key(quadruped({ pitch: 77.7 }, arms({ flex: 94.5, ext: 72 }), legs({ flex: 100, kn: 113.9 })), 1.4, 0.4, 'Heel of the hand stayed down? No pinch?'),
    ],
  },

  as_scap_dyskinesis: {
    blades: true,
    view: { yaw: 180, elev: 10, crop: [...UPPER] },
    props: [dumbbell('R'), dumbbell('L')],
    focus: [
      { at: sp('chest', 0.52, 112), len: 9, wid: 5 },
      { at: sp('chest', 0.52, 248), len: 9, wid: 5 },
    ],
    keys: [
      key(stand(arms({ abd: 6, el: 4, pron: 90, grip: 0.9 })), 1, 0.5, '1–2 kg each hand · film from behind'),
      key(stand(arms({ flex: 172, abd: 6, el: 2, pron: 90, grip: 0.9 })), 3, 0.4, 'Up in 3 s — blades turn up smoothly'),
      key(stand(arms({ flex: 80, abd: 6, el: 2, pron: 90, grip: 0.9 }), { armR: { wing: 2.6 } }), 2, 1.4, 'Fail: an inner edge lifts off (amber)'),
      key(stand(arms({ abd: 6, el: 4, pron: 90, grip: 0.9 })), 1.6, 0.5, 'Down in 3 s — watch both sides'),
    ],
  },

  as_pec_minor_supine: {
    view: { yaw: 180, elev: 24, crop: ['chest', 'head', 'neck', 'upperArmR', 'upperArmL', 'abdomen'] },
    focus: [{ at: sp('chest', 0.08, 62), len: 7, wid: 5 }],
    keys: [
      key(hooklying(), 1, 1.6, 'Lie relaxed, arms by your sides'),
      key(hooklying({ breath: 0.3 }), 1.4, 1.6, 'A partner looks from your head end'),
      key(hooklying(), 1.4, 1, 'Is one shoulder clearly higher?'),
    ],
  },

  as_thomas_test: {
    view: { yaw: -90, elev: 8 },
    ground: 'floor',
    support: ['chest', 'glutes'],
    supportY: 62,
    free: ['legR'],
    props: [{ kind: 'box', top: { below: ['chest', 'abdomen'] }, size: [54, 96], shift: [0, -8] }],
    focus: [{ at: sp('thighR', 0.15, 10), len: 12, wid: 6 }],
    keys: [
      key(supine({ lumbar: { flex: 11 }, legL: HUGGED, legR: { flex: 24, kn: 78, dorsi: -10, abd: 4 }, ...HUG_BOTH }), 1.2, 0.6, 'Hug one knee, low back flat'),
      key(supine({ lumbar: { flex: 11 }, legL: HUGGED, legR: { flex: -4, kn: 80, dorsi: -10, abd: 4 }, ...HUG_BOTH }), 1.8, 2.4, 'Let the other leg hang off the end'),
      key(supine({ lumbar: { flex: 11 }, legL: HUGGED, legR: { flex: -4, kn: 80, dorsi: -10, abd: 4 }, ...HUG_BOTH }), 0.6, 1.4, 'Thigh level with the bench? Knee 80°?'),
    ],
  },

  as_active_slr: {
    view: { yaw: -90, elev: 8 },
    focus: [{ at: sp('thighR', 0.5, 180), len: 14, wid: 6 }],
    gauges: [{ joint: 'hipR', plane: 90, r: 60, ticks: [90], bands: [{ from: 80, to: 100, tone: 'mob' }] }],
    keys: [
      key(supine({ legR: { flex: 0, kn: 0, dorsi: 0 } }), 1, 0.6, 'Legs straight, toes up'),
      key(supine({ legR: { flex: 82, kn: 0, dorsi: 0 } }), 2.4, 1.6, 'Lift one straight leg — 80° or more?'),
      key(supine({ legR: { flex: 0, kn: 0, dorsi: 0 } }), 2.4, 0.4, 'The other leg stays flat'),
    ],
  },

  as_seated_hip_rotation: {
    view: { yaw: -8, elev: 14 },
    ...BENCH_SEAT,
    props: [{ kind: 'box', top: { below: ['butt'] }, size: [46, 36], height: 6 }],
    free: ['legR'],
    focus: [{ at: sp('pelvis', 0.5, 112), len: 9, wid: 6 }],
    keys: [
      key(sitChair(BY_THE_HIPS, { legR: { flex: 92, kn: 90, abd: 4 }, legL: TUCKED_LEG }), 1, 0.5, 'Sit tall, thighs level'),
      key(sitChair(BY_THE_HIPS, { legR: { flex: 92, kn: 90, abd: 4, rot: -34 }, legL: TUCKED_LEG }), 1.4, 1.2, 'Foot swings out (inward rotation)'),
      key(sitChair(BY_THE_HIPS, { legR: { flex: 92, kn: 84, abd: 6, rot: 38 }, legL: TUCKED_LEG }), 2, 1.2, 'Foot swings in (outward rotation)'),
      key(sitChair(BY_THE_HIPS, { legR: { flex: 92, kn: 90, abd: 4 }, legL: TUCKED_LEG }), 1.4, 0.4, 'Compare both sides'),
    ],
  },

  as_knee_to_wall: retell(lowerDemos.ex_mob_knee_to_wall, [
    'Foot pointing at the wall, heel down',
    'Knee touches the wall — heel still down?',
    'Inch the foot back until it only just touches',
  ]),

  as_chin_nod_hold: {
    view: { yaw: -90, elev: 8, crop: [...HEAD, 'chest'] },
    focus: [{ at: sp('neck', 0.4, 0), len: 6, wid: 5 }],
    keys: [
      key(hooklying(), 1, 0.6, 'Head on a thin towel'),
      key(hooklying({ nod: 14 }), 1, 0.4, 'Nod — chin toward the throat'),
      key(hooklying({ nod: 14, neck: { flex: 12 } }), 1, 3, 'Lift the head 2–3 cm · hold — 20 s?'),
      key(hooklying(), 1.2, 0.6, 'Chin poking or neck cords bulging?'),
    ],
  },

  as_short_foot_dome: retell(completeDemos.ex_stab_short_foot, [
    'Toes long and relaxed',
    'Dome the arch · hold 10 s',
    'Then try it standing on one leg',
  ]),

  // ── Train tab level tests ──
  as_toe_touch: {
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    focus: [{ at: sp('thighR', 0.55, 180), len: 18, wid: 6 }, { at: sp('shankR', 0.3, 180), len: 10, wid: 5 }],
    keys: [
      key(stand(legs({ abd: 1 })), 1, 0.6, 'Feet together, knees straight'),
      key(toeTouch(96, 24), 2.4, 0.8, 'Fold slowly — let the arms hang'),
      key(toeTouch(104, 28), 0.8, 2, 'Where do the fingertips reach?'),
      key(stand(legs({ abd: 1 })), 2, 0.4, 'Roll up slowly'),
    ],
  },
  as_dead_hang: retell(trainDemos.ex_iso_dead_hang, ['Hang, feet off the floor', 'Relax and breathe — time it', 'Step down when the grip gives']),
  as_wall_sit: retell(trainDemos.ex_iso_wall_sit, ['Back on the wall, feet out', 'Thighs level — start the timer', 'Knees over the ankles · breathe', 'Stop when the thighs drop']),
  as_max_pushups: {
    ...strengthDemos.ex_stab_tempo_pushup!,
    keys: [
      key(plank(PUSH_TOP), 1.2, 0.5, 'Hands a little wider than the shoulders'),
      key(plank(PUSH_BOTTOM), 1.4, 0.2, 'Chest a fist from the floor'),
      key(plank(PUSH_TOP), 1.2, 0.4, 'Press up — count the clean reps'),
    ],
  },
  as_max_pullups: retell(trainDemos.ex_str_pullup, ['Dead hang, palms away', 'Shoulders down first', 'Chin over the bar — no kicking', 'Lower to straight arms · count']),
  as_burpees_2min: hybridDemos.ex_eng_burpee!,
  as_sit_to_stand: retell(trainDemos.ex_str_box_pistol, ['Sit down slowly on one leg', 'Stand up without rocking · count']),
  as_support_hold: retell(trainMoreDemos.ex_iso_support_hold, ['Up on the bars, arms straight', 'Shoulders down — start the timer', 'Stop when the elbows bend or shoulders rise']),
  as_wall_handstand: retell(trainMoreDemos.ex_iso_wall_handstand, ['Walk up the wall, toes on it', 'Straight line — start the timer', 'Walk down before the line breaks']),
  as_max_dips: retell(trainMoreDemos.ex_str_dip, ['Support, shoulders down', 'Shoulders to elbow height', 'Lock out · count the full reps']),
  as_hanging_leg_raise: retell(trainMoreDemos.ex_str_hanging_leg_raise, ['Hang still, shoulders down', 'Lift the legs as high as you control', 'Lower · note your best height']),
  as_er_90_90: retell(trainShoulderDemos.ex_flex_supine_90_90_er, ['Goalpost, forearm to the ceiling', 'Let it fall back — elbow stays level', 'How close to the floor? Back flat', 'Then the other side'], { ghost: 0 }),
  as_shoulder_extension_lift: retell(
    trainShoulderDemos.ex_flex_behind_back_chest_opener,
    ['Strap behind you, arms straight', 'Lift as far as you can — no leaning', 'Under 30°, 30–60° or more?'],
    { ghost: 0, gauges: [{ joint: 'shoulderR', plane: -90, ticks: [30, 60], bands: [{ from: 0, to: 30, tone: 'warn' }, { from: 30, to: 60, tone: 'mob' }, { from: 60, to: 90, tone: 'stab' }] }] },
  ),
};

export const checkDemos: Record<string, DemoSpec> = { ...provocationDemos, ...assessmentDemos };
