import { describe, expect, it } from 'vitest';
import type { Topic } from './types';
import {
  addDays,
  chunksDoneCount,
  completeChunk,
  currentTopic,
  dueReviews,
  emptyProgress,
  gradeReview,
  heartsToday,
  loseHeart,
  recordError,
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
