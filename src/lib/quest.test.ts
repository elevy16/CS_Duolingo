import { describe, expect, it } from 'vitest';
import type { Topic } from './types';
import {
  answerFlaggedQuestion,
  claimQuestReward,
  completeChunk,
  dismissQuestCelebration,
  emptyProgress,
  gradeDeckSession,
  setMftDate,
  setPlanPhases,
  toggleFlaggedQuestion,
} from './progress';
import { questCompletionSummary, questJustCompleted, questStatus } from './quest';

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
  it('one main bar: target is the planned count; default 5; Review hidden when nothing due', () => {
    const p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    const light = questStatus(p, topics, '2026-12-26');
    expect(light.parts.map((part) => part.label)).toEqual(['Learn']);
    expect(light.parts[0].target).toBe(5);
    // Default pace (no phases) asks 5.
    expect(questStatus(emptyProgress(), topics, '2026-12-26').parts[0].target).toBe(5);
    // An intense plan: heavy day asks its planned 23 plus catch-up
    // spread over heavy days, far over the old cap of 8.
    const many = Array.from({ length: 200 }, (_, i) => makeTopic(`t${i}`));
    let intense = setMftDate(emptyProgress(), '2027-01-14');
    intense = setPlanPhases(intense, phases, '', '2026-12-25');
    expect(questStatus(intense, many, '2027-01-01').parts[0].target).toBe(32);
    expect(questStatus(intense, many, '2026-12-25').parts[0].target).toBe(5);
  });

  it('light target stays planned; pace line is neutral plan math', () => {
    // Many chunks, near test date: pace needs far more than the floor.
    const many = Array.from({ length: 200 }, (_, i) => makeTopic(`t${i}`));
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(p, phases, '', '2026-12-25');
    const light = questStatus(p, many, '2026-12-25');
    // Whatever the finish-everything math says, the light day still asks 5.
    expect(light.parts[0].target).toBe(5);
    expect(light.pace?.todayShare).toBe(5);
    expect(light.pace?.plannedToday).toBe(5);
    expect(light.pace?.plannedChunks).toBe(342);
    expect(light.paceState).toBe('plan');
    expect(light.paceLine).toContain('Plan schedules 342 chunks by Jan 11');
    expect(light.paceLine).toContain('finishing all averages about 34/day');
    expect(light.paceLine).toContain('Heavy phases can carry it, or adjust the plan');
    expect(light.paceLine).not.toMatch(/behind/i);
    expect(light.paceLine!.length).toBeLessThan(140);
    // Comfortable date and few chunks: on pace.
    const comfy = questStatus(setMftDate(emptyProgress(), '2027-06-01'), topics, '2026-12-25');
    expect(comfy.paceState).toBe('on');
    expect(comfy.paceLine).toContain('On pace to finish by');
    // No date: no pace line, quest still works.
    expect(questStatus(emptyProgress(), topics, '2026-12-25').paceLine).toBeNull();
  });

  it('planned target completes; extra banks slack, tomorrow unchanged', () => {
    let p = setPlanPhases(emptyProgress(), phases, '', '2026-12-25');
    const before = p;
    expect(questStatus(p, topics, '2026-12-25').complete).toBe(false);
    // Nine chunks on a 5-chunk light day: quest done, 4 extra.
    for (const topic of topics.slice(0, 3)) {
      for (const chunk of topic.chunks) {
        p = completeChunk(p, topic, chunk.id, '2026-12-25');
      }
    }
    const status = questStatus(p, topics, '2026-12-25');
    expect(status.complete).toBe(true);
    expect(status.chunksToday).toBe(9);
    expect(status.overallGreen).toBe(9);
    expect(status.totalChunks).toBe(12);
    expect(questJustCompleted(before, p, topics, '2026-12-25')).toBe(true);
    const summary = questCompletionSummary(p, topics, '2026-12-25');
    expect(summary.extraChunks).toBe(4);
    expect(summary.slackBanked).toBe(4);
    expect(summary.shortfall).toBe(0);
    // Tomorrow asks the planned 5, capped only by the 3 chunks left;
    // slack pulls the finish earlier instead of lowering tomorrow.
    expect(summary.tomorrowTarget).toBe(3);
    expect(summary.projectedFinish).toBe('2026-12-26');
    expect(summary.projectedFinishWithoutExtra).toBe('2026-12-27');
    expect(summary.recalcLine).toContain('banked as slack');
    expect(summary.recalcLine).toContain('Tomorrow still asks 3');
    expect(summary.planLine).toContain('Slack bank: 4');
  });

  it('shortfall spreads over heavy days; reward and popup once a day', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(p, phases, '', '2026-12-25');
    // Nothing on Dec 25, planned 5 on Dec 26: 5 carry forward.
    for (const topic of topics.slice(0, 2)) {
      for (const chunk of topic.chunks.slice(0, 2)) {
        p = completeChunk(p, topic, chunk.id, '2026-12-26');
      }
    }
    p = completeChunk(p, topics[2], 'learn-1', '2026-12-26');
    expect(questStatus(p, topics, '2026-12-26').complete).toBe(true);
    const summary = questCompletionSummary(p, topics, '2026-12-26');
    expect(summary.shortfall).toBe(5);
    expect(summary.tomorrowTarget).toBe(5); // light tomorrow, no spike
    expect(summary.heavyDaysAhead).toBe(14);
    expect(summary.catchUpPerHeavyDay).toBe(1);
    expect(summary.recalcLine).toContain('5 chunks carry forward');
    expect(summary.recalcLine).toContain('Heavy days absorb them');
    expect(summary.recalcLine).not.toMatch(/behind/i);
    // XP bonus pays once; popup dismissal sticks for the day.
    const rewarded = claimQuestReward(p, true, '2026-12-26');
    expect(rewarded.xp).toBe(p.xp + 20);
    expect(claimQuestReward(rewarded, true, '2026-12-26').xp).toBe(rewarded.xp);
    const dismissed = dismissQuestCelebration(rewarded, '2026-12-26');
    expect(dismissed.questCelebratedDays).toEqual(['2026-12-26']);
    expect(dismissQuestCelebration(dismissed, '2026-12-26')).toBe(dismissed);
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

  it('voice flashcard deck counts Review', () => {
    let p = emptyProgress();
    p.topics['a'] = {
      chunksDone: { teachback: '2026-12-20' }, reviewDue: '2026-12-26',
      reviewIntervalDays: 1, timesReviewed: 0, shaky: false,
      bankedOn: '2026-12-20', ease: 2.5, reviewStreak: 0,
    };
    p = gradeDeckSession(p, [{ topicId: 'a', gotIt: true, outcome: 'correct' }], '2026-12-26');
    const status = questStatus(p, topics, '2026-12-26');
    expect(status.parts[1].done).toBe(1);
    // Self-graded deck counts Review the same way.
    let q = emptyProgress();
    q.topics['a'] = { ...p.topics['a'], reviewDue: '2026-12-26' };
    q = gradeDeckSession(q, [{ topicId: 'a', gotIt: true, outcome: 'self-got' }], '2026-12-26');
    expect(questStatus(q, topics, '2026-12-26').parts[1].done).toBe(1);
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
