import type { RedFlag } from '../../../domain/schema';

export const redFlags: RedFlag[] = [
  {
    id: 'rf_jaw',
    title: 'Jaw locks, or the face swells with fever',
    urgency: 'urgent',
    signs: [
      'The jaw locks open or shut, or the bite suddenly changes',
      'Facial or jaw swelling with fever, or toothache with a bad taste',
      'Jaw pain after a blow to the face',
      'New numbness or drooping of the face',
    ],
    possibleCauses: 'A dislocated or fractured jaw, a dental abscess, or a nerve problem.',
    action:
      'See a dentist or doctor today. New facial drooping or numbness, or jaw pain with chest pressure, is an emergency.',
    whyNotTrP: 'Jaw-muscle trigger points stiffen and ache, but they don’t lock the joint mechanically, cause fever and swelling, or numb the face.',
    regionIds: ['rg_head'],
  },
  {
    id: 'rf_pelvic',
    title: 'Pelvic pain with bleeding, fever or urinary change',
    urgency: 'soon',
    signs: [
      'Pelvic or perineal pain with fever, unusual discharge or bleeding',
      'Burning or frequent urination, or blood in urine or stool',
      'A new lump, or pain that keeps worsening week on week',
    ],
    possibleCauses: 'Infection, a gynaecological, prostate or bowel condition, or a urinary problem.',
    action: 'Book a doctor in the next few days — today if you have fever or heavy bleeding. A numb saddle area or new bladder or bowel trouble is an emergency.',
    whyNotTrP: 'Pelvic-floor trigger points change with sitting, breathing and relaxation; they don’t cause fever, bleeding, discharge or urinary symptoms.',
    regionIds: ['rg_lower_back', 'rg_hip'],
  },
  {
    id: 'rf_foot_stress',
    title: 'Pinpoint foot pain that builds with impact',
    urgency: 'soon',
    signs: [
      'Pain on one spot of a bone (top of the foot, navicular, heel) that you can press with one finger',
      'Pain that builds during jumping or running and aches at night',
      'Swelling on the top of the foot',
    ],
    possibleCauses: 'A stress fracture of a metatarsal, the navicular or the heel bone.',
    action: 'Stop jumping and running and book a clinician this week; stress fractures need imaging and offloading.',
    whyNotTrP: 'Trigger points are tender in muscle and ease with release; bone stress pain sits on the bone and gets worse with each impact session.',
    regionIds: ['rg_ankle_foot', 'rg_leg'],
  },
];
