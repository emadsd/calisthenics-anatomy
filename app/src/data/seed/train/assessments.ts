import type { Assessment } from '../../../domain/schema';

/** Level tests for the Train tab's tracks. Each answer maps to a track level (see tracks.ts). */
export const assessments: Assessment[] = [
  {
    id: 'as_toe_touch',
    name: 'Standing Toe-Touch Test',
    purpose: 'How far can you fold with straight knees? Hamstring and calf length — the pike and pancake base.',
    equipment: [],
    steps: [
      'Warm up for a few minutes, then stand with feet together and knees straight (not locked).',
      'Fold slowly from the hips and let the arms hang toward the floor — no bouncing.',
      'Note where your fingertips reach: above the knees / the shins or ankles / palms flat on the floor.',
    ],
    pass: 'Palms flat on the floor with straight knees — enough range for most calisthenics skills.',
    ifFail:
      'Fingertips stop above the ankles → short hamstrings and calves: train the pike flexibility track from level 1 and retest in 4 weeks. Tingling down the leg instead of a stretch → stop and see a clinician.',
    structureIds: ['mus_biceps_femoris', 'mus_medial_hamstrings', 'mus_gastrocnemius'],
  },
  {
    id: 'as_dead_hang',
    name: 'Dead Hang Test',
    purpose: 'How long can you hang from a bar? Grip endurance and shoulder tolerance for overhead loading.',
    equipment: [{ equipmentId: 'eq_pullup_bar' }],
    steps: [
      'Grip the bar shoulder-width, palms forward, and hang with straight arms and feet off the floor.',
      'Relax and breathe — time how long you hold before the grip gives.',
      'Step down at the first sharp shoulder pain; that ends the test.',
    ],
    pass: '60 s or more with no shoulder pain.',
    ifFail: 'Under 60 s → grip and shoulders need more hanging time: follow the hang track and retest in 3 weeks. Pain at the front or top of the shoulder → check the shoulder area of the body map first.',
    structureIds: ['mus_latissimus_dorsi', 'mus_wrist_flexors'],
  },
  {
    id: 'as_wall_sit',
    name: 'Wall Sit Test',
    purpose: 'How long can the thighs hold a squat? Leg endurance before single-leg work.',
    equipment: [{ equipmentId: 'eq_wall' }],
    steps: [
      'Back flat against a wall, feet hip-width and about two foot-lengths out.',
      'Slide down until the thighs are level with the floor and the knees are over the ankles.',
      'Time the hold; stop when you can’t keep the thighs level.',
    ],
    pass: '90 s or more with the thighs level and no knee pain.',
    ifFail: 'Under 90 s → build leg endurance with the leg-holds track and retest in 3 weeks. Pain in front of the knee → hold higher and check the knee area of the body map.',
    structureIds: ['mus_vastus_lateralis', 'mus_vastus_medialis', 'mus_rectus_femoris', 'mus_gluteus_maximus'],
  },
  {
    id: 'as_max_pushups',
    name: 'Max Push-Up Test',
    purpose: 'How many clean push-ups can you do? Pushing strength for dips, handstands and planche work.',
    equipment: [],
    steps: [
      'Plank on your hands, a little wider than the shoulders, body straight.',
      'Lower until the chest is about a fist from the floor and press back up to straight arms.',
      'Count the reps until the form breaks (hips sag, or you can’t reach the bottom).',
    ],
    pass: '15 or more clean reps.',
    ifFail: 'Fewer than 15 → follow the push track from your level and retest in 3 weeks. Shoulder or wrist pain during the test → stop and check that area of the body map.',
    structureIds: ['mus_pectoralis_major', 'mus_triceps_brachii', 'mus_deltoid'],
  },
  {
    id: 'as_max_pullups',
    name: 'Max Pull-Up Test',
    purpose: 'How many strict pull-ups can you do? The base of every pulling skill.',
    equipment: [{ equipmentId: 'eq_pullup_bar' }],
    steps: [
      'Start in a dead hang, grip a little wider than the shoulders, palms away.',
      'Pull until the chin is over the bar without kicking, then lower to straight arms.',
      'Count the clean reps. Zero is a valid answer.',
    ],
    pass: '6 or more strict reps.',
    ifFail: 'Fewer than 6 → follow the pull track (rows and slow negatives build the first rep fastest) and retest in 3 weeks.',
    structureIds: ['mus_latissimus_dorsi', 'mus_biceps_brachii', 'mus_brachialis'],
  },
  {
    id: 'as_sit_to_stand',
    name: 'Single-Leg Sit-to-Stand',
    purpose: 'Can one leg lower you to a chair and stand you back up? Single-leg strength and control — the pistol gate.',
    equipment: [{ equipmentId: 'eq_bench' }],
    steps: [
      'Stand on one leg in front of a chair or bench (about knee height), the other foot just off the floor, arms forward.',
      'Sit down slowly on that leg, then stand back up without rocking or pushing off the other foot.',
      'Try both legs and note the weaker side.',
    ],
    pass: '5 controlled reps on each leg, the knee tracking over the toes.',
    ifFail: 'You can’t stand up on one leg, or the knee caves in → follow the leg-strength track and retest in 4 weeks. Knee pain → check the knee area of the body map first.',
    structureIds: ['mus_vastus_lateralis', 'mus_vastus_medialis', 'mus_gluteus_maximus', 'mus_gluteus_medius'],
  },
  {
    id: 'as_support_hold',
    name: 'Support Hold Test',
    purpose: 'How long can you hold a straight-arm support on parallel bars? The base for dips, the L-sit and the muscle-up.',
    equipment: [{ equipmentId: 'eq_dip_bars' }],
    steps: [
      'Jump or step up between dip bars to straight arms, knees bent so the feet are clear.',
      'Push the bars down so the shoulders drop away from the ears — start the timer.',
      'Stop when the elbows bend, the shoulders creep up to the ears, or the shoulders hurt.',
    ],
    pass: '30 s or more with locked elbows and the shoulders held down.',
    ifFail:
      'Under 30 s → train the support track (holds and support shrugs) and retest in 3 weeks. Pain at the front of the shoulder in the support → check the shoulder area of the body map first.',
    structureIds: ['mus_lower_trapezius', 'mus_triceps_brachii', 'mus_latissimus_dorsi'],
  },
  {
    id: 'as_wall_handstand',
    name: 'Wall Handstand Test',
    purpose: 'How long can you hold a chest-to-wall handstand with a straight body? Overhead shoulder strength and line.',
    equipment: [{ equipmentId: 'eq_wall' }],
    steps: [
      'Start in a push-up with the feet at the wall; walk the feet up and the hands in until the hands are 10–20 cm from the wall.',
      'Straighten the body, toes on the wall, arms by the ears — start the timer.',
      'Walk down when the line breaks (arched back, bent arms) or before you are too tired to come down safely.',
    ],
    pass: '30 s or more with a straight body and the shoulders pushed tall.',
    ifFail:
      'Can’t get up yet or under 30 s → the handstand track from level 1 or 2 (box pike and wall L-holds build the shoulders); retest in 4 weeks. Wrist pain → train the wrist track alongside.',
    structureIds: ['mus_deltoid', 'mus_serratus_anterior', 'mus_upper_trapezius'],
  },
  {
    id: 'as_max_dips',
    name: 'Max Dips Test',
    purpose: 'How many full parallel-bar dips can you do with good form?',
    equipment: [{ equipmentId: 'eq_dip_bars' }],
    steps: [
      'Start in a straight-arm support on the bars, shoulders down.',
      'Lower until the shoulders are level with the elbows, press back to locked elbows.',
      'Count the reps until the depth or the lockout fails; stop at any shoulder pain.',
    ],
    pass: '8 or more full dips.',
    ifFail:
      'Fewer than 8 → train the dip track (negatives and support work below 1 rep); retest in 3 weeks. Pain at the front of the shoulder at the bottom → shorten the depth and check the shoulder area of the body map.',
    structureIds: ['mus_pectoralis_major', 'mus_triceps_brachii', 'mus_deltoid'],
  },
  {
    id: 'as_hanging_leg_raise',
    name: 'Hanging Leg Raise Test',
    purpose: 'How high can you lift your legs from a hang, without swinging? Core and hip-flexor strength for the L-sit and toes-to-bar.',
    equipment: [{ equipmentId: 'eq_pullup_bar' }],
    steps: [
      'Hang from the bar with the shoulders pulled down; let any swing stop.',
      'Lift the legs as high as you can with control — knees bent is fine.',
      'Note the best rep: knees to hip height / straight legs to level / toes to the bar.',
    ],
    pass: 'Straight legs to level with the hips, controlled, 5 times.',
    ifFail:
      'Knees only to hip height → the hanging-core track from level 1 (lying leg raises and knee raises); retest in 4 weeks. Lower-back pain when lifting → stay with lying leg raises for now.',
    structureIds: ['mus_rectus_abdominis', 'mus_iliopsoas', 'mus_latissimus_dorsi'],
  },
  {
    id: 'as_er_90_90',
    name: 'Lying 90/90 Turn-Out Test',
    purpose: 'How far does the arm turn out at shoulder height? The range overhead positions and the handstand lockout need.',
    equipment: [],
    steps: [
      'Lie on your back, knees bent, lower back gently flat.',
      'Put the upper arm out at shoulder height on the floor, elbow bent 90°, forearm pointing at the ceiling.',
      'Let the forearm fall back toward the floor beside your head and note how close it gets. Repeat on the other side.',
    ],
    pass: 'The back of the forearm rests on (or nearly on) the floor, with the lower back flat and the shoulder down.',
    ifFail:
      'Stops well short with a pull at the front of the shoulder or in the armpit → pec major, subscapularis and lat tightness: train the External Rotation track; retest in 4 weeks. Blocked or painful even when fully relaxed, or one side far stiffer with night pain → get it assessed.',
    structureIds: ['mus_subscapularis', 'mus_pectoralis_major', 'mus_latissimus_dorsi'],
  },
  {
    id: 'as_shoulder_extension_lift',
    name: 'Behind-Back Arm Lift Test',
    purpose: 'How far do the straight arms lift behind you? The range deep dips, the German hang and the back lever need.',
    equipment: [{ equipmentId: 'eq_strap', optional: true }],
    steps: [
      'Stand tall holding a strap behind you (or clasp the hands), arms straight.',
      'Lift the arms away from your back as far as they go without leaning forward or bending the elbows.',
      'Note the angle between the arms and your body — a side-on photo helps: under 30°, 30–60°, or more.',
    ],
    pass: 'About 60° or more, felt as a stretch at the fronts of the shoulders and no pinch.',
    ifFail:
      'Under 30° with a pull at the fronts of the shoulders → anterior deltoid, pec and biceps tightness: train the Shoulder Extension track; retest in 4 weeks. A pinch at the front instead of a stretch → keep the range smaller and get it checked if it stays.',
    structureIds: ['mus_deltoid', 'mus_pectoralis_major', 'mus_biceps_brachii'],
  },
];
