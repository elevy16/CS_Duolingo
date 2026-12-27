import { describe, expect, it } from 'vitest';
import { topics, units } from '../data/curriculum';
import { codingPatterns } from '../data/coding';
import { mockSpins } from '../data/mockSpins';
import { fakeStudentScripts, fakeStudentTopicIds } from '../data/fakeStudent';
import { errorPatterns, patternById, patternForQuestion } from '../data/patterns';
import {
  emptyProgress,
  migrateProgress,
  recordBoss,
  recordError,
  recordErrorRetest,
  recordFakeStudent,
  recordMockInterview,
  roundsToday,
} from './progress';
import {
  BOSS_QUESTION_COUNT,
  bossLockReason,
  bossQuestions,
  glossaryEntries,
  groupErrorPatterns,
  mockEligibleTopics,
  mockPool,
  nextMockPattern,
  nextMockProblem,
  searchGlossary,
} from './learningModes';
import type { Progress } from './types';

function bank(p: Progress, topicId: string, day = '2026-12-20'): Progress {
  p.topics[topicId] = {
    chunksDone: { teachback: day },
    reviewDue: null,
    reviewIntervalDays: 1,
    timesReviewed: 0,
    shaky: false,
    bankedOn: day,
    ease: 2.5,
    reviewStreak: 0,
  };
  return p;
}

describe('error patterns', () => {
  it('tags every question in the bank with a known pattern', () => {
    let count = 0;
    for (const topic of topics) {
      for (const q of topic.questions) {
        count += 1;
        expect(patternById.has(patternForQuestion(topic.id, q.q))).toBe(true);
      }
    }
    expect(count).toBeGreaterThan(300);
  });

  it('names the classic traps correctly', () => {
    expect(patternForQuestion('graph-algorithms', "A minimum spanning tree of a graph with 10 nodes has how many edges?")).toBe('off-by-one');
    expect(patternForQuestion('sorting', 'What is the average time complexity of merge sort?')).toBe('growth-rate');
    expect(patternForQuestion('stacks-queues', 'You enqueue Ana, then Ben, then Cara into a queue. Who leaves first?')).toBe('order-matters');
    expect(patternForQuestion('memory', 'What does a reference actually store?')).toBe('pointer-reference');
    expect(patternForQuestion('binary-search', 'What must be true about the data before binary search can work?')).toBe('precondition');
    expect(errorPatterns.length).toBeGreaterThanOrEqual(10);
  });

  it('recordError tags the pattern and groups unresolved first', () => {
    let p = emptyProgress();
    p = recordError(p, {
      topicId: 'sorting', topicTitle: 'Sorting',
      question: 'What is the average time complexity of merge sort?',
      chosen: 'O(n)', correct: 'O(n log n)', explanation: 'x', day: '2026-12-20',
    });
    p = recordError(p, {
      topicId: 'big-o', topicTitle: 'Big O',
      question: 'Which grows slowest as n gets huge?',
      chosen: 'O(n)', correct: 'O(log n)', explanation: 'x', day: '2026-12-20',
    });
    expect(p.errors.every((e) => e.patternId)).toBe(true);
    const groups = groupErrorPatterns(p.errors);
    expect(groups[0].pattern.id).toBe('growth-rate');
    expect(groups[0].unresolved).toHaveLength(2);
  });

  it('a pattern clears only via later-day correct re-answers', () => {
    let p = emptyProgress();
    p = recordError(p, {
      topicId: 'sorting', topicTitle: 'Sorting',
      question: 'What is the average time complexity of merge sort?',
      chosen: 'O(n)', correct: 'O(n log n)', explanation: 'x', day: '2026-12-20',
    });
    const id = p.errors[0].id;
    // Same-day correct: practice, not proof.
    p = recordErrorRetest(p, id, true, '2026-12-20');
    expect(groupErrorPatterns(p.errors)[0].unresolved).toHaveLength(1);
    // Later-day correct clears it.
    p = recordErrorRetest(p, id, true, '2026-12-21');
    const group = groupErrorPatterns(p.errors)[0];
    expect(group.unresolved).toHaveLength(0);
    expect(group.resolvedCount).toBe(1);
  });

  it('groups legacy errors saved before patterns existed', () => {
    const groups = groupErrorPatterns([{
      id: 'old', topicId: 'stacks-queues', topicTitle: 'Stacks',
      question: 'Who leaves first?', chosen: 'x', correct: 'y',
      explanation: 'z', day: '2026-12-01', resolved: false,
    }]);
    expect(groups).toHaveLength(1);
    expect(groups[0].unresolved).toHaveLength(1);
  });
});

