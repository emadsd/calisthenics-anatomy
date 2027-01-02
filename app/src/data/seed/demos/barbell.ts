/** Demos — a barbell, alone and with bands pulling on it: overhead, landmine, squat, deadlift, row, bench, hip thrust
 *  and curl. Both hands hold one straight bar, so every pose was solved for it. Working side = right. */
import { arms, flatDorsi, key, legs, pose, reach, sp, spine, stand, supine } from '../../../demo/poses';
import type { DemoSpec, Pose, PropSpec } from '../../../demo/types';
import type { ExerciseId } from '../../../domain/schema';
import { mirror } from './combined';
import { plus } from './common';
import { squatTo } from './hybrid';
import { ABS_FOCUS, DELT_FOCUS, GLUTE_FOCUS, HAM_FOCUS, LAT_FOCUS, QUAD_FOCUS, THRUST_LOW, TRICEPS_FOCUS } from './trainMore';

const CHEST_FOCUS = { at: sp('chest', 0.3, 20), len: 12, wid: 10 };
const BICEPS_FOCUS = { at: sp('upperArmR', 0.55, 0), len: 10, wid: 4 };
const UPPER_BACK_FOCUS = { at: sp('chest', 0.28, 160), len: 12, wid: 8 };

// ─── The bar and the bands on it ────────────────────────────────────────────────────────

const BAR: PropSpec = { kind: 'barbell', id: 'bar' };
/** Plates a deadlift starts from. */
const PULL_BAR: PropSpec = { kind: 'barbell', id: 'bar', plate: 20 };

/** One long band under both feet, its ends over the bar `at` cm either side of the middle. */
const underFeet = (at: number): PropSpec => ({
  kind: 'band',
  from: { on: 'bar', at: -at },
  via: [sp('footR', 0.42, 125, 0.4), sp('footL', 0.42, 125, 0.4)],
  to: { on: 'bar', at },
  wide: [[3.6, 0, 0], [3.6, 0, 0]],
});
/** A band from each side of the bar down to a heavy dumbbell on the floor. */
const toFloor = (at: number, front: number, out = at): PropSpec[] =>
  [-1, 1].flatMap((side): PropSpec[] => [
    { kind: 'anchor', at: [side * out, front] },
    { kind: 'band', from: { on: 'bar', at: side * at }, to: { spot: [side * out, 4.4, front] }, wide: [[3.6, 0, 0], [4, 0, 0]] },
  ]);

// ─── Positions ──────────────────────────────────────────────────────────────────────────

const G = { grip: 0.95 };
/** At the collarbones, past the face, overhead. */
const PRESS = {
  low: pose(arms({ flex: 13.9, abd: 10.5, rot: 31.9, el: 148, pron: 144.8, ext: 17.8, dev: 7, ...G }), { neck: { flex: -6 } }),
  mid: pose(arms({ flex: 72.5, abd: 22.6, rot: 6, el: 118.2, pron: 158.4, ext: 17.3, dev: -4.9, ...G }), { neck: { flex: -8 } }),
  top: arms({ flex: 175.5, abd: 8.6, rot: -3.6, el: 6.9, pron: 173.4, ext: 5.7, dev: 5.6, elev: 1.5, ...G }),
};
/** Across the upper back. */
const ON_BACK = arms({ flex: 1.1, abd: 25.5, rot: 105.1, el: 123.6, pron: 63.4, ext: 25.9, dev: 25.1, ...G });
/** From the floor to the hips, close to the legs all the way. */
const pull = (pitch: number, flex: number, kn: number, arm: Pose['armR']): Pose =>
  stand({ pitch, neck: { flex: -14 * Math.min(1, pitch / 40) } }, legs({ flex, kn, dorsi: flatDorsi(kn, flex, pitch), abd: 2 }), arms({ ...arm, ...G }));
