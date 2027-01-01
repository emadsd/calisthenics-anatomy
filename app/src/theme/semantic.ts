/**
 * Semantic colour system — one meaning per colour, used identically on the map, graph and lists:
 *   pain  (glowing red) → referred pain, overload, release work
 *   stab  (cyan)        → stability / activation deficits and drills
 *   mob   (green)       → mobility / length deficits and drills
 *   focus (indigo)      → the structure currently being explored
 * NativeWind needs complete class strings at build time, so every class lives in a lookup table.
 */
import { QUALITY_LABEL, qualitiesOf } from '@/data/mix';
import type { DeficitState, EvidenceLevel, Exercise, ExerciseCategory, Quality, Urgency } from '@/domain/schema';
import palette from './palette.json';

export type Tone = 'pain' | 'stab' | 'mob' | 'focus' | 'caution' | 'emergency' | 'neutral';

export const toneHex: Record<Tone, string> = {
  pain: palette.pain.DEFAULT,
  stab: palette.stab.DEFAULT,
  mob: palette.mob.DEFAULT,
  focus: palette.focus.DEFAULT,
  caution: palette.caution.DEFAULT,
  emergency: palette.emergency.DEFAULT,
  neutral: palette.fg.muted,
};

/** Lines that share a chart. Right and left are told apart with every kind of colour vision (checked on ink-900). */
export const seriesHex = {
  right: '#0EA5C4',
  left: '#D97706',
  before: palette.fg.faint,
  after: palette.pain.DEFAULT,
  /** Heart rate stays neutral: every colour here already means something else. */
  average: palette.fg.DEFAULT,
  highest: palette.fg.faint,
} as const;

export const toneClass: Record<Tone, { text: string; bg: string; border: string; solid: string }> = {
  pain: { text: 'text-pain', bg: 'bg-pain/15', border: 'border-pain/50', solid: 'bg-pain' },
  stab: { text: 'text-stab', bg: 'bg-stab/15', border: 'border-stab/50', solid: 'bg-stab' },
  mob: { text: 'text-mob', bg: 'bg-mob/15', border: 'border-mob/50', solid: 'bg-mob' },
  focus: { text: 'text-focus', bg: 'bg-focus/15', border: 'border-focus/50', solid: 'bg-focus' },
  caution: { text: 'text-caution', bg: 'bg-caution/15', border: 'border-caution/50', solid: 'bg-caution' },
  emergency: { text: 'text-emergency', bg: 'bg-emergency/15', border: 'border-emergency/50', solid: 'bg-emergency' },
  neutral: { text: 'text-fg-muted', bg: 'bg-ink-700', border: 'border-ink-600', solid: 'bg-fg-muted' },
};

export const toneForState = (state: DeficitState): Tone => {
  switch (state) {
    case 'hypomobile':
    case 'shortened':
      return 'mob';
    case 'weak':
    case 'inhibited':
      return 'stab';
    case 'overactive':
    case 'overloaded':
    case 'compensating':
      return 'pain';
  }
};

export const stateLabel: Record<DeficitState, string> = {
  hypomobile: 'Hypomobile',
  shortened: 'Tight',
  weak: 'Weak',
  inhibited: 'Inhibited',
  overactive: 'Overactive',
  overloaded: 'Overloaded',
  compensating: 'Takes over',
};

export const categoryTone: Record<ExerciseCategory, Tone> = {
  release: 'pain',
  active_mobility: 'mob',
  stability: 'stab',
};

export const categoryLabel: Record<ExerciseCategory, string> = {
  release: 'Release',
  active_mobility: 'Mobility',
  stability: 'Strength',
};

export const qualityTone: Record<Quality, Tone> = {
  release: 'pain',
  mobility: 'mob',
  strength: 'stab',
  stability: 'stab',
  power: 'stab',
  cardio: 'stab',
};
/** What an exercise trains: the main thing in one word, or all of it ("Strength + Mobility"). */
export const exerciseLabel = (e: Exercise): string => QUALITY_LABEL[qualitiesOf(e)[0]!];
export const trainsLabel = (e: Exercise): string => qualitiesOf(e).map((q) => QUALITY_LABEL[q]).join(' + ');

export const urgencyTone: Record<Urgency, Tone> = { emergency: 'emergency', urgent: 'caution', soon: 'neutral' };
export const urgencyLabel: Record<Urgency, string> = {
  emergency: 'Emergency',
  urgent: 'Within 24 h',
  soon: 'Book a clinician',
};

export const evidenceLabel: Record<EvidenceLevel, string> = {
  research: 'Research-backed',
  clinical: 'Clinical consensus',
  heuristic: 'Coaching heuristic',
};

export { palette };
