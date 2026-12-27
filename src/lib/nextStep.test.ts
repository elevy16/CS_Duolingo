import { describe, expect, it } from 'vitest';
import type { Progress, Topic } from './types';
import { emptyProgress } from './progress';
import { connectionsAfterTopic, nextStep } from './nextStep';

function makeTopic(id: string): Topic {
  return {
    id, unit: 'u1', title: id, short: id, mftCategory: 'programming',
    definition: '', story: '', example: '', why: '', keyPoints: [],
    teachBackPrompt: '', interviewQuestion: '', reviewQuestion: '',
    cards: [], questions: [],
    spot: { options: ['a'], correctIndex: 0, explanation: 'e' },
    chunks: [{ id: 'learn-1', kind: 'learn', title: 'Learn', body: '' }],
  };
}
const topics = ['a', 'b', 'c', 'd'].map(makeTopic);
const stages = [
  { id: 's1', topicIds: ['a', 'b'] },
  { id: 's2', topicIds: ['c', 'd'] },
];
const connections = [{ id: 'ab', title: 'A + B', topicIds: ['a', 'b'] }];

function done(p: Progress, ...ids: string[]): Progress {
  for (const id of ids) {
    p.topics[id] = {
      chunksDone: { 'learn-1': '2026-12-26' },
      bankedOn: '2026-12-26', reviewDue: null, reviewIntervalDays: 1,
      timesReviewed: 0, shaky: false, ease: 2.5, reviewStreak: 0,
    };
  }
  return p;
}

describe('next step on the path', () => {
  it('connection sits after the later of its two topics', () => {
    expect(connectionsAfterTopic('b', ['a', 'b', 'c'], connections).map((c) => c.id)).toEqual(['ab']);
    expect(connectionsAfterTopic('a', ['a', 'b', 'c'], connections)).toEqual([]);
    // Not on this path: never placed.
    expect(connectionsAfterTopic('b', ['b', 'c'], connections)).toEqual([]);
  });

  it('first incomplete topic is next', () => {
    expect(nextStep(emptyProgress(), stages, topics, connections))
      .toEqual({ kind: 'topic', topicId: 'a', label: 'a' });
    expect(nextStep(done(emptyProgress(), 'a'), stages, topics, connections))
      .toEqual({ kind: 'topic', topicId: 'b', label: 'b' });
  });

  it('unlocked connection is next before the following topic, no thinking when', () => {
    expect(nextStep(done(emptyProgress(), 'a', 'b'), stages, topics, connections))
      .toEqual({ kind: 'connection', connectionId: 'ab', label: 'A + B' });
  });

  it('done connection yields to the stage checkpoint, then the next stage', () => {
    const p = done(emptyProgress(), 'a', 'b');
    p.connectionsDone = { ab: '2026-12-26' };
    expect(nextStep(p, stages, topics, connections))
      .toEqual({ kind: 'checkpoint', stageId: 's1', label: 'Checkpoint' });
    p.checkpoints['s1'] = { passed: true, best: 90, attempts: 1 };
    expect(nextStep(p, stages, topics, connections))
      .toEqual({ kind: 'topic', topicId: 'c', label: 'c' });
  });

  it('everything done means nothing next', () => {
    const p = done(emptyProgress(), 'a', 'b', 'c', 'd');
    p.connectionsDone = { ab: '2026-12-26' };
    p.checkpoints['s1'] = { passed: true, best: 90, attempts: 1 };
    p.checkpoints['s2'] = { passed: true, best: 80, attempts: 1 };
    expect(nextStep(p, stages, topics, connections)).toBeNull();
  });
});
