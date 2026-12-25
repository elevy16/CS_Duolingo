import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { topicTags } from '../data/tags';
import { shuffleChoices } from './shuffle';
import { gradeConcepts, promptConcepts } from './grading';
import { emptyProgress, gradeReview, maxReviewInterval, recordError, recordErrorRetest, mixedReviewTopics } from './progress';
import { codingPatterns } from '../data/coding';
import { QUICK_CHECKS } from '../data/quickChecks';
import { mockSpins } from '../data/mockSpins';
import { twoMinuteVersions } from '../data/twoMinute';

describe('audit: answer leakage', () => {
  it('shuffled correct answers have no position bias', () => {
    const counts = [0, 0, 0, 0];
    for (const t of topics) for (const q of t.questions) {
      const s = shuffleChoices(q.choices, q.answer, `${q.q}-${q.choices.join('|')}`);
      counts[s.answer] += 1;
      expect(s.choices[s.answer]).toBe(q.choices[q.answer]);
    }
    const total = counts.reduce((a, b) => a + b, 0);
    for (const c of counts) expect(c / total).toBeLessThan(0.45);
  });
  it('correct answer is not usually the longest choice', () => {
    let longest = 0; let total = 0;
    for (const t of topics) for (const q of t.questions) {
      total += 1;
      if (q.choices[q.answer].length >= Math.max(...q.choices.map((c) => c.length))) longest += 1;
    }
    expect(longest / total).toBeLessThan(0.45);
  });
});

describe('audit: grading integrity', () => {
  it('keyword soup does not pass', () => {
    expect(gradeConcepts('hash hash hash map set key value collision bucket', ['hash map', 'collision']).passed).toBe(false);
  });
  it('a real explanation passes and hash-map prompt tests collisions', () => {
    const hash = topics.find((t) => t.id === 'hash-map')!;
    expect(promptConcepts(hash, 'teachback').join(' ').toLowerCase()).toContain('collision');
    const result = gradeConcepts(
      'A hash map stores a value under a key so lookup is fast. A collision happens when two keys land in the same bucket and both must be kept.',
      ['hash map', 'collision'],
    );
    expect(result.passed).toBe(true);
  });
});

describe('audit: retention and errors', () => {
  it('intervals cap at seven days before the MFT', () => {
    // No learner-chosen date means no assumed horizon.
    expect(maxReviewInterval('2026-12-24')).toBe(60);
    expect(maxReviewInterval('2026-12-24', '2027-01-14')).toBe(7);
    expect(maxReviewInterval('2027-02-01', '2027-01-14')).toBe(60);
    const topic = topics[0];
    let p = emptyProgress();
    p.topics[topic.id] = { chunksDone: {}, reviewDue: '2026-12-24', reviewIntervalDays: 7, timesReviewed: 0, shaky: false, bankedOn: '2026-12-20', ease: 3, reviewStreak: 0 };
    p.mftDate = '2027-01-14';
    p = gradeReview(p, topic, true, '2026-12-24');
    expect(p.topics[topic.id].reviewIntervalDays).toBeLessThanOrEqual(7);
  });
  it('errors clear only on later-day correct retest', () => {
    let p = recordError(emptyProgress(), { topicId: 'hash-map', topicTitle: 'Hash', question: 'q', chosen: 'a', correct: 'b', explanation: 'e', day: '2026-12-24' });
    const id = p.errors[0].id;
    p = recordErrorRetest(p, id, true, '2026-12-24');
    expect(p.errors[0].resolved).toBe(false);
    p = recordErrorRetest(p, id, true, '2026-12-25');
    expect(p.errors[0].resolved).toBe(true);
  });
  it('mixed round draws five banked topics', () => {
    const p = emptyProgress();
    for (const t of topics.slice(0, 6)) p.topics[t.id] = { chunksDone: {}, reviewDue: '2026-12-24', reviewIntervalDays: 1, timesReviewed: 0, shaky: false, bankedOn: '2026-12-20', ease: 2.5, reviewStreak: 0 };
    expect(mixedReviewTopics(p, topics, '2026-12-24')).toHaveLength(5);
  });
});

describe('audit: coverage and new modes', () => {
  it('MFT material excludes interview-only and coding has 15 patterns', () => {
    expect(topics.filter((t) => topicTags[t.id].audience !== 'interview')).toHaveLength(42);
    expect(codingPatterns).toHaveLength(15);
    expect(topics.flatMap((t) => t.chunks).filter((c) => c.predict).length).toBeGreaterThanOrEqual(30);
    expect(topics.flatMap((t) => t.chunks).filter((c) => c.diagram).length).toBeGreaterThanOrEqual(10);
    for (const t of topics) expect(t.promptConcepts?.teachback.length).toBeGreaterThan(0);
  });
});

describe('audit: universal examples', () => {
  it('examples use the clearest general analogy, not the learner personal life', () => {
    const text = JSON.stringify({ topics, QUICK_CHECKS, mockSpins, twoMinuteVersions }).toLowerCase();
    expect(text).not.toContain('piano');
    expect(text).not.toContain('lesson time');
  });
});
