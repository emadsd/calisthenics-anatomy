/** Demos — shoulder pack. Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, hooklying, key, legs, plank, pose, prone, quadruped, reach, sideLyingL, sp, spine, stand } from '../../../demo/poses';
import type { DemoSpec, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { WALL_BEHIND_BALL, ball, onRoller, wallLean } from './common';

/** On the back, a ball under the right shoulder blade. */
const onBall = (...o: Pose[]) =>
  hooklying({ twist: -4.5, lumbar: { flex: 14.5, rot: -5 }, thorax: { flex: -10.5, rot: -2 }, neck: { flex: -15.5, rot: 10 } }, ...o);
const HANDS_BEHIND_HEAD: Pose = {
  reachR: reach('head', 0.5, 200, { tool: 'palm', elbow: 'out' }),
  reachL: reach('head', 0.5, 160, { tool: 'palm', elbow: 'out' }),
};
/** Hands and knees, hips halfway back to the heels. */
const hipsBack = (...o: Pose[]) => quadruped({ pitch: 73 }, arms({ flex: 72, el: 12 }), legs({ flex: 99.7, kn: 118 }), ...o);

export const shoulderDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_rel_supraspinatus_ball: {
    view: { yaw: -102, elev: 16, crop: ['chest', 'head', 'neck', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR'] },
    pin: sp('chest', 0.07, 165),
    props: [ball(sp('chest', 0.07, 165)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.07, 155), len: 8, wid: 5 }],
    keys: [
      key(wallLean(), 1.2, 2, 'Lean back onto the ball · hold 30–60 s'),
      key(wallLean({ armR: { abd: 45, el: 15, pron: 60 } }), 1.6, 0.4, 'Lift the arm out to 45°'),
      key(wallLean(), 1.6, 0.4, 'Lower slowly — no pinch'),
    ],
  },

  ex_rel_infraspinatus_ball: {
    view: { yaw: -70, elev: 28 },
    rest: ['feet'],
    props: [ball(sp('chest', 0.32, 158))],
    focus: [{ at: sp('chest', 0.3, 145), len: 9, wid: 7 }],
    keys: [
      key(onBall({ armR: { plane: 120, abd: 85, el: 20, pron: 90 } }), 1.2, 1.6, 'Arm across the chest · hold the ache'),
      key(onBall({ armR: { abd: 45, flex: 0, el: 90, rot: 0, pron: 90 } }), 1.4, 0.3, 'Elbow 90°, arm 45° out'),
      key(onBall({ armR: { abd: 45, flex: 0, el: 90, rot: -58, pron: 90 } }), 1.4, 0.3, 'Rotate the forearm down…'),
      key(onBall({ armR: { abd: 45, flex: 0, el: 90, rot: 10, pron: 90 } }), 1.4, 0.3, '…and back up'),
    ],
  },

  ex_rel_serratus_wall_ball: {
    view: { yaw: -24, elev: 6, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR'] },
    pin: sp('chest', 0.5, 92),
    props: [ball(sp('chest', 0.5, 92)), WALL_BEHIND_BALL],
    free: ['armR'],
    focus: [{ at: sp('chest', 0.5, 88), len: 9, wid: 6 }],
    keys: [
      key(stand({ roll: 5, armR: { flex: 162, abd: -8, el: 34, pron: 60 } }), 1.2, 1.5, 'Lean in · hold 30–60 s'),
      key(stand({ roll: 5, breath: 1, armR: { flex: 162, abd: -8, el: 34, pron: 60 } }), 2, 0.4, 'Breathe into the side ribs'),
      key(stand({ roll: 5, breath: 0, armR: { flex: 162, abd: -8, el: 34, pron: 60 } }), 2.2, 0.4, 'Soften on the exhale'),
    ],
  },

  ex_rel_pec_minor_ball: {
    view: { yaw: -112, elev: 6, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR'] },
    pin: sp('chest', 0.2, 28),
    props: [ball(sp('chest', 0.2, 28)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.22, 30), len: 8, wid: 5 }],
    keys: [
      key(stand({ pitch: 5 }), 1.2, 1.6, 'Lean in · hold 30–45 s'),
      key(stand({ pitch: 5, armR: { plane: 2, abd: 140, el: 8, rot: 60, pron: 90 } }), 1.8, 0.4, 'Raise the arm up into a Y'),
      key(stand({ pitch: 5 }), 1.8, 0.4, 'Lower slowly'),
    ],
  },

  ex_rel_lats_roller: {
    view: { yaw: 0, elev: 16 },
    free: ['armR'],
    pin: { anchor: 'roll' },
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: sp('chest', 0.42, 110), len: 12, wid: 7 }],
    keys: [
      key(onRoller(-25.5, 8.5, { at: { roll: sp('chest', 0.32, 100) }, armR: { flex: 150, abd: 33, rot: -70, el: 14 } }), 1.5, 0.3, 'Roll from the armpit…'),
      key(onRoller(-30, 4.5, { at: { roll: sp('chest', 0.6, 100) }, armR: { flex: 140, abd: 36, rot: -62, el: 14 } }), 2.5, 0.3, '…down to the shoulder-blade tip'),
      key(onRoller(-27.5, 4, { at: { roll: sp('chest', 0.45, 100) }, twist: -14, armR: { flex: 160, abd: 38, rot: -50, el: 14 }, legR: { abd: 3 }, legL: { abd: -14 } }), 1.5, 0.3, 'Pause · rock the chest forward…'),
      key(onRoller(-27.5, 9, { at: { roll: sp('chest', 0.45, 100) }, twist: 12, armR: { flex: 142, abd: 29, rot: -61, el: 14 }, legL: { abd: -10.5 } }), 1.5, 0.3, '…and back'),
    ],
  },

  ex_rel_thoracic_peanut: {
    view: { yaw: -90, elev: 8 },
    support: ['butt'],
    rest: ['feet'],
    props: [{ kind: 'ball', id: 'peanut', at: sp('chest', 0.62, 180), r: 4.6, pair: 4.8 }],
    focus: [{ at: sp('chest', 0.5, 180), len: 12, wid: 8, tone: 'mob' }],
    keys: [
      key(hooklying({ pitch: -85, lumbar: { flex: 15 }, thorax: { flex: 12 }, neck: { flex: 18 }, ...HANDS_BEHIND_HEAD }, legs({ flex: 59 })), 1.4, 0.5, 'Exhale · curl up 3–4 cm'),
      key(hooklying({ pitch: -82, lumbar: { flex: 22 }, thorax: { flex: -16 }, neck: { flex: -26 }, ...HANDS_BEHIND_HEAD }, legs({ flex: 63 })), 1.8, 1, 'Inhale · drape back over the ball'),
    ],
  },

  ex_mob_quadruped_tspine_rotation: {
    view: { yaw: -90, elev: 30 },
    support: ['knees', 'feet'],
    pin: ['knees'],
    lock: ['armL'],
    focus: [{ at: sp('chest', 0.45, 180), len: 14, wid: 9 }],
    keys: [
      key(hipsBack({ reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.6, 'Hips halfway back · hand behind the head'),
      key(hipsBack({ reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }, spine({ rot: -24, flex: 10 }), { neck: { rot: -12 } }), 1.6, 0.3, 'Exhale · elbow down to the other wrist'),
      key(hipsBack({ reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }, spine({ rot: 50 }), { neck: { rot: 25 } }), 2, 1.5, 'Inhale · open the chest, eyes follow · hold 3 s'),
    ],
  },

  ex_mob_wall_facing_liftoff: {
    view: { yaw: -90 },
    props: [{ kind: 'wall', touch: { against: ['hands'] }, face: 'front' }],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.45, 165), len: 9, wid: 6 }],
    keys: [
      key(stand(arms({ flex: 160, abd: 6, el: 0, pron: 90, elev: 4 })), 1.4, 0.6, 'Arms up the wall · shrug tall'),
      key(stand(arms({ flex: 170, abd: 6, el: 0, pron: 90, elev: 4 })), 1.2, 2.5, 'Lift the hands 1–3 cm · hold 3–5 s'),
      key(stand(arms({ flex: 160, abd: 6, el: 0, pron: 90, elev: 4 })), 1.2, 0.8, 'Back to the wall · relax'),
    ],
  },

  ex_mob_wall_slide_liftoff: {
    view: { yaw: -90 },
    pin: ['feet'],
    props: [
      { kind: 'roller', id: 'roller', at: { anchor: 'roll' }, along: 'across', len: 80, centred: true },
      { kind: 'wall', touch: { prop: 'roller' }, face: 'front' },
    ],
    free: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.55, 165), len: 9, wid: 6 }],
    keys: [
      key(stand({ pitch: 4, at: { roll: sp('forearmR', 0.55, 270) } }, legs({ flex: 4, dorsi: 0 }), arms({ flex: 90, abd: 8, el: 92, pron: 90, pro: 3 })), 1.2, 0.6, 'Forearms on the roller · push in'),
      key(stand({ pitch: 4.4, at: { roll: sp('forearmR', 0.55, 270) } }, legs({ dorsi: 4.4 }), arms({ flex: 150, plane: 30, abd: 30, el: 30, pron: 90, pro: 3 })), 2, 0.2, 'Roll up into a Y'),
      key(stand({ pitch: 3.4, at: { roll: sp('forearmR', 0.55, 270, 3) } }, legs({ dorsi: 3.4 }), arms({ flex: 158, plane: 30, abd: 30, el: 27, pron: 90, pro: 3 })), 0.8, 2, 'Lift off 2–3 cm · hold 3 s'),
      key(stand({ pitch: 4, at: { roll: sp('forearmR', 0.55, 270) } }, legs({ flex: 4, dorsi: 0 }), arms({ flex: 90, abd: 8, el: 92, pron: 90, pro: 3 })), 2, 0.4, 'Slide down slowly'),
    ],
  },

  ex_mob_wrist_extension_rocks: {
    view: { yaw: -90, elev: 10 },
    support: ['knees'],
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('forearmR', 0.8, 0), len: 9, wid: 4 }],
    keys: [
      key(quadruped(), 1, 0.4, 'Palms flat · elbows locked'),
      key(quadruped({ pitch: 77 }, arms({ flex: 56 }), legs({ flex: 56, kn: 70 })), 1.6, 0.6, 'Rock the shoulders past the wrists'),
      key(quadruped({ pitch: 77 }, arms({ flex: 56, grip: -0.55 }), legs({ flex: 56, kn: 70 })), 0.8, 1.6, 'Lift the fingers, palms down · hold 5 s'),
      key(quadruped(), 1.4, 0.3, 'Rock back'),
    ],
  },

  ex_stab_sidelying_er: {
    view: { yaw: 0, elev: 24 },
    props: [
      { kind: 'dumbbell', hand: 'R' },
      { kind: 'towel', at: sp('chest', 0.86, 92), along: 'across', len: 22 },
    ],
    focus: [{ at: sp('chest', 0.25, 140), len: 9, wid: 6 }],
    keys: [
      key(sideLyingL({ armR: { abd: 12, flex: 4, el: 90, rot: -52, pron: 90, grip: 0.9 } }), 1, 0.4, 'Elbow on the towel, forearm across the belly'),
      key(sideLyingL({ armR: { abd: 12, flex: 4, el: 90, rot: 45, pron: 90, grip: 0.9 } }), 1.6, 0.8, 'Rotate up · elbow stays put'),
      key(sideLyingL({ armR: { abd: 12, flex: 4, el: 90, rot: -52, pron: 90, grip: 0.9 } }), 2.2, 0.3, 'Lower slowly'),
    ],
  },

  ex_stab_full_can_scaption: {
    view: { yaw: -28, elev: 8 },
    props: [
      { kind: 'dumbbell', hand: 'R' },
      { kind: 'dumbbell', hand: 'L' },
    ],
    focus: [{ at: sp('chest', 0.08, 150), len: 8, wid: 5 }],
    keys: [
      key(stand(arms({ abd: 6, el: 4, pron: 90, grip: 0.9 })), 1, 0.5, 'Thumbs forward · ribs down'),
      key(stand(arms({ plane: 30, abd: 88, el: 4, pron: 90, rot: 20, grip: 0.9 })), 1.6, 1, 'Raise in the scapular plane · pause 1 s'),
      key(stand(arms({ abd: 6, el: 4, pron: 90, grip: 0.9 })), 2.2, 0.3, 'Lower slowly — no shrug'),
    ],
  },

  ex_stab_pushup_plus: {
    view: { yaw: -90, elev: 6 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['toes'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.45, 95), len: 11, wid: 6 }],
    keys: [
      key(plank(arms({ pro: -2.5, el: 5 }), spine({ flex: -4 })), 1.1, 0.4, 'Let the chest sink between the blades'),
      key(plank(arms({ pro: 4, el: 5, flex: 95 }), spine({ flex: 8 })), 1.3, 1.6, 'Push the floor away · hold 2 s'),
    ],
  },

  ex_stab_prone_y_raise: {
    view: { yaw: -30, elev: 52 },
    focus: [{ at: sp('chest', 0.55, 160), len: 10, wid: 6 }],
    keys: [
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 5, rot: 85 })), 1, 0.5, 'Arms in a Y, thumbs up'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 5, rot: 85, pro: -2, elev: -2 })), 0.8, 0.3, 'Set the blades down and back'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: -14, abd: 137, el: 0, pron: 5, rot: 85, pro: -2, elev: -2 })), 1.2, 2.4, 'Lift 3–5 cm · hold 3 s'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 5, rot: 85 })), 1.4, 0.4, 'Lower slowly'),
    ],
  },

  ex_stab_wall_hs_shrugs: {
    view: { yaw: -90 },
    support: ['hands'],
    pin: ['hands'],
    props: [{ kind: 'wall', touch: { against: ['chest', 'pelvis', 'thighR', 'thighL', 'feet', 'head'] }, face: 'front' }],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.05, 120), len: 8, wid: 5 }],
    keys: [
      key(pose({ pitch: 180 }, arms({ ...PALM_DOWN, flex: 178, abd: 6, el: 0, ext: 90, elev: -2 }), { legR: { dorsi: -55 }, legL: { dorsi: -55 } }), 1.2, 0.4, 'Let the shoulders sink 1–3 cm'),
      key(pose({ pitch: 180 }, arms({ ...PALM_DOWN, flex: 178, abd: 6, el: 0, ext: 90, elev: 5 }), { legR: { dorsi: -55 }, legL: { dorsi: -55 } }), 1.2, 1.6, 'Shrug to the ears · push tall · hold 2 s'),
    ],
  },

  ex_stab_planche_lean: {
    view: { yaw: -90, elev: 6 },
    balance: { a: ['hands'], b: ['toes'] },
    pin: ['hands'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('chest', 0.45, 95), len: 11, wid: 6 }, { at: sp('upperArmR', 0.15, 0), len: 7, wid: 5 }],
    keys: [
      key(plank(arms({ pro: 0 })), 1, 0.3, 'High plank, elbows locked'),
      key(plank(arms({ pro: 5, elev: -2 }), spine({ flex: 12 })), 1.2, 0.3, 'Protract fully · round the upper back'),
      key(plank(arms({ flex: 58, pro: 5, elev: -2, ext: 105 }), spine({ flex: 12 }), { legR: { dorsi: -25, toe: 40 }, legL: { dorsi: -25, toe: 40 } }), 1.8, 2.5, 'Lean the shoulders past the wrists · hold'),
      key(plank(arms({ pro: 0 })), 1.6, 0.3, 'Walk back · rest'),
    ],
  },
};
