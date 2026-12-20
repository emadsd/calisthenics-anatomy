/** Words and colours for the guided check — one meaning per colour, as everywhere in the app. */
import type { CheckStage, DriverVerdict, Verdict } from '@/data';
import type { IconName } from '@/components/ui/primitives';
import type { Tone } from '@/theme/semantic';

/** The steps shown in the progress bar ('side' and 'source' are folded into their neighbours). */
export const STEPS: { key: CheckStage; label: string; icon: IconName }[] = [
  { key: 'safety', label: 'Safety', icon: 'shield-checkmark-outline' },
  { key: 'where', label: 'Where', icon: 'locate-outline' },
  { key: 'movement', label: 'Moves', icon: 'walk-outline' },
  { key: 'press', label: 'Press', icon: 'finger-print-outline' },
  { key: 'drivers', label: 'Drivers', icon: 'git-network-outline' },
];

/** Which progress step a stage belongs to. */
export const stepOf = (stage: CheckStage): number => {
  switch (stage) {
    case 'side':
    case 'safety':
      return 0;
    case 'where':
      return 1;
    case 'movement':
      return 2;
    case 'press':
      return 3;
    case 'source':
    case 'drivers':
      return 4;
  }
};

export const STAGE_EYEBROW: Record<CheckStage, string> = {
  side: 'Getting started',
  safety: 'Safety first',
  where: 'Where it hurts',
  movement: 'Which movement brings it on?',
  press: 'Press the likely spots',
  source: 'Your likely source',
  drivers: 'What overloads it?',
};

export const VERDICT: Record<Verdict, { label: string; tone: Tone }> = {
  likely: { label: 'Likely', tone: 'pain' },
  possible: { label: 'Possible', tone: 'caution' },
  unlikely: { label: 'Unlikely', tone: 'neutral' },
};

export const DRIVER_VERDICT: Record<DriverVerdict, { label: string; tone: Tone; icon: IconName }> = {
  likely: { label: 'Likely yours', tone: 'pain', icon: 'checkmark-circle' },
  possible: { label: 'Possible', tone: 'caution', icon: 'help-circle-outline' },
  untested: { label: 'Not tested', tone: 'neutral', icon: 'ellipse-outline' },
  unlikely: { label: 'Ruled out', tone: 'mob', icon: 'close-circle-outline' },
};

export const TEST_RESULT_LABEL = { pass: 'passed', fail: 'didn’t pass', skip: 'skipped' } as const;