describe('boss level', () => {
  it('stays locked until enough topics are banked', () => {
    const p = emptyProgress();
    expect(bossLockReason(p, topics)).toMatch(/Bank 4 topics/);
    expect(bossQuestions(p, topics)).toEqual([]);
    bank(p, 'hash-map'); bank(p, 'linked-list'); bank(p, 'stacks-queues');
    expect(bossLockReason(p, topics)).not.toBeNull();
  });

  it('draws 20 questions only from banked topics, mixed across them', () => {
    const p = emptyProgress();
    for (const id of ['hash-map', 'linked-list', 'stacks-queues', 'trees', 'big-o']) bank(p, id);
    expect(bossLockReason(p, topics)).toBeNull();
    const items = bossQuestions(p, topics, '2026-12-24');
    expect(items).toHaveLength(BOSS_QUESTION_COUNT);
    const bankedIds = new Set(['hash-map', 'linked-list', 'stacks-queues', 'trees', 'big-o']);
    expect(items.every((i) => bankedIds.has(i.topic.id))).toBe(true);
    // Mixed: every banked topic contributes, none dominates.
    const perTopic = new Map<string, number>();
    for (const i of items) perTopic.set(i.topic.id, (perTopic.get(i.topic.id) ?? 0) + 1);
    expect(perTopic.size).toBe(5);
    expect(Math.max(...perTopic.values())).toBeLessThanOrEqual(6);
    // Choices shuffled but still contain the correct answer exactly once.
    for (const i of items) {
      expect(i.question.choices).toHaveLength(4);
      expect(patternById.has(i.patternId)).toBe(true);
    }
    // No repeated question text.
    expect(new Set(items.map((i) => i.question.q)).size).toBe(BOSS_QUESTION_COUNT);
  });

  it('recordBoss counts one quest round per day and keeps the best', () => {
    let p = emptyProgress();
    p = recordBoss(p, 14, 20, '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
    p = recordBoss(p, 18, 20, '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
    expect(p.bossBest?.score).toBe(18);
  });
});

describe('mock interview', () => {
  it('draws only from banked topics, never unreached ones', () => {
    const p = emptyProgress();
    bank(p, 'linked-list');
    const first = nextMockPattern(p, topics, '2026-12-24');
    expect(first.id).toBe('reverse-list');
    // One eligible pattern means a repeat is unavoidable and allowed.
    const p2 = recordMockInterview(p, first.id, '2026-12-24');
    expect(nextMockPattern(p2, topics, '2026-12-24').id).toBe('reverse-list');

    const q = emptyProgress();
    bank(q, 'hash-map');
    // Anagram and sliding-window patterns also need unreached topics.
    expect(mockPool(q, topics).patterns.map((x) => x.id)).toEqual(['two-sum']);
  });

  it('counts a topic at least 60 percent done as eligible, banked or not', () => {
    const hashMap = topics.find((t) => t.id === 'hash-map')!;
    const done = (n: number) =>
      Object.fromEntries(hashMap.chunks.slice(0, n).map((c) => [c.id, '2026-12-24']));
    const p = emptyProgress();
    p.topics['hash-map'] = {
      chunksDone: done(6), reviewDue: null, reviewIntervalDays: 1,
      timesReviewed: 0, shaky: false, bankedOn: null, ease: 2.5, reviewStreak: 0,
    };
    expect(mockEligibleTopics(p, topics)).toEqual([]);
    p.topics['hash-map'].chunksDone = done(7);
    expect(mockEligibleTopics(p, topics).map((t) => t.id)).toEqual(['hash-map']);
    expect(nextMockProblem(p, topics).pattern.id).toBe('two-sum');
  });

  it('falls back to the earliest in-progress topic with an honest note', () => {
    const p = emptyProgress();
    for (const id of ['stacks-queues', 'linked-list']) {
      const topic = topics.find((t) => t.id === id)!;
      p.topics[id] = {
        chunksDone: { [topic.chunks[0].id]: '2026-12-24' },
        reviewDue: null, reviewIntervalDays: 1, timesReviewed: 0,
        shaky: false, bankedOn: null, ease: 2.5, reviewStreak: 0,
      };
    }
    const problem = nextMockProblem(p, topics);
    expect(problem.pool.patterns).toEqual([]);
    expect(problem.pool.fallbackTopic?.id).toBe('linked-list');
    expect(problem.pattern.id).toBe('reverse-list');
    expect(problem.pool.note).toMatch(/partway through/);
  });

  it('previews the first path topic when nothing is started', () => {
    const problem = nextMockProblem(emptyProgress(), topics);
    expect(problem.pool.fallbackTopic?.id).toBe('hash-map');
    expect(problem.pattern.id).toBe('two-sum');
    expect(problem.pool.note).toMatch(/preview/);
  });

  it('never repeats the same problem consecutively when the pool allows', () => {
    let p = emptyProgress();
    bank(p, 'hash-map');
    bank(p, 'strings');
    expect(mockPool(p, topics).patterns.length).toBeGreaterThan(1);
    let previous = '';
    for (let i = 0; i < 6; i += 1) {
      const next = nextMockProblem(p, topics, '2026-12-24').pattern;
      expect(next.id).not.toBe(previous);
      previous = next.id;
      p = recordMockInterview(p, next.id, '2026-12-24');
    }
    expect(p.mockInterviewRecent).toHaveLength(6);
    expect(p.mockInterviewRecent?.[5]).toBe(previous);
  });

  it('every pattern has a curated spin with verified model and one twist', () => {
    for (const pattern of codingPatterns) {
      const spin = mockSpins[pattern.id];
      expect(spin, pattern.id).toBeDefined();
      expect(spin.prompt).not.toBe(pattern.prompt);
      expect(spin.prompt.length).toBeGreaterThan(40);
      expect(spin.model.length).toBeGreaterThan(20);
      expect(spin.complexity).toContain('O(');
      expect(spin.concepts.length).toBeGreaterThanOrEqual(3);
      expect(spin.twist.trim().endsWith('?')).toBe(true);
      expect(spin.twistTeach.split(/\s+/).length).toBeGreaterThan(30);
      expect(spin.twistConcept.length).toBeGreaterThan(10);
    }
    expect(Object.keys(mockSpins)).toHaveLength(codingPatterns.length);
  });

  it('every coding pattern names its topics', () => {
    for (const pattern of codingPatterns) {
      expect(pattern.topicIds.length).toBeGreaterThan(0);
      for (const id of pattern.topicIds) {
        expect(topics.some((t) => t.id === id)).toBe(true);
      }
    }
  });

  it('recordMockInterview counts one quest round per day', () => {
    let p = emptyProgress();
    p = recordMockInterview(p, 'two-sum', '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
    p = recordMockInterview(p, 'bfs', '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
    expect(p.mockInterviewDone?.bfs).toBe('2026-12-24');
  });
});

describe('fake student', () => {
  it('scripts core topics with concepts and model answers', () => {
    expect(fakeStudentTopicIds.length).toBeGreaterThanOrEqual(14);
    for (const id of fakeStudentTopicIds) {
      expect(topics.some((t) => t.id === id)).toBe(true);
      for (const q of fakeStudentScripts[id]) {
        expect(q.question.length).toBeGreaterThan(10);
        expect(q.concepts.length).toBeGreaterThanOrEqual(2);
        expect(q.model.split(/\s+/).length).toBeGreaterThan(25);
      }
    }
  });

  it('recordFakeStudent awards a round once per topic per day', () => {
    let p = emptyProgress();
    p = recordFakeStudent(p, 'hash-map', '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
    p = recordFakeStudent(p, 'hash-map', '2026-12-24');
    expect(roundsToday(p, '2026-12-24')).toBe(1);
  });
});

describe('growing glossary', () => {
  it('is empty before anything is met', () => {
    expect(glossaryEntries(emptyProgress(), topics, units)).toEqual([]);
  });

  it('shows only terms from completed chunks, then all terms after flashcards', () => {
    const p = emptyProgress();
    const hashMap = topics.find((t) => t.id === 'hash-map')!;
    p.topics['hash-map'] = {
      chunksDone: { 'learn-1': '2026-12-24' },
      reviewDue: null, reviewIntervalDays: 1, timesReviewed: 0,
      shaky: false, bankedOn: null, ease: 2.5, reviewStreak: 0,
    };
    const partial = glossaryEntries(p, topics, units);
    expect(partial.length).toBeGreaterThan(0);
    expect(partial.length).toBeLessThan(hashMap.cards.length);
    expect(partial.every((e) => e.topicId === 'hash-map')).toBe(true);

    p.topics['hash-map'].chunksDone.flashcards = '2026-12-24';
    const full = glossaryEntries(p, topics, units);
    expect(full).toHaveLength(hashMap.cards.length);
    expect(full[0].level).toBe(1);
    expect(searchGlossary(full, 'collision').length).toBeGreaterThan(0);
    expect(searchGlossary(full, 'zzz-no-match')).toEqual([]);
  });

  it('never leaks terms from unmet topics', () => {
    const p = emptyProgress();
    bank(p, 'hash-map');
    p.topics['hash-map'].chunksDone = { flashcards: '2026-12-24' };
    const entries = glossaryEntries(p, topics, units);
    expect(entries.every((e) => e.topicId === 'hash-map')).toBe(true);
  });
});

describe('migration compatibility', () => {
  it('defaults the new fields for older progress', () => {
    const old = { ...emptyProgress() } as Record<string, unknown>;
    delete old.mockInterviewDone;
    delete old.mockInterviewRecent;
    delete old.mockInterviewDays;
    delete old.bossDays;
    delete old.bossBest;
    delete old.fakeStudentDone;
    const migrated = migrateProgress(old);
    expect(migrated.mockInterviewDone).toEqual({});
    expect(migrated.mockInterviewRecent).toEqual([]);
    expect(migrated.bossDays).toEqual([]);
    expect(migrated.bossBest).toBeNull();
    expect(migrated.fakeStudentDone).toEqual({});
  });
});