const PULL = {
  floor: pull(66.7, 141.8, 91.9, { flex: 58.2, abd: 13.2, rot: -17.7, pron: 159, ext: 6.8, dev: 9.9, el: 9.3 }),
  knees: pull(57.4, 95.5, 40, { flex: 51.2, abd: 12.8, rot: -18.3, pron: 158.6, ext: 7.9, dev: 10.2, el: 6.9 }),
  thighs: pull(38.8, 63, 29.1, { flex: 35.9, abd: 12.7, rot: -17.5, pron: 159, ext: 10.7, dev: 10.3, el: 6.5 }),
  top: pull(0, 2, 3, { flex: 14.6, abd: 10.5, rot: -18.1, el: 2.9, pron: 159.5, ext: 9.7, dev: 9 }),
};
const ROW = {
  low: pull(56.8, 90.6, 32.9, { flex: 57, abd: 14.7, rot: -19.5, pron: 158.9, ext: 1.4, dev: 12.8, el: 4.3 }),
  top: pull(56.8, 90.6, 32.9, { flex: -41, abd: 29, rot: 20.3, el: 117.3, pron: 144.5, ext: 11.6, dev: 2.7, pro: -3 }),
};
const CURL = {
  low: arms({ flex: 12.7, abd: 6.5, rot: 2.5, el: 2.6, pron: 3, ext: 6.9, dev: -6.2, ...G }),
  mid: arms({ flex: 3.5, abd: 5.8, rot: 9.1, el: 77.8, pron: 0, ext: 7.5, dev: -10.1, ...G }),
  top: arms({ flex: -5.4, abd: 5.3, rot: 25.6, el: 140.2, pron: 0, ext: 40, dev: -20, ...G }),
};
/** On a bench, feet on the floor: over the shoulders, half way, on the chest. */
const bench = (arm: Pose['armR']): Pose =>
  supine({ pitch: -87.6, lumbar: { flex: 4.8 }, neck: { flex: -11.9 } }, legs({ flex: 0.3, kn: 86.5, dorsi: -1.4, abd: 12, rot: 8 }), arms({ ...arm, ...G }));
const BENCH = {
  top: bench({ flex: 86.9, abd: 16, rot: -3.1, el: 4.9, pron: 173.6, ext: 7.1, dev: 14.6 }),
  high: bench({ flex: 48.9, abd: 29.3, rot: -5.9, el: 63.6, pron: 148.3, ext: 20.3, dev: 8.2 }),
  mid: bench({ flex: 18, abd: 49.5, rot: -2.7, el: 95.7, pron: 134.4, ext: 25.7, dev: -6.4 }),
  low: bench({ flex: -50.7, abd: 32.5, rot: 45, el: 129.2, pron: 124, ext: 32.4, dev: 6.5 }),
};

/** The upper back on a bench, the bar in the crease of the hips, wide hands. */
const THRUST = {
  low: pose(THRUST_LOW, arms({ flex: 0.7, abd: 54.3, rot: -31.9, el: 40.1, pron: 124.9, ext: -3, dev: 22, ...G })),
  mid: pose(THRUST_LOW, { pitch: -66, neck: { flex: 30 } }, legs({ flex: 50, kn: 110, dorsi: -5 }), arms({ flex: -1, abd: 53.8, rot: -28.9, el: 40.6, pron: 126.1, ext: -1.7, dev: 22, ...G })),
  high: pose(THRUST_LOW, { pitch: -84.5, neck: { flex: 34 } }, legs({ flex: 12.7, kn: 103.2, dorsi: 5.7 }), arms({ flex: -1, abd: 53.3, rot: -28.1, el: 40.3, pron: 126.6, ext: -1.2, dev: 22, ...G })),
};

// ─── Landmine: one end in a holder, so the hands travel on a circle round it ─────────────

