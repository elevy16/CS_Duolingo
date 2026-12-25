/**
 * Voice mock interview state machine, kept pure so the flow is testable
 * without a microphone, a speech synthesizer, or the AI endpoint.
 *
 * Flow: ready (calm start screen, timer at zero) -> conversation
 * (interviewer asks, learner answers, AI follow-ups probe) -> code
 * (pseudocode) -> feedback. The timer runs only after Start is pressed
 * and stops at feedback; it is gentle pressure, never a lockout.
 */

export type InterviewStage = 'ready' | 'conversation' | 'code' | 'feedback';

export interface InterviewTurn {
  speaker: 'interviewer' | 'you';
  text: string;
}

/** AI follow-up questions after the opening problem: 3 exchanges total. */
export const INTERVIEW_FOLLOWUPS = 2;

/** The timer is gated on Start: ready means it has not moved. */
export function interviewTimerRunning(stage: InterviewStage): boolean {
  return stage === 'conversation' || stage === 'code';
}

/**
 * After the learner answers, decide what happens next: another follow-up
 * while follow-ups remain, otherwise move on to pseudocode.
 */
export function afterAnswer(followupsAsked: number): 'followup' | 'code' {
  return followupsAsked < INTERVIEW_FOLLOWUPS ? 'followup' : 'code';
}

export function openingQuestion(prompt: string): string {
  return `Here is your problem. ${prompt} Talk me through your approach before you write any code.`;
}

export function codeTransition(): string {
  return 'Good. Now write your pseudocode, and keep narrating as you go.';
}

/**
 * Built-in follow-ups when the AI interviewer cannot be reached. They are
 * generic probes a real interviewer asks, labeled honestly in the UI as
 * built-in, never passed off as AI questions.
 */
export function builtInFollowup(index: number): string {
  return index === 0
    ? 'What is the time and space complexity of that approach, and where does the work go?'
    : 'What edge cases would you check, for example an empty input, one element, or duplicates?';
}

/** Transcript as plain text, for grading context. */
export function transcriptText(turns: InterviewTurn[]): string {
  return turns
    .map((t) => `${t.speaker === 'interviewer' ? 'Interviewer' : 'Learner'}: ${t.text}`)
    .join('\n');
}

/** Words of an interviewer line, for reveal-while-speaking display. */
export function spokenWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}
