import { describe, expect, it } from 'vitest';
import type { Topic } from './types';
import {
  addDays,
  chunksDoneCount,
  completeChunk,
  currentTopic,
  dueReviews,
  emptyProgress,
  applyStreakFreezes,
  exportProgress,
  gradeDeckSession,
  gradeReview,
  heartsToday,
  loadProgress,
  loseHeart,
  migrateProgress,
  mixedReviewTopic,
  noteQuestCompleteDay,
  parseProgressImport,
  recordMixedReview,
  recordRound,
  recordError,
  reviewDeck,
  roundsToday,
  streak,
  weakSpots,
} from './progress';
import { chunkConcepts, gradeConcepts } from './grading';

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
    keyPoints: ['A hash map stores a value for each key'],
    teachBackPrompt: 'Teach it back',
    interviewQuestion: 'Why?',
    reviewQuestion: 'Review?',
    cards: [
      { front: 'Hash map', back: 'Key to value' },
      { front: 'Key', back: 'Lookup name' },
      { front: 'Collision', back: 'Same spot' },
    ],
    questions: [],
    spot: { options: ['a'], correctIndex: 0, explanation: '' },
    chunks: [
      { id: 'learn-1', kind: 'learn', title: 'Intro', body: 'A hash map uses a key. A collision can happen.' },
      { id: 'teachback', kind: 'teachback', title: 'Teach it back', body: null },
    ],
  };
}

const topic = makeTopic('hash-map');

describe('honest progress', () => {
  it('turns only the completed chunk green and awards XP once', () => {
    let p = completeChunk(emptyProgress(), topic, 'learn-1', '2027-01-01');
    expect(chunksDoneCount(p, topic)).toBe(1);
    expect(p.xp).toBe(10);
    // Reopening / re-completing a green chunk changes nothing.
    p = completeChunk(p, topic, 'learn-1', '2027-01-02');
    expect(p.xp).toBe(10);
    expect(roundsToday(p, '2027-01-02')).toBe(0);
  });

  it('banks the topic and schedules review after the teach-back', () => {
    const p = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01');
    expect(p.topics['hash-map'].bankedOn).toBe('2027-01-01');
    expect(p.topics['hash-map'].reviewDue).toBe('2027-01-02');
  });

  it('finds the current topic as the first unfinished one', () => {
    const other = makeTopic('trees');
    let p = completeChunk(emptyProgress(), topic, 'learn-1', '2027-01-01');
    p = completeChunk(p, topic, 'teachback', '2027-01-01');
    expect(currentTopic(p, [topic, other])?.id).toBe('trees');
  });
});

describe('spaced review', () => {
  it('caps the due queue at 3, shakiest first', () => {
    const topics = ['a', 'b', 'c', 'd'].map(makeTopic);
    let p = emptyProgress();
    for (const t of topics) p = completeChunk(p, t, 'teachback', '2027-01-01');
    p = recordError(p, {
      topicId: 'd', topicTitle: 'd', question: 'q', chosen: 'x',
      correct: 'y', explanation: '', day: '2027-01-01',
    });
    const due = dueReviews(p, topics, '2027-01-05');
    expect(due).toHaveLength(3);
    expect(due[0].topic.id).toBe('d');
  });

  it('grows the interval on a pass and resets it on a miss', () => {
    let p = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01');
    p = gradeReview(p, topic, true, '2027-01-02');
    expect(p.topics['hash-map'].reviewDue).toBe('2027-01-05'); // +3 days
    p = gradeReview(p, topic, false, '2027-01-05');
    expect(p.topics['hash-map'].reviewDue).toBe('2027-01-06'); // back to +1
    expect(p.topics['hash-map'].shaky).toBe(true);
    expect(weakSpots(p, [topic])).toHaveLength(1);
  });
});

