import { describe, expect, it } from 'vitest';
import {
  clearStillLearningCards,
  dueStillLearningCards,
  emptyProgress,
  gradeDeckSession,
  isStillLearning,
  migrateProgress,
  recordStillLearningCards,
  reviewDeck,
  toggleStillLearningCard,
  weakSpots,
} from './progress';
import type { Topic } from './types';

function makeTopic(id: string): Topic {
  return {
    id,
    unit: 'u1',
    title: id,
    short: id,
    mftCategory: 'programming',
    definition: '',
    story: '',
    example: '',
    why: '',
    keyPoints: [],
    teachBackPrompt: 'Teach it back',
    interviewQuestion: 'Why?',
    reviewQuestion: 'Review?',
    cards: [
      { front: 'Space complexity', back: 'How extra memory grows' },
      { front: 'Hash map', back: 'Key to value' },
    ],
    questions: [],
    spot: { options: ['a'], correctIndex: 0, explanation: '' },
    chunks: [{ id: 'teachback', kind: 'teachback', title: 'Teach it back', body: null }],
  };
}

const card = {
  topicId: 'big-o',
  topicTitle: 'Big O',
  front: 'Space complexity',
  back: 'How extra memory grows',
};

describe('still-learning flashcards', () => {
  it('records a missed card due tomorrow, shaky, never dropped on repeat misses', () => {
    let p = recordStillLearningCards(emptyProgress(), [card], '2026-12-25');
    expect(isStillLearning(p, 'big-o', 'Space complexity')).toBe(true);
    expect(p.stillLearningCards).toHaveLength(1);
    expect(p.stillLearningCards![0].due).toBe('2026-12-26');
    expect(p.topics['big-o'].shaky).toBe(true);
    expect(dueStillLearningCards(p, '2026-12-25')).toHaveLength(0);
    expect(dueStillLearningCards(p, '2026-12-26')).toHaveLength(1);
    // Missed a third time: same single record, due pushed a day, count up.
    p = recordStillLearningCards(p, [card], '2026-12-26');
    p = recordStillLearningCards(p, [card], '2026-12-27');
    expect(p.stillLearningCards).toHaveLength(1);
    expect(p.stillLearningCards![0].misses).toBe(3);
    expect(p.stillLearningCards![0].due).toBe('2026-12-28');
  });

  it('resurfaces first in the review deck once due, even before the topic banks', () => {
    const topic = makeTopic('big-o');
    const p = recordStillLearningCards(emptyProgress(), [card], '2026-12-25');
    // Not due the same day.
    expect(reviewDeck(p, [topic], 10, '2026-12-25')).toEqual([]);
    const deck = reviewDeck(p, [topic], 10, '2026-12-26');
    expect(deck).toHaveLength(1);
    expect(deck[0].card.front).toBe('Space complexity');
  });

  it('clears only when recalled, including in a repeat deck session', () => {
    let p = recordStillLearningCards(emptyProgress(), [card], '2026-12-25');
    // Still shaky in the deck: stays, due tomorrow again.
    p = gradeDeckSession(
      p,
      [{ topicId: 'big-o', topicTitle: 'Big O', front: card.front, back: card.back, gotIt: false }],
      '2026-12-26',
    );
    expect(p.stillLearningCards).toHaveLength(1);
    expect(p.stillLearningCards![0].due).toBe('2026-12-27');
    // Repeat session the same day still settles the card.
    p = gradeDeckSession(
      p,
      [{ topicId: 'big-o', topicTitle: 'Big O', front: card.front, back: card.back, gotIt: true }],
      '2026-12-26',
    );
    expect(p.stillLearningCards).toHaveLength(0);
    expect(isStillLearning(p, 'big-o', card.front)).toBe(false);
  });

  it('hand-flag toggles the same list, and clearing settles shaky', () => {
    let p = toggleStillLearningCard(emptyProgress(), card, '2026-12-25');
    expect(p.stillLearningCards).toHaveLength(1);
    expect(weakSpots(p, [makeTopic('big-o')]).map((t) => t.id)).toEqual(['big-o']);
    p = toggleStillLearningCard(p, card, '2026-12-25');
    expect(p.stillLearningCards).toHaveLength(0);
    expect(p.topics['big-o'].shaky).toBe(false);
    p = recordStillLearningCards(p, [card], '2026-12-25');
    p = clearStillLearningCards(p, [{ topicId: 'big-o', front: card.front }]);
    expect(p.stillLearningCards).toHaveLength(0);
  });

  it('migrates old progress without the list and keeps valid cards', () => {
    const old = emptyProgress() as unknown as Record<string, unknown>;
    delete old.stillLearningCards;
    expect(migrateProgress(old).stillLearningCards).toEqual([]);
    const p = recordStillLearningCards(emptyProgress(), [card], '2026-12-25');
    const roundTripped = migrateProgress(JSON.parse(JSON.stringify(p)));
    expect(roundTripped.stillLearningCards).toHaveLength(1);
    const junk = migrateProgress({
      ...p,
      stillLearningCards: [{ id: 3 }, null, p.stillLearningCards![0]],
    });
    expect(junk.stillLearningCards).toHaveLength(1);
  });
});
