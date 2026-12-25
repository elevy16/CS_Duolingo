import { describe, expect, it } from 'vitest';
import type { Topic } from './types';
import {
  answerFlaggedQuestion,
  completeChunk,
  emptyProgress,
  gradeDeckSession,
  recordQuestActivity,
  setPlanPhases,
  toggleFlaggedQuestion,
} from './progress';
import { questJustCompleted, questStatus } from './quest';

function makeTopic(id: string): Topic {
  return {
    id, unit: 'u1', title: id, short: id, mftCategory: 'programming',
    definition: '', story: '', example: '', why: '', keyPoints: [],
    teachBackPrompt: '', interviewQuestion: '', reviewQuestion: '',
    cards: [{ front: 'f', back: 'b' }],
    questions: [{ q: 'q?', choices: ['a', 'b'], answer: 0, explanation: 'e' }],
    spot: { options: ['a'], correctIndex: 0, explanation: 'e' },
    chunks: [
      { id: 'learn-1', kind: 'learn', title: 'Learn', body: '' },
      { id: 'learn-2', kind: 'learn', title: 'Learn 2', body: '' },
      { id: 'teachback', kind: 'teachback', title: 'Teach it back', body: null },
    ],
  };
}
const topics = [makeTopic('a'), makeTopic('b'), makeTopic('c'), makeTopic('d')];
const phases = [
  { label: 'Light', start: '2026-12-25', end: '2026-12-28', hoursPerDay: 0.5, focus: 'light' as const },
  { label: 'Heavy', start: '2026-12-29', end: '2027-01-13', hoursPerDay: 2.5, focus: 'mft' as const },
];

describe('plan-based quest', () => {
  it('light phase asks Learn 2, heavy asks Learn 8, Speak 1, Review only what is due', () => {
    const p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    const light = questStatus(p, topics, '2026-12-26');
    expect(light.parts.map((part) => [part.label, part.target])).toEqual([
      ['Learn', 2], ['Review', 0], ['Speak', 1],
    ]);
    expect(light.parts[1].detail).toBe('nothing due');
    const heavy = questStatus(p, topics, '2027-01-01');
    expect(heavy.parts[0].target).toBe(8);
    expect(heavy.parts[2].target).toBe(1);
  });

  it('completes only when all three parts are done, extra Learn counts past target', () => {
    let p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    p = completeChunk(p, topics[0], 'learn-1', '2026-12-26');
    p = completeChunk(p, topics[0], 'learn-2', '2026-12-26');
    expect(questStatus(p, topics, '2026-12-26').complete).toBe(false); // Speak missing
    const before = p;
    p = completeChunk(p, topics[0], 'teachback', '2026-12-26');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.parts[0]).toMatchObject({ done: 3, target: 2, complete: true });
    expect(status.parts[2]).toMatchObject({ done: 1, target: 1, complete: true });
    expect(status.complete).toBe(true);
    expect(questJustCompleted(before, p, topics, '2026-12-26')).toBe(true);
  });

  it('Review target is due plus flagged, capped at 3, and answering flagged counts', () => {
    let p = emptyProgress();
    for (const topic of topics) {
      p.topics[topic.id] = {
        chunksDone: { teachback: '2026-12-20' }, reviewDue: '2026-12-26',
        reviewIntervalDays: 1, timesReviewed: 0, shaky: false,
        bankedOn: '2026-12-20', ease: 2.5, reviewStreak: 0,
      };
    }
    p = toggleFlaggedQuestion(p, {
      topicId: 'a', topicTitle: 'a', question: 'q?', choices: ['a', 'b'],
      correct: 'a', explanation: 'e', source: 'practice',
    }, '2026-12-25');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.parts[1].target).toBe(3); // 4 due + 1 flagged, capped
    const id = p.flaggedQuestions![0].id;
    p = answerFlaggedQuestion(p, id, true, false, '2026-12-26');
    const after = questStatus(p, topics, '2026-12-26');
    expect(after.parts[1].done).toBe(1);
    expect(after.parts[1].target).toBe(3); // target does not shrink mid-quest
  });

  it('voice flashcard deck counts as Speak and Review', () => {
    let p = emptyProgress();
    p.topics['a'] = {
      chunksDone: { teachback: '2026-12-20' }, reviewDue: '2026-12-26',
      reviewIntervalDays: 1, timesReviewed: 0, shaky: false,
      bankedOn: '2026-12-20', ease: 2.5, reviewStreak: 0,
    };
    p = gradeDeckSession(p, [{ topicId: 'a', gotIt: true, outcome: 'correct' }], '2026-12-26');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.parts[1].done).toBe(1);
    expect(status.parts[2].done).toBe(1);
    // Self-graded deck is Review only, not Speak.
    let q = emptyProgress();
    q.topics['a'] = { ...p.topics['a'], reviewDue: '2026-12-26' };
    q = gradeDeckSession(q, [{ topicId: 'a', gotIt: true, outcome: 'self-got' }], '2026-12-26');
    expect(questStatus(q, topics, '2026-12-26').parts[2].done).toBe(0);
    // Voice cards in a chunk record Speak directly.
    const r = recordQuestActivity(emptyProgress(), 'speak', 1, '2026-12-26');
    expect(questStatus(r, topics, '2026-12-26').parts[2].done).toBe(1);
  });

  it('rest phase owes no quest', () => {
    const p = setPlanPhases(emptyProgress(), [
      { label: 'Rest', start: '2026-12-25', end: '2026-12-26', hoursPerDay: 0, focus: 'light' },
    ], '', '2026-12-25');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.restDay).toBe(true);
    expect(status.complete).toBe(false);
    expect(status.parts.every((part) => part.target === 0)).toBe(true);
  });
});