describe('streak, hearts, dates', () => {
  it('counts consecutive active days ending today or yesterday', () => {
    let p = emptyProgress();
    p = completeChunk(p, topic, 'learn-1', '2027-01-01');
    p = completeChunk(p, topic, 'teachback', '2027-01-02');
    expect(streak(p, '2027-01-02')).toBe(2);
    expect(streak(p, '2027-01-03')).toBe(2); // today not done yet
    expect(streak(p, '2027-01-05')).toBe(0);
  });

  it('hearts refill on a new day and never go below zero', () => {
    let p = emptyProgress();
    for (let i = 0; i < 7; i++) p = loseHeart(p, '2027-01-01');
    expect(heartsToday(p, '2027-01-01')).toBe(0);
    expect(heartsToday(p, '2027-01-02')).toBe(5);
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2027-01-31', 1)).toBe('2027-02-01');
  });
});

describe('concept grading', () => {
  it('passes an answer that uses most of the taught concepts', () => {
    const concepts = chunkConcepts(topic, topic.chunks[0]);
    expect(concepts).toContain('Hash map');
    const result = gradeConcepts(
      'A hash map turns each key into a location, and a collision is when two keys land in the same spot.',
      concepts,
    );
    expect(result.passed).toBe(true);
  });

  it('does not pass a vague answer', () => {
    const result = gradeConcepts('It is fast and good for stuff.', ['Hash map', 'Key', 'Collision']);
    expect(result.passed).toBe(false);
    expect(result.missed).toHaveLength(3);
  });
});

describe('adaptive review', () => {
  it('stretches faster for clean recalls and slows after a miss', () => {
    let p = completeChunk(emptyProgress(), topic, 'teachback', '2027-02-01');
    p = gradeReview(p, topic, true, '2027-02-02');
    const firstInterval = p.topics['hash-map'].reviewIntervalDays;
    expect(firstInterval).toBe(3); // 1 day * ease 2.5, rounded
    p = gradeReview(p, topic, true, '2027-02-05');
    // Ease rose (post-MFT dates, so the 7-day pre-MFT cap does not apply). after the clean recall, so growth beats the old ladder.
    expect(p.topics['hash-map'].reviewIntervalDays).toBeGreaterThan(7);
    expect(p.topics['hash-map'].reviewStreak).toBe(2);
    const easeBeforeMiss = p.topics['hash-map'].ease;
    p = gradeReview(p, topic, false, '2027-02-20');
    expect(p.topics['hash-map'].reviewIntervalDays).toBe(1);
    expect(p.topics['hash-map'].ease).toBeLessThan(easeBeforeMiss);
    expect(p.topics['hash-map'].reviewStreak).toBe(0);
  });

  it('migrates version 1 progress without losing anything', () => {
    const v1 = {
      version: 1,
      xp: 120,
      topics: {
        'hash-map': {
          chunksDone: { 'learn-1': '2027-01-01', teachback: '2027-01-01' },
          reviewDue: '2027-01-02',
          reviewIntervalDays: 1,
          timesReviewed: 0,
          shaky: false,
          bankedOn: '2027-01-01',
        },
      },
      errors: [],
      activeDays: ['2027-01-01'],
      roundsByDay: { '2027-01-01': 2 },
      heartsByDay: {},
      checkpoints: {},
    };
    const store = new Map([['cs-duolingo-progress-v1', JSON.stringify(v1)]]);
    // @ts-expect-error minimal localStorage stub for the test
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    const p = loadProgress();
    expect(p.version).toBe(2);
    expect(p.xp).toBe(120);
    expect(p.topics['hash-map'].bankedOn).toBe('2027-01-01');
    expect(p.topics['hash-map'].ease).toBeGreaterThan(0);
    expect(p.mixedReviewDays).toEqual([]);
  });
});

describe('mixed daily round', () => {
  it('is null for a brand-new learner and picks older banked topics', () => {
    expect(mixedReviewTopic(emptyProgress(), [topic], '2027-01-02')).toBeNull();
    let p = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01');
    // Banked today does not count as older material yet.
    expect(mixedReviewTopic(p, [topic], '2027-01-01')).toBeNull();
    expect(mixedReviewTopic(p, [topic], '2027-01-02')?.id).toBe('hash-map');
    p = recordMixedReview(p, '2027-01-02');
    expect(mixedReviewTopic(p, [topic], '2027-01-02')).toBeNull();
    expect(mixedReviewTopic(p, [topic], '2027-01-03')?.id).toBe('hash-map');
  });
});