/** One arm, the left foot ahead: at the shoulder (0) … arm long (3). */
const LAND: Pose[] = (
  [
    [2.2, -0.7, 12.2, 21.7, 11.7, { flex: 6.7, abd: 8.2, rot: 10, el: 144.9, pron: 76.1, ext: -3.5, dev: -9.8, pro: -2.1 }],
    [1.7, -3.3, 8.4, 20.8, 11.5, { flex: 57.9, abd: 10.1, rot: 0.5, el: 108.4, pron: 76.5, ext: -2.7, dev: -24.9, pro: -2.2 }],
    [4.5, -1.1, 8.9, 24.7, 15.3, { flex: 97, abd: 7, rot: -4.3, el: 57.3, pron: 79.6, ext: -4.1, dev: -20.2, pro: -2 }],
    [8.6, -0.6, 3.8, 27.9, 15.6, { flex: 131.3, abd: 3.2, rot: -6.9, el: 7.3, pron: 82.7, ext: 1.1, dev: -8.3, pro: 4.5, elev: 2.5 }],
  ] as const
).map(([pitch, rf, rk, lf, lk, arm]) =>
  stand(
    { pitch },
    { legR: { flex: rf, kn: rk, dorsi: flatDorsi(rk, rf, pitch), abd: 3 }, legL: { flex: lf, kn: lk, dorsi: flatDorsi(lk, lf, pitch), abd: 3 } },
    { armR: { ...arm, ...G }, reachL: reach('pelvis', 0.2, 298, { tool: 'palm', elbow: 'out' }) },
  ),
);
const LAND_BAR: PropSpec = { kind: 'landmine', id: 'bar', base: [-17, 172], hold: 'palmR', len: 207.6 };
/** Round the bar behind the hand and under the front foot. */
const UNDER_FRONT_FOOT: PropSpec = { kind: 'band', from: { on: 'bar', at: -12 }, to: sp('footL', 0.45, 180, 0.2), wide: [[4, 0, 0], [9, 0, 0]] };

/** Both hands round the end of the bar: at the chest, a short dip, and up. */
const both = (pitch: number, flex: number, kn: number, arm: Pose['armR']): Pose =>
  stand({ pitch }, legs({ flex, kn, dorsi: flatDorsi(kn, flex, pitch), abd: 6, rot: 8 }), arms({ grip: 0.6, ...arm }));
const PUSH = {
  chest: both(2, 6, 6, { flex: -2.2, abd: -1.5, rot: -27.2, el: 123.6, pron: 107.7, ext: 18.8, dev: 14.6 }),
  dip: both(4, 27, 42, { flex: -18, abd: 12, rot: -37.7, el: 127.5, pron: 111.4, ext: 29.5, dev: 24.9 }),
  drive: both(3, 4, 4, { flex: 8.2, abd: -1.7, rot: -28.9, el: 128.6, pron: 109, ext: 17.8, dev: -0.2 }),
  mid: both(5, 8, 6, { flex: 60, abd: -6.4, rot: -16.8, el: 96.1, pron: 97.2, ext: 14.4, dev: -22.5 }),
  top: both(10, 12, 5, { flex: 122.7, abd: -10.6, rot: -6.1, el: 8.7, pron: 85.6, ext: 10.6, dev: -0.5, pro: 3.4, elev: -1.6 }),
};
/** The end of the bar in both hands, arms long: in front of the face, and swung down to the right hip. */
const twist = (turn: number, armR: Pose['armR'], armL: Pose['armL']): Pose =>
  stand({ neck: { rot: -turn * 0.5 } }, spine({ rot: turn }), legs({ flex: 8, kn: 12, dorsi: flatDorsi(12, 8), abd: 8 }), { armR: { ...armR, ...G }, armL: { ...armL, ...G } });
const TWIST = {
  middle: twist(0, { flex: 91.6, abd: -13.3, rot: -7.3, el: 10.4, pron: 88.7, ext: 2.7, dev: 17.1, pro: -1.7 }, { flex: 96.2, abd: -11.3, rot: -8.6, el: 19.3, pron: 87.5, ext: -11.7, dev: 6.3, pro: -3.2 }),
  half: twist(22, { flex: 51.7, abd: 0.4, rot: -2.5, el: 53.8, pron: 72.6, ext: -22, dev: 19.8, pro: -3.3 }, { flex: 78.5, abd: -22.6, rot: -28.8, el: 33.2, pron: 97.1, ext: -35, dev: -6, pro: -3.3 }),
  down: twist(40, { flex: 31.8, abd: -2.2, rot: 27.1, el: 33.6, pron: 55.7, ext: -12.5, dev: 24.9, pro: -3.1 }, { flex: 48.5, abd: -45.1, rot: -43.9, el: 3.6, pron: 121.4, ext: 6.3, dev: -0.3, pro: 5.4 }),
};

