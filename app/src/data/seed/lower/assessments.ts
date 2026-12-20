import type { Assessment } from '../../../domain/schema';

export const assessments: Assessment[] = [
  {
    id: 'as_thomas_test',
    name: 'Modified Thomas Test',
    purpose: 'Hip-flexor length: iliopsoas, rectus femoris and TFL.',
    equipment: [{ equipmentId: 'eq_bench' }],
    steps: [
      'Sit at the very end of a bench, hug one knee to the chest and roll back so the low back is flat.',
      'Let the other leg hang off the end, fully relaxed.',
      'Look at (or film) the hanging thigh and knee from the side.',
    ],
    pass: 'The back of the thigh rests level with the bench, the knee bends to about 80° or more, and the thigh doesn’t drift outward.',
    ifFail: 'Thigh lifts → iliopsoas. Knee straightens → rectus femoris. Thigh drifts out → TFL. Use the active couch stretch and retest in 3 weeks.',
    structureIds: ['mus_iliopsoas', 'mus_rectus_femoris', 'mus_tfl', 'jnt_hip'],
  },
  {
    id: 'as_active_slr',
    name: 'Active Straight-Leg Raise',
    purpose: 'Hamstring length plus hip-flexor strength at end range — the pike and pancake gate.',
    equipment: [],
    steps: [
      'Lie on your back, legs straight, toes up.',
      'Lift one leg as high as you can with the knee straight; the other leg stays flat.',
      'Estimate (or film) the angle from the floor, then repeat with your hands assisting.',
    ],
    pass: '≥ 80° each side without the other leg lifting or the knee bending.',
    ifFail: 'Assisted much higher than active → strength at end range is the limit (active pike compressions). Both low → hamstring length (release + compression drills).',
    structureIds: ['mus_medial_hamstrings', 'mus_biceps_femoris', 'mus_iliopsoas', 'jnt_hip'],
  },
  {
    id: 'as_seated_hip_rotation',
    name: 'Seated Hip Rotation',
    purpose: 'Hip internal and external rotation range.',
    equipment: [{ equipmentId: 'eq_bench' }],
    steps: [
      'Sit tall on a bench, knees bent 90°, thighs together and level.',
      'Swing the foot out (internal rotation) without the pelvis shifting or the thigh lifting.',
      'Swing the foot in (external rotation). Estimate the shin angle from vertical each way.',
    ],
    pass: 'Internal rotation ≥ 35°, external ≥ 45°, left and right within about 10°.',
    ifFail: 'Use 90/90 switches. A hard, painful block with a pinch in the groin → see a clinician (joint shape / FAI).',
    structureIds: ['jnt_hip', 'mus_piriformis', 'mus_gluteus_medius', 'mus_gluteus_minimus'],
  },
  {
    id: 'as_knee_to_wall',
    name: 'Knee-to-Wall Test',
    purpose: 'Bent-knee ankle dorsiflexion — the pistol and deep-squat gate.',
    equipment: [{ equipmentId: 'eq_wall' }],
    steps: [
      'Face a wall, foot pointing straight at it, heel down.',
      'Drive the knee forward to touch the wall without the heel lifting.',
      'Slide the foot back until the knee only just touches; measure from big toe to wall.',
    ],
    pass: '≥ 10 cm, and within about 2 cm of the other side.',
    ifFail: 'Stretch felt in the calf → soleus release and knee-to-wall rocks. A pinch at the front of the ankle → joint; see a clinician if it doesn’t improve.',
    structureIds: ['jnt_ankle', 'mus_soleus', 'mus_gastrocnemius'],
  },
];