describe('review deck', () => {
  function bankedProgress() {
    let p = emptyProgress();
    const a = makeTopic('a');
    const b = makeTopic('b');
    const c = makeTopic('c'); // never banked
    p = completeChunk(p, a, 'teachback', '2027-01-01');
    p = completeChunk(p, b, 'teachback', '2027-01-01');
    return { p, a, b, c };
  }

  it('deals only from banked topics, capped at ten, interleaved', () => {
    const { p, a, b, c } = bankedProgress();
    const deck = reviewDeck(p, [a, b, c]);
    expect(deck.length).toBeLessThanOrEqual(10);
    expect(deck.every((d) => d.topic.id !== 'c')).toBe(true);
    expect(new Set(deck.map((d) => d.topic.id))).toEqual(new Set(['a', 'b']));
    // Interleaved: first two cards come from different topics.
    expect(deck[0].topic.id).not.toBe(deck[1].topic.id);
    // Brand-new learner gets an empty deck, never unlearned cards.
    expect(reviewDeck(emptyProgress(), [a, b, c])).toEqual([]);
  });

  it('puts shakiest topics first', () => {
    const { p, a, b } = bankedProgress();
    const shaky = gradeReview(p, b, false, '2027-01-02');
    const deck = reviewDeck(shaky, [a, b]);
    expect(deck[0].topic.id).toBe('b');
  });

  it('session counts one round, stretches recall, flags shaky, no farming', () => {
    const { p, a, b } = bankedProgress();
    const before = roundsToday(p, '2027-01-03');
    const next = gradeDeckSession(
      p,
      [
        { topicId: 'a', gotIt: true },
        { topicId: 'a', gotIt: true },
        { topicId: 'b', gotIt: false },
      ],
      '2027-01-03',
    );
    expect(roundsToday(next, '2027-01-03')).toBe(before + 1);
    expect(next.topics['a'].reviewDue).toBe('2027-01-05'); // interval 1 -> 2
    expect(next.topics['a'].shaky).toBe(false);
    expect(next.topics['b'].shaky).toBe(true);
    expect(next.topics['b'].reviewDue).toBe('2027-01-04'); // back tomorrow
    // Second session same day: no extra round, XP, or scheduling change.
    const again = gradeDeckSession(next, [{ topicId: 'a', gotIt: true }], '2027-01-03');
    expect(roundsToday(again, '2027-01-03')).toBe(before + 1);
    expect(again.xp).toBe(next.xp);
    expect(again.topics['a'].reviewDue).toBe('2027-01-05');
    void a; void b;
  });
});


describe('streak freezes', () => {
  function questDay(p: ReturnType<typeof emptyProgress>, day: string) {
    return noteQuestCompleteDay(p, true, day);
  }

  it('everyone starts with one freeze', () => {
    expect(emptyProgress().streakFreezes).toBe(1);
    expect(emptyProgress().startingFreezeGranted).toBe(true);
  });

  it('migration grants the starting freeze only to users who never had one', () => {
    const base = { version: 2, xp: 10, topics: {}, activeDays: ['2027-01-01'] };
    // Pre-grant save, never held/spent/earned a freeze: granted.
    const granted = migrateProgress({ ...base, streakFreezes: 0, frozenDays: [], freezeMilestonesAwarded: 0, questFreezeMilestones: 0 });
    expect(granted.streakFreezes).toBe(1);
    expect(granted.startingFreezeGranted).toBe(true);
    // Already holding an earned freeze: no extra.
    expect(migrateProgress({ ...base, streakFreezes: 1, questFreezeMilestones: 1 }).streakFreezes).toBe(1);
    // Earned and spent one: no re-grant.
    expect(migrateProgress({ ...base, streakFreezes: 0, frozenDays: ['2027-01-02'], questFreezeMilestones: 1 }).streakFreezes).toBe(0);
    // Starting freeze granted then spent: flag prevents re-grant.
    expect(migrateProgress({ ...base, streakFreezes: 0, frozenDays: ['2027-01-02'], startingFreezeGranted: true }).streakFreezes).toBe(0);
    // Re-migrating a granted save is idempotent.
    expect(migrateProgress(granted).streakFreezes).toBe(1);
  });

  it('earns a freeze after 7 quest-complete days, capped at 2', () => {
    let p = emptyProgress();
    p.streakFreezes = 0; // isolate earning from the starting freeze
    for (let i = 1; i <= 7; i++) p = questDay(p, `2027-01-0${i}`);
    expect(p.streakFreezes).toBe(1);
    for (let i = 8; i <= 21; i++) {
      p = questDay(p, `2027-01-${String(i).padStart(2, '0')}`);
    }
    expect(p.streakFreezes).toBe(2); // capped, third milestone not stockpiled
  });

  it('a freeze covers a missed day so the streak survives', () => {
    let p = emptyProgress();
    p = completeChunk(p, topic, 'learn-1', '2027-01-01');
    p = completeChunk(p, topic, 'teachback', '2027-01-02');
    p.streakFreezes = 1;
    // Jan 3 missed entirely; returning Jan 4 spends the freeze on Jan 3.
    const back = structuredClone(p);
    recordRound(back, '2027-01-04');
    expect(back.frozenDays).toEqual(['2027-01-03']);
    expect(back.streakFreezes).toBe(0);
    expect(streak(back, '2027-01-04')).toBe(4);
  });

  it('does not waste freezes on a gap too long to bridge', () => {
    let p = completeChunk(emptyProgress(), topic, 'learn-1', '2027-01-01');
    p.streakFreezes = 1;
    const later = structuredClone(p);
    applyStreakFreezes(later, '2027-01-10');
    expect(later.streakFreezes).toBe(1);
    expect(later.frozenDays).toEqual([]);
    expect(streak(later, '2027-01-10')).toBe(0);
  });
});

