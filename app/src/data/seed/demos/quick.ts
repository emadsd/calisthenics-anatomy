/** Demos — the quick exercises: power or a high pulse together with range, strength or balance.
 *  Working side = right (nearest the default camera). */
import { PALM_DOWN, arms, flatDorsi, key, legs, plank, pose, reach, sp, spine, stand } from '../../../demo/poses';
import type { ArmPose, DemoSpec, Key, Pose } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { FROG_DOWN, FROG_HOP, LOW_LUNGE, ONE, PAIR, PIKE_START, WORM, airplane, mirror, worm, wormStep } from './combined';
import { PUSH_BOTTOM, PUSH_TOP, SPLIT_LOW } from './common';
import { ARMS_BACK, AT_SHOULDERS, AT_SIDES, HALF_UP, OVERHEAD, RUN_ARM, climb, highKnee, inAir, on, squatTo, times, tiptoe } from './hybrid';
import { ON_BAR, chinOver, deadHang } from './train';
import { ABS_FOCUS, DELT_FOCUS, GLUTE_FOCUS, HAM_FOCUS, LAT_FOCUS, LUNGE_BACK, LUNGE_LIFT, QUAD_FOCUS, inverted } from './trainMore';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const UPPER_BACK_FOCUS = { at: sp('chest', 0.3, 180), len: 12, wid: 12 };
const LOW_BACK_FOCUS = { at: sp('abdomen', 0.5, 180), len: 14, wid: 8 };
const SIDE_ABS_FOCUS = { at: sp('abdomen', 0.4, 60), len: 12, wid: 7 };
const SIDE_HIP_FOCUS = { at: sp('pelvis', 0.45, 90), len: 9, wid: 7 };
const HIP_FLEXOR_FOCUS = { at: sp('thighR', 0.15, 0), len: 9, wid: 6 };
const INNER_THIGH_FOCUS = { at: sp('thighL', 0.35, 270), len: 13, wid: 6 };
const CALF_FOCUS = { at: sp('shankR', 0.3, 180), len: 11, wid: 6 };
const SHOULDER_BLADE_FOCUS = { at: sp('chest', 0.45, 95), len: 10, wid: 6 };

// ─── Jumps ──────────────────────────────────────────────────────────────────────────────

/** Legs wide and turned out, ankles 44 cm from the middle: at the bottom, and on the balls of the feet. */
const WIDE = {
  low: stand({ pitch: 23.9 }, legs({ flex: 80.6, kn: 93.5, abd: 52.5, rot: -0.9, dorsi: 31.3, inv: 22.2 })),
  toes: stand({ pitch: 3 }, legs({ flex: 11, kn: 10.9, abd: 26.2, rot: 28.2, dorsi: -24, toe: 32, inv: 18.8 })),
  air: (air: number): Pose => stand({ air }, legs({ flex: 8, kn: 8, abd: 26, rot: 26, dorsi: -34, inv: 8 })),
};
/** The wide squat with the right hand on the floor, back long. */
const JACK_LOW = pose(WIDE.low, { pitch: 44, lumbar: { flex: 10 }, thorax: { flex: 14, rot: -8 }, neck: { flex: -22 }, armR: { flex: 70, abd: 0, el: 6, pron: 120, grip: 0.1 }, armL: { flex: 30, abd: 26, el: 60, pron: 80 } }, legs({ flex: 100.7, dorsi: 31.3 }));
const GUARD: ArmPose = { flex: 58, abd: 4, el: 96, pron: 80 };

/** Deep over the right leg, the left one straight to the side on its heel, feet a metre apart. */
const COSSACK = stand({ pitch: 11.2, roll: 3.7, lumbar: { flex: 8, side: -4.4 }, neck: { flex: -14 } }, { legR: { flex: 124.3, kn: 129.5, abd: 30.1, rot: 7.7, dorsi: 21.3, inv: -21.7 }, legL: { flex: 53.6, kn: 2, abd: 61.7, rot: 4, dorsi: 5.4 } }, arms({ flex: 70, abd: 4, el: 96, pron: 80 }));
/** Between the two: off the right foot, and in the air with the legs changing over. */
const COSSACK_OFF = stand({ pitch: 12, roll: -4 }, { legR: { flex: 46, kn: 44, abd: 30, rot: 16, dorsi: -8, toe: 20, inv: 4 }, legL: { flex: 34, kn: 14, abd: 40, rot: 10, dorsi: -14 } }, arms(GUARD));
const COSSACK_AIR = stand({ pitch: 10, air: 9 }, legs({ flex: 38, kn: 34, abd: 36, rot: 14, dorsi: -18 }), arms(GUARD));

/** Standing on the right leg, its knee bent by `kn`°; the left foot behind. */
const oneLeg = (kn: number, lean: number, ...o: Pose[]): Pose => {
  const flex = kn * 0.8 + lean * 0.75;
  return stand({ pitch: lean }, { legR: { flex, kn, dorsi: flatDorsi(kn, flex, lean), abd: -3, inv: -3 }, legL: { flex: 12 + lean * 0.5, kn: 62, dorsi: -18, abd: 3 } }, arms(GUARD), ...o);
};
const ONE_LEG_TOES = stand({ pitch: 4 }, { legR: { flex: 9, kn: 14, dorsi: -26, toe: 34, abd: -3 }, legL: { flex: 22, kn: 58, dorsi: -24, abd: 3 } }, arms(GUARD));
const ONE_LEG_AIR = (air: number, ...o: Pose[]): Pose => stand({ pitch: 2, air }, { legR: { flex: 6, kn: 10, dorsi: -34, abd: -2 }, legL: { flex: 30, kn: 58, dorsi: -24, abd: 3 } }, arms(GUARD), ...o);

/** Tall on the right leg, the left knee at hip height, arms as in a run. */
const KNEE_HIGH = stand({ pitch: 1 }, { legR: { flex: 3, kn: 4, dorsi: flatDorsi(4, 3, 1), abd: -2 }, legL: { flex: 94, kn: 98, dorsi: 4, abd: 2 }, armR: RUN_ARM.fwd, armL: RUN_ARM.back });
const LUNGE_ARMS: Pose = { armR: RUN_ARM.back, armL: RUN_ARM.fwd };

// ─── On the hands ───────────────────────────────────────────────────────────────────────

