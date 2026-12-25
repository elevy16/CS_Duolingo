import type { GradeVerdict } from './tutor';

/**
 * Voice flashcard outcomes. Tapping the mic and saying the meaning gets
 * an AI verdict on meaning, not wording: green when she had it, yellow
 * when partly (the missing piece is shown), red when not yet. Flip and
 * self-grade stays exactly as before when she does not tap the mic.
 */
export type CardOutcome = GradeVerdict | 'self-got' | 'self-shaky';

export const VERDICT_COLOR: Record<GradeVerdict, 'green' | 'yellow' | 'red'> = {
  correct: 'green',
  partly: 'yellow',
  'not-yet': 'red',
};

export const VERDICT_LABEL: Record<GradeVerdict, string> = {
  correct: '✓ You had it',
  partly: '◐ Partly there',
  'not-yet': '↺ Not yet',
};

/** Chunk flashcards: only a green card counts as known; yellow/red return. */
export function outcomeKnown(outcome: CardOutcome): boolean {
  return outcome === 'correct' || outcome === 'self-got';
}

/**
 * Worst outcome wins for spaced review: any red/shaky brings the topic
 * back tomorrow, yellow-only brings it back sooner than a clean stretch
 * without flagging it shaky, all green stretches the interval.
 */
export function deckOutcome(outcomes: CardOutcome[]): 'stretch' | 'sooner' | 'tomorrow' {
  if (outcomes.some((o) => o === 'not-yet' || o === 'self-shaky')) return 'tomorrow';
  if (outcomes.some((o) => o === 'partly')) return 'sooner';
  return 'stretch';
}
