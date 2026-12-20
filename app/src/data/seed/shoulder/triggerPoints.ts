/**
 * Trigger points & referral patterns. Referral maps follow Travell & Simons'
 * Myofascial Pain and Dysfunction: The Trigger Point Manual (essential = solid zone,
 * spillover = stippled zone).
 */
import type { TriggerPoint } from '../../../domain/schema';
import { TRP_ANCHORS } from '../anatomy3d/markers';

const CUFF_RULE_OUTS = [
  'A sharp, catching pain arc (roughly 60–120° of lifting) points to tendon/bursa irritation rather than a trigger point — trigger-point pain is a dull ache.',
  'Night pain lying on it plus weakness lifting the arm → possible cuff tear (see red flags).',
  'Pain that changes with neck movement, or tingling down the arm → likely from the neck (C5–C6).',
];

export const triggerPoints: TriggerPoint[] = [
  // ─── Supraspinatus ───────────────────────────────────────────────────────────────────
  {
    id: 'trp_supraspinatus_medial',
    structureId: 'mus_supraspinatus',
    code: 'TrP1',
    name: 'Medial belly',
    depth: 'deep',
    prevalence: 'common',
    location:
      'Supraspinous fossa, medial half — above the spine of the scapula, a thumb-width out from the inner border of the shoulder blade.',
    palpation:
      'Press down through the upper trapezius into the hollow above the bony ridge, 2–3 cm out from the inner edge of the shoulder blade. Look for a deep, ropey tender spot that reproduces the side-of-shoulder ache.',
    anchor: TRP_ANCHORS.trp_supraspinatus_medial,
    referrals: [
      { painZoneId: 'pz_lateral_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_lateral_elbow', intensity: 'essential' },
      { painZoneId: 'pz_lateral_arm', intensity: 'spillover' },
      { painZoneId: 'pz_radial_forearm', intensity: 'spillover' },
    ],
    symptoms: [
      'Deep ache at the side of the shoulder (mid-deltoid), worse after overhead holds',
      'Ache can run down the outside of the arm and focus at the outer elbow',
      'Dull ache at rest or at night; reaching overhead feels weak',
    ],
    aggravatedBy: ['Long handstand holds', 'Pike & handstand push-ups', 'Overhead pressing volume', 'Carrying heavy bags at the side'],
    perpetuatingFactors: [
      'Stiff thoracic spine / forward-head posture',
      'Sudden jumps in overhead volume',
      'Sleeping with the arm overhead',
    ],
    ruleOut: CUFF_RULE_OUTS,
  },
  {
    id: 'trp_supraspinatus_lateral',
    structureId: 'mus_supraspinatus',
    code: 'TrP2',
    name: 'Lateral belly',
    depth: 'deep',
    prevalence: 'common',
    location: 'Lateral part of the fossa, just before the muscle passes under the acromion (musculotendinous junction).',
    palpation:
      'Press down and slightly outward into the narrow angle between the collarbone/acromion in front and the spine of the scapula behind.',
    anchor: TRP_ANCHORS.trp_supraspinatus_lateral,
    referrals: [
      { painZoneId: 'pz_lateral_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_lateral_arm', intensity: 'spillover' },
    ],
    symptoms: ['Mid-deltoid ache as the arm lifts', 'Fatigue and ache in the last degrees of overhead reach'],
    aggravatedBy: ['Handstand', 'Wall walks', 'Overhead holds and presses'],
    perpetuatingFactors: ['Stiff thoracic spine', 'Weak serratus anterior / lower trapezius'],
    ruleOut: CUFF_RULE_OUTS,
  },
  {
    id: 'trp_supraspinatus_tendon',
    structureId: 'mus_supraspinatus',
    code: 'TrP3',
    name: 'Tendon attachment',
    depth: 'intermediate',
    prevalence: 'occasional',
    location:
      'Over the greater tubercle just below the outer edge of the acromion — attachment tenderness rather than a belly trigger point.',
    palpation:
      'Put the hand behind your back (shoulder extended and turned in) to bring the tendon forward, then press just below the front-outer edge of the acromion.',
    anchor: TRP_ANCHORS.trp_supraspinatus_tendon,
    referrals: [{ painZoneId: 'pz_lateral_shoulder', intensity: 'essential' }],
    symptoms: ['Localised deep ache at the shoulder tip', 'Tender to touch just below the acromion'],
    aggravatedBy: ['Kipping or explosive overhead work', 'High-volume wall handstand line drills'],
    perpetuatingFactors: ['Active TrP1/TrP2 in the muscle belly', 'Training through pain'],
    ruleOut: [
      'Sharp pinpoint tenderness here that worsens week to week is more likely tendinopathy — reduce load and get assessed.',
      'Tenderness after a fall, with weakness lifting the arm → possible tear (see red flags).',
    ],
    releaseNote:
      'Avoid direct ball pressure on the tendon. Release TrP1/TrP2 in the belly, then load the tendon with Full-Can Scaption.',
  },

  // ─── Infraspinatus ───────────────────────────────────────────────────────────────────
  {
    id: 'trp_infraspinatus_upper_lateral',
    structureId: 'mus_infraspinatus',
    code: 'TrP1',
    name: 'Upper lateral',
    depth: 'intermediate',
    prevalence: 'common',
    location: '1–2 finger-widths below the spine of the scapula, in its outer half.',
    palpation:
      'Lie on the other side with the arm across the chest. Press just below the bony ridge, toward the shoulder — often surprisingly tender, with a deep ache felt in the FRONT of the shoulder.',
    anchor: TRP_ANCHORS.trp_infraspinatus_upper_lateral,
    referrals: [
      { painZoneId: 'pz_anterior_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_lateral_arm', intensity: 'spillover' },
      { painZoneId: 'pz_radial_forearm', intensity: 'spillover' },
      { painZoneId: 'pz_radial_hand', intensity: 'spillover' },
    ],
    symptoms: [
      'Deep ache in the front of the shoulder — even though the trigger point is on the back',
      'Can’t sleep on the painful side (or on the other side when the arm falls forward)',
      'Weak, achy reaching behind the back (back pocket, bra strap)',
    ],
    aggravatedBy: [
      'Holding the handstand external-rotation cue for long sets',
      'Muscle-up transitions & ring support turn-out',
      'High pulling volume (rows, front lever)',
    ],
    perpetuatingFactors: ['Short lats/pecs pulling the arm into internal rotation', 'Side-sleeping with the arm across the body'],
    ruleOut: [
      'Front-of-shoulder pain with a clunk, slipping or apprehension → instability/labrum (see red flags).',
      'Sharp groove pain with resisted elbow bending or palm-up turning → biceps tendon.',
      'Pain with neck movement or tingling to the thumb → C5–C6 nerve root.',
    ],
  },
  {
    id: 'trp_infraspinatus_upper_medial',
    structureId: 'mus_infraspinatus',
    code: 'TrP2',
    name: 'Upper medial',
    depth: 'intermediate',
    prevalence: 'common',
    location: 'Just below the spine of the scapula, in its inner half.',
    palpation: 'Same position as TrP1; press below the ridge closer to the spine. Tender band that recreates the front-of-shoulder ache.',
    anchor: TRP_ANCHORS.trp_infraspinatus_upper_medial,
    referrals: [
      { painZoneId: 'pz_anterior_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_lateral_arm', intensity: 'spillover' },
      { painZoneId: 'pz_radial_forearm', intensity: 'spillover' },
    ],
    symptoms: ['Deep front-of-shoulder ache', 'Fatigue holding the arm turned out'],
    aggravatedBy: ['Handstand holds', 'Ring support', 'Rows'],
    perpetuatingFactors: ['Rounded-shoulder posture keeping the muscle on stretch'],
    ruleOut: [
      'Front-of-shoulder pain with clicking or apprehension → instability/labrum.',
      'Pain with neck movement or tingling → nerve root.',
    ],
  },
  {
    id: 'trp_infraspinatus_medial_border',
    structureId: 'mus_infraspinatus',
    code: 'TrP3',
    name: 'Medial border',
    depth: 'intermediate',
    prevalence: 'occasional',
    location: 'Lower-inner part of the fossa, near the inner border of the shoulder blade.',
    palpation: 'Press along the inner border of the shoulder blade, halfway down, angling outward onto the blade.',
    anchor: TRP_ANCHORS.trp_infraspinatus_medial_border,
    referrals: [{ painZoneId: 'pz_medial_scapula', intensity: 'essential' }],
    symptoms: ['Ache along the inner edge of the shoulder blade (often blamed on the rhomboids)'],
    aggravatedBy: ['Rows & front-lever volume', 'Long ring-support holds'],
    perpetuatingFactors: ['Pulling volume without external-rotation strength work'],
    ruleOut: [
      'Between-the-shoulder-blade pain with chest pressure or breathlessness → cardiac emergency.',
      'Pain that changes with breathing after impact → rib injury.',
    ],
  },

  // ─── Serratus anterior ───────────────────────────────────────────────────────────────
  {
    id: 'trp_serratus_midaxillary',
    structureId: 'mus_serratus_anterior',
    code: 'TrP1',
    name: 'Mid-axillary (ribs 5–6)',
    depth: 'superficial',
    prevalence: 'common',
    location: 'Side of the rib cage in line with the armpit (mid-axillary line), at the 5th–6th ribs.',
    palpation:
      'Raise the arm. With flat fingertips, feel along the side ribs at nipple / bra-line height for a tender, taut band that recreates the side ache. Press gently — the ribs are right underneath.',
    anchor: TRP_ANCHORS.trp_serratus_midaxillary,
    referrals: [
      { painZoneId: 'pz_lateral_chest', intensity: 'essential' },
      { painZoneId: 'pz_inferior_angle', intensity: 'essential' },
      { painZoneId: 'pz_ulnar_arm_hand', intensity: 'spillover' },
    ],
    symptoms: [
      'Side-of-chest ache or “stitch”, like the stitch from running',
      'Can’t take a full breath; pain at the end of a big inhale',
      'Ache at the bottom of the shoulder blade',
    ],
    aggravatedBy: [
      'High-volume protraction (pseudo-planche push-ups, planche leans)',
      'Push-up plus & dips volume',
      'Breath-holding under load',
    ],
    perpetuatingFactors: ['Holding the breath through straight-arm holds', 'Sudden jumps in planche-lean volume'],
    ruleOut: [
      'Chest pain with breathlessness, sweating, or arm/jaw pain → cardiac emergency: call now.',
      'Sharp pain on breathing after a fall or impact → rib injury.',
      'Shoulder-blade winging with weakness after a neck/shoulder injury → long thoracic nerve palsy (see a clinician).',
    ],
  },

  // ─── Linked muscles ──────────────────────────────────────────────────────────────────
  {
    id: 'trp_pec_minor',
    structureId: 'mus_pectoralis_minor',
    code: 'TrP1',
    name: 'Below the coracoid',
    depth: 'deep',
    prevalence: 'common',
    location: 'Under the pectoralis major, just below and inward from the coracoid, over ribs 3–5.',
    palpation:
      'Find the coracoid knob 2–3 cm below the outer collarbone; press 2–3 finger-widths below and toward the chest, through the pec major, with the arm relaxed.',
    anchor: TRP_ANCHORS.trp_pec_minor,
    referrals: [
      { painZoneId: 'pz_anterior_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_pectoral', intensity: 'spillover' },
      { painZoneId: 'pz_ulnar_arm_hand', intensity: 'spillover' },
    ],
    symptoms: [
      'Front-of-shoulder ache that can spread over the chest',
      'Shoulders rest rounded forward',
      'Sometimes tingling down the inner arm — nerves run underneath; get it checked if it persists',
    ],
    aggravatedBy: ['Deep dips', 'Planche leans once the serratus fatigues', 'Upper-chest breathing under load'],
    perpetuatingFactors: ['Rounded sitting posture', 'Push-dominant programming'],
    ruleOut: ['Persistent tingling, coldness or colour change in the arm → neurovascular compression (see red flags).'],
  },
  {
    id: 'trp_scalenes',
    structureId: 'mus_scalenes',
    code: 'TrP1',
    name: 'Lateral neck',
    depth: 'intermediate',
    prevalence: 'common',
    location: 'Side of the neck, behind the sternocleidomastoid, just above the collarbone.',
    palpation:
      'Turn the head slightly away and press gently on the side of the neck just above the collarbone, behind the vertical neck muscle. Light pressure only — nerves and vessels pass between the scalenes.',
    anchor: TRP_ANCHORS.trp_scalenes,
    referrals: [
      { painZoneId: 'pz_lateral_arm', intensity: 'essential' },
      { painZoneId: 'pz_medial_scapula', intensity: 'essential' },
      { painZoneId: 'pz_pectoral', intensity: 'spillover' },
      { painZoneId: 'pz_radial_forearm', intensity: 'spillover' },
      { painZoneId: 'pz_radial_hand', intensity: 'spillover' },
    ],
    symptoms: [
      'Ache in the front and back of the upper arm',
      'Ache along the inner border of the shoulder blade',
      'Ache into the thumb and index finger',
    ],
    aggravatedBy: ['Upper-chest breathing in maximal holds', 'Neck tension in handstand and pressing'],
    perpetuatingFactors: ['Apical (upper-chest) breathing', 'Forward-head posture'],
    ruleOut: ['Numbness, tingling or arm weakness → nerve involvement (thoracic outlet or nerve root): see a clinician.'],
    releaseNote:
      'No ball work on the neck — nerves and blood vessels run here. Use gentle side-bend stretching and slow diaphragmatic breathing, or see a clinician.',
  },
  {
    id: 'trp_lats_axillary',
    structureId: 'mus_latissimus_dorsi',
    code: 'TrP1',
    name: 'Posterior axillary fold',
    depth: 'superficial',
    prevalence: 'occasional',
    location: 'In the back fold of the armpit at mid-shoulder-blade level.',
    palpation: 'With the arm slightly raised, pinch the back fold of the armpit between thumb and fingers and roll the fibres.',
    anchor: TRP_ANCHORS.trp_lats_axillary,
    referrals: [
      { painZoneId: 'pz_inferior_angle', intensity: 'essential' },
      { painZoneId: 'pz_ulnar_arm_hand', intensity: 'spillover' },
    ],
    symptoms: [
      'Constant ache near the bottom of the shoulder blade',
      'Ache down the back of the inner arm into the ring and little fingers',
    ],
    aggravatedBy: ['Pull-up & front-lever volume', 'Reaching overhead'],
    perpetuatingFactors: ['High pulling volume without overhead mobility work'],
    ruleOut: ['Tingling into the little finger that changes with elbow position → ulnar nerve.'],
  },
  {
    id: 'trp_deltoid_anterior',
    structureId: 'mus_deltoid',
    code: 'TrP1',
    name: 'Anterior fibres',
    depth: 'superficial',
    prevalence: 'common',
    location: 'Front of the shoulder, in the anterior deltoid belly below the outer collarbone.',
    palpation: 'Press or pinch the front of the shoulder cap with the arm relaxed.',
    anchor: TRP_ANCHORS.trp_deltoid_anterior,
    referrals: [
      { painZoneId: 'pz_anterior_shoulder', intensity: 'essential' },
      { painZoneId: 'pz_lateral_shoulder', intensity: 'spillover' },
    ],
    symptoms: ['Local front-of-shoulder ache with pressing and planche work'],
    aggravatedBy: ['Planche & lean holds', 'Dips', 'Handstand push-ups'],
    perpetuatingFactors: ['Anterior-delt-dominant programming'],
    ruleOut: ['Deep joint pain with clicking → labrum/instability.', 'Sharp pain in the bicipital groove → biceps tendon.'],
  },
  {
    id: 'trp_biceps_distal',
    structureId: 'mus_biceps_brachii',
    code: 'TrP1',
    name: 'Distal belly',
    depth: 'superficial',
    prevalence: 'occasional',
    location: 'Lower third of the biceps belly, a few centimetres above the elbow crease.',
    palpation: 'Pinch the lower biceps belly between thumb and fingers with the elbow slightly bent.',
    anchor: TRP_ANCHORS.trp_biceps_distal,
    referrals: [{ painZoneId: 'pz_anterior_shoulder', intensity: 'essential' }],
    symptoms: ['Ache over the front of the shoulder (biceps groove)', 'Weak, achy straight-arm holds'],
    aggravatedBy: ['Planche / straight-arm holds', 'False-grip muscle-ups & rows', 'Back lever'],
    perpetuatingFactors: ['Jumping straight-arm volume faster than tendons adapt'],
    ruleOut: [
      'Pinpoint, sharp pain in the bicipital groove with straight-arm loading → long-head tendinopathy.',
      'Sudden pop at the elbow with bruising or a “balled-up” biceps → distal rupture: urgent.',
    ],
  },
  // ─── Trapezius ───────────────────────────────────────────────────────────────────────
  {
    id: 'trp_upper_trap',
    structureId: 'mus_upper_trapezius',
    code: 'TrP1',
    name: 'Shoulder ridge',
    depth: 'superficial',
    prevalence: 'common',
    location: 'Midway along the upper trapezius ridge, between the neck and the shoulder tip.',
    palpation: 'Pinch the ridge between thumb and fingers and roll it slowly: a taut band that twitches and refers up the neck.',
    anchor: TRP_ANCHORS.trp_upper_trap,
    referrals: [
      { painZoneId: 'pz_posterolateral_neck', intensity: 'essential' },
      { painZoneId: 'pz_temple', intensity: 'essential' },
      { painZoneId: 'pz_jaw_ear', intensity: 'spillover' },
      { painZoneId: 'pz_forehead_eye', intensity: 'spillover' },
    ],
    symptoms: ['Tension headache at the temple — a “question mark” up the side of the neck', 'Neck stiffness'],
    aggravatedBy: ['Shrugging hard in handstand when it isn’t cued', 'Heavy bags on one shoulder', 'Holding the phone between ear and shoulder'],
    perpetuatingFactors: ['Weak lower trapezius / serratus anterior', 'Head-forward posture', 'Stress and upper-chest breathing'],
    ruleOut: [
      'Pain or tingling running down the arm → likely a nerve root in the neck (see red flags).',
      'Headache with dizziness, double vision, slurred speech or facial numbness → emergency.',
    ],
  },
  {
    id: 'trp_lower_trap',
    structureId: 'mus_lower_trapezius',
    code: 'TrP1',
    name: 'Lower fibres',
    depth: 'superficial',
    prevalence: 'common',
    location: 'Lower edge of the lower trapezius, beside the inner border of the shoulder blade, around its bottom third.',
    palpation: 'Cross your arms to slide the shoulder blades apart, then press along the lower inner border of the shoulder blade.',
    anchor: TRP_ANCHORS.trp_lower_trap,
    referrals: [
      { painZoneId: 'pz_suprascapular', intensity: 'essential' },
      { painZoneId: 'pz_posterolateral_neck', intensity: 'spillover' },
    ],
    symptoms: ['Ache over the top of the shoulder blade, running up into the neck', 'The neck feels tight but stretching it doesn’t help'],
    aggravatedBy: ['Long handstand holds with the shoulders collapsing', 'Hunched sitting'],
    perpetuatingFactors: ['Rounded shoulders / tight pecs', 'Weak serratus anterior'],
    ruleOut: [
      'Between-the-shoulder-blade pain with breathlessness, sweating or nausea → emergency (cardiac).',
      'Sharp pain on breathing after a fall or hard hit to the ribs → possible rib injury.',
    ],
  },
];
