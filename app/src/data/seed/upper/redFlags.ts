import type { RedFlag } from '../../../domain/schema';

export const redFlags: RedFlag[] = [
  {
    id: 'rf_head_neck',
    title: 'Sudden severe headache, or neck pain with nerve signs',
    urgency: 'emergency',
    signs: [
      'The worst headache of your life, reaching full strength within a minute',
      'Neck pain with dizziness, double vision, slurred speech, facial numbness, trouble swallowing or unsteadiness',
      'Fever with a stiff neck, or neck pain after a fall, crash or hard landing on the head',
    ],
    possibleCauses: 'Bleeding in the brain, a tear in a neck artery (dissection), meningitis or a neck fracture.',
    action: 'Call your local emergency number now. Don’t stretch, massage or manipulate the neck.',
    whyNotTrP:
      'Neck and head trigger points refer an ache that builds gradually and changes with posture — they never cause nerve signs, fever or a thunderclap onset.',
    regionIds: ['rg_head', 'rg_neck'],
  },
];
