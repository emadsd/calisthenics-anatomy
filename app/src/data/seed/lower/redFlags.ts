import type { RedFlag } from '../../../domain/schema';

export const redFlags: RedFlag[] = [
  {
    id: 'rf_sciatica',
    title: 'Leg numbness, tingling or weakness',
    urgency: 'soon',
    signs: [
      'Pain, numbness or pins and needles running below the knee in a strip',
      'Weakness lifting the foot or toes, or the foot slapping',
      'Symptoms that change with bending, sitting or coughing',
    ],
    possibleCauses: 'Lumbar nerve-root irritation (sciatica) or a nerve entrapment in the buttock.',
    action:
      'Avoid deep ballwork in the buttock and stretches that reproduce the symptoms; see a doctor or physio. Same day if weakness is getting worse, or both legs are affected.',
    whyNotTrP: 'Glute-minimus and piriformis trigger points can mimic sciatica, but they never cause numbness or real weakness.',
    regionIds: ['rg_lower_back', 'rg_hip', 'rg_thigh', 'rg_leg', 'rg_ankle_foot'],
  },
  {
    id: 'rf_dvt',
    title: 'Swollen, warm or red calf',
    urgency: 'urgent',
    signs: [
      'One calf or leg swollen, warm, red or unusually tender',
      'Pain when walking that doesn’t ease',
      'After a long flight or drive, surgery, illness or a period of immobility',
    ],
    possibleCauses: 'A blood clot in a deep vein (DVT). Breathlessness or chest pain on top means the clot may have moved (emergency).',
    action:
      'Don’t massage or roll the leg. Get a same-day medical assessment; call your local emergency number if you’re short of breath or have chest pain.',
    whyNotTrP: 'Calf trigger points cause a local ache or cramp, never swelling, warmth or redness.',
    regionIds: ['rg_leg', 'rg_knee', 'rg_thigh'],
  },
  {
    id: 'rf_achilles',
    title: 'Sudden snap at the back of the ankle',
    urgency: 'urgent',
    signs: [
      'A snap or the feeling of being kicked in the back of the ankle',
      'Can’t push off or rise onto the toes',
      'A gap or dent in the tendon above the heel',
    ],
    possibleCauses: 'Achilles tendon rupture.',
    action: 'Stop and keep weight off it. Get seen the same day — early treatment matters.',
    whyNotTrP: 'Trigger points never cause a sudden snap or loss of push-off strength.',
    regionIds: ['rg_leg', 'rg_ankle_foot'],
  },
  {
    id: 'rf_knee_injury',
    title: 'Knee swells, locks or gives way after a twist',
    urgency: 'urgent',
    signs: [
      'Swelling within a few hours of a twist or awkward landing',
      'The knee locks, catches or gives way',
      'Can’t fully straighten or put weight through it',
    ],
    possibleCauses: 'Ligament (ACL/MCL) or meniscus injury, or a fracture.',
    action: 'Stop loading the knee, ice and elevate, and see a doctor or sports physio within 24 hours.',
    whyNotTrP: 'Quad trigger points can make the knee ache or feel weak, but they don’t cause swelling or locking.',
    regionIds: ['rg_knee', 'rg_thigh'],
  },
  {
    id: 'rf_hip_stress',
    title: 'Deep groin pain with impact or at night',
    urgency: 'urgent',
    signs: [
      'Deep groin or front-of-hip ache that worsens with running, jumping or hopping',
      'Pain at night or at rest after training',
      'After a rapid jump in training volume or a period of under-eating',
    ],
    possibleCauses: 'A bone-stress injury of the femoral neck or pelvis.',
    action: 'Stop impact training and see a doctor within 24 hours (it may need imaging).',
    whyNotTrP: 'Groin trigger points ache with stretching and contraction; pain on hopping or at night points to bone.',
    regionIds: ['rg_hip', 'rg_thigh'],
  },
  {
    id: 'rf_compartment',
    title: 'Severe, tight leg pain that keeps building',
    urgency: 'emergency',
    signs: [
      'Pain out of proportion to the injury that keeps getting worse',
      'The leg feels rock-hard and tight; stretching the toes makes it much worse',
      'Numbness, tingling or weakness in the foot',
    ],
    possibleCauses:
      'Acute compartment syndrome (after trauma or extreme eccentric work). A predictable ache that starts at the same point in every run and settles after stopping is the exertional form — see a clinician.',
    action: 'Acute: go to an emergency department now. Exertional: stop the provoking activity and book a sports-medicine review.',
    whyNotTrP: 'Trigger points ease with rest and light pressure; compartment pain builds and the leg becomes tense.',
    regionIds: ['rg_leg'],
  },
];