describe('export and import progress', () => {
  it('round-trips progress through export and import', () => {
    let p = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01');
    p.streakFreezes = 1;
    const restored = parseProgressImport(exportProgress(p));
    expect(restored.xp).toBe(p.xp);
    expect(restored.topics['hash-map'].bankedOn).toBe('2027-01-01');
    expect(restored.streakFreezes).toBe(1);
    expect(restored.version).toBe(2);
  });

  it('rejects invalid files instead of wiping progress', () => {
    expect(() => parseProgressImport('not json')).toThrow();
    expect(() => parseProgressImport('{"hello":"world"}')).toThrow();
    expect(() => parseProgressImport('{"version":99,"xp":0,"topics":{},"activeDays":[]}')).toThrow();
    expect(() => parseProgressImport('{"version":2,"xp":"lots","topics":{},"activeDays":[]}')).toThrow();
  });

  it('imports older progress and fills in new fields', () => {
    const v1 = JSON.stringify({
      version: 1, xp: 50, topics: {}, errors: [], activeDays: ['2027-01-01'],
      roundsByDay: {}, heartsByDay: {}, checkpoints: {},
    });
    const restored = parseProgressImport(v1);
    expect(restored.xp).toBe(50);
    expect(restored.streakFreezes).toBe(1); // starting freeze granted on migration
    expect(restored.frozenDays).toEqual([]);
  });
});