export const barbellDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_bar_press: {
    view: { yaw: -40, elev: 6 },
    still: 2,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [BAR],
    focus: [DELT_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(stand(PRESS.low), 1, 0.4, 'Bar at the collarbones, forearms upright'),
      key(stand(PRESS.mid), 0.6, 0, 'Chin back — the bar passes the face'),
      key(stand(PRESS.top), 0.6, 0.5, 'Head through, arms locked'),
      key(stand(PRESS.mid), 1, 0, 'Lower for 2 s'),
    ],
  },
  ex_bar_landmine_press: {
    view: { yaw: -66, elev: 8 },
    still: 3,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [LAND_BAR],
    focus: [DELT_FOCUS, CHEST_FOCUS],
    keys: [
      key(LAND[0]!, 0.7, 0.4, 'End of the bar at the shoulder'),
      key(LAND[1]!, 0.35, 0, 'Press up and away…'),
      key(LAND[2]!, 0.35, 0, 'Press up and away…'),
      key(LAND[3]!, 0.4, 0.6, '…and reach: shoulder blade forward'),
      key(LAND[2]!, 0.7, 0, 'Lower for 2 s'),
      key(LAND[1]!, 0.7, 0, 'Lower for 2 s'),
    ],
  },
  ex_bar_squat: {
    view: { yaw: -58, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [BAR],
    focus: [QUAD_FOCUS, GLUTE_FOCUS],
    keys: [
      key(squatTo(0, 30, 14, ON_BACK), 1.3, 0.4, 'Bar on the upper back, ribs down'),
      key(squatTo(0.9, 34, 16, ON_BACK), 2, 0.3, 'Sit down between the knees'),
    ],
  },
  ex_bar_deadlift: {
    view: { yaw: -58, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [PULL_BAR],
    focus: [HAM_FOCUS, GLUTE_FOCUS],
    keys: [
      key(PULL.floor, 0.8, 0.5, 'Bar over the middle of the feet, back flat'),
      key(PULL.knees, 0.8, 0, 'Push the floor away'),
      key(PULL.thighs, 0.4, 0, 'Hips forward, bar on the thighs'),
      key(PULL.top, 0.5, 0.6, 'Stand tall, glutes tight'),
      key(PULL.thighs, 0.6, 0, 'Hips back first…'),
      key(PULL.knees, 0.5, 0, '…then bend the knees'),
    ],
  },
  ex_bar_row: {
    view: { yaw: -62, elev: 8 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [BAR],
    focus: [LAT_FOCUS, UPPER_BACK_FOCUS],
    keys: [
      key(ROW.low, 1.6, 0.4, 'Hinge, flat back, arms long'),
      key(ROW.top, 0.9, 0.7, 'Bar to the belly · squeeze'),
    ],
  },
  ex_bar_bench_press: {
    still: 3,
    view: { yaw: -58, elev: 20 },
    support: ['back'],
    supportY: 44,
    rest: ['feet'],
    pin: ['pelvis'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['chest', 'glutes'] }, size: [28, 120], height: 7 }, BAR],
    focus: [CHEST_FOCUS, TRICEPS_FOCUS],
    keys: [
      key(BENCH.top, 0.4, 0.4, 'Bar over the shoulders, feet planted'),
      key(BENCH.high, 0.5, 0, 'Lower to the chest for 2 s'),
      key(BENCH.mid, 0.6, 0, 'Lower to the chest for 2 s'),
      key(BENCH.low, 0.8, 0.3, 'Elbows half-way out'),
      key(BENCH.mid, 0.5, 0, 'Press up and slightly back'),
      key(BENCH.high, 0.35, 0, 'Press up and slightly back'),
    ],
  },
  ex_bar_hip_thrust: {
    view: { yaw: -62, elev: 10 },
    support: ['feet'],
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'box', top: { below: ['chest'] }, size: [90, 34], shift: [0, -8] }, BAR],
    focus: [{ at: sp('glutes', 0.4, 180), len: 10, wid: 8 }, HAM_FOCUS],
    still: 2,
    keys: [
      key(THRUST.low, 0.9, 0.4, 'Upper back on the bench, bar in the hip crease'),
      key(THRUST.mid, 0.6, 0, 'Drive through the heels'),
      key(THRUST.high, 0.6, 1, 'Ribs down · squeeze the glutes'),
      key(THRUST.mid, 0.9, 0, 'Lower for 2 s'),
    ],
  },
  ex_bar_landmine_twist: {
    view: { yaw: -34, elev: 8 },
    still: 2,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'landmine', id: 'bar', base: [0, 150], hold: 'palms', len: 181.7 }],
    focus: [{ at: sp('abdomen', 0.4, 60), len: 12, wid: 7 }, ABS_FOCUS],
    keys: [
      key(TWIST.middle, 0.6, 0.2, 'End of the bar in front of the face'),
      key(TWIST.half, 0.45, 0, 'Arms long, turn the ribs…'),
      key(TWIST.down, 0.5, 0.25, '…and stop the bar by the hip'),
      key(TWIST.half, 0.45, 0, 'Pull it back with the belly'),
      key(TWIST.middle, 0.45, 0.1, 'Through the middle'),
      key(mirror(TWIST.half), 0.45, 0, 'Other side…'),
      key(mirror(TWIST.down), 0.5, 0.25, '…and stop the bar by the hip'),
      key(mirror(TWIST.half), 0.45, 0, 'Pull it back with the belly'),
    ],
  },
  ex_bar_landmine_push_press: {
    view: { yaw: -66, elev: 8 },
    still: 4,
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [{ kind: 'landmine', id: 'bar', base: [0, 166.6], hold: 'palms', len: 194.1 }],
    focus: [DELT_FOCUS, QUAD_FOCUS],
    keys: [
      key(PUSH.chest, 0.9, 0.35, 'End of the bar at the chest, both hands'),
      key(PUSH.dip, 0.4, 0.05, 'Short, quick dip'),
      key(PUSH.drive, 0.24, 0, 'Legs throw the bar…'),
      key(PUSH.mid, 0.2, 0, '…and the arms finish'),
      key(PUSH.top, 0.24, 0.5, '…and the arms finish'),
      key(PUSH.mid, 0.6, 0, 'Lower to the chest'),
    ],
  },
  ex_bar_curl: {
    view: { yaw: -44, elev: 6 },
    pin: ['feet'],
    lock: ['legR', 'legL'],
    props: [BAR],
    focus: [BICEPS_FOCUS],
    keys: [
      key(stand(CURL.low), 1, 0.3, 'Arms long, palms forward'),
      key(stand(CURL.mid), 0.6, 0, 'Curl · elbows stay at the ribs'),
      key(stand(CURL.top), 0.6, 0.4, 'Curl · elbows stay at the ribs'),
      key(stand(CURL.mid), 1, 0, 'Lower for 2 s'),
    ],
  },
};

