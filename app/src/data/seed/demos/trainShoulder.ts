/** Demos — the Train tab's shoulder flexibility: turning the arm in and out, reaching back, and the
 *  slow full circle. Working side = right (nearest the default camera). */
import { arms, hooklying, key, legs, pose, prone, reach, sideLyingR, sp, spine, stand } from '../../../demo/poses';
import type { ArmPose, DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { UPPER } from './common';
import { ON_DIP_BARS, dip, flatLeg } from './trainMore';

// ─── Shared ────────────────────────────────────────────────────────────────────────────

/** Back of the shoulder (posterior deltoid, infraspinatus, teres minor). */
const BACK_SHOULDER = { at: sp('upperArmR', 0.1, 175), len: 8, wid: 6 };
/** Front of the shoulder (anterior deltoid, biceps long head). */
const FRONT_SHOULDER = { at: sp('upperArmR', 0.1, 15), len: 8, wid: 6 };
/** Infraspinatus on the shoulder blade. */
const CUFF_BACK = { at: sp('chest', 0.25, 140), len: 9, wid: 6 };
/** Front of the armpit: subscapularis and pec major's edge. */
const ARMPIT_FRONT = { at: sp('chest', 0.22, 62), len: 8, wid: 6 };
const CHEST = { at: sp('chest', 0.3, 30), len: 11, wid: 8 };

/** A strap held between the hands. */
const STRAP: PropSpec = { kind: 'band', from: { joint: 'palmR' }, to: { joint: 'palmL' } };
/** The free arm by the side with a fist (keeps the trunk still in CARs). */
const FIST_L: Pose = { armL: { abd: 6, el: 12, pron: 80, grip: 1 } };

/** 90/90 arm (upper arm out at shoulder height, elbow bent 90°); `rot` + turns the forearm toward the head. */
const arm9090 = (rot: number, extra: ArmPose = {}): ArmPose => ({ flex: 0, abd: 90, el: 90, rot, pron: 90, ...extra });

/** The right arm in the slow circle. */
const car = (plane: number, abd: number, rot = 0, el = 3): Pose => stand(FIST_L, { armR: { plane, abd, rot, el, pron: 80 } });

/** Hands on a support behind (straight arms at `flex`) — fingers over the edge of a bench, or round a bar (`grip`) —
 *  the hips sinking with the legs reaching locked feet: trunk tilt `pitch`, ankle `fwd` cm ahead of and `down` cm below the hip. */
const reachBack = (flex: number, pitch: number, fwd: number, down: number, grip = 0): Pose =>
  stand(
    { pitch },
    { legR: flatLeg(fwd, down, pitch, { abd: 4 }), legL: flatLeg(fwd, down, pitch, { abd: 4 }) },
    arms({ flex, abd: 10, el: 0, pron: 175, ext: grip ? 10 : 84, grip: grip || 0.62 }),
  );

/** On the right side, rolled back a little, the under arm forward with the forearm up; the top hand eases it down (`rot`). */
const sleeper = (rot: number): Pose =>
  sideLyingR({ twist: -12, lumbar: { side: -12.5 }, thorax: { side: 5 }, neck: { side: 4 } }, { armR: arm9090(rot, { plane: 88 }), legR: { abd: 3.5 }, reachL: reach('forearmR', 0.8, 180, { tool: 'palm', elbow: 'out' }) });

/** Sitting with the hands behind, feet flat — and the same hands and feet with the hips up level. */
export const TABLE_DOWN = pose({ pitch: -12.5 }, arms({ flex: -33, abd: 12, el: 0, pron: 0, ext: 85 }), legs({ flex: 129, kn: 101, dorsi: -35, abd: 6 }));
export const TABLE_UP = pose({ pitch: -75.5 }, { neck: { flex: 10 } }, arms({ flex: -75, abd: 12, el: 0, pron: 0, ext: 85 }), legs({ flex: 12.5, kn: 97.5, dorsi: 9, abd: 6 }));

// ─── Demos ─────────────────────────────────────────────────────────────────────────────

export const trainShoulderDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ THE WHOLE RANGE ═════════════════════════════════════════════════════════════════
  ex_mob_shoulder_cars: {
    view: { yaw: -55, elev: 10, crop: [...UPPER] },
    focus: [FRONT_SHOULDER, BACK_SHOULDER],
    keys: [
      key(car(70, 9), 1, 0.3, 'Free hand in a fist, ribs down'),
      key(car(88, 90), 1.6, 0, 'Raise it forward, thumb leading'),
      key(car(90, 172), 1.6, 0.3, 'All the way up — no arching'),
      key(car(40, 172, 60), 1.2, 0, 'Turn the palm out'),
      key(car(-10, 110, 70), 1.6, 0, 'Sweep back and down — big circle'),
      key(car(-60, 55, -40), 1.6, 0, 'Turn the palm back'),
      key(car(-78, 36, -75, 6), 1.2, 0.3, 'Reach low behind you'),
      key(car(0, 14, -20), 0.9, 0, 'Back to the side · then reverse'),
      key(car(70, 9), 0.9, 0.4, 'Back to the side · then reverse'),
    ],
  },

  // ═══ INTERNAL ROTATION ═══════════════════════════════════════════════════════════════
  ex_flex_cross_body_stretch: {
    view: { yaw: -35, elev: 38, crop: [...UPPER] },
    focus: [BACK_SHOULDER, CUFF_BACK],
    keys: [
      key(stand({ armR: { plane: 100, abd: 88, el: 6, pron: 85 }, reachL: reach('upperArmR', 0.82, 90, { tool: 'palm', elbow: 'down' }) }), 1, 0.4, 'Arm across, hand above the elbow'),
      key(stand({ armR: { plane: 140, abd: 86, el: 8, pron: 85 }, reachL: reach('upperArmR', 0.82, 90, { tool: 'palm', elbow: 'down' }) }), 1.6, 2.6, 'Draw it across the chest · hold'),
      key(stand({ armR: { plane: 146, abd: 84, el: 8, pron: 85, elev: -1 }, reachL: reach('upperArmR', 0.82, 90, { tool: 'palm', elbow: 'down' }) }), 1, 1.2, 'Shoulder down, away from the ear'),
      key(stand({ armR: { plane: 100, abd: 88, el: 6, pron: 85 }, reachL: reach('upperArmR', 0.82, 90, { tool: 'palm', elbow: 'down' }) }), 1.4, 0.3, 'Ease off · switch sides'),
    ],
  },

  ex_flex_sleeper_stretch: {
    view: { yaw: 0, elev: 12 },
    props: [{ kind: 'towel', at: { below: ['head'] }, r: 6.2, len: 30, along: 'across' }],
    focus: [BACK_SHOULDER, CUFF_BACK],
    keys: [
      key(sleeper(0), 1.2, 0.4, 'Rolled back a little, forearm up'),
      key(sleeper(-55), 2, 2.6, 'Ease the forearm down · hold'),
      key(sleeper(-62), 1.2, 1, 'Breathe out — a little further'),
      key(sleeper(0), 1.6, 0.4, 'Ease back up'),
    ],
  },

  ex_flex_towel_ir_stretch: {
    view: { yaw: 155, elev: 10, crop: [...UPPER] },
    props: [STRAP],
    focus: [FRONT_SHOULDER, BACK_SHOULDER],
    keys: [
      key(stand({ reachR: reach('pelvis', 0.3, 172, { tool: 'back', out: 2.5, elbow: 'out' }), reachL: reach('chest', 0.12, 190, { tool: 'palm', out: 3, elbow: 'up' }) }), 1.2, 0.4, 'Lower hand low, top hand over the shoulder'),
      key(stand({ reachR: reach('abdomen', 0.18, 172, { tool: 'back', out: 2.5, elbow: 'out' }), reachL: reach('neck', 0.45, 190, { tool: 'palm', out: 5, elbow: 'up' }) }), 2.2, 2.6, 'Top hand draws the towel up · hold'),
      key(stand({ reachR: reach('pelvis', 0.3, 172, { tool: 'back', out: 2.5, elbow: 'out' }), reachL: reach('chest', 0.12, 190, { tool: 'palm', out: 3, elbow: 'up' }) }), 1.8, 0.4, 'Let it down slowly'),
    ],
  },

  ex_mob_90_90_ir_lifts: {
    view: { yaw: -70, elev: 48, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL'] },
    focus: [BACK_SHOULDER, CUFF_BACK],
    keys: [
      key(hooklying({ armR: arm9090(0), reachL: reach('chest', 0.14, 62, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.4, 'Goalpost, hand on the front of the shoulder'),
      key(hooklying({ armR: arm9090(-55), reachL: reach('chest', 0.14, 62, { tool: 'palm', elbow: 'out' }) }), 2, 2, 'Let it turn down · shoulder stays put'),
      key(hooklying({ armR: arm9090(-68), reachL: reach('chest', 0.14, 62, { tool: 'palm', elbow: 'out' }) }), 1.2, 1.4, 'Turn further on your own · 3–5 s'),
      key(hooklying({ armR: arm9090(-55), reachL: reach('chest', 0.14, 62, { tool: 'palm', elbow: 'out' }) }), 1, 0.4, 'Relax · repeat'),
      key(hooklying({ armR: arm9090(0), reachL: reach('chest', 0.14, 62, { tool: 'palm', elbow: 'out' }) }), 1.6, 0.3, 'Back to vertical'),
    ],
  },

  ex_mob_behind_back_liftoff: {
    view: { yaw: -140, elev: 10, crop: [...UPPER] },
    focus: [{ at: sp('chest', 0.22, 70), len: 8, wid: 6, tone: 'stab' }, BACK_SHOULDER],
    keys: [
      key(stand({ reachR: reach('pelvis', 0.25, 178, { tool: 'back', elbow: 'out' }) }), 1.2, 0.4, 'Back of the hand on the lower back'),
      key(stand({ reachR: reach('pelvis', 0.25, 178, { tool: 'back', out: 8, elbow: 'out' }) }), 1, 2.4, 'Lift it off · hold 3–5 s'),
      key(stand({ reachR: reach('pelvis', 0.25, 178, { tool: 'back', elbow: 'out' }) }), 1, 0.4, 'Touch down · repeat'),
    ],
  },

  // ═══ EXTERNAL ROTATION ═══════════════════════════════════════════════════════════════
  ex_flex_doorway_er_stretch: {
    view: { yaw: -50, elev: 24, crop: [...UPPER] },
    pin: ['upperArmR'],
    lock: ['armR', 'legR', 'legL'],
    props: [{ kind: 'box', top: { rel: [-20.5, 100, 27] }, size: [5, 7] }, { kind: 'towel', at: sp('chest', 0.86, 92), along: 'across', len: 20, r: 2.8 }],
    focus: [ARMPIT_FRONT, FRONT_SHOULDER],
    keys: [
      key(stand({ armR: { abd: 10, el: 90, rot: 12, pron: 88 } }), 1.2, 0.4, 'Elbow at the side, palm on the frame'),
      key(stand({ yaw: 12 }, spine({ rot: -28 }), { armR: { abd: 10, el: 90, rot: 50, pron: 88 } }), 2, 2.6, 'Turn the chest away · hold'),
      key(stand({ yaw: 15 }, spine({ rot: -33 }), { armR: { abd: 10, el: 90, rot: 58, pron: 88 } }), 1.2, 1, 'Breathe out — a little more'),
      key(stand({ armR: { abd: 10, el: 90, rot: 12, pron: 88 } }), 1.6, 0.4, 'Turn back'),
    ],
  },

  ex_flex_supine_90_90_er: {
    view: { yaw: -120, elev: 42, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR', 'upperArmL', 'forearmL', 'handL'] },
    focus: [ARMPIT_FRONT, CHEST],
    keys: [
      key(hooklying({ armR: arm9090(0) }), 1.2, 0.4, 'Goalpost, forearm to the ceiling'),
      key(hooklying({ armR: arm9090(72) }), 2.2, 2.4, 'Let it fall back · elbow level'),
      key(hooklying({ armR: arm9090(84) }), 1.4, 1.4, 'Melt toward the floor · back flat'),
      key(hooklying({ armR: arm9090(0) }), 1.6, 0.3, 'Bring it back up'),
    ],
  },

  ex_mob_prone_90_90_er_lifts: {
    view: { yaw: -90, elev: 14, crop: [...UPPER] },
    focus: [CUFF_BACK, { at: sp('chest', 0.3, 160), len: 9, wid: 6, tone: 'stab' }],
    keys: [
      key(prone({ armR: arm9090(90, { pron: 90 }) }), 1.2, 0.4, 'Arm 90/90 on the floor, palm down'),
      key(prone({ armR: arm9090(116, { pron: 90 }) }), 1.2, 2.4, 'Turn out — hand lifts · hold 3–5 s'),
      key(prone({ armR: arm9090(90, { pron: 90 }) }), 1.6, 0.4, 'Lower slowly'),
    ],
  },

  ex_mob_wall_angel: {
    view: { yaw: -35, elev: 6, crop: [...UPPER] },
    pin: ['feet'],
    props: [{ kind: 'wall', touch: { against: ['chest', 'glutes', 'head'] }, face: 'back' }],
    focus: [CHEST, { at: sp('chest', 0.45, 160), len: 9, wid: 6, tone: 'stab' }],
    keys: [
      key(stand({ pitch: -3 }, arms({ abd: 88, el: 90, rot: 82, pron: 90 })), 1.2, 0.4, 'Back on the wall, arms in a goalpost'),
      key(stand({ pitch: -3 }, arms({ abd: 150, el: 30, rot: 78, pron: 90 })), 3, 0.4, 'Slide up — everything stays on the wall'),
      key(stand({ pitch: -3 }, arms({ abd: 88, el: 90, rot: 82, pron: 90 })), 3, 0.4, 'Slide down, elbows sink'),
    ],
  },

  ex_mob_band_pass_through: {
    view: { yaw: -62, elev: 8 },
    props: [STRAP],
    focus: [CHEST, FRONT_SHOULDER],
    keys: [
      key(stand(arms({ plane: 60, abd: 32, rot: 0, el: 2, pron: 120, grip: 0.8 })), 1, 0.3, 'Wide grip in front of the thighs'),
      key(stand(arms({ plane: 10, abd: 160, rot: 35, el: 2, pron: 35, grip: 0.8 })), 1.8, 0.2, 'Straight arms up and over'),
      key(stand(arms({ plane: -55, abd: 32, rot: 75, el: 2, pron: -8, grip: 0.8 })), 1.8, 0.4, 'Down behind you'),
      key(stand(arms({ plane: 10, abd: 160, rot: 35, el: 2, pron: 35, grip: 0.8 })), 1.8, 0.2, 'And back over'),
      key(stand(arms({ plane: 60, abd: 32, rot: 0, el: 2, pron: 120, grip: 0.8 })), 1.8, 0.3, 'Widen the grip if elbows bend'),
    ],
  },

  ex_str_cuban_rotation: {
    view: { yaw: -30, elev: 10, crop: [...UPPER] },
    props: [
      { kind: 'dumbbell', hand: 'R' },
      { kind: 'dumbbell', hand: 'L' },
    ],
    focus: [CUFF_BACK, { at: sp('chest', 0.45, 160), len: 9, wid: 6 }],
    keys: [
      key(stand(arms({ plane: 25, abd: 85, el: 90, rot: -80, pron: 80, grip: 0.9 })), 1.2, 0.4, 'Elbows at shoulder height, forearms down'),
      key(stand(arms({ plane: 25, abd: 85, el: 90, rot: 82, pron: 80, grip: 0.9 })), 2, 1, 'Turn up to vertical · pause'),
      key(stand(arms({ plane: 25, abd: 85, el: 90, rot: -80, pron: 80, grip: 0.9 })), 3, 0.3, 'Lower over 3 s'),
    ],
  },

  // ═══ EXTENSION ═══════════════════════════════════════════════════════════════════════
  ex_flex_behind_back_chest_opener: {
    view: { yaw: -90, elev: 8, crop: [...UPPER] },
    props: [STRAP],
    focus: [FRONT_SHOULDER, CHEST],
    keys: [
      key(stand(arms({ flex: -12, abd: 8, el: 2, pron: 40, grip: 0.8 })), 1.2, 0.4, 'Hands behind on a strap, arms straight'),
      key(stand({ thorax: { flex: -6 } }, arms({ flex: -44, abd: 8, el: 2, pron: 40, grip: 0.8, elev: -1 })), 2, 2.6, 'Chest up · lift the arms away · hold'),
      key(stand(arms({ flex: -12, abd: 8, el: 2, pron: 40, grip: 0.8 })), 1.6, 0.4, 'Lower · trunk stayed upright'),
    ],
  },

  ex_flex_bench_shoulder_extension: {
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    supportY: 38,
    pin: ['hands'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { joint: 'palms' }, size: [64, 34], shift: [0, -16] }],
    focus: [FRONT_SHOULDER, CHEST],
    keys: [
      key(reachBack(-30, -2, 38, 37.7), 1.2, 0.4, 'Hands on the bench behind, arms straight'),
      key(reachBack(-56, -4, 20, 22.7), 2.4, 2.6, 'Bend the knees · hips sink · hold'),
      key(reachBack(-30, -2, 38, 37.7), 1.8, 0.4, 'Stand up through the legs'),
    ],
  },

  ex_mob_reverse_tabletop: {
    view: { yaw: -90, elev: 10 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['armR', 'armL', 'legR', 'legL'],
    focus: [FRONT_SHOULDER, CHEST, { at: sp('glutes', 0.5, 150), len: 9, wid: 7, tone: 'stab' }],
    keys: [
      key(TABLE_DOWN, 1.2, 0.4, 'Hands behind, fingers back'),
      key(TABLE_UP, 1.6, 2.6, 'Hips up into a flat table · hold'),
      key(TABLE_DOWN, 1.6, 0.4, 'Lower with control'),
    ],
  },

  ex_flex_german_hang_feet_down: {
    view: { yaw: -125, elev: 10 },
    support: ['hands'],
    supportY: 70,
    pin: ['hands'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'bar', at: { joint: 'palms' }, len: 80 }],
    focus: [FRONT_SHOULDER, { at: sp('upperArmR', 0.3, 10), len: 9, wid: 4 }],
    keys: [
      key(reachBack(-28, -4, 30, 78.7, 0.85), 1.2, 0.4, 'Hands on the bar behind, feet forward'),
      key(reachBack(-66, -6, 0, 51.7, 0.85), 2.6, 2.4, 'Sink the hips below the bar · hold'),
      key(reachBack(-28, -4, 30, 78.7, 0.85), 2, 0.4, 'Stand back up through the legs'),
    ],
  },

  ex_flex_deep_dip_hold: {
    view: { yaw: -60, elev: 8 },
    ...ON_DIP_BARS,
    focus: [CHEST, FRONT_SHOULDER],
    keys: [
      key(dip(0, -5), 1, 0.5, 'Support on the bars, arms straight'),
      key(dip(1.22, -1), 3.5, 2.8, 'Lower past your usual bottom · hold'),
      key(dip(1.22, -1, { breath: 0.7 }), 1, 1, 'Breathe · let the chest open'),
      key(dip(0, -5), 1.8, 0.4, 'Press up — no bounce'),
    ],
  },
};
