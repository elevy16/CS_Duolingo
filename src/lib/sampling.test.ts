import { describe, expect, it } from 'vitest';
import type { Progress, Question, Topic } from './types';
import {
  emptyProgress,
  mixedQuestions,
  mixedReviewTopics,
  recordBoss,
  recordCheckpoint,
  recordMixedReview,
  recordSeenQuestions,
} from './progress';
import {
  checkpointQuestions,
  checkpointTopicIds,
  practiceQuestions,
  takeTopicQuestions,
} from './sampling';
import { bossQuestions } from './learningModes';
import { questionId, seenQuestionIds } from './simulation';

function makeTopic(id: string, questions: Question[]): Topic {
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
    teachBackPrompt: '',
    interviewQuestion: '',
    reviewQuestion: '',
    cards: [],
    questions,
    spot: { options: ['a', 'b'], correctIndex: 0, explanation: '' },
    chunks: [{ id: 'teachback', kind: 'teachback', title: 'Teach', body: null }],
  };
}

function bank(topicId: string, base: number, extra: number): Question[] {
  const make = (label: string, i: number): Question => ({
    q: `${topicId} ${label} question ${i}?`,
    choices: ['right', 'wrong'],
    answer: 0,
    explanation: 'because',
  });
  return [
    ...Array.from({ length: base }, (_, i) => make('base', i)),
    ...Array.from({ length: extra }, (_, i) => make('extra', i)),
  ];
}

function bankTopic(p: Progress, topicId: string, day = '2026-12-20'): void {
  p.topics[topicId] = {
    chunksDone: { teachback: day },
    reviewDue: '2026-12-21',
    reviewIntervalDays: 1,
    timesReviewed: 0,
    shaky: false,
    bankedOn: day,
    ease: 2.5,
    reviewStreak: 0,
  };
}

describe('checkpoint sampling coverage', () => {
  it('rotates topics so every stage topic appears over attempts', () => {
    const stage = Array.from({ length: 12 }, (_, i) => `t${i}`);
    const first = checkpointTopicIds(stage, 0, 6);
    const second = checkpointTopicIds(stage, 1, 6);
    expect(first).toHaveLength(6);
    expect(new Set([...first, ...second])).toEqual(new Set(stage));

    const eleven = stage.slice(0, 11);
    const covered = new Set([
      ...checkpointTopicIds(eleven, 0, 6),
      ...checkpointTopicIds(eleven, 1, 6),
    ]);
    expect(covered).toEqual(new Set(eleven));
  });

  it('reaches extra questions, not only the base bank', () => {
    const topic = makeTopic('hash-map', bank('hash-map', 4, 4));
    const seen = new Set<string>();
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const [item] = checkpointQuestions(['hash-map'], [topic], attempt);
      seen.add(item.question.q);
    }
    expect(seen.size).toBe(8);
    expect([...seen].some((q) => q.includes('extra'))).toBe(true);
  });

  it('records checkpoint exposure, attempts, and first-pass XP', () => {
    const topic = makeTopic('a', bank('a', 2, 2));
    const items = checkpointQuestions(['a'], [topic], 0);
    const p = recordCheckpoint(
      emptyProgress(),
      'stage-1',
      1,
      1,
      items.map((i) => i.questionId),
    );
    expect(p.checkpoints['stage-1']).toEqual({ passed: true, best: 1, attempts: 1 });
    expect(p.xp).toBe(30);
    expect(p.seenQuestionIds).toEqual([items[0].questionId]);
    expect(p.questionSeenCounts?.[items[0].questionId]).toBe(1);
    const again = recordCheckpoint(p, 'stage-1', 1, 1, []);
    expect(again.xp).toBe(30);
    expect(again.checkpoints['stage-1'].attempts).toBe(2);
  });
});