export const bandedBarbellDemos: Partial<Record<ExerciseId, DemoSpec>> = {
  ex_bar_press_band: plus(barbellDemos.ex_bar_press!, [underFeet(33)], { 0: 'Stand on the band, its ends over the bar', 2: 'Hardest at the top: lock the arms' }),
  ex_bar_landmine_press_band: plus(barbellDemos.ex_bar_landmine_press!, [UNDER_FRONT_FOOT], { 0: 'Band round the bar and under the front foot', 3: 'The band pulls hardest here — reach' }),
  ex_bar_squat_band: plus(barbellDemos.ex_bar_squat!, toFloor(55, 4)),
  ex_bar_deadlift_band: plus(barbellDemos.ex_bar_deadlift!, [underFeet(38)]),
  ex_bar_row_band: plus(barbellDemos.ex_bar_row!, [underFeet(17)]),
  ex_bar_bench_press_band: plus(barbellDemos.ex_bar_bench_press!, toFloor(55, -44)),
  ex_bar_hip_thrust_band: plus(barbellDemos.ex_bar_hip_thrust!, toFloor(40, 2)),
  ex_bar_curl_band: plus(barbellDemos.ex_bar_curl!, [underFeet(14)]),
  ex_bar_landmine_push_press_band: plus(barbellDemos.ex_bar_landmine_push_press!, [{ kind: 'band', from: { on: 'bar', at: -12 }, via: [sp('footR', 0.45, 180, 0.2)], to: sp('footL', 0.45, 180, 0.2), wide: [[3, 0, 0], [3, 0, 0]] }]),
};
