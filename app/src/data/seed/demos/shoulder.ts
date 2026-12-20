/** Demos — shoulder pack. Working side = right (nearest the default camera). */
import { arms, hooklying, key, plank, pose, prone, quadruped, reach, sideLyingL, sideLyingR, sp, spine, stand, standBent } from '../../../demo/poses';
import type { DemoSpec, PointRef, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';

const ball = (at: PointRef): PropSpec => ({ kind: 'ball', id: 'ball', at });
const WALL_BEHIND_BALL: PropSpec = { kind: 'wall', touch: { prop: 'ball' } };
/** Back to the wall, knees soft, leaning onto a ball. */
const wallLean = (...o: Parameters<typeof pose>[1][]) => standBent(26, 20, -5, ...o);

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
    balance: { a: ['ball'], b: ['chest'], axis: 'twist', range: 25 },
    props: [ball(sp('chest', 0.32, 158))],
    focus: [{ at: sp('chest', 0.3, 145), len: 9, wid: 7 }],
    keys: [
      key(hooklying({ armR: { plane: 120, abd: 85, el: 20, pron: 90 } }), 1.2, 1.6, 'Arm across the chest · hold the ache'),
      key(hooklying({ armR: { abd: 45, flex: 0, el: 90, rot: 0, pron: 90 } }), 1.4, 0.3, 'Elbow 90°, arm 45° out'),
      key(hooklying({ armR: { abd: 45, flex: 0, el: 90, rot: -65, pron: 90 } }), 1.4, 0.3, 'Rotate the forearm down…'),
      key(hooklying({ armR: { abd: 45, flex: 0, el: 90, rot: 10, pron: 90 } }), 1.4, 0.3, '…and back up'),
    ],
  },

  ex_rel_serratus_wall_ball: {
    view: { yaw: -24, elev: 6, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR'] },
    pin: sp('chest', 0.5, 92),
    props: [ball(sp('chest', 0.5, 92)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.5, 88), len: 9, wid: 6 }],
    keys: [
      key(stand({ roll: 7, armR: { abd: 158, el: 25, rot: 40, pron: 30 } }), 1.2, 1.5, 'Lean in · hold 30–60 s'),
      key(stand({ roll: 7, breath: 1, armR: { abd: 158, el: 25, rot: 40, pron: 30 } }), 2, 0.4, 'Breathe into the side ribs'),
      key(stand({ roll: 7, breath: 0, armR: { abd: 158, el: 25, rot: 40, pron: 30 } }), 2.2, 0.4, 'Soften on the exhale'),
    ],
  },

  ex_rel_pec_minor_ball: {
    view: { yaw: -90, crop: ['chest', 'head', 'abdomen', 'pelvis', 'upperArmR', 'forearmR', 'handR'] },
    pin: sp('chest', 0.2, 28),
    props: [ball(sp('chest', 0.2, 28)), WALL_BEHIND_BALL],
    focus: [{ at: sp('chest', 0.22, 30), len: 8, wid: 5 }],
    keys: [
      key(stand({ pitch: 7 }), 1.2, 1.6, 'Lean in · hold 30–45 s'),
      key(stand({ pitch: 7, armR: { plane: 12, abd: 140, el: 5, pron: 40 } }), 1.8, 0.4, 'Raise the arm up into a Y'),
      key(stand({ pitch: 7 }), 1.8, 0.4, 'Lower slowly'),
    ],
  },

  ex_rel_lats_roller: {
    view: { yaw: 0, elev: 16 },
    balance: { a: ['roller'], b: ['pelvis', 'glutes'], axis: 'roll', range: 35 },
    pin: { anchor: 'roll' },
    props: [{ kind: 'roller', id: 'roller', at: { anchor: 'roll' } }],
    focus: [{ at: sp('chest', 0.42, 110), len: 12, wid: 7 }],
    keys: [
      key(sideLyingR({ at: { roll: sp('chest', 0.32, 100) }, armR: { abd: 170, el: 10, pron: 0 }, armL: { flex: 40, el: 20 } }), 1.5, 0.3, 'Roll from the armpit…'),
      key(sideLyingR({ at: { roll: sp('chest', 0.6, 100) }, armR: { abd: 170, el: 10, pron: 0 }, armL: { flex: 40, el: 20 } }), 2.5, 0.3, '…down to the shoulder-blade tip'),
      key(sideLyingR({ at: { roll: sp('chest', 0.45, 100) }, twist: -14, armR: { abd: 170, el: 10, pron: 0 }, armL: { flex: 40, el: 20 } }), 1.5, 0.3, 'Pause · rock the chest forward…'),
      key(sideLyingR({ at: { roll: sp('chest', 0.45, 100) }, twist: 12, armR: { abd: 170, el: 10, pron: 0 }, armL: { flex: 40, el: 20 } }), 1.5, 0.3, '…and back'),
    ],
  },

  ex_rel_thoracic_peanut: {
    view: { yaw: -90, elev: 8 },
    balance: { a: ['peanut'], b: ['butt'], range: 25 },
    support: ['peanut', 'butt', 'feet'],
    props: [{ kind: 'ball', id: 'peanut', at: sp('chest', 0.62, 180), r: 4.6, pair: 4.8 }],
    focus: [{ at: sp('chest', 0.5, 180), len: 12, wid: 8, tone: 'mob' }],
    keys: [
      key(
        hooklying({ reachR: reach('head', 0.5, 200, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.5, 160, { tool: 'palm', elbow: 'out' }) }, spine({ flex: 14 }), { neck: { flex: 15 } }),
        1.4,
        0.5,
        'Exhale · curl up 3–4 cm',
      ),
      key(
        hooklying({ reachR: reach('head', 0.5, 200, { tool: 'palm', elbow: 'out' }), reachL: reach('head', 0.5, 160, { tool: 'palm', elbow: 'out' }) }, { thorax: { flex: -18 }, neck: { flex: 5 } }),
        1.8,
        1,
        'Inhale · drape back over the ball',
      ),
    ],
  },

  ex_mob_quadruped_tspine_rotation: {
    view: { yaw: -90, elev: 30 },
    balance: { a: ['handL'], b: ['knees'], once: true },
    support: ['knees', 'feet'],
    pin: ['knees'],
    lock: ['armL'],
    focus: [{ at: sp('chest', 0.45, 180), len: 14, wid: 9 }],
    keys: [
      key(quadruped({ legR: { flex: 115, kn: 118 }, legL: { flex: 115, kn: 118 }, armL: { el: 12 }, reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }), 1.2, 0.6, 'Hips halfway back · hand behind the head'),
      key(quadruped({ legR: { flex: 115, kn: 118 }, legL: { flex: 115, kn: 118 }, reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }, spine({ rot: -24, flex: 16 }), { neck: { rot: -12 } }), 1.6, 0.3, 'Exhale · elbow down to the other wrist'),
      key(quadruped({ legR: { flex: 115, kn: 118 }, legL: { flex: 115, kn: 118 }, reachR: reach('head', 0.45, 200, { tool: 'palm', elbow: 'out' }) }, spine({ rot: 55 }), { neck: { rot: 25 } }), 2, 1.5, 'Inhale · open the chest, eyes follow · hold 3 s'),
    ],
  },

  ex_mob_wall_facing_liftoff: {
    view: { yaw: -90 },
    props: [{ kind: 'wall', touch: { joint: 'palmR' }, face: 'front', gap: 2 }],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.45, 165), len: 9, wid: 6 }],
    keys: [
      key(stand(arms({ flex: 160, abd: 6, el: 0, pron: 90, elev: 4 })), 1.4, 0.6, 'Arms up the wall · shrug tall'),
      key(stand(arms({ flex: 176, abd: 6, el: 0, pron: 90, elev: 4 })), 1.2, 2.5, 'Lift the hands 1–3 cm · hold 3–5 s'),
      key(stand(arms({ flex: 160, abd: 6, el: 0, pron: 90, elev: 4 })), 1.2, 0.8, 'Back to the wall · relax'),
    ],
  },

  ex_mob_wall_slide_liftoff: {
    view: { yaw: -90 },
    props: [
      { kind: 'roller', id: 'roller', at: { anchor: 'roll' }, along: 'across', len: 80 },
      { kind: 'wall', touch: { prop: 'roller' } },
    ],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.55, 165), len: 9, wid: 6 }],
    keys: [
      key(stand({ at: { roll: sp('forearmR', 0.55, 270) } }, arms({ flex: 90, abd: 8, el: 92, pron: 90, pro: 3 })), 1.2, 0.6, 'Forearms on the roller · push in'),
      key(stand({ at: { roll: sp('forearmR', 0.55, 270) } }, arms({ flex: 150, plane: 30, abd: 30, el: 30, pron: 90, pro: 3 })), 2, 0.2, 'Roll up into a Y'),
      key(stand({ at: { roll: sp('forearmR', 0.55, 270, 3) } }, arms({ flex: 158, plane: 30, abd: 30, el: 27, pron: 90, pro: 3 })), 0.8, 2, 'Lift off 2–3 cm · hold 3 s'),
      key(stand({ at: { roll: sp('forearmR', 0.55, 270) } }, arms({ flex: 90, abd: 8, el: 92, pron: 90, pro: 3 })), 2, 0.4, 'Slide down slowly'),
    ],
  },

  ex_mob_wrist_extension_rocks: {
    view: { yaw: -90, elev: 10 },
    balance: { a: ['hands'], b: ['knees'] },
    pin: ['knees'],
    lock: ['armR', 'armL'],
    focus: [{ at: sp('forearmR', 0.8, 0), len: 9, wid: 4 }],
    keys: [
      key(quadruped(), 1, 0.4, 'Palms flat · elbows locked'),
      key(quadruped(arms({ flex: 62, ext: 110 }), { legR: { flex: 68 }, legL: { flex: 68 } }), 1.6, 0.6, 'Rock the shoulders past the wrists'),
      key(quadruped(arms({ flex: 62, ext: 110, grip: -0.55 }), { legR: { flex: 68 }, legL: { flex: 68 } }), 0.8, 1.6, 'Lift the fingers, palms down · hold 5 s'),
      key(quadruped(), 1.4, 0.3, 'Rock back'),
    ],
  },

  ex_stab_sidelying_er: {
    view: { yaw: 0, elev: 24 },
    props: [
      { kind: 'dumbbell', hand: 'R' },
      { kind: 'towel', at: sp('upperArmR', 0.88, 270), along: 'across', len: 22 },
    ],
    focus: [{ at: sp('chest', 0.25, 140), len: 9, wid: 6 }],
    keys: [
      key(sideLyingL({ armR: { abd: 2, el: 90, rot: -55, pron: 0, grip: 0.9 }, armL: { flex: 150, el: 70 } }), 1, 0.4, 'Elbow on the towel, forearm across the belly'),
      key(sideLyingL({ armR: { abd: 2, el: 90, rot: 45, pron: 0, grip: 0.9 }, armL: { flex: 150, el: 70 } }), 1.6, 0.8, 'Rotate up · elbow stays put'),
      key(sideLyingL({ armR: { abd: 2, el: 90, rot: -55, pron: 0, grip: 0.9 }, armL: { flex: 150, el: 70 } }), 2.2, 0.3, 'Lower slowly'),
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
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 90, rot: 30 })), 1, 0.5, 'Arms in a Y, thumbs up'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 90, rot: 30, pro: -2, elev: -2 })), 0.8, 0.3, 'Set the blades down and back'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: -14, abd: 137, el: 0, pron: 90, rot: 30, pro: -2, elev: -2 })), 1.2, 2.4, 'Lift 3–5 cm · hold 3 s'),
      key(prone({ neck: { flex: 8 } }, arms({ plane: 0, abd: 135, el: 0, pron: 90, rot: 30 })), 1.4, 0.4, 'Lower slowly'),
    ],
  },

  ex_stab_wall_hs_shrugs: {
    view: { yaw: -90 },
    support: ['hands'],
    pin: ['hands'],
    props: [{ kind: 'wall', touch: sp('chest', 0.5, 0), face: 'front' }],
    focus: [{ at: sp('chest', 0.45, 95), len: 10, wid: 6 }, { at: sp('chest', 0.05, 120), len: 8, wid: 5 }],
    keys: [
      key(pose({ pitch: 180 }, arms({ flex: 178, abd: 6, el: 0, pron: 90, ext: 90, elev: -2 }), { legR: { dorsi: -40 }, legL: { dorsi: -40 } }), 1.2, 0.4, 'Let the shoulders sink 1–3 cm'),
      key(pose({ pitch: 180 }, arms({ flex: 178, abd: 6, el: 0, pron: 90, ext: 90, elev: 5 }), { legR: { dorsi: -40 }, legL: { dorsi: -40 } }), 1.2, 1.6, 'Shrug to the ears · push tall · hold 2 s'),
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
      key(plank(arms({ pro: 5, elev: -2, rot: 25 }), spine({ flex: 12 })), 1.2, 0.3, 'Protract fully · round the upper back'),
      key(plank(arms({ flex: 58, pro: 5, elev: -2, rot: 25, ext: 105 }), spine({ flex: 12 }), { legR: { dorsi: -25, toe: 40 }, legL: { dorsi: -25, toe: 40 } }), 1.8, 2.5, 'Lean the shoulders past the wrists · hold'),
      key(plank(arms({ pro: 0 })), 1.6, 0.3, 'Walk back · rest'),
    ],
  },
};
