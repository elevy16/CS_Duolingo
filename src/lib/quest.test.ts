import { describe, expect, it } from 'vitest';
import type { Topic } from './types';
import {
  answerFlaggedQuestion,
  completeChunk,
  emptyProgress,
  gradeDeckSession,
  recordQuestActivity,
  setMftDate,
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
  { label: 'Light', start: '2026-12-25', end: '2026-12-28', chunksPerDay: 5, focus: 'light' as const },
  { label: 'Heavy', start: '2026-12-29', end: '2027-01-13', chunksPerDay: 23, focus: 'mft' as const },
];

describe('plan-based quest', () => {
  it('one main bar: target is the plan share; default 5; Review hidden when nothing due', () => {
    const p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    const light = questStatus(p, topics, '2026-12-26');
    expect(light.parts.map((part) => part.label)).toEqual(['Learn']);
    expect(light.speakBonus).toEqual({ done: 0, earned: false });
    // Default pace (no phases) asks 5.
    expect(questStatus(emptyProgress(), topics, '2026-12-26').parts[0].target).toBe(5);
    // An intense plan with real remaining work: heavy day asks its
    // redistributed share, far over the old cap of 8.
    const many = Array.from({ length: 200 }, (_, i) => makeTopic(`t${i}`));
    let intense = setMftDate(emptyProgress(), '2027-01-14');
    intense = setPlanPhases(intense, phases, '', '2026-12-25');
    expect(questStatus(intense, many, '2027-01-01').parts[0].target).toBe(55);
    expect(questStatus(intense, many, '2026-12-25').parts[0].target).toBe(9);
  });

  it('target follows the redistributed share; pace reports planned chunks honestly', () => {
    // Many chunks, near test date: pace needs far more than the floor.
    const many = Array.from({ length: 200 }, (_, i) => makeTopic(`t${i}`));
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(p, phases, '', '2026-12-25');
    const light = questStatus(p, many, '2026-12-25');
    // Behind the finish-everything pace, even the light phase share
    // redistributes upward from its written 5 chunks.
    expect(light.parts[0].target).toBe(9);
    expect(light.pace?.todayShare).toBe(9);
    expect(light.pace?.plannedToday).toBe(5);
    expect(light.pace?.plannedChunks).toBe(342);
    expect(light.paceState).toBe('behind');
    expect(light.paceLine).toContain('Behind the finish-everything pace');
    expect(light.paceLine).toContain('keeping 3 days spare');
    expect(light.paceLine).toContain('Adding chunks to a phase');
    // Comfortable date and few chunks: on pace.
    const comfy = questStatus(setMftDate(emptyProgress(), '2027-06-01'), topics, '2026-12-25');
    expect(comfy.paceState).toBe('on');
    expect(comfy.paceLine).toContain('On pace to finish every chunk');
    // No date: no pace line, quest still works.
    expect(questStatus(emptyProgress(), topics, '2026-12-25').paceLine).toBeNull();
  });

  it('Speak never gates: Learn alone completes, extra counts, progress is felt', () => {
    let p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    const before = p;
    expect(questStatus(p, topics, '2026-12-26').complete).toBe(false);
    p = completeChunk(p, topics[0], 'learn-1', '2026-12-26');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.complete).toBe(true); // no speaking done, still complete
    expect(status.speakBonus.earned).toBe(false);
    expect(status.chunksToday).toBe(1);
    expect(status.overallGreen).toBe(1);
    expect(status.totalChunks).toBe(12);
    expect(questJustCompleted(before, p, topics, '2026-12-26')).toBe(true);
    // Teach-back earns the bonus and counts past the Learn target.
    p = completeChunk(p, topics[0], 'teachback', '2026-12-26');
    const after = questStatus(p, topics, '2026-12-26');
    expect(after.parts[0].done).toBe(2);
    expect(after.parts[0].complete).toBe(true);
    expect(after.speakBonus).toEqual({ done: 1, earned: true });
    expect(after.chunksToday).toBe(2);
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

  it('voice flashcard deck earns Speak bonus and counts Review', () => {
    let p = emptyProgress();
    p.topics['a'] = {
      chunksDone: { teachback: '2026-12-20' }, reviewDue: '2026-12-26',
      reviewIntervalDays: 1, timesReviewed: 0, shaky: false,
      bankedOn: '2026-12-20', ease: 2.5, reviewStreak: 0,
    };
    p = gradeDeckSession(p, [{ topicId: 'a', gotIt: true, outcome: 'correct' }], '2026-12-26');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.parts[1].done).toBe(1);
    expect(status.speakBonus).toEqual({ done: 1, earned: true });
    // Self-graded deck is Review only, not Speak.
    let q = emptyProgress();
    q.topics['a'] = { ...p.topics['a'], reviewDue: '2026-12-26' };
    q = gradeDeckSession(q, [{ topicId: 'a', gotIt: true, outcome: 'self-got' }], '2026-12-26');
    expect(questStatus(q, topics, '2026-12-26').speakBonus.done).toBe(0);
    // Voice cards in a chunk record Speak directly.
    const r = recordQuestActivity(emptyProgress(), 'speak', 1, '2026-12-26');
    expect(questStatus(r, topics, '2026-12-26').speakBonus.done).toBe(1);
  });

  it('rest phase owes no quest', () => {
    const p = setPlanPhases(emptyProgress(), [
      { label: 'Rest', start: '2026-12-25', end: '2026-12-26', chunksPerDay: 0, focus: 'light' },
    ], '', '2026-12-25');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.restDay).toBe(true);
    expect(status.complete).toBe(false);
    expect(status.parts.every((part) => part.target === 0)).toBe(true);
  });
});
