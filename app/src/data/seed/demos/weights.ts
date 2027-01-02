/** Demos — the dumbbell classics, and a dumbbell added to a pull-up, a dip, a lunge or a step-up. Working side = right. */
import { arms, flatDorsi, hooklying, key, legs, sp, stand } from '../../../demo/poses';
import type { ArmPose, DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { plus, posed } from './common';
import { AT_SIDES, PAIR, hybridDemos, tiptoe } from './hybrid';
import { trainDemos } from './train';
import { QUAD_FOCUS, TRICEPS_FOCUS, trainMoreDemos } from './trainMore';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const BICEPS_FOCUS = { at: sp('upperArmR', 0.55, 0), len: 10, wid: 4 };
const SIDE_DELT_FOCUS = { at: sp('upperArmR', 0.1, 80), len: 8, wid: 6 };
const REAR_DELT_FOCUS = { at: sp('upperArmR', 0.1, 170), len: 8, wid: 6 };
const UPPER_BACK_FOCUS = { at: sp('chest', 0.28, 160), len: 12, wid: 8 };
const CALF_FOCUS = { at: sp('shankR', 0.3, 180), len: 11, wid: 6 };

const G = { grip: 0.95 };
/** A dumbbell on a belt, between the thighs. */
const ON_BELT: PropSpec[] = [{ kind: 'cuff', round: ['pelvis'], s: 0.3, width: 5 }, { kind: 'hung', at: sp('pelvis', 0.34, 0, 8), down: 46 }];

/** Hinged, feet flat, for a raise with the back level. */
const hinged = (arm: ArmPose): Pose => stand({ pitch: 66, neck: { flex: -14 } }, legs({ flex: 76, kn: 20, dorsi: flatDorsi(20, 76, 66) }), arms({ ...arm, ...G }));
/** One dumbbell in both hands, its top head in the palms: behind the head, half way, overhead. */
const BEHIND = {
  low: arms({ flex: 162.8, abd: 0.3, rot: -21.4, el: 120.4, pron: 173.1, ext: 20, dev: 20.3, grip: 0.3 }),
  mid: arms({ flex: 158.4, abd: 0.5, rot: -22.6, el: 68.7, pron: 164.2, ext: 54.8, dev: 21.8, grip: 0.3 }),
  top: arms({ flex: 169.8, abd: -8.3, rot: -43.9, el: 10.5, pron: 127.6, ext: 63.6, dev: 9.7, grip: 0.3 }),
};
/** A long step to the right: the left leg stays straight, both feet flat. */
const SIDE_LUNGE = {
  half: stand({ pitch: 25.8 }, { legR: { flex: 57.6, kn: 68.1, abd: 26.6, rot: 11.3, dorsi: 29.4, inv: 15 }, legL: { flex: 23, kn: 0, abd: 36.5, rot: -11.9, dorsi: 17.8, inv: 24.3 } }, arms({ flex: 27, abd: 19, el: 6, pron: 105, ...G })),
  low: stand({ pitch: 41.3, neck: { flex: -14 } }, { legR: { flex: 99.5, kn: 99.9, abd: 13.8, rot: 5, dorsi: 40.9, inv: 2.7 }, legL: { flex: 50.7, kn: 0.7, abd: 49.9, rot: 20.2, dorsi: -25.2, inv: 24.5 } }, arms({ flex: 40, abd: 23, el: 6, pron: 120, ...G })),
  step: stand({ pitch: 8 }, { legR: { flex: 30, kn: 44, abd: 20, dorsi: 4 }, legL: { flex: 8, kn: 8, abd: 4, dorsi: 8 } }, AT_SIDES, arms({ flex: 10, abd: 17 })),
};

export const weightDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_str_db_lateral_raise: {
    view: { yaw: -28, elev: 8 },
    still: 1,
    pin: ['feet'],
    props: PAIR,
    focus: [SIDE_DELT_FOCUS],
    keys: [
      key(stand(arms({ flex: 4, abd: 12, el: 10, pron: 90, ...G })), 2, 0.3, 'Dumbbells at your sides, elbows soft'),
      key(stand(arms({ plane: 18, abd: 83, el: 14, pron: 92, ...G })), 1, 0.4, 'Raise to shoulder height · elbows lead'),
    ],
  },
  ex_str_db_reverse_fly: {
    view: { yaw: -58, elev: 14 },
    still: 1,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [REAR_DELT_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(hinged({ plane: 84, abd: 64, el: 14, pron: 90 }), 2, 0.3, 'Hinge, flat back, arms hanging'),
      key(hinged({ plane: 8, abd: 80, el: 16, pron: 90, pro: -3 }), 1, 0.6, 'Open the arms wide · squeeze the blades'),
    ],
  },
  ex_str_db_hammer_curl: {
    ...hybridDemos.ex_str_db_curl!,
    focus: [BICEPS_FOCUS, { at: sp('forearmR', 0.2, 60), len: 9, wid: 4 }],
    keys: [
      key(stand(arms({ flex: 2, abd: 10, el: 6, pron: 90, ...G })), 1.8, 0.3, 'Arms long, thumbs forward'),
      key(stand(arms({ flex: 8, abd: 6, el: 134, pron: 86, ...G })), 1, 0.4, 'Curl with the thumbs up · elbows still'),
    ],
  },
  ex_str_db_triceps_extension: {
    view: { yaw: -70, elev: 6 },
    still: 0,
    pin: ['feet'],
    props: [{ kind: 'goblet', upright: true }],
    focus: [TRICEPS_FOCUS],
    keys: [
      key(stand(BEHIND.low), 1, 0.4, 'One dumbbell behind the head, elbows up'),
      key(stand(BEHIND.mid), 0.6, 0, 'Elbows stay by the ears'),
      key(stand(BEHIND.top), 0.6, 0.5, 'Straighten the arms overhead'),
      key(stand(BEHIND.mid), 1, 0, 'Lower for 2 s'),
    ],
  },
  ex_str_db_shrug: {
    view: { yaw: -40, elev: 8 },
    still: 1,
    pin: ['feet'],
    props: PAIR,
    focus: [{ at: sp('chest', 0.04, 130), len: 10, wid: 8 }],
    keys: [
      key(stand(AT_SIDES, arms({ elev: -2 })), 1.6, 0.4, 'Arms long, shoulders heavy'),
      key(stand(AT_SIDES, arms({ elev: 6 })), 0.9, 1, 'Shoulders to the ears · hold 1 s'),
    ],
  },
  ex_str_db_calf_raise: {
    view: { yaw: -72, elev: 6 },
    still: 1,
    support: ['toes'],
    pin: ['toes'],
    props: PAIR,
    focus: [CALF_FOCUS],
    keys: [
      key(stand(AT_SIDES), 1.8, 0.4, 'Feet hip-width, dumbbells at your sides'),
      key(tiptoe(0, legs({ flex: 0, kn: 0, abd: 2, rot: 0, dorsi: -30, toe: 34 }), AT_SIDES), 0.9, 1, 'Heels as high as they go · 1 s'),
    ],
  },
  ex_str_db_lateral_lunge: {
    view: { yaw: -14, elev: 10 },
    still: 3,
    pin: ['footL'],
    rest: ['feet'],
    props: PAIR,
    focus: [QUAD_FOCUS, { at: sp('thighL', 0.35, 270), len: 13, wid: 6, tone: 'mob' }],
    keys: [
      key(stand(AT_SIDES), 0.7, 0.3, 'Dumbbells at your sides'),
      { ...key(SIDE_LUNGE.step, 0.55, 0, 'A long step to the side…'), off: ['footR', 'toesR'] },
      key(SIDE_LUNGE.half, 0.4, 0, '…both feet flat'),
      key(SIDE_LUNGE.low, 0.9, 0.4, 'Sit over that foot, the other leg long'),
      key(SIDE_LUNGE.half, 0.7, 0, 'Push the floor away'),
      { ...key(SIDE_LUNGE.step, 0.4, 0, 'Back to the middle'), off: ['footR', 'toesR'] },
    ],
  },
  ex_str_db_step_up: plus(posed(trainMoreDemos.ex_str_step_up!, AT_SIDES), PAIR, { 0: 'Whole foot on the box, dumbbells at your sides' }, { view: { yaw: -76, elev: 6 } }),
  ex_str_db_bulgarian: plus(posed(trainMoreDemos.ex_str_bulgarian_split_squat!, AT_SIDES), PAIR, { 0: 'Back foot on the bench, dumbbells at your sides' }, { view: { yaw: -76, elev: 6 } }),
  ex_str_weighted_pullup: plus(posed(trainDemos.ex_str_pullup!, legs({ flex: 3, kn: 24 })), ON_BELT, { 0: 'Dumbbell on a dip belt, dead hang' }),
  ex_str_weighted_dip: plus(trainMoreDemos.ex_str_dip!, ON_BELT, { 0: 'Dumbbell on a dip belt, shoulders down' }, { view: { yaw: -50, elev: 8 } }),
  ex_str_db_fly: {
    view: { yaw: -40, elev: 30 },
    pin: ['pelvis'],
    lock: ['legR', 'legL'],
    props: PAIR,
    focus: [CHEST_FOCUS],
    keys: [
      key(hooklying(arms({ plane: 90, abd: 86, el: 14, pron: 90, ...G })), 1, 0.4, 'On your back, dumbbells over the chest, palms in'),
      key(hooklying(arms({ plane: 12, abd: 76, el: 26, pron: 14, ...G })), 2, 0.3, 'Open wide until the upper arms touch the floor'),
    ],
  },
};