describe('mixed and boss sampling coverage', () => {
  it('mixed topics rotate through every banked topic over rounds', () => {
    const topics = Array.from({ length: 12 }, (_, i) =>
      makeTopic(`t${i}`, bank(`t${i}`, 2, 2)),
    );
    const covered = new Set<string>();
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const p = emptyProgress();
      for (const t of topics) bankTopic(p, t.id);
      p.mixedReviewDays = Array.from(
        { length: attempt },
        (_, i) => `2026-12-${String(10 + i).padStart(2, '0')}`,
      );
      for (const t of mixedReviewTopics(p, topics, '2026-12-24')) covered.add(t.id);
    }
    expect(covered).toEqual(new Set(topics.map((t) => t.id)));
  });

  it('mixed questions record exposure and prefer unseen next round', () => {
    const topics = Array.from({ length: 5 }, (_, i) =>
      makeTopic(`t${i}`, bank(`t${i}`, 3, 3)),
    );
    let p = emptyProgress();
    for (const t of topics) bankTopic(p, t.id);
    const first = mixedQuestions(p, topics, '2026-12-24');
    expect(first).toHaveLength(5);
    p = recordMixedReview(p, '2026-12-24', first.map((i) => i.questionId));
    expect(p.seenQuestionIds).toHaveLength(5);
    const second = mixedQuestions(p, topics, '2026-12-25');
    const firstIds = new Set(first.map((i) => i.questionId));
    expect(second.every((i) => !firstIds.has(i.questionId))).toBe(true);
  });

  it('boss topics rotate when more are banked than the set holds', () => {
    const topics = Array.from({ length: 25 }, (_, i) =>
      makeTopic(`t${i}`, bank(`t${i}`, 2, 1)),
    );
    const covered = new Set<string>();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const p = emptyProgress();
      for (const t of topics) bankTopic(p, t.id);
      p.bossAttempts = attempt;
      const items = bossQuestions(p, topics, '2026-12-24');
      expect(items).toHaveLength(20);
      for (const item of items) covered.add(item.topic.id);
    }
    expect(covered).toEqual(new Set(topics.map((t) => t.id)));
  });

  it('boss attempts count same-day repeats and record exposure', () => {
    const topics = Array.from({ length: 5 }, (_, i) =>
      makeTopic(`t${i}`, bank(`t${i}`, 3, 3)),
    );
    let p = emptyProgress();
    for (const t of topics) bankTopic(p, t.id);
    const items = bossQuestions(p, topics, '2026-12-24');
    p = recordBoss(p, 15, 20, '2026-12-24', items.map((i) => i.questionId));
    expect(p.bossAttempts).toBe(1);
    expect(p.seenQuestionIds).toHaveLength(20);
    p = recordBoss(p, 16, 20, '2026-12-24', []);
    expect(p.bossAttempts).toBe(2);
    expect(p.bossDays).toEqual(['2026-12-24']);
  });
});

describe('seen tracking is per question shown', () => {
  it('practice dealing five marks only those five, not the bank', () => {
    const topic = makeTopic('hash-map', bank('hash-map', 5, 5));
    const dealt = practiceQuestions(topic, emptyProgress(), 0, 5);
    expect(dealt).toHaveLength(5);
    const p = recordSeenQuestions(
      emptyProgress(),
      dealt.map((i) => i.questionId),
    );
    const seen = seenQuestionIds(p, [topic]);
    expect(seen.size).toBe(5);
    for (const q of topic.questions) {
      const id = questionId(topic.id, q.q);
      if (!dealt.some((i) => i.questionId === id)) expect(seen.has(id)).toBe(false);
    }
    // The next deal prefers the five questions not shown yet.
    const next = practiceQuestions(topic, p, 1, 5);
    const dealtIds = new Set(dealt.map((i) => i.questionId));
    expect(next.every((i) => !dealtIds.has(i.questionId))).toBe(true);
  });

  it('a finished practice chunk alone marks nothing seen', () => {
    const topic = makeTopic('hash-map', bank('hash-map', 5, 5));
    const p = emptyProgress();
    bankTopic(p, topic.id);
    p.topics[topic.id].chunksDone = { practice: '2026-12-20', teachback: '2026-12-20' };
    expect(seenQuestionIds(p, [topic]).size).toBe(0);
  });
});

describe('difficulty and subtopic metadata', () => {
  it('orders a dealt set easy to hard where tagged', () => {
    const questions: Question[] = [
      { q: 'hard?', choices: ['a', 'b'], answer: 0, explanation: '', difficulty: 'hard' },
      { q: 'easy?', choices: ['a', 'b'], answer: 0, explanation: '', difficulty: 'easy' },
      { q: 'mid?', choices: ['a', 'b'], answer: 0, explanation: '', difficulty: 'medium' },
    ];
    const topic = makeTopic('a', questions);
    const dealt = practiceQuestions(topic, emptyProgress(), 0, 3);
    expect(dealt.map((i) => i.question.difficulty)).toEqual(['easy', 'medium', 'hard']);
  });

  it('interleaves subtopics inside a topic deal', () => {
    const questions: Question[] = [
      ...[0, 1, 2].map((i) => ({
        q: `alpha ${i}?`, choices: ['a', 'b'], answer: 0, explanation: '', subtopic: 'alpha',
      })),
      ...[0, 1, 2].map((i) => ({
        q: `beta ${i}?`, choices: ['a', 'b'], answer: 0, explanation: '', subtopic: 'beta',
      })),
    ];
    const topic = makeTopic('a', questions);
    const dealt = takeTopicQuestions(topic, 4, 0, emptyProgress());
    expect(new Set(dealt.map((q) => q.subtopic))).toEqual(new Set(['alpha', 'beta']));
  });
});
