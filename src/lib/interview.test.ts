import { describe, expect, it } from 'vitest';
import {
  INTERVIEW_FOLLOWUPS,
  afterAnswer,
  builtInFollowup,
  interviewTimerRunning,
  openingQuestion,
  spokenWords,
  transcriptText,
} from './interview';

describe('voice mock interview flow', () => {
  it('timer does not run on the ready screen or at feedback', () => {
    expect(interviewTimerRunning('ready')).toBe(false);
    expect(interviewTimerRunning('conversation')).toBe(true);
    expect(interviewTimerRunning('code')).toBe(true);
    expect(interviewTimerRunning('feedback')).toBe(false);
  });

  it('asks follow-ups, then moves to pseudocode', () => {
    expect(afterAnswer(0)).toBe('followup');
    expect(afterAnswer(INTERVIEW_FOLLOWUPS - 1)).toBe('followup');
    expect(afterAnswer(INTERVIEW_FOLLOWUPS)).toBe('code');
    expect(afterAnswer(INTERVIEW_FOLLOWUPS + 5)).toBe('code');
  });

  it('built-in fallback follow-ups probe complexity, then edge cases', () => {
    expect(builtInFollowup(0)).toContain('complexity');
    expect(builtInFollowup(1)).toContain('edge cases');
  });

  it('opening question carries the problem and asks for approach first', () => {
    const q = openingQuestion('Visit a binary tree level by level.');
    expect(q).toContain('Visit a binary tree level by level.');
    expect(q).toContain('approach');
  });

  it('transcript labels speakers for grading context', () => {
    const text = transcriptText([
      { speaker: 'interviewer', text: 'Two sum?' },
      { speaker: 'you', text: 'Hash map of seen values.' },
    ]);
    expect(text).toContain('Interviewer: Two sum?');
    expect(text).toContain('Learner: Hash map of seen values.');
  });

  it('splits interviewer lines into words for reveal while speaking', () => {
    expect(spokenWords('What  is the complexity?')).toEqual(['What', 'is', 'the', 'complexity?']);
    expect(spokenWords('   ')).toEqual([]);
  });
});
