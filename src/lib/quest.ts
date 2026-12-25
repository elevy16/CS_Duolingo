import type { PlanPhase, Progress, Topic } from './types';
import { finishPace, learnTargetForHours, phaseForDate, REVIEW_QUEST_CAP } from './planPhases';
import { dueFlaggedQuestions, dueReviews, todayISO } from './progress';

/**
 * The plan-based daily quest. No random quests: today's quest is today's
 * plan, in three named parts. Learn is new chunks at the pace needed
 * to finish every chunk with buffer days spare before the learner's
 * MFT date, weighted by today's planned hours and never below the
 * phase floor (light 0.5h asks 2, heavy 2.5h asks 8), Review is what is
 * actually due (spaced reviews plus flagged questions, capped so the
 * queue never becomes debt, and zero when nothing is due), and Speak is
 * one teach-back, interview answer, mock, fake-student round, or voice
 * flashcard set said out loud. Extra work always counts past the
 * target; nothing is capped and stopping after the quest is fine.
 */

export interface QuestPart {
  id: 'learn' | 'review' | 'speak';
  label: string;
  done: number;
  target: number;
  /** Short plain-words detail, e.g. "new chunks" or "nothing due". */
  detail: string;
  complete: boolean;
}

export interface QuestStatus {
  parts: QuestPart[];
  complete: boolean;
  /** Hours driving today's targets, from the phase or the default pace. */
  hoursPerDay: number;
  phase: PlanPhase | null;
  /** True on a planned rest phase (0 hours): no quest is owed. */
  restDay: boolean;
}

export function questHours(progress: Progress, today: string): { hours: number; phase: PlanPhase | null } {
  const applied = !progress.planCreatedOn || today >= progress.planCreatedOn;
  const phase = applied ? phaseForDate(progress.planPhases, today) : null;
  return { hours: phase ? phase.hoursPerDay : (progress.studyHoursPerDay ?? 1.5), phase };
}

export function questStatus(
  progress: Progress,
  topics: Topic[],
  today = todayISO(),
): QuestStatus {
  const { hours, phase } = questHours(progress, today);
  const restDay = hours <= 0;

  let learnDone = 0;
  let speakChunks = 0;
  let remainingChunks = 0;
  for (const topic of topics) {
    const done = progress.topics[topic.id]?.chunksDone ?? {};
    for (const chunk of topic.chunks) {
      if (done[chunk.id] === today) {
        learnDone += 1;
        if (chunk.kind === 'teachback' || chunk.kind === 'interview') speakChunks += 1;
      } else if (!done[chunk.id]) {
        remainingChunks += 1;
      }
    }
  }
  // Finish-everything pace when an MFT date is set; phase floor otherwise.
  // Never ask for more new chunks than exist; none left means Learn is done.
  const pace = finishPace({
    remainingChunks: remainingChunks + learnDone,
    phases: !progress.planCreatedOn || today >= progress.planCreatedOn ? progress.planPhases : [],
    defaultHours: progress.studyHoursPerDay ?? 1.5,
    today,
    mftDate: progress.mftDate,
  });
  const derivedTarget = restDay ? 0 : (pace?.todayTarget ?? learnTargetForHours(hours));
  const learnTarget = Math.min(derivedTarget, remainingChunks + learnDone);

  const dueCount =
    dueReviews(progress, topics, today, Number.MAX_SAFE_INTEGER).length +
    dueFlaggedQuestions(progress, today).length;
  const activity = progress.questByDay?.[today] ?? { review: 0, speak: 0 };
  // Sessions recorded before quest counters existed still count once.
  const legacyReview =
    progress.reviewDeckDays.includes(today) || progress.mixedReviewDays.includes(today) ? 1 : 0;
  const reviewDone = Math.max(activity.review, legacyReview);
  // What was due at the start of the work: items already reviewed today
  // plus what is still due, capped. Reviewing shrinks the due list, so
  // the target must not shrink out from under the learner mid-quest.
  const reviewTarget = restDay ? 0 : Math.min(dueCount + reviewDone, REVIEW_QUEST_CAP);

  const speakDone =
    speakChunks +
    activity.speak +
    Object.values(progress.fakeStudentDone ?? {}).filter((day) => day === today).length +
    ((progress.mockInterviewDays ?? []).includes(today) ? 1 : 0);
  const speakTarget = restDay ? 0 : 1;

  const parts: QuestPart[] = [
    {
      id: 'learn',
      label: 'Learn',
      done: learnDone,
      target: learnTarget,
      detail: learnTarget === 0 ? 'every chunk done' : 'new chunks',
      complete: learnDone >= learnTarget,
    },
    {
      id: 'review',
      label: 'Review',
      done: reviewDone,
      target: reviewTarget,
      detail:
        reviewTarget === 0
          ? 'nothing due'
          : dueCount > reviewTarget
            ? 'due and flagged, capped'
            : 'due and flagged',
      complete: reviewDone >= reviewTarget,
    },
    {
      id: 'speak',
      label: 'Speak',
      done: speakDone,
      target: speakTarget,
      detail: 'teach-back or voice cards',
      complete: speakDone >= speakTarget,
    },
  ];
  const totalTarget = parts.reduce((sum, part) => sum + part.target, 0);
  return {
    parts,
    complete: totalTarget > 0 && parts.every((part) => part.complete),
    hoursPerDay: hours,
    phase,
    restDay,
  };
}

/** True only on the transition into a complete quest, for confetti. */
export function questJustCompleted(
  before: Progress,
  after: Progress,
  topics: Topic[],
  today = todayISO(),
): boolean {
  return !questStatus(before, topics, today).complete && questStatus(after, topics, today).complete;
}
