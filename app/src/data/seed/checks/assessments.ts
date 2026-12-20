/**
 * Self-tests added for the guided check: every kinetic link now has a test of its own, so two
 * drivers of the same muscle (e.g. a weak serratus vs a weak lower trapezius) can be told apart.
 * Each link lists its most specific test first.
 */
import type { Assessment } from '../../../domain/schema';

export const assessments: Assessment[] = [
  {
    id: 'as_serratus_raise',
    name: 'Resisted Forward Raise (Serratus Check)',
    purpose: 'Does the serratus anterior keep the shoulder blade on the ribs when the raised arm is pushed down?',
    equipment: [{ equipmentId: 'eq_light_dumbbell', optional: true }],
    steps: [
      'Stand tall. A partner, or a phone filming from behind, watches your shoulder blade (fitted top or shirt off).',
      'Raise the straight arm forward to just above shoulder height (about 100°), thumb up.',
      'Hold it there for 5 s while a partner presses down on your forearm and you resist (no partner: hold a 2–3 kg weight for 10 s).',
      'Repeat with the other arm and compare.',
    ],
    pass: 'The shoulder blade stays flat on the ribs on both sides — the lower tip and inner edge don’t lift.',
    ifFail:
      'The lower tip or inner edge pops away from the ribs (winging), more than on the other side → the serratus anterior isn’t holding the blade: push-up plus and wall slides with lift-off; retest in 4 weeks. Winging with real weakness after an injury → see a clinician (nerve).',
    structureIds: ['mus_serratus_anterior'],
  },
  {
    id: 'as_lower_trap_lift',
    name: 'Prone Diagonal Arm Lift (Lower Trap Test)',
    purpose: 'Can the lower trapezius lift and hold the arm in line with its fibres — without the neck taking over?',
    equipment: [{ equipmentId: 'eq_towel', optional: true }],
    steps: [
      'Lie face down, forehead on a folded towel. Put one arm diagonally overhead in a Y (about 145°, in line with the lower trap fibres), thumb up.',
      'Draw the shoulder blade down and back, then lift the whole straight arm 3–5 cm off the floor.',
      'Hold 10 s. Repeat on the other side and compare.',
    ],
    pass: 'You hold 10 s on both sides with the shoulder blade staying down, the neck relaxed, and both arms lifting about the same.',
    ifFail:
      'You can’t lift or hold it for 10 s, the shoulder shrugs toward the ear, or one side lifts clearly less → weak or switched-off lower trapezius: prone Y raises and wall slides with lift-off; retest in 4 weeks.',
    structureIds: ['mus_lower_trapezius'],
  },
  {
    id: 'as_full_can_hold',
    name: 'Full-Can Hold',
    purpose: 'Does the supraspinatus hold the arm up — or does the upper trapezius hike the shoulder to help?',
    equipment: [{ equipmentId: 'eq_light_dumbbell' }],
    steps: [
      'Stand facing a mirror (or film from the front) with 1–2 kg in each hand.',
      'Raise both straight arms to shoulder height, about 30° forward of straight out to the side, thumbs up.',
      'Hold for 20 s.',
    ],
    pass: 'Both arms stay at shoulder height for 20 s without pain, and both shoulders stay down and level.',
    ifFail:
      'Pain at the side of the shoulder, an arm that sags early, or a shoulder hiking toward the ear → the supraspinatus isn’t carrying its share and the upper trapezius takes over. Start with the wall abduction isometric; add full-can raises once they’re pain-free.',
    structureIds: ['mus_supraspinatus', 'mus_upper_trapezius'],
  },
  {
    id: 'as_er_at_side',
    name: 'Turn-Out Range at the Side',
    purpose: 'Is turning the arm out (external rotation) free and equal on both sides?',
    equipment: [{ equipmentId: 'eq_wall', optional: true }],
    steps: [
      'Stand tall (back against a wall if you have one), elbows tucked at your sides and bent 90°, forearms pointing forward.',
      'Turn both forearms out as far as they go without the elbows leaving your sides.',
      'Compare the two sides — a photo from above helps.',
    ],
    pass: 'Both forearms turn out about the same amount — usually well past 45° — with only a mild stretch at the front of the shoulder.',
    ifFail:
      'One side stops clearly sooner with a pull deep in the armpit → a short subscapularis (and pec major): armpit release plus band rotations; retest in 3 weeks. Blocked even when helped, with pain at night → get it assessed (stiff/frozen shoulder).',
    structureIds: ['mus_subscapularis', 'mus_pectoralis_major'],
  },
  {
    id: 'as_pec_major_supine',
    name: 'Goalpost Pec Major Length Check',
    purpose: 'Do short pecs hold the arms up off the floor — and pull the shoulders forward?',
    equipment: [],
    steps: [
      'Lie on your back, knees bent, lower back gently flat on the floor.',
      'Arms in a goalpost: upper arms out at shoulder height, elbows bent 90°. Let them relax toward the floor.',
      'Then slide both arms up into a Y (about 135°) and let them relax again.',
    ],
    pass: 'In both positions the elbows and forearms rest on the floor (or within a couple of centimetres of it) without the lower back arching.',
    ifFail:
      'The elbows stay up off the floor or the lower back arches to get them down → a short pectoralis major: pec ball release and shoulder-extension lift-offs; retest in 3–4 weeks.',
    structureIds: ['mus_pectoralis_major'],
  },
  {
    id: 'as_breathing_pattern',
    name: 'Hand-on-Chest Breathing Check',
    purpose: 'Does the diaphragm lead your breathing — or do the neck and upper chest do the work?',
    equipment: [],
    steps: [
      'Lie on your back, knees bent. One hand on your chest, the other on your belly just above the navel.',
      'Breathe normally through the nose for 5 breaths, then take 3 slower, deeper breaths.',
      'Notice which hand moves first and most, and whether your shoulders or the front of your neck lift.',
    ],
    pass: 'The belly hand (and the lower ribs, sideways) moves first and most; the chest hand barely moves and the neck and shoulders stay quiet.',
    ifFail:
      'The chest hand leads, or the shoulders and neck lift on every breath → upper-chest breathing: the scalenes work overtime and the diaphragm under-works. Practise 90/90 breathing daily and retest in 2–3 weeks.',
    structureIds: ['mus_diaphragm', 'mus_scalenes'],
  },
  {
    id: 'as_hollow_hold',
    name: 'Hollow Body Hold Test',
    purpose: 'Can the abs keep the lower back down against a long lever?',
    equipment: [],
    steps: [
      'Lie on your back and press your lower back into the floor.',
      'Lift your shoulders and straight legs (heels about 30 cm up), arms overhead beside your ears.',
      'Hold as long as the lower back stays down — time it. A hand under the back helps you feel it lift.',
    ],
    pass: '30 s or more with the lower back flat (no gap opening under it).',
    ifFail:
      'The lower back arches off before 30 s → the rectus abdominis can’t yet resist extension: train hollow holds at an easier lever (knees bent, arms by your sides) and retest in 4 weeks.',
    structureIds: ['mus_rectus_abdominis', 'mus_transversus_abdominis'],
  },
  {
    id: 'as_dead_bug_control',
    name: 'Dead Bug Back-Pressure Test',
    purpose: 'Can the deep core (transversus abdominis) keep the lower back still while the arms and legs move?',
    equipment: [],
    steps: [
      'Lie on your back, hips and knees at 90°, arms pointing up. Slide one hand, palm down, under the arch of your lower back.',
      'Breathe out and press the back gently onto the hand.',
      'Slowly lower the opposite arm and leg toward the floor and back — 5 each side — keeping the same pressure on the hand and breathing normally.',
    ],
    pass: 'The pressure on your hand stays the same for 5 slow reps each side — no arching away, no pressing harder, no breath-holding.',
    ifFail:
      'The back lifts off the hand or you have to hold your breath → poor deep-core control: dead bugs with a shorter lever (knee bent), 3 × 6 per side daily for 3–4 weeks, then retest.',
    structureIds: ['mus_transversus_abdominis'],
  },
  {
    id: 'as_single_leg_bridge_test',
    name: 'Single-Leg Bridge Test',
    purpose: 'Does the glute max drive hip extension — or do the hamstrings and lower back take over?',
    equipment: [],
    steps: [
      'Lie on your back, one knee bent with the foot flat; hug the other knee to your chest (this stops the back arching).',
      'Push through the heel and lift the hips level. Hold 10 s.',
      'Notice where you feel it working, then repeat on the other side.',
    ],
    pass: 'The hips lift level and stay up for 10 s, and you feel it mainly in the buttock.',
    ifFail:
      'The hamstring cramps, the lower back takes over, or the hip drops → the glute max isn’t leading (the hamstrings and back extensors overload): single-leg bridges and the active couch stretch; retest in 3–4 weeks.',
    structureIds: ['mus_gluteus_maximus', 'mus_medial_hamstrings', 'mus_erector_spinae'],
  },
  {
    id: 'as_single_leg_stance',
    name: 'Single-Leg Stance (Trendelenburg) Test',
    purpose: 'Does the gluteus medius hold the pelvis level on one leg?',
    equipment: [],
    steps: [
      'Stand facing a mirror, hands on your hips.',
      'Lift one foot just off the floor (knee bent) and stand on the other leg for 30 s.',
      'Watch your hips and trunk. Repeat on the other side.',
    ],
    pass: 'The pelvis stays level (or the lifted side rises slightly) for 30 s, without leaning the trunk over the standing leg.',
    ifFail:
      'The pelvis drops on the lifted side, or you lean over the standing leg to stay up → a weak gluteus medius on the standing side (the TFL and QL take over): side-lying abduction and side planks; retest in 4 weeks.',
    structureIds: ['mus_gluteus_medius', 'mus_tfl', 'mus_quadratus_lumborum'],
  },
  {
    id: 'as_straddle_sit',
    name: 'Wide Straddle Sit',
    purpose: 'Do the adductors (adductor magnus) let the hips open wide with the pelvis upright?',
    equipment: [],
    steps: [
      'Sit on the floor with straight legs spread as wide as they comfortably go, toes pointing up.',
      'Sit tall on your sit bones (hands behind you if needed) without the lower back rounding.',
      'Estimate the angle between your legs — a photo from above helps.',
    ],
    pass: 'At least 90° between the legs with the pelvis upright — a practical starting point for pancake and middle-split work.',
    ifFail:
      'Less than 90°, or you roll back onto your tailbone → short adductors (especially adductor magnus) limit the hips: adductor rock-backs and active pancakes; retest in 4 weeks.',
    structureIds: ['mus_adductor_magnus', 'jnt_hip'],
  },
];
