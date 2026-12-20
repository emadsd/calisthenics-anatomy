import type { RedFlag } from '../../../domain/schema';

export const redFlags: RedFlag[] = [
  {
    id: 'rf_abdominal',
    title: 'Abdominal pain with fever, vomiting, rigidity or a bulge',
    urgency: 'urgent',
    signs: [
      'Pain that settles low on the right side, worse with coughing or walking',
      'Fever, vomiting, a hard or very tender belly, or blood in urine or stool',
      'A tender bulge in the groin or belly that appears with straining',
    ],
    possibleCauses: 'Appendicitis, a hernia, kidney stones or another abdominal problem.',
    action: 'See a doctor today. Go to an emergency department if the pain is severe, constant or getting rapidly worse.',
    whyNotTrP:
      'Abdominal-wall trigger points get worse when you tense the abs and are tender to light pressure; they don’t cause fever, vomiting or a hard belly.',
    regionIds: ['rg_abdomen', 'rg_hip'],
  },
];
