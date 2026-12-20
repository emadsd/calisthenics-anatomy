/**
 * Movement questions for the guided check — shoulder, neck and upper back. Each one is a quick
 * movement or resisted hold; the answer says WHERE (or whether) it brings on the user's familiar
 * pain, and moves the odds between possible sources. Single tests are weak on their own (most
 * shoulder tests have positive likelihood ratios of about 2–4), so the check always combines several.
 * Authoring order = asking order.
 */
import type { ProvocationTest, Reference } from '../../../domain/schema';

const MICHENER_2009: Reference = {
  citation:
    'Michener LA, Walsworth MK, Doukas WC, Murphy KP. Reliability and diagnostic accuracy of 5 physical examination tests and combination of tests for subacromial impingement. Arch Phys Med Rehabil',
  year: 2009,
};
const PARK_2005: Reference = {
  citation:
    'Park HB, Yokota A, Gill HS, El Rassi G, McFarland EG. Diagnostic accuracy of clinical tests for the different degrees of subacromial impingement syndrome. J Bone Joint Surg Am',
  year: 2005,
};

const NERVE_CAUTION = 'Gently, no hands. Stop at once if it sends tingling, numbness or pain down the arm.';

export const provocations: ProvocationTest[] = [
  // ─── Arm ───────────────────────────────────────────────────────────────────────────────
  {
    id: 'pv_side_raise',
    name: 'Side raise',
    question: 'Where in the lift does it bring on YOUR pain?',
    steps: [
      'Stand tall, arm by your side, thumb pointing forward.',
      'Slowly raise the straight arm out to the side and all the way overhead (about 3 s), then lower it just as slowly.',
      'Notice where your familiar pain starts — and whether it eases again higher up.',
    ],
    caution: 'Stop where it hurts — don’t push through sharp pain.',
    zoneIds: ['pz_lateral_shoulder', 'pz_anterior_shoulder', 'pz_suprascapular', 'pz_lateral_arm'],
    structureIds: ['mus_supraspinatus', 'mus_deltoid', 'mus_upper_trapezius'],
    rank: 1,
    options: [
      {
        id: 'mid',
        label: 'Around shoulder height (about 60–120°), easing above',
        meaning: 'A painful arc: the cuff tendon — mostly the supraspinatus — is irritated as it passes under the roof of the shoulder.',
        points: [
          { structureId: 'mus_supraspinatus', weight: 3 },
          { conditionId: 'cd_shoulder_tendon', weight: 2 },
        ],
      },
      {
        id: 'top',
        label: 'Only near the top of the lift',
        meaning: 'Pain at the very end of the lift points to the AC joint at the end of the collarbone.',
        points: [{ conditionId: 'cd_ac_joint', weight: 3 }],
      },
      {
        id: 'all',
        label: 'All the way up — or I can barely lift it',
        meaning: 'Pain or weakness through the whole lift suggests an irritable joint or a larger cuff problem, not a trigger point.',
        points: [
          { conditionId: 'cd_stiff_shoulder', weight: 3 },
          { conditionId: 'cd_shoulder_tendon', weight: 1 },
        ],
      },
      {
        id: 'no',
        label: 'No pain lifting',
        meaning: 'Lifting the arm doesn’t provoke it, so the cuff tendon is a less likely source.',
        points: [
          { structureId: 'mus_supraspinatus', weight: -1 },
          { conditionId: 'cd_shoulder_tendon', weight: -2 },
          { conditionId: 'cd_ac_joint', weight: -1 },
        ],
      },
    ],
    evidence: 'research',
    references: [{ citation: 'Kessel L, Watson M. The painful arc syndrome. J Bone Joint Surg Br', year: 1977 }, MICHENER_2009],
  },
  {
    id: 'pv_full_can',
    name: 'Thumb-up hold (full can)',
    question: 'Holding it there — does it bring on YOUR pain, or feel weak?',
    steps: [
      'Raise the straight arm to shoulder height, about 30° forward of straight out to the side, thumb up.',
      'Push up for 5 s against a partner’s hand on your forearm — or hold a 1–2 kg weight there for 10 s.',
      'Compare with the other arm.',
    ],
    zoneIds: ['pz_lateral_shoulder', 'pz_suprascapular', 'pz_lateral_arm', 'pz_anterior_shoulder'],
    structureIds: ['mus_supraspinatus', 'mus_deltoid', 'mus_upper_trapezius'],
    rank: 1,
    options: [
      {
        id: 'pain',
        label: 'It brings on my pain',
        meaning: 'Loading the supraspinatus in its own line of pull reproduces the pain.',
        points: [
          { structureId: 'mus_supraspinatus', weight: 3 },
          { conditionId: 'cd_shoulder_tendon', weight: 1 },
        ],
        answers: { assessmentId: 'as_full_can_hold', result: 'fail' },
      },
      {
        id: 'weak',
        label: 'Clearly weaker than the other side',
        meaning: 'Marked weakness holding the arm up — a cuff tendon problem; get it checked if it started with a fall or a pop.',
        points: [
          { structureId: 'mus_supraspinatus', weight: 2 },
          { conditionId: 'cd_shoulder_tendon', weight: 2 },
        ],
        answers: { assessmentId: 'as_full_can_hold', result: 'fail' },
      },
      {
        id: 'no',
        label: 'No pain, as strong as the other side',
        meaning: 'The supraspinatus takes load without complaint.',
        points: [
          { structureId: 'mus_supraspinatus', weight: -1 },
          { conditionId: 'cd_shoulder_tendon', weight: -1 },
        ],
        answers: { assessmentId: 'as_full_can_hold', result: 'pass' },
      },
    ],
    evidence: 'research',
    references: [
      MICHENER_2009,
      {
        citation:
          'Itoi E, Kido T, Sano A, Urayama M, Sato K. Which is more useful, the “full can test” or the “empty can test,” in detecting the torn supraspinatus tendon? Am J Sports Med',
        year: 1999,
      },
    ],
  },
  {
    id: 'pv_push_out',
    name: 'Push out (resisted turn-out)',
    question: 'Pushing out — does it bring on YOUR pain, or feel weak?',
    steps: [
      'Stand side-on in a doorway, elbow tucked at your side and bent 90°, thumb up.',
      'Press the back of your hand out into the door frame for 5 s — the arm doesn’t move.',
      'Compare with the other side.',
    ],
    zoneIds: ['pz_anterior_shoulder', 'pz_lateral_shoulder', 'pz_posterior_shoulder', 'pz_lateral_arm', 'pz_medial_scapula'],
    structureIds: ['mus_infraspinatus', 'mus_teres_minor', 'mus_supraspinatus'],
    rank: 2,
    options: [
      {
        id: 'pain',
        label: 'It brings on my pain',
        meaning: 'Loading the infraspinatus and teres minor reproduces it — their trigger points ache deep in the front and side of the shoulder.',
        points: [
          { structureId: 'mus_infraspinatus', weight: 3 },
          { structureId: 'mus_teres_minor', weight: 1 },
          { conditionId: 'cd_shoulder_tendon', weight: 1 },
        ],
      },
      {
        id: 'weak',
        label: 'Clearly weaker than the other side',
        meaning: 'Weak turning-out strength — a cuff problem worth getting checked if it doesn’t improve.',
        points: [
          { structureId: 'mus_infraspinatus', weight: 2 },
          { conditionId: 'cd_shoulder_tendon', weight: 2 },
        ],
      },
      {
        id: 'no',
        label: 'No pain, as strong as the other side',
        meaning: 'The back of the cuff takes load without complaint.',
        points: [
          { structureId: 'mus_infraspinatus', weight: -1 },
          { structureId: 'mus_teres_minor', weight: -1 },
        ],
      },
    ],
    evidence: 'research',
    references: [MICHENER_2009, PARK_2005],
  },
  {
    id: 'pv_palm_up_raise',
    name: 'Palm-up push',
    question: 'Does it bring on pain at the front of the shoulder?',
    steps: [
      'Raise the straight arm forward to shoulder height, palm up.',
      'Push up for 5 s against a partner’s hand or the underside of a table.',
    ],
    zoneIds: ['pz_anterior_shoulder'],
    structureIds: ['mus_biceps_brachii', 'mus_deltoid'],
    rank: 3,
    options: [
      {
        id: 'front',
        label: 'Yes — in the groove at the front of the shoulder',
        meaning: 'Loading the long head of the biceps reproduces it.',
        points: [
          { structureId: 'mus_biceps_brachii', weight: 2 },
          { conditionId: 'cd_shoulder_tendon', weight: 1 },
        ],
      },
      {
        id: 'no',
        label: 'No',
        meaning: 'The biceps tendon is a less likely source.',
        points: [{ structureId: 'mus_biceps_brachii', weight: -1 }],
      },
    ],
    evidence: 'clinical',
    references: [],
  },
  {
    id: 'pv_cross_body',
    name: 'Cross-body hug',
    question: 'Where do you feel it?',
    steps: [
      'Lift the arm to shoulder height in front of you.',
      'With the other hand, pull the elbow across toward the opposite shoulder and hold 5 s.',
    ],
    zoneIds: ['pz_lateral_shoulder', 'pz_anterior_shoulder', 'pz_posterior_shoulder', 'pz_suprascapular', 'pz_medial_scapula'],
    structureIds: ['mus_supraspinatus', 'mus_infraspinatus', 'mus_teres_minor', 'mus_middle_trapezius', 'mus_rhomboids', 'mus_lower_trapezius'],
    rank: 2,
    options: [
      {
        id: 'top',
        label: 'Sharp, on the bony bump on top of the shoulder',
        meaning: 'Squeezing the AC joint (the end of the collarbone) reproduces it.',
        points: [{ conditionId: 'cd_ac_joint', weight: 3 }],
      },
      {
        id: 'back',
        label: 'A deep ache at the back of the shoulder',
        meaning: 'Stretching the back of the cuff (infraspinatus, teres minor) reproduces it.',
        points: [
          { structureId: 'mus_infraspinatus', weight: 2 },
          { structureId: 'mus_teres_minor', weight: 1 },
        ],
      },
      {
        id: 'blade',
        label: 'Along or between the shoulder blades',
        meaning: 'Spreading the shoulder blades stretches the middle and lower trapezius and the rhomboids.',
        points: [
          { structureId: 'mus_middle_trapezius', weight: 1 },
          { structureId: 'mus_rhomboids', weight: 1 },
          { structureId: 'mus_lower_trapezius', weight: 1 },
        ],
      },
      {
        id: 'no',
        label: 'Just a normal stretch',
        meaning: 'Squeezing the AC joint doesn’t hurt, so it’s an unlikely source.',
        points: [{ conditionId: 'cd_ac_joint', weight: -2 }],
      },
    ],
    evidence: 'research',
    references: [
      {
        citation:
          'Chronopoulos E, Kim TK, Park HB, Ashenbrenner D, McFarland EG. Diagnostic value of physical tests for isolated chronic acromioclavicular lesions. Am J Sports Med',
        year: 2004,
      },
    ],
  },
  {
    id: 'pv_hand_up_back',
    name: 'Hand up your back',
    question: 'What happens?',
    steps: [
      'Put the back of your hand on your lower back, thumb up.',
      'Slide it up your spine as high as it goes. Then do the other side and compare.',
    ],
    zoneIds: ['pz_anterior_shoulder', 'pz_lateral_shoulder', 'pz_posterior_shoulder'],
    structureIds: ['mus_supraspinatus', 'mus_subscapularis', 'mus_infraspinatus', 'mus_teres_minor'],
    rank: 3,
    options: [
      {
        id: 'front',
        label: 'Pain at the front or side of the shoulder',
        meaning: 'This position winds the cuff tendons over the ball of the joint — the supraspinatus and subscapularis tendons.',
        points: [
          { structureId: 'mus_supraspinatus', weight: 1 },
          { structureId: 'mus_subscapularis', weight: 1 },
          { conditionId: 'cd_shoulder_tendon', weight: 1 },
        ],
      },
      {
        id: 'short',
        label: 'This side reaches clearly lower, tight at the back',
        meaning: 'The back of the shoulder is tight (infraspinatus, teres minor).',
        points: [
          { structureId: 'mus_infraspinatus', weight: 1 },
          { structureId: 'mus_teres_minor', weight: 1 },
        ],
        answers: { assessmentId: 'as_hand_behind_back', result: 'fail' },
      },
      {
        id: 'no',
        label: 'Both sides reach about the same, no pain',
        points: [],
        answers: { assessmentId: 'as_hand_behind_back', result: 'pass' },
      },
    ],
    evidence: 'clinical',
    references: [],
  },
  {
    id: 'pv_turn_out',
    name: 'Turn the arm out',
    question: 'How far does it turn out?',
    steps: [
      'Elbow tucked at your side, bent 90°, forearm pointing forward.',
      'Swing the forearm out as far as it goes, then help it a little further with a stick or your other hand.',
      'Compare with the other side.',
    ],
    zoneIds: ['pz_anterior_shoulder', 'pz_posterior_shoulder', 'pz_lateral_shoulder'],
    structureIds: ['mus_subscapularis', 'mus_pectoralis_major', 'mus_supraspinatus'],
    rank: 2,
    options: [
      {
        id: 'stuck',
        label: 'Clearly less than the other side, even when helped',
        meaning: 'A blocked turn-out — especially with night pain — is the hallmark of a stiff (frozen) shoulder: get it assessed.',
        points: [{ conditionId: 'cd_stiff_shoulder', weight: 3 }],
        answers: { assessmentId: 'as_er_at_side', result: 'fail' },
      },
      {
        id: 'front',
        label: 'Full range, but a pull or pain deep in the armpit',
        meaning: 'Turning out stretches the subscapularis (and pec major), which reproduces it.',
        points: [
          { structureId: 'mus_subscapularis', weight: 2 },
          { structureId: 'mus_pectoralis_major', weight: 1 },
        ],
        answers: { assessmentId: 'as_er_at_side', result: 'fail' },
      },
      {
        id: 'no',
        label: 'Same as the other side, no pain',
        meaning: 'Free turn-out makes a stiff (frozen) shoulder unlikely.',
        points: [{ conditionId: 'cd_stiff_shoulder', weight: -2 }],
        answers: { assessmentId: 'as_er_at_side', result: 'pass' },
      },
    ],
    evidence: 'clinical',
    references: [
      {
        citation: 'Kelley MJ, Shaffer MA, Kuhn JE, et al. Shoulder pain and mobility deficits: adhesive capsulitis. J Orthop Sports Phys Ther',
        year: 2013,
      },
    ],
  },

  // ─── Neck ──────────────────────────────────────────────────────────────────────────────
  {
    id: 'pv_neck_tilt_away',
    name: 'Ear to the other shoulder',
    question: 'Tilting away — what do you feel on the painful side?',
    steps: ['Sit tall, shoulders relaxed and level.', 'Slowly tilt your ear toward the OTHER shoulder and hold 5 s.'],
    caution: NERVE_CAUTION,
    zoneIds: ['pz_posterolateral_neck', 'pz_neck_shoulder_angle', 'pz_suprascapular', 'pz_lateral_arm', 'pz_medial_scapula'],
    structureIds: ['mus_upper_trapezius', 'mus_levator_scapulae', 'mus_scalenes', 'mus_supraspinatus'],
    rank: 1,
    options: [
      {
        id: 'pull',
        label: 'A pull that brings on my pain on top of the shoulder or neck',
        meaning: 'Lengthening the upper trapezius reproduces it.',
        points: [
          { structureId: 'mus_upper_trapezius', weight: 3 },
          { structureId: 'mus_levator_scapulae', weight: 1 },
          { structureId: 'mus_scalenes', weight: 1 },
        ],
      },
      {
        id: 'arm',
        label: 'Tingling, numbness or pain running down the arm',
        meaning: 'Nerve symptoms from the neck — not a trigger point.',
        points: [{ conditionId: 'cd_neck', weight: 3 }],
        stop: 'rf_neuro',
      },
      {
        id: 'no',
        label: 'Just a normal stretch',
        meaning: 'Stretching the upper trapezius doesn’t reproduce it.',
        points: [{ structureId: 'mus_upper_trapezius', weight: -1 }],
      },
    ],
    evidence: 'clinical',
    references: [],
  },
  {
    id: 'pv_look_into_armpit',
    name: 'Look into the opposite armpit',
    question: 'Where does it pull?',
    steps: [
      'Sit tall. Turn your head about 45° away from the painful side.',
      'Nod your chin down as if looking into that armpit and hold 5 s.',
    ],
    caution: NERVE_CAUTION,
    zoneIds: ['pz_neck_shoulder_angle', 'pz_posterolateral_neck', 'pz_medial_scapula', 'pz_posterior_shoulder', 'pz_suprascapular'],
    structureIds: ['mus_levator_scapulae', 'mus_upper_trapezius'],
    rank: 2,
    options: [
      {
        id: 'angle',
        label: 'My pain, where the neck meets the shoulder blade',
        meaning: 'Lengthening the levator scapulae reproduces it.',
        points: [{ structureId: 'mus_levator_scapulae', weight: 3 }],
      },
      {
        id: 'top',
        label: 'A pull along the top of the shoulder',
        meaning: 'The upper trapezius is stretched here too.',
        points: [{ structureId: 'mus_upper_trapezius', weight: 1 }],
      },
      {
        id: 'arm',
        label: 'Tingling, numbness or pain running down the arm',
        meaning: 'Nerve symptoms from the neck — not a trigger point.',
        points: [{ conditionId: 'cd_neck', weight: 3 }],
        stop: 'rf_neuro',
      },
      {
        id: 'no',
        label: 'Just a normal stretch',
        points: [{ structureId: 'mus_levator_scapulae', weight: -1 }],
      },
    ],
    evidence: 'clinical',
    references: [],
  },
  {
    id: 'pv_look_up_over',
    name: 'Look up over your shoulder',
    question: 'Does it bring on YOUR pain?',
    steps: [
      'Sit tall. Turn your head toward the painful side.',
      'Then tip it gently back to look up over that shoulder. Hold 3–5 s.',
    ],
    caution: 'Gently, never with pressure. Stop at once if it sends tingling, numbness or pain down the arm, or makes you dizzy.',
    zoneIds: ['pz_suprascapular', 'pz_posterolateral_neck', 'pz_neck_shoulder_angle', 'pz_medial_scapula', 'pz_lateral_arm'],
    structureIds: ['mus_upper_trapezius', 'mus_levator_scapulae', 'mus_supraspinatus', 'mus_scalenes'],
    rank: 1,
    options: [
      {
        id: 'local',
        label: 'Yes — on top of the shoulder blade or the side of the neck',
        meaning: 'Closing the lower neck joints on that side reproduces it — the C5–C6 joints refer pain to exactly this area.',
        points: [{ conditionId: 'cd_neck', weight: 3 }],
      },
      {
        id: 'arm',
        label: 'Tingling, numbness or pain running down the arm',
        meaning: 'Nerve symptoms from the neck — not a trigger point.',
        points: [{ conditionId: 'cd_neck', weight: 3 }],
        stop: 'rf_neuro',
      },
      {
        id: 'dizzy',
        label: 'Dizziness, double vision or feeling faint',
        meaning: 'Symptoms like these with neck movement need a medical check first.',
        points: [],
        stop: 'rf_head_neck',
      },
      {
        id: 'no',
        label: 'No',
        meaning: 'Loading the neck joints doesn’t reproduce it, so the neck is a less likely source.',
        points: [{ conditionId: 'cd_neck', weight: -2 }],
      },
    ],
    evidence: 'clinical',
    references: [
      { citation: 'Dwyer A, Aprill C, Bogduk N. Cervical zygapophyseal joint pain patterns I: a study in normal volunteers. Spine', year: 1990 },
    ],
  },
];