/** From the plank the feet come in to 84 cm behind the hands, legs all but straight, hips high. */
const PIKE_IN = plank({ pitch: 132, lumbar: { flex: 14.8 }, thorax: { flex: -0.9 }, neck: { flex: -6 } }, arms({ flex: 153.9, abd: 6.9, el: 2, ext: 79.6 }), legs({ flex: 113.1, kn: 12, dorsi: -21, toe: 30 }));
const PIKE_HOP = plank({ pitch: 124.6, lumbar: { flex: 8.6 }, thorax: { flex: 6 }, neck: { flex: -8 } }, arms({ flex: 142.5, abd: 7, el: 2, ext: 84.7 }), legs({ flex: 98.1, kn: 29.7, dorsi: -30, toe: 0 }));
/** A plank whose right foot stands flat outside the right hand. */
const SPIDER = stand(
  { pitch: 63.3, lumbar: { flex: 22.2 }, thorax: { flex: 12 }, neck: { flex: -16 } },
  { legR: { flex: 143.4, kn: 79.7, dorsi: -0.9, abd: 31.3, rot: -8.8, inv: 13.9 }, legL: { flex: 1.3, kn: 4, dorsi: 10.9, toe: 50, abd: 2 } },
  { armR: { ...PALM_DOWN, flex: 93, abd: 7.4, el: 3, ext: 91.3 }, armL: { ...PALM_DOWN, flex: 93.8, abd: 7.3, el: 3, ext: 90.6 } },
);
/** The foot on its way there, past the outside of the arm. */
const SPIDER_STEP = pose(plank(PUSH_TOP), { pitch: 72, legR: { flex: 92, kn: 104, dorsi: -20, toe: 0, abd: 32 }, legL: { flex: 2 } });
/** In the sprinter's lunge, both feet off the floor and passing each other. */
const SPRINT_HOP = pose(LOW_LUNGE, { pitch: 75.8 }, arms({ flex: 112.6, ext: 91.8 }), { legR: { flex: 126, kn: 125, dorsi: -24, toe: 0, abd: 8, rot: 0, inv: 0 }, legL: { flex: 126, kn: 125, dorsi: -24, toe: 0, abd: 6, rot: 0, inv: 0 } });
/** The plank of the toe touch: hands and toes 126 cm apart, as in the pike. */
const PLANK_126 = plank({ pitch: 72.8 }, arms({ flex: 62.3, abd: 8.8, el: 3, ext: 92.3 }), legs({ dorsi: 9 }));
/** On the way up the hips are half-way, and the right hand leaves the floor. */
const TOUCH_LIFT = plank({ pitch: 98.6, lumbar: { flex: 4 }, neck: { flex: -6 } }, arms({ flex: 102.7, abd: 7, el: 2, ext: 87.5 }), legs({ flex: 47.1, kn: 2, dorsi: 17.7, toe: 40 }), { armR: { flex: 92, el: 78, ext: 20 } });
/** One hand to the other shin, hips high. */
const TOUCH_SHIN = pose(PIKE_START, { thorax: { rot: -12 }, reachR: reach('shankL', 0.42, 20, { tool: 'palm', elbow: 'out' }) });

/** The bottom of the push-up after a walk-out, hands 130 cm in front of the ankles. */
const PUSH_130 = plank(PUSH_BOTTOM);

/** Feet off the floor for a moment, `abd`° apart. */
const jackHop = (abd: number): Pose => plank(PUSH_TOP, { pitch: 75.5 }, arms({ flex: 67 }), legs({ flex: 8, kn: 12, dorsi: -12, toe: 10, abd }));

/** The kick into a handstand: one leg under the body and the other long behind, the kick, and the line at the wall. */
const KICK = {
  ready: pose({ pitch: 114, lumbar: { flex: 12.8 }, thorax: { flex: 13.6 }, neck: { flex: -14 } }, arms({ ...PALM_DOWN, flex: 170.1, abd: 6, el: 0, ext: 59.9, elev: 4 }), { legL: { flex: 146.2, kn: 58.9, dorsi: 15.4, toe: 40, abd: 2 }, legR: { flex: 55.2, kn: 6, dorsi: -34, abd: 2 } }),
  go: pose({ pitch: 165.2, neck: { flex: -14 } }, arms({ ...PALM_DOWN, flex: 162.7, abd: 6, el: 0, ext: 91.8, elev: 4 }), { legL: { flex: 132.5, kn: 30.4, dorsi: -20, toe: 10, abd: 2 }, legR: { flex: -8, kn: 4, dorsi: -38, abd: 2 } }),
  up: inverted(184, 0, 4, { lumbar: { flex: -2 } }),
};

// ─── Standing ───────────────────────────────────────────────────────────────────────────

/** Right hand to the left foot, the other arm up; feet flat, 80 cm apart. */
const CROSS = stand(
  { pitch: 78.8, roll: -8.3, lumbar: { flex: 29.8, rot: -14 }, thorax: { flex: 25.9, rot: -43.9 }, neck: { rot: -20 } },
  { legR: { flex: 91.3, kn: 10.8, abd: 22.1, rot: 18.3, dorsi: -9.4, inv: 17.7 }, legL: { flex: 99.8, kn: 13.9, abd: 20.8, rot: 0.7, dorsi: -7.4, inv: 17.4 } },
  { armR: { flex: 123.4, abd: 7.3, el: 4, pron: 120 }, armL: { flex: 6.8, abd: 64.6, el: 4, pron: 90 } },
);
const WIDE_TALL = stand(legs({ abd: 21, rot: 8, flex: 2, kn: 2, dorsi: 0, inv: 12 }), arms({ abd: 88, el: 4, pron: 90 }));

/** A swing with the right hand alone, the left arm out. */
const swingOne = (pitch: number, hip: number, kn: number, flex: number): Pose =>
  stand({ pitch }, legs({ flex: hip, kn, dorsi: flatDorsi(kn, hip, pitch), abd: 18, rot: 14, inv: -14 }), { armR: { flex, abd: -12, rot: -6, el: 5, pron: 120, grip: 0.95 }, armL: { flex: flex * 0.5, abd: 44, el: 16, pron: 80 } }, { neck: { flex: pitch * -0.25 } });

const SNATCH_ARM = { hang: { flex: 76.3, abd: -15.6, el: 4, pron: 172, grip: 0.95 }, high: { flex: 39, abd: 72, rot: -76, el: 124, pron: 52, ext: -12, dev: -14, grip: 0.95, elev: 4 } } satisfies Record<string, ArmPose>;
const FREE_ARM: ArmPose = { flex: 20, abd: 34, el: 24, pron: 80 };

/** Dumbbells hanging straight down whatever the trunk does. */
const hanging = (pitch: number): Pose => arms({ flex: 2 + pitch, abd: 15, el: 6, pron: 90, grip: 0.95 });

