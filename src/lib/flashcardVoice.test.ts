import { describe, expect, it } from 'vitest';
import { deckOutcome, outcomeKnown, VERDICT_COLOR } from './flashcardVoice';
import { emptyProgress, gradeDeckSession } from './progress';

describe('voice flashcard outcomes', () => {
  it('maps verdicts to green, yellow, red', () => {
    expect(VERDICT_COLOR.correct).toBe('green');
    expect(VERDICT_COLOR.partly).toBe('yellow');
    expect(VERDICT_COLOR['not-yet']).toBe('red');
  });

  it('only green and self-got count as known in a chunk', () => {
    expect(outcomeKnown('correct')).toBe(true);
    expect(outcomeKnown('self-got')).toBe(true);
    expect(outcomeKnown('partly')).toBe(false);
    expect(outcomeKnown('not-yet')).toBe(false);
    expect(outcomeKnown('self-shaky')).toBe(false);
  });

  it('worst outcome wins for spaced review', () => {
    expect(deckOutcome(['correct', 'self-got'])).toBe('stretch');
    expect(deckOutcome(['correct', 'partly'])).toBe('sooner');
    expect(deckOutcome(['partly', 'not-yet'])).toBe('tomorrow');
    expect(deckOutcome(['correct', 'self-shaky'])).toBe('tomorrow');
  });

  it('yellow deck session returns in two days, not shaky, no stretch', () => {
    const p = emptyProgress();
    p.topics['a'] = {
      chunksDone: {}, bankedOn: '2027-01-01', reviewDue: '2027-01-03',
      reviewIntervalDays: 4, ease: 2.5, timesReviewed: 1, shaky: false, reviewStreak: 0,
    };
    const next = gradeDeckSession(
      p,
      [{ topicId: 'a', gotIt: false, outcome: 'partly' }],
      '2027-01-03',
    );
    expect(next.topics['a'].reviewDue).toBe('2027-01-05');
    expect(next.topics['a'].reviewIntervalDays).toBe(2);
    expect(next.topics['a'].shaky).toBe(false);
    expect(next.topics['a'].ease).toBeCloseTo(2.45);
  });

  it('red deck session returns tomorrow and flags shaky', () => {
    const p = emptyProgress();
    p.topics['a'] = {
      chunksDone: {}, bankedOn: '2027-01-01', reviewDue: '2027-01-03',
      reviewIntervalDays: 4, ease: 2.5, timesReviewed: 1, shaky: false, reviewStreak: 0,
    };
    const next = gradeDeckSession(
      p,
      [
        { topicId: 'a', gotIt: true, outcome: 'correct' },
        { topicId: 'a', gotIt: false, outcome: 'not-yet' },
      ],
      '2027-01-03',
    );
    expect(next.topics['a'].reviewDue).toBe('2027-01-04');
    expect(next.topics['a'].shaky).toBe(true);
  });
});