describe('completion honesty and review cap scaling', () => {
  it('spot wrong completes the chunk and schedules review tomorrow', () => {
    const spotTopic: Topic = {
      ...topic,
      chunks: [
        { id: 'spot', kind: 'spot', title: 'Spot it', body: null },
        { id: 'teachback', kind: 'teachback', title: 'Teach it back', body: null },
      ],
    };
    let p = recordError(emptyProgress(), {
      topicId: topic.id, topicTitle: topic.title,
      question: 'Which statement is wrong?', chosen: 'x', correct: 'y',
      explanation: '', day: '2027-01-01',
    });
    p = completeChunk(p, spotTopic, 'spot', '2027-01-01');
    expect(p.topics[topic.id].chunksDone['spot']).toBe('2027-01-01');
    expect(p.topics[topic.id].shaky).toBe(true);
    expect(p.topics[topic.id].reviewDue).toBe('2027-01-02');
  });

  it('mark-complete and teach-back move-on schedule review tomorrow', () => {
    const marked = completeChunk(emptyProgress(), topic, 'learn-1', '2027-01-01', {
      outcome: 'marked-complete',
      failures: 2,
    });
    expect(marked.topics[topic.id].shaky).toBe(true);
    expect(marked.topics[topic.id].reviewDue).toBe('2027-01-02');

    const movedOn = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01', {
      outcome: 'moved-on',
    });
    expect(movedOn.topics[topic.id].bankedOn).toBe('2027-01-01');
    expect(movedOn.topics[topic.id].shaky).toBe(true);
    expect(movedOn.topics[topic.id].reviewDue).toBe('2027-01-02');
  });

  it('review mark-complete does not stretch the interval', () => {
    let p = completeChunk(emptyProgress(), topic, 'teachback', '2027-01-01');
    p = gradeReview(p, topic, true, '2027-01-02', {
      markedCompleteAfterFailures: true,
      failures: 2,
    });
    expect(p.topics[topic.id].reviewIntervalDays).toBe(1);
    expect(p.topics[topic.id].reviewDue).toBe('2027-01-03');
    expect(p.topics[topic.id].shaky).toBe(true);
    expect(p.topics[topic.id].reviewStreak).toBe(0);
  });

  it('review cap rises as the test date approaches', () => {
    const topics = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(makeTopic);
    let p = emptyProgress();
    for (const t of topics) p = completeChunk(p, t, 'teachback', '2027-01-01');
    // No date: everyday cap.
    expect(dueReviews(p, topics, '2027-01-05')).toHaveLength(3);
    p.mftDate = '2027-01-12';
    expect(dueReviews(p, topics, '2027-01-05').length).toBeGreaterThan(3);
    p.mftDate = '2027-01-08';
    expect(dueReviews(p, topics, '2027-01-05')).toHaveLength(8);
  });

  it('consistently clean topics stretch longer while the test is far', () => {
    let p = emptyProgress();
    p.mftDate = '2027-03-01';
    p.topics[topic.id] = {
      chunksDone: { teachback: '2027-01-01' },
      reviewDue: '2027-01-20',
      reviewIntervalDays: 7,
      timesReviewed: 3,
      shaky: false,
      bankedOn: '2027-01-01',
      ease: 2.8,
      reviewStreak: 3,
    };
    p = gradeReview(p, topic, true, '2027-01-20');
    expect(p.topics[topic.id].reviewIntervalDays).toBeGreaterThan(7);
    // Inside the final weeks the weekly cap applies again.
    p.mftDate = '2027-01-27';
    p.topics[topic.id].reviewDue = '2027-01-20';
    p.topics[topic.id].reviewIntervalDays = 7;
    p = gradeReview(p, topic, true, '2027-01-20');
    expect(p.topics[topic.id].reviewIntervalDays).toBeLessThanOrEqual(7);
  });

  it('migration preserves plan, flagged, still-learning, and seen counts', () => {
    const legacy = {
      ...emptyProgress(),
      xp: 40,
      seenQuestionIds: ['hash-map::q1?'],
      bossDays: ['2026-12-20', '2026-12-21'],
      flaggedQuestions: [{
        id: 'hash-map::q2?', topicId: 'hash-map', topicTitle: 'Hash',
        question: 'q2?', choices: ['a'], correct: 'a', explanation: '',
        source: 'practice' as const, flaggedOn: '2026-12-20', due: '2026-12-21',
      }],
      stillLearningCards: [{
        id: 'hash-map::Key', topicId: 'hash-map', topicTitle: 'Hash',
        front: 'Key', back: 'Lookup', flaggedOn: '2026-12-20',
        due: '2026-12-21', misses: 2,
      }],
      planPhases: [{
        label: 'Heavy', start: '2026-12-25', end: '2027-01-10',
        chunksPerDay: 20, focus: 'mft' as const,
      }],
    } as Record<string, unknown>;
    delete legacy.questionSeenCounts;
    delete legacy.bossAttempts;
    const restored = parseProgressImport(JSON.stringify(legacy));
    expect(restored.questionSeenCounts).toEqual({ 'hash-map::q1?': 1 });
    expect(restored.bossAttempts).toBe(2);
    expect(restored.flaggedQuestions).toHaveLength(1);
    expect(restored.stillLearningCards).toHaveLength(1);
    expect(restored.planPhases).toHaveLength(1);
    expect(restored.xp).toBe(40);
  });
});
