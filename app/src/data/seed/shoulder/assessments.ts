import type { Assessment } from '../../../domain/schema';

export const assessments: Assessment[] = [
  {
    id: 'as_wall_flexion',
    name: 'Back-to-Wall Shoulder Flexion Test',
    purpose: 'Can you reach a straight overhead line without arching? (The handstand line.)',
    equipment: [{ equipmentId: 'eq_wall' }],
    steps: [
      'Stand with heels about 10 cm from a wall; buttocks, upper back and head touching it.',
      'Flatten the lower back toward the wall (slight pelvic tuck) and keep it there.',
      'Raise both straight arms overhead, thumbs up, and try to touch the wall with your thumbs.',
    ],
    pass: 'Thumbs touch the wall with elbows straight, ribs down and the lower back still flat.',
    ifFail:
      'Lower back peels off or ribs flare → short lats and/or a stiff thoracic spine. Arms stop short or elbows bend → also check pec minor and the posterior shoulder. Pain at the top → treat the shoulder as irritable and check the red flags.',
    structureIds: ['jnt_thoracic_spine', 'mus_latissimus_dorsi', 'mus_pectoralis_minor', 'jnt_lumbar_spine'],
  },
  {
    id: 'as_lumbar_locked_rotation',
    name: 'Lumbar-Locked Thoracic Rotation Test',
    purpose: 'Measures thoracic rotation with the lower back taken out of the movement.',
    equipment: [],
    steps: [
      'Kneel and sit back on your heels as far as possible, forearms on the floor (shoulders and elbows at 90°).',
      'Place one hand behind your head; keep the other forearm on the floor.',
      'Rotate the elbow up toward the ceiling as far as you can without the hips shifting.',
      'Measure the angle with a phone inclinometer on the upper back (or a photo from the head end). Repeat on the other side.',
    ],
    pass: 'Screening cut-off (SFMA): more than 50° each side. Many healthy adults score lower — symmetry and your own trend matter most.',
    ifFail:
      'A clear left/right difference or limited range on the side you hand-balance or rotate toward → thoracic hypomobility: add peanut-ball extensions and quadruped rotations, then re-test.',
    structureIds: ['jnt_thoracic_spine'],
  },
  {
    id: 'as_wrist_extension',
    name: 'Loaded Wrist Extension Test',
    purpose: 'Is there enough pain-free wrist extension for handstand and planche loading?',
    equipment: [],
    steps: [
      'Kneel with one palm flat on the floor, fingers forward, elbow straight.',
      'Lean forward until the forearm is vertical (≈90° of wrist extension).',
      'Keep the heel of the hand down and note any pinch on the back of the wrist.',
    ],
    pass: 'Forearm reaches vertical with the palm flat, the heel of the hand down and no pain (stretch is fine).',
    ifFail:
      'Build range with wrist rocks + finger lift-offs; use parallettes or fists meanwhile. Pain on the back of the wrist at end range → reduce load (possible dorsal impingement).',
    structureIds: ['jnt_wrist'],
  },
  {
    id: 'as_scap_dyskinesis',
    name: 'Scapular Control Check (Weighted Flexion)',
    purpose: 'Do the shoulder blades rotate smoothly and stay on the ribs under light load?',
    equipment: [{ equipmentId: 'eq_light_dumbbell' }],
    steps: [
      'Hold 1–2 kg in each hand; a partner or a phone video watches from behind (fitted top or shirt off).',
      'Raise both arms forward to full overhead and lower them — 3 s up, 3 s down, 5 reps.',
    ],
    pass: 'The shoulder blades rotate up smoothly and stay flat on the rib cage, both up and down.',
    ifFail:
      'The inner border or bottom tip lifts off the ribs (“winging”), especially while lowering → serratus / lower-trap deficit. Early shoulder hiking → upper-trap dominance.',
    structureIds: ['mus_serratus_anterior', 'mus_lower_trapezius', 'mus_upper_trapezius'],
  },
  {
    id: 'as_hand_behind_back',
    name: 'Hand-Behind-Back Reach',
    purpose: 'Screens internal rotation and posterior-shoulder tightness side to side.',
    equipment: [],
    steps: [
      'Reach one hand up behind your back, thumb leading, as high as possible between the shoulder blades.',
      'Note the spinal level the thumb reaches. Repeat with the other side.',
    ],
    pass: 'Both sides reach roughly the same level without pain.',
    ifFail:
      'One side is clearly lower and achy at the back of the shoulder → posterior cuff (infraspinatus/teres minor) tightness or trigger points. A painful catch → possible tendon irritation: get assessed.',
    structureIds: ['mus_infraspinatus'],
  },
  {
    id: 'as_pec_minor_supine',
    name: 'Supine Pec Minor Length Check',
    purpose: 'Does a short pec minor hold the shoulder up off the floor?',
    equipment: [],
    steps: [
      'Lie on your back, knees bent, arms relaxed by your sides.',
      'Have a partner look from your head end at the height of the back of each shoulder above the floor.',
    ],
    pass: 'Both shoulders rest close to the floor and level with each other.',
    ifFail: 'One shoulder rests clearly higher and doesn’t drop when you relax → short pectoralis minor on that side.',
    structureIds: ['mus_pectoralis_minor'],
  },
];