/** One leg up in the kick, standing on the other. */
const kick = (flex: number, abd: number, lean: number, ...o: Pose[]): Pose => stand({ pitch: lean }, { legL: { flex: 2 + lean, kn: 6, dorsi: flatDorsi(6, 2 + lean, lean), abd: -2 }, legR: { flex, kn: flex > 60 ? 4 : 10, dorsi: flex > 60 ? 6 : -18, abd } }, ...o);
const ARMS_FWD: ArmPose = { flex: 82, abd: 4, el: 6, pron: 120 };
const WINGS: ArmPose = { abd: 62, el: 14, pron: 90 };

/** A move of the toe touch: the other hand and the toes carry it, this hand is in the air. */
const touching = (p: Pose, hand: 'R' | 'L', dur: number, hold: number, cue: string): Key => ({ ...key(p, dur, hold, cue), pin: [hand === 'R' ? 'handL' : 'handR', 'toes'], off: [`hand${hand}`] });

const feet = (p: Pose, dur: number, hold: number, cue: string, pin: Key['pin'] = ['feet']): Key => ({ ...key(p, dur, hold, cue), pin });

export const quickDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  // ═══ POWER + MOBILITY ════════════════════════════════════════════════════════════════
  ex_mix_frog_jump: {
    still: 2,
    view: { yaw: -40, elev: 8 },
    pin: ['feet'],
    focus: [GLUTE_FOCUS, QUAD_FOCUS],
    keys: [
      key(FROG_DOWN, 0.5, 0.4, 'Deep squat, hands on the floor'),
      key(pose(WIDE.toes, arms({ flex: 84, abd: 12, el: 34, pron: 80 })), 0.44, 0, 'Jump straight up…'),
      key(pose(WIDE.air(22), arms({ flex: 142, abd: 12, el: 20, pron: 80 })), 0.21, 0, '…and reach for the ceiling'),
      key(pose(WIDE.toes, arms({ flex: 110, abd: 12, el: 26, pron: 80 })), 0.21, 0, 'Land on the balls of the feet…'),
      key(pose(WIDE.low, arms({ flex: 76, abd: 8, el: 30, pron: 80 })), 0.36, 0, '…and sink all the way down'),
    ],
  },
  ex_mix_cossack_switch: {
    still: 0,
    view: { yaw: 0, elev: 10 },
    pin: ['feet'],
    focus: [GLUTE_FOCUS, INNER_THIGH_FOCUS],
    keys: [
      key(COSSACK, 0.4, 0.7, 'Deep into one leg, the other straight'),
      key(COSSACK_OFF, 0.28, 0, 'Push off, low and quick…'),
      key(COSSACK_AIR, 0.14, 0, '…change legs in the air'),
      key(mirror(COSSACK_OFF), 0.14, 0, 'Land on a soft knee…'),
      key(mirror(COSSACK), 0.4, 0.7, '…and sink into the other side'),
      key(mirror(COSSACK_OFF), 0.28, 0, 'Push off, low and quick…'),
      key(COSSACK_AIR, 0.14, 0, '…change legs in the air'),
      key(COSSACK_OFF, 0.14, 0, 'Land on a soft knee…'),
    ],
  },
  ex_mix_wide_squat_jump: {
    still: 0,
    view: { yaw: -24, elev: 8 },
    pin: ['feet'],
    focus: [GLUTE_FOCUS, INNER_THIGH_FOCUS],
    keys: [
      key(pose(WIDE.low, arms({ flex: 62, abd: 2, el: 92, pron: 80 })), 0.5, 0.6, 'Wide stance, knees out, trunk tall'),
      key(pose(WIDE.toes, arms({ flex: 20, abd: 12, el: 20, pron: 80 })), 0.34, 0, 'Jump, legs stay wide'),
      key(pose(WIDE.air(20), arms({ flex: -10, abd: 16, el: 12, pron: 80 })), 0.2, 0, 'Jump, legs stay wide'),
      key(pose(WIDE.toes, arms({ flex: 20, abd: 12, el: 30, pron: 80 })), 0.2, 0, 'Land wide, straight into the next squat'),
    ],
  },
  ex_mix_pike_jump: {
    still: 2,
    view: { yaw: -90, elev: 8 },
    pin: ['hands'],
    rest: ['hands', 'toes'],
    focus: [ABS_FOCUS, HAM_FOCUS],
    keys: [
      on('hands', plank(PUSH_TOP), 0.24, 0.3, 'Straight-arm plank, body tight'),
      { ...on('hands', PIKE_HOP, 0.24, 0, 'Jump the feet in, legs straight'), off: ['feet'] },
      on('hands', PIKE_IN, 0.24, 0.35, 'Hips high, chest to the thighs'),
      { ...on('hands', PIKE_HOP, 0.24, 0, 'Jump back to the plank'), off: ['feet'] },
    ],
  },
  ex_mix_high_kick: {
    still: 2,
    view: { yaw: -76, elev: 6 },
    pin: ['footL'],
    focus: [HAM_FOCUS, HIP_FLEXOR_FOCUS],
    keys: [
      feet(stand(arms(ARMS_FWD)), 0.5, 0.15, 'Stand tall, arms forward', ['footL']),
      feet(kick(-12, 2, 4, arms(ARMS_FWD)), 0.36, 0, 'Swing one straight leg up…', ['footL']),
      feet(kick(110, -4, -4, spine({ flex: 8 }), arms({ ...ARMS_FWD, flex: 78 })), 0.44, 0.04, '…to the opposite hand', ['footL']),
      feet(kick(36, 1, 0, arms(ARMS_FWD)), 0.42, 0, 'Down under control', ['footL']),
      feet(stand(arms(ARMS_FWD)), 0.26, 0.1, 'Foot down, other leg', ['footR']),
      feet(mirror(kick(-12, 2, 4, arms(ARMS_FWD))), 0.36, 0, 'Swing one straight leg up…', ['footR']),
      feet(mirror(kick(110, -4, -4, spine({ flex: 8 }), arms({ ...ARMS_FWD, flex: 78 }))), 0.44, 0.04, '…to the opposite hand', ['footR']),
      feet(mirror(kick(36, 1, 0, arms(ARMS_FWD))), 0.42, 0, 'Down under control', ['footR']),
    ],
  },
  ex_mix_kip_swing: {
    still: 0,
    view: { yaw: -76, elev: 5 },
    ...ON_BAR,
    focus: [LAT_FOCUS, ABS_FOCUS],
    keys: [
      key(deadHang(0, { pitch: 16, lumbar: { flex: -12 }, thorax: { flex: -8 }, neck: { flex: 6 } }, arms({ flex: 202 }), legs({ flex: -16, kn: 6 })), 0.62, 0.06, 'Chest through: one long arch'),
      key(deadHang(-2, arms({ flex: 178 })), 0.3, 0, 'Push the bar down…'),
      key(deadHang(-4, { pitch: -24, lumbar: { flex: 14 }, thorax: { flex: 10 } }, arms({ flex: 142 }), legs({ flex: 34, kn: 3 })), 0.34, 0.06, '…into a tight hollow, knees straight'),
      key(deadHang(-2, arms({ flex: 178 })), 0.34, 0, 'And let it swing back'),
    ],
  },
  ex_mix_sprinter_switch: {
    still: 0,
    view: { yaw: -90, elev: 8 },
    pin: ['hands'],
    rest: ['hands', 'toes'],
    focus: [HIP_FLEXOR_FOCUS, GLUTE_FOCUS],
    keys: [
      on('hands', LOW_LUNGE, 0.3, 0.36, 'Long lunge, both hands on the floor'),
      { ...on('hands', SPRINT_HOP, 0.28, 0, 'Hop and change legs'), off: ['feet'] },
      on('hands', mirror(LOW_LUNGE), 0.3, 0.36, 'Land long, hips low'),
      { ...on('hands', mirror(SPRINT_HOP), 0.28, 0, 'Hop and change legs'), off: ['feet'] },
    ],
  },
  ex_mix_circle_kick: {
    still: 3,
    view: { yaw: 12, elev: 8 },
    pin: ['footL'],
    focus: [SIDE_HIP_FOCUS, HIP_FLEXOR_FOCUS],
    keys: [
      key(kick(4, 8, 2, arms(WINGS)), 0.45, 0.2, 'Tall on one leg, arms out'),
      key(kick(40, -16, 0, arms(WINGS)), 0.34, 0, 'Across in front…'),
      key(kick(90, 2, -6, arms(WINGS)), 0.32, 0, '…up…'),
      key(kick(66, 56, -4, { roll: -8 }, arms(WINGS)), 0.3, 0, '…out to the side, as high as it goes…'),
      key(kick(14, 44, 0, { roll: -6 }, arms(WINGS)), 0.34, 0, '…and down in one big circle'),
    ],
  },

  // ═══ CARDIO + MOBILITY ═══════════════════════════════════════════════════════════════
  ex_mix_spiderman_climber: {
    still: 2,
    view: { yaw: -66, elev: 12 },
    pin: ['hands'],
    rest: ['hands', 'toes'],
    focus: [ABS_FOCUS, HIP_FLEXOR_FOCUS],
    keys: [
      on('hands', plank(PUSH_TOP), 0.26, 0.1, 'Straight-arm plank'),
      { ...on('hands', SPIDER_STEP, 0.24, 0, 'One foot outside the hand…'), off: ['footR'] },
      on('hands', SPIDER, 0.24, 0.3, '…flat, and let the hips sink'),
      { ...on('hands', SPIDER_STEP, 0.24, 0, 'Back to a straight plank'), off: ['footR'] },
      on('hands', plank(PUSH_TOP), 0.24, 0.1, 'Back to a straight plank'),
      { ...on('hands', mirror(SPIDER_STEP), 0.24, 0, 'Other side'), off: ['footL'] },
      on('hands', mirror(SPIDER), 0.24, 0.3, 'Other side'),
      { ...on('hands', mirror(SPIDER_STEP), 0.24, 0, 'Back to a straight plank'), off: ['footL'] },
    ],
  },
  ex_mix_toe_touch_plank: {
    still: 2,
    view: { yaw: -72, elev: 12 },
    pin: ['hands', 'toes'],
    rest: ['hands', 'toes'],
    focus: [DELT_FOCUS, HAM_FOCUS],
    keys: [
      { ...key(PLANK_126, 0.4, 0.15, 'Straight-arm plank'), pin: ['handR', 'toes'] },
      touching(TOUCH_LIFT, 'R', 0.4, 0, 'Hips up, hand to the opposite shin'),
      touching(TOUCH_SHIN, 'R', 0.4, 0.3, 'Hips up, hand to the opposite shin'),
      touching(TOUCH_LIFT, 'R', 0.4, 0, 'Back to a straight plank'),
      { ...key(PLANK_126, 0.4, 0.15, 'Back to a straight plank'), pin: ['handL', 'toes'] },
      touching(mirror(TOUCH_LIFT), 'L', 0.4, 0, 'Other hand, the hips don’t tip'),
      touching(mirror(TOUCH_SHIN), 'L', 0.4, 0.3, 'Other hand, the hips don’t tip'),
      touching(mirror(TOUCH_LIFT), 'L', 0.4, 0, 'Back to a straight plank'),
    ],
  },
  ex_mix_squat_burpee: {
    still: 4,
    view: { yaw: -66, elev: 10 },
    pin: ['feet'],
    rest: ['hands', 'toes'],
    focus: [GLUTE_FOCUS, ABS_FOCUS],
    keys: [
      key(pose(WIDE.toes, arms({ flex: 60, abd: 10, el: 40, pron: 80 })), 0.24, 0, 'Land wide and soft'),
      key(FROG_DOWN, 0.5, 0.05, 'Deep squat, hands to the floor'),
      { ...on('hands', FROG_HOP, 0.26, 0, 'Jump the feet back to a plank'), off: ['feet'] },
      on('hands', plank(PUSH_TOP), 0.26, 0.08, 'Jump the feet back to a plank'),
      { ...on('hands', FROG_HOP, 0.28, 0, 'Jump in, outside the hands…'), off: ['feet'] },
      on('hands', FROG_DOWN, 0.28, 0.3, '…deep, heels down, chest up'),
      key(pose(WIDE.toes, arms({ flex: 84, abd: 12, el: 34, pron: 80 })), 0.44, 0, 'And jump from there'),
      key(pose(WIDE.air(18), arms({ flex: 142, abd: 12, el: 20, pron: 80 })), 0.19, 0, 'And jump from there'),
    ],
  },
  ex_mix_squat_jack: {
    still: 2,
    view: { yaw: -20, elev: 8 },
    pin: ['feet'],
    focus: [INNER_THIGH_FOCUS, GLUTE_FOCUS],
    keys: [
      key(stand({ air: 0 }, legs({ flex: 4, kn: 8, abd: 0, rot: 6, dorsi: 4 }), arms({ flex: 30, abd: 10, el: 60, pron: 80 })), 0.24, 0.1, 'Stand tall, feet together'),
      key(stand({ air: 7 }, legs({ flex: 14, kn: 20, abd: 12, rot: 16, dorsi: -20 }), arms({ flex: 40, abd: 14, el: 50, pron: 80 })), 0.18, 0, 'Jump the feet wide…'),
      key(JACK_LOW, 0.34, 0.14, '…sink, one hand to the floor'),
      key(stand({ pitch: 8, air: 7 }, legs({ flex: 26, kn: 32, abd: 14, rot: 16, dorsi: -20 }), arms({ flex: 40, abd: 14, el: 50, pron: 80 })), 0.34, 0, 'Jump them together, stand tall'),
      key(stand({ air: 0 }, legs({ flex: 4, kn: 8, abd: 0, rot: 6, dorsi: 4 }), arms({ flex: 30, abd: 10, el: 60, pron: 80 })), 0.18, 0.1, 'Jump them together, stand tall'),
      key(stand({ air: 7 }, legs({ flex: 14, kn: 20, abd: 12, rot: 16, dorsi: -20 }), arms({ flex: 40, abd: 14, el: 50, pron: 80 })), 0.18, 0, 'And wide again, the other hand'),
      key(mirror(JACK_LOW), 0.34, 0.14, 'And wide again, the other hand'),
      key(stand({ pitch: 8, air: 7 }, legs({ flex: 26, kn: 32, abd: 14, rot: 16, dorsi: -20 }), arms({ flex: 40, abd: 14, el: 50, pron: 80 })), 0.34, 0, 'Jump them together, stand tall'),
    ],
  },
  ex_mix_ski_swing: {
    still: 2,
    view: { yaw: -90, elev: 6 },
    pin: ['feet'],
    focus: [GLUTE_FOCUS, LOW_BACK_FOCUS],
    keys: [
      key(tiptoe(4, arms({ flex: 168, abd: 10, el: 8, pron: 80 })), 0.5, 0.12, 'Reach tall, up on the toes'),
      key(stand({ pitch: 24 }, legs({ flex: 38, kn: 26, dorsi: flatDorsi(26, 38, 24), abd: 4 }), arms({ flex: 74, abd: 8, el: 8, pron: 80 })), 0.3, 0, 'Hips back, arms swing down…'),
      key(stand({ pitch: 58 }, legs({ flex: 82, kn: 40, dorsi: flatDorsi(40, 82, 58), abd: 4 }), arms({ flex: -34, abd: 12, el: 6, pron: 80 }), { neck: { flex: -16 } }), 0.34, 0.1, '…and far behind you, back flat'),
      key(stand({ pitch: 24 }, legs({ flex: 38, kn: 26, dorsi: flatDorsi(26, 38, 24), abd: 4 }), arms({ flex: 60, abd: 8, el: 12, pron: 80 })), 0.32, 0, 'Stand up fast'),
    ],
  },
  ex_mix_cross_toe_touch: {
    still: 1,
    view: { yaw: -14, elev: 8 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    focus: [HAM_FOCUS, SIDE_ABS_FOCUS],
    keys: [
      key(WIDE_TALL, 1, 0.15, 'Feet wide, arms out, stand tall'),
      key(CROSS, 1.05, 0.25, 'Fold and turn: hand to the opposite foot'),
      key(WIDE_TALL, 1, 0.15, 'All the way up'),
      key(mirror(CROSS), 1.05, 0.25, 'Other side, the free arm points up'),
    ],
  },

  // ═══ CARDIO + STRENGTH ═══════════════════════════════════════════════════════════════
  ex_mix_lunge_knee_drive: {
    still: 0,
    view: { yaw: -80, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    focus: [GLUTE_FOCUS, QUAD_FOCUS],
    keys: [
      key(KNEE_HIGH, 0.52, 0.35, 'Tall on one leg, knee high'),
      key(pose(LUNGE_BACK, LUNGE_ARMS), 0.58, 0, 'Step far back…'),
      key(pose(SPLIT_LOW, LUNGE_ARMS), 0.55, 0.15, '…knee to just off the floor'),
      key(pose(LUNGE_BACK, LUNGE_ARMS), 0.5, 0, 'Drive through the front heel'),
    ],
  },
  ex_mix_pushup_climber: {
    still: 1,
    view: { yaw: -90, elev: 6 },
    pin: ['toes'],
    rest: ['hands', 'toes'],
    focus: [CHEST_FOCUS, ABS_FOCUS],
    keys: [
      on('hands', plank(PUSH_TOP), 0.3, 0.15, 'Straight-arm plank'),
      on('toes', plank(PUSH_BOTTOM), 0.8, 0.08, 'One clean push-up'),
      on('toes', plank(PUSH_TOP), 0.5, 0, 'One clean push-up'),
      ...times(2, () => [on('hands', climb('R'), 0.32, 0.02, 'Four fast knees to the chest'), on('hands', climb('L'), 0.32, 0.02, 'Four fast knees to the chest')]),
    ],
  },
  ex_mix_farmer_march: {
    view: { yaw: -40, elev: 6 },
    pin: { joint: 'root' },
    props: PAIR,
    focus: [{ at: sp('forearmR', 0.3, 0), len: 12, wid: 6 }, SIDE_HIP_FOCUS],
    keys: times(3, () => [key(highKnee('R', AT_SIDES), 0.42, 0.06, 'Knees high, dumbbells still'), key(highKnee('L', AT_SIDES), 0.42, 0.06, 'Tall, soft feet, steady pace')]),
  },
  ex_mix_squat_curl_press: {
    still: 1,
    view: { yaw: -60, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [QUAD_FOCUS, DELT_FOCUS],
    keys: [
      key(squatTo(0, 24, 12, AT_SIDES), 0.5, 0.15, 'Dumbbells at your sides'),
      key(squatTo(0.86, 26, 12, hanging(22)), 0.9, 0.1, 'Squat, chest up'),
      key(squatTo(0, 24, 12, AT_SIDES), 0.7, 0, 'Stand up…'),
      key(stand(arms({ flex: 6, abd: 6, el: 84, pron: 74, grip: 0.95 })), 0.34, 0, '…curl…'),
      key(stand(AT_SHOULDERS), 0.34, 0.05, '…to the shoulders…'),
      key(stand(HALF_UP), 0.34, 0, '…and press overhead'),
      key(stand(OVERHEAD), 0.38, 0.25, '…and press overhead'),
      key(stand(HALF_UP), 0.4, 0, 'Down the same way'),
      key(stand(AT_SHOULDERS), 0.4, 0, 'Down the same way'),
      key(stand(arms({ flex: 6, abd: 6, el: 84, pron: 74, grip: 0.95 })), 0.36, 0, 'Down the same way'),
    ],
  },
  ex_mix_lunge_press: {
    still: 3,
    view: { yaw: -76, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    lock: ['legR'],
    props: PAIR,
    focus: [GLUTE_FOCUS, DELT_FOCUS],
    keys: [
      key(stand(AT_SHOULDERS), 0.6, 0.2, 'Dumbbells on the shoulders'),
      key(pose(LUNGE_LIFT, AT_SHOULDERS), 0.4, 0, 'Step one leg back…'),
      key(pose(LUNGE_BACK, AT_SHOULDERS), 0.45, 0, 'Step one leg back…'),
      key(pose(SPLIT_LOW, AT_SHOULDERS), 0.7, 0.15, '…knee to just off the floor'),
      key(pose(LUNGE_BACK, AT_SHOULDERS), 0.6, 0, 'Push through the front heel'),
      key(pose(LUNGE_LIFT, AT_SHOULDERS), 0.45, 0, 'Push through the front heel'),
      key(stand(AT_SHOULDERS), 0.36, 0, 'Stand, then press overhead'),
      key(stand(HALF_UP), 0.36, 0, 'Stand, then press overhead'),
      key(stand(OVERHEAD), 0.4, 0.3, 'Arms by the ears, ribs down'),
      key(stand(HALF_UP), 0.5, 0, 'Back to the shoulders · then the other leg'),
    ],
  },
  ex_mix_walkout_pushup: {
    still: 7,
    view: { yaw: -90, elev: 8 },
    pin: ['toes'],
    rest: ['hands', 'toes'],
    focus: [CHEST_FOCUS, HAM_FOCUS],
    keys: [
      key(stand({ neck: { flex: 2 } }), 0.8, 0.2, 'Stand tall'),
      key(worm(WORM['36/36']), 1, 0.05, 'Fold, hands to the floor'),
      ...wormStep('36/36', '60/36', 'R', 'Walk the hands out', 0),
      ...wormStep('60/36', '60/84', 'L', 'Walk the hands out', 0),
      ...wormStep('60/84', '108/84', 'R', 'Walk the hands out', 0),
      ...wormStep('108/84', '108/130', 'L', 'Walk the hands out', 0),
      ...wormStep('108/130', '130/130', 'R', 'Walk the hands out', 0.1),
      on('toes', PUSH_130, 0.7, 0.05, 'One push-up'),
      on('toes', worm(WORM['130/130']), 0.5, 0.1, 'One push-up'),
      ...wormStep('130/130', '108/130', 'R', 'Walk back, legs long', 0),
      ...wormStep('108/130', '108/84', 'L', 'Walk back, legs long', 0),
      ...wormStep('108/84', '60/84', 'R', 'Walk back, legs long', 0),
      ...wormStep('60/84', '60/36', 'L', 'Walk back, legs long', 0),
      ...wormStep('60/36', '36/36', 'R', 'Walk back, legs long', 0),
    ],
  },
  ex_mix_jumping_pullup: {
    still: 2,
    view: { yaw: -76, elev: 6 },
    ...ON_BAR,
    hang: { joint: 'palms', y: 196 },
    focus: [LAT_FOCUS, CALF_FOCUS],
    keys: [
      key(stand({ pitch: 3.3, neck: { flex: -10 } }, arms({ ...PALM_DOWN, flex: 173.2, abd: 10, el: 6, grip: 0.85, elev: 4 }), legs({ flex: 40.4, kn: 62.5, dorsi: 27.9, abd: 5, rot: 6 })), 0.5, 0.4, 'Hands on the bar, knees bent'),
      key(stand({ pitch: 2, neck: { flex: -10 } }, arms({ ...PALM_DOWN, flex: 140, abd: 20, el: 52, grip: 0.85, elev: 2 }), legs({ flex: 8, kn: 14, dorsi: -26, toe: 30, abd: 5, rot: 6 })), 0.26, 0, 'Jump and pull at the same time…'),
      key(chinOver(legs({ flex: 22, kn: 44 })), 0.4, 0.4, '…chin over the bar'),
      key(deadHang(-2, arms({ flex: 128, abd: 24, el: 70 }), legs({ flex: 38, kn: 62 })), 1.3, 0, 'Lower for 3 s…'),
      key(deadHang(0, arms({ flex: 168, abd: 12, el: 14 }), legs({ flex: 46, kn: 72, dorsi: 8 })), 1.2, 0, '…to straight arms, then land softly'),
    ],
  },

  // ═══ POWER + STRENGTH ════════════════════════════════════════════════════════════════
  ex_mix_db_snatch: {
    still: 4,
    view: { yaw: -70, elev: 6 },
    pin: ['feet'],
    props: ONE,
    focus: [GLUTE_FOCUS, DELT_FOCUS],
    keys: [
      key(stand({ pitch: 55.7, lumbar: { flex: 15.5 }, thorax: { flex: 15.2 } }, legs({ flex: 125.9, kn: 101.8, dorsi: 33.9, abd: 21, rot: 16, inv: -9 }), { armR: SNATCH_ARM.hang, armL: FREE_ARM }, { neck: { flex: -26 } }), 0.8, 0.5, 'Flat back, arm long, hips back'),
      key(stand({ pitch: 22 }, legs({ flex: 36, kn: 30, dorsi: flatDorsi(30, 36, 22), abd: 12, rot: 9, inv: -4 }), { armR: { ...SNATCH_ARM.hang, flex: 36, abd: -6, pron: 150 }, armL: FREE_ARM }), 0.5, 0, 'Push the floor away, snap the hips…'),
      key(stand(legs({ flex: 2, kn: 4, dorsi: -22, toe: 30, abd: 10, rot: 8 }), { armR: SNATCH_ARM.high, armL: FREE_ARM }), 0.2, 0, '…elbow high, close to the body…'),
      key(squatTo(0.24, 8, 6, { armR: { flex: 176, abd: 6, rot: 0, el: 6, pron: 90, grip: 0.95 }, armL: FREE_ARM }), 0.24, 0.1, '…and punch it overhead'),
      key(stand(legs({ abd: 8, rot: 6 }), { armR: { flex: 174, abd: 8, rot: 0, el: 4, pron: 90, grip: 0.95 }, armL: FREE_ARM }), 0.4, 0.6, 'Stand tall under it'),
      key(stand(legs({ abd: 8, rot: 6 }), { armR: HALF_UP.armR!, armL: FREE_ARM }), 0.5, 0, 'Lower it to the shoulder…'),
      key(stand(legs({ abd: 8, rot: 6 }), { armR: AT_SHOULDERS.armR!, armL: FREE_ARM }), 0.4, 0.1, 'Lower it to the shoulder…'),
      key(stand({ pitch: 20 }, legs({ flex: 30, kn: 22, dorsi: flatDorsi(22, 30, 20), abd: 11, rot: 8, inv: -5 }), { armR: { flex: 26, abd: -2, el: 14, pron: 150, grip: 0.95 }, armL: FREE_ARM }), 0.6, 0, '…then to the floor'),
    ],
  },
  ex_mix_high_pull: {
    still: 2,
    view: { yaw: -64, elev: 6 },
    pin: ['feet'],
    props: PAIR,
    focus: [GLUTE_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(stand({ pitch: 46 }, legs({ flex: 62, kn: 34, dorsi: flatDorsi(34, 62, 46), abd: 4 }), arms({ flex: 42, abd: 7, el: 5, pron: 165, grip: 0.95 }), { neck: { flex: -14 } }), 0.6, 0.15, 'Hips back, dumbbells at the knees'),
      key(stand({ pitch: 8 }, legs({ flex: 12, kn: 12, dorsi: flatDorsi(12, 12, 8), abd: 4 }), arms({ flex: 18, abd: 12, el: 22, pron: 150, grip: 0.95 })), 0.34, 0, 'Snap the hips…'),
      key(stand(legs({ flex: 1, kn: 3, dorsi: -20, toe: 28, abd: 4 }), arms({ flex: 39, abd: 72, rot: -76, el: 120, pron: 52, ext: -12, dev: -14, grip: 0.95, elev: 3 })), 0.24, 0.08, '…elbows fly high, weight close'),
      key(stand({ pitch: 8 }, legs({ flex: 14, kn: 14, dorsi: flatDorsi(14, 14, 8), abd: 4 }), arms({ flex: 18, abd: 12, el: 22, pron: 150, grip: 0.95 })), 0.4, 0, 'Let them fall into the next hinge'),
    ],
  },
  ex_mix_push_press: {
    still: 4,
    view: { yaw: -60, elev: 6 },
    pin: ['feet'],
    props: PAIR,
    focus: [DELT_FOCUS, QUAD_FOCUS],
    keys: [
      key(stand(AT_SHOULDERS), 0.7, 0.35, 'Dumbbells on the shoulders'),
      key(squatTo(0.26, 4, 6, AT_SHOULDERS), 0.36, 0, 'Short dip, trunk upright…'),
      key(tiptoe(2, AT_SHOULDERS), 0.2, 0, '…drive…'),
      key(tiptoe(0, HALF_UP), 0.14, 0, '…and press in one move'),
      key(stand(OVERHEAD), 0.24, 0.5, 'Lock out, ribs down'),
      key(stand(HALF_UP), 0.9, 0, 'Lower for 2 s'),
    ],
  },
  ex_mix_db_squat_jump: {
    still: 1,
    view: { yaw: -62, elev: 6 },
    pin: ['feet'],
    props: PAIR,
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0, 26, 10, AT_SIDES), 0.6, 0.4, 'Light dumbbells at your sides'),
      key(squatTo(0.6, 30, 10, hanging(18)), 0.6, 0.05, 'Sit to a half squat'),
      key(tiptoe(12, hanging(3)), 0.32, 0, 'Jump, dumbbells stay low'),
      key(inAir(15, AT_SIDES), 0.17, 0, 'Jump, dumbbells stay low'),
      key(tiptoe(22, hanging(5)), 0.17, 0, 'Land on the balls of the feet…'),
      key(squatTo(0.5, 30, 10, hanging(15)), 0.34, 0.5, '…sit into it, and stop'),
    ],
  },

  // ═══ POWER + STABILITY ═══════════════════════════════════════════════════════════════
  ex_mix_lunge_hop: {
    still: 3,
    view: { yaw: -80, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    focus: [GLUTE_FOCUS, CALF_FOCUS],
    keys: [
      key(pose(SPLIT_LOW, LUNGE_ARMS), 0.5, 0.2, 'Lunge back, knee just off the floor'),
      key(pose(LUNGE_BACK, LUNGE_ARMS), 0.36, 0, 'Drive up, knee and arm high…'),
      key(pose(KNEE_HIGH, { legR: { flex: 8, kn: 12, dorsi: -26, toe: 34 }, legL: { flex: 74, kn: 92 } }), 0.24, 0, 'Drive up, knee and arm high…'),
      key(pose(KNEE_HIGH, { air: 13, legR: { flex: 3, kn: 8, dorsi: -34 } }), 0.16, 0, '…and hop off the front foot'),
      key(pose(KNEE_HIGH, { legR: { flex: 10, kn: 16, dorsi: -24, toe: 34 } }), 0.16, 0, 'Land softly on the same foot…'),
      key(pose(KNEE_HIGH, { pitch: 8, legR: { flex: 30, kn: 34, dorsi: flatDorsi(34, 30, 8) }, legL: { flex: 88, kn: 98 } }), 0.28, 0.5, '…and steady yourself'),
      key(pose(LUNGE_BACK, LUNGE_ARMS), 0.5, 0, 'Step back into the next lunge'),
    ],
  },
  ex_mix_rdl_hop: {
    still: 0,
    view: { yaw: -80, elev: 6 },
    support: ['footR'],
    pin: ['footR'],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(pose(airplane(0), arms({ flex: 70, abd: 6, el: 6, pron: 90 })), 1.1, 0.2, 'Hinge: head to heel in one line'),
      key(pose(KNEE_HIGH, { pitch: 20, legR: { flex: 26, kn: 18, dorsi: flatDorsi(18, 26, 20) }, legL: { flex: 30, kn: 60 } }), 0.55, 0, 'Drive up from the hip…'),
      key(pose(KNEE_HIGH, { legR: { flex: 8, kn: 12, dorsi: -26, toe: 34 }, legL: { flex: 78, kn: 92 } }), 0.24, 0, '…knee high…'),
      key(pose(KNEE_HIGH, { air: 12, legR: { flex: 3, kn: 8, dorsi: -34 } }), 0.16, 0, '…and hop'),
      key(pose(KNEE_HIGH, { legR: { flex: 10, kn: 16, dorsi: -24, toe: 34 } }), 0.16, 0, 'Land softly on the same foot…'),
      key(pose(KNEE_HIGH, { pitch: 8, legR: { flex: 28, kn: 32, dorsi: flatDorsi(32, 28, 8) }, legL: { flex: 88, kn: 98 } }), 0.28, 0.5, '…and stand still'),
      key(pose(KNEE_HIGH, { pitch: 30, legR: { flex: 36, kn: 18, dorsi: flatDorsi(18, 36, 30) }, legL: { flex: 20, kn: 50 } }, arms({ flex: 40, abd: 8, el: 30, pron: 90 })), 0.6, 0, 'Into the next hinge'),
    ],
  },
  ex_mix_hop_stick: {
    still: 5,
    view: { yaw: -70, elev: 6 },
    pin: ['footR'],
    focus: [SIDE_HIP_FOCUS, CALF_FOCUS],
    keys: [
      key(oneLeg(12, 3), 0.5, 0.3, 'On one leg, knee soft'),
      key(oneLeg(46, 18), 0.45, 0, 'Bend…'),
      key(ONE_LEG_TOES, 0.26, 0, '…and hop'),
      key(ONE_LEG_AIR(14), 0.17, 0, '…and hop'),
      key(ONE_LEG_TOES, 0.17, 0, 'Land on the same foot…'),
      key(oneLeg(54, 22), 0.32, 1.6, '…sink, and hold like a statue'),
    ],
  },
  ex_mix_one_arm_swing: {
    still: 2,
    view: { yaw: -70, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: ONE,
    focus: [GLUTE_FOCUS, SIDE_ABS_FOCUS],
    keys: [
      key(swingOne(60, 77, 36, 22), 0.55, 0.05, 'Hinge: between the thighs, back flat'),
      key(swingOne(20, 30, 24, 46), 0.22, 0, 'Snap the hips…'),
      key(swingOne(0, 0, 2, 84), 0.34, 0.1, '…it floats, the shoulders stay square'),
      key(swingOne(16, 24, 18, 52), 0.38, 0, 'Let it fall, then hinge late'),
    ],
  },
  ex_mix_kick_up: {
    still: 2,
    view: { yaw: -90, elev: 8 },
    support: ['hands'],
    pin: ['hands'],
    lock: ['armR', 'armL'],
    props: [{ kind: 'wall', touch: { joint: 'palms' }, face: 'front', gap: 17 }],
    focus: [DELT_FOCUS, ABS_FOCUS],
    keys: [
      key(KICK.ready, 0.9, 0.5, 'Hands down, one leg long behind you'),
      key(KICK.go, 0.5, 0, 'Swing it up, push off with the other'),
      key(KICK.up, 0.45, 1.3, 'Legs together, push tall, find the balance'),
      key(KICK.go, 0.7, 0, 'Down one leg at a time'),
    ],
  },
  ex_mix_turn_jump: {
    still: 2,
    view: { yaw: -40, elev: 8 },
    pin: ['feet'],
    focus: [GLUTE_FOCUS, SIDE_ABS_FOCUS],
    keys: [
      key(squatTo(0.55, 30, 10, arms({ flex: -20, abd: 20, el: 24, pron: 80 })), 0.5, 0.5, 'Half squat, arms ready'),
      key(tiptoe(12, { yaw: -14, thorax: { rot: 12 } }, arms({ flex: 40, abd: 14, el: 40, pron: 80 })), 0.32, 0, 'Jump and turn half a circle…'),
      key(inAir(22, { yaw: -90 }, arms({ flex: 50, abd: 12, el: 90, pron: 80 })), 0.21, 0, 'Jump and turn half a circle…'),
      key(tiptoe(20, { yaw: -168 }, arms({ flex: 40, abd: 14, el: 60, pron: 80 })), 0.21, 0, '…land on both feet…'),
      key(squatTo(0.55, 30, 10, { yaw: -180 }, arms({ flex: 40, abd: 14, el: 50, pron: 80 })), 0.32, 1, '…and hold for 2 s'),
      key(tiptoe(12, { yaw: -166, thorax: { rot: -12 } }, arms({ flex: 40, abd: 14, el: 40, pron: 80 })), 0.32, 0, 'And back the other way'),
      key(inAir(22, { yaw: -90 }, arms({ flex: 50, abd: 12, el: 90, pron: 80 })), 0.21, 0, 'And back the other way'),
      key(tiptoe(20, { yaw: -12 }, arms({ flex: 40, abd: 14, el: 60, pron: 80 })), 0.21, 0, '…land on both feet…'),
    ],
  },

  // ═══ CARDIO ══════════════════════════════════════════════════════════════════════════
  ex_mix_plank_jack: {
    still: 2,
    view: { yaw: -40, elev: 16 },
    pin: ['hands'],
    rest: ['hands', 'toes'],
    focus: [ABS_FOCUS, SHOULDER_BLADE_FOCUS],
    keys: times(2, () => [
      on('hands', plank(PUSH_TOP, legs({ abd: -2 })), 0.16, 0.12, 'Plank, feet together'),
      { ...on('hands', jackHop(8), 0.15, 0, 'Jump them apart…'), off: ['feet'] },
      on('hands', plank(PUSH_TOP, legs({ abd: 20 })), 0.16, 0.12, 'Jump them apart…'),
      { ...on('hands', jackHop(8), 0.15, 0, '…and together, hips still'), off: ['feet'] },
    ]),
  },
  ex_mix_tuck_jump: {
    still: 3,
    view: { yaw: -76, elev: 6 },
    pin: ['feet'],
    focus: [QUAD_FOCUS, ABS_FOCUS],
    keys: [
      key(squatTo(0), 0.45, 0.25, 'Feet hip-width, stand tall'),
      key(squatTo(0.5, 34, 10, ARMS_BACK), 0.4, 0, 'Dip quickly…'),
      key(tiptoe(10, arms({ flex: 50, abd: 10, el: 40, pron: 80 })), 0.32, 0, '…and jump as high as you can'),
      key(stand({ pitch: 6, air: 62 }, spine({ flex: 14 }), legs({ flex: 112, kn: 122, dorsi: -24, abd: 5 }), arms({ flex: 74, abd: 6, el: 46, pron: 120 })), 0.27, 0, 'Knees to the hands at the top'),
      key(tiptoe(22, arms({ flex: 60, abd: 14, el: 34, pron: 80 })), 0.27, 0, 'Open the legs, land softly'),
      key(squatTo(0.5, 32, 10, arms({ flex: 30, abd: 14, el: 40, pron: 80 })), 0.3, 0.1, 'Open the legs, land softly'),
    ],
  },
};
