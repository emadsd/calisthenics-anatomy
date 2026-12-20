import type { Assessment } from '../../../domain/schema';

export const assessments: Assessment[] = [
  {
    id: 'as_chin_nod_hold',
    name: 'Chin-Nod Hold',
    purpose: 'Deep neck flexor control: can you nod and hold the head without the SCM taking over?',
    equipment: [{ equipmentId: 'eq_towel', optional: true }],
    steps: [
      'Lie on your back, knees bent, head on a thin towel.',
      'Nod the head gently (chin toward the throat) and lift it 2–3 cm off the towel.',
      'Hold while a partner watches the chin and the front-of-neck muscles.',
    ],
    pass: 'You hold 20 s or more without the chin poking forward, the head dropping or the front-of-neck ropes (SCM) bulging.',
    ifFail: 'Weak or poorly timed deep neck flexors. Train chin nods (10 × 10 s) for 4–6 weeks and retest.',
    structureIds: ['mus_deep_neck_flexors', 'mus_sternocleidomastoid'],
  },
  {
    id: 'as_short_foot_dome',
    name: 'Arch Dome Test',
    purpose: 'Foot-core control: can you lift the arch without curling the toes?',
    equipment: [],
    steps: [
      'Stand barefoot, weight even on both feet.',
      'Draw the ball of one foot toward the heel to dome the arch, toes long.',
      'Hold, then repeat on one leg.',
    ],
    pass: 'A visible dome held 10 s on two legs and 5 s on one leg, with the toes flat and the big-toe knuckle down.',
    ifFail: 'Weak foot intrinsics. Do short-foot holds daily and arch-biased heel raises; retest in 4 weeks.',
    structureIds: ['mus_plantar_intrinsics', 'mus_abductor_hallucis'],
  },
];
