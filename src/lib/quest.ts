import type { PlanPhase, Progress, Topic } from './types';
import {
  finishPace,
  phaseForDate,
  questLearnTarget,
  REVIEW_QUEST_CAP,
  type FinishPace,
} from './planPhases';
import { dueFlaggedQuestions, dueReviews, todayISO } from './progress';

/**
 * The daily quest: one main bar, not three obligations.
 *
 * Learn is today's weighted share of the remaining chunks under the
 * learner's applied plan: a light phase asks little, an intense
 * heavy phase asks a lot, bounded only by what today's planned
 * hours hold at a realistic chunk pace. No plan asks the default 5.
 * Review appears only when something is actually due (spaced reviews
 * plus flagged questions, capped at 3 so the queue never becomes
 * debt). Speak is a bonus chip, earned by a teach-back, interview
 * answer, mock, fake-student round, or voice flashcard set said out
 * loud; it never gates quest completion, because some days speaking
 * is simply not on.
 *
 * The finish-everything goal (every chunk done 3 days before the
 * test, buffer spare) drives that share. When the share exceeds
 * today's capacity, the planned hours are short of the goal and
 * paceLine says so honestly; extra chunks always count past the
 * target toward closing the gap.
 */

export interface QuestPart {
  id: 'learn' | 'review';
  label: string;
  done: number;
  target: number;
  /** Short plain-words detail, e.g. "new chunks" or "due and flagged". */
  detail: string;
  complete: boolean;
}

export interface QuestStatus {
  /** Bars to show: Learn always, Review only when something is due. */
  parts: QuestPart[];
  complete: boolean;
  /** New chunks completed today; the progress that should feel real. */
  chunksToday: number;
  /** Chunks green overall, and the curriculum total. */
  overallGreen: number;
  totalChunks: number;
  /** Speak bonus: counted, celebrated, never required. */
  speakBonus: { done: number; earned: boolean };
  /** Calm finish-everything pace feedback; null without a test date. */
  paceLine: string | null;
  paceState: 'on' | 'behind' | 'done' | null;
  pace: FinishPace | null;
  /** Hours driving today's target, from the phase or the default pace. */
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

function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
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
  let overallGreen = 0;
  let totalChunks = 0;
  for (const topic of topics) {
    const done = progress.topics[topic.id]?.chunksDone ?? {};
    for (const chunk of topic.chunks) {
      totalChunks += 1;
      if (done[chunk.id]) {
        overallGreen += 1;
        if (done[chunk.id] === today) {
          learnDone += 1;
          if (chunk.kind === 'teachback' || chunk.kind === 'interview') speakChunks += 1;
        }
      } else {
        remainingChunks += 1;
      }
    }
  }

  // Today's target is its weighted share of the remaining work
  // under the applied plan (start-of-day remaining, so completing
  // chunks does not shrink it), bounded by today's capacity.
  const appliedPhases =
    !progress.planCreatedOn || today >= progress.planCreatedOn ? progress.planPhases : [];
  const learnTarget = restDay
    ? 0
    : questLearnTarget({
        remainingChunks: remainingChunks + learnDone,
        phases: appliedPhases,
        defaultHours: progress.studyHoursPerDay ?? 1.5,
        today,
        mftDate: progress.mftDate,
      }).target;

  const pace = finishPace({
    remainingChunks,
    remainingAtDayStart: remainingChunks + learnDone,
    phases: appliedPhases,
    defaultHours: progress.studyHoursPerDay ?? 1.5,
    today,
    mftDate: progress.mftDate,
  });
  let paceLine: string | null = null;
  let paceState: QuestStatus['paceState'] = null;
  if (pace) {
    if (remainingChunks === 0) {
      paceState = 'done';
      paceLine = 'Every chunk is done. Reviews and simulations from here.';
    } else if (pace.onPace) {
      paceState = 'on';
      paceLine = `On pace to finish every chunk by ${shortDate(pace.finishBy)}, keeping ${pace.bufferDays} days spare.`;
    } else {
      paceState = 'behind';
      paceLine =
        `Behind the finish-everything pace: about ${pace.requiredPerDay} chunks a day ` +
        `on average finishes by ${shortDate(pace.finishBy)}, keeping ${pace.bufferDays} days spare. ` +
        (pace.capacityBound
          ? `Today's share is ${pace.todayShare}, more than your planned ${hours} hours hold ` +
            `(about ${pace.todayCapacity} chunks), so today's quest asks ${pace.todayCapacity}; ` +
            `more planned hours close the gap.`
          : `Today's quest asks your plan's share; extra chunks close the gap.`);
    }
  }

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

  const learn: QuestPart = {
    id: 'learn',
    label: 'Learn',
    done: learnDone,
    target: learnTarget,
    detail: learnTarget === 0 ? 'every chunk done' : 'new chunks',
    complete: learnDone >= learnTarget,
  };
  const review: QuestPart = {
    id: 'review',
    label: 'Review',
    done: reviewDone,
    target: reviewTarget,
    detail: dueCount > reviewTarget ? 'due and flagged, capped' : 'due and flagged',
    complete: reviewDone >= reviewTarget,
  };
  // Review only shows when something is (or was, earlier today) due.
  const parts = reviewTarget > 0 ? [learn, review] : [learn];
  const didSomething = learnDone > 0 || reviewDone > 0;
  return {
    parts,
    // Speak never gates. A rest day owes nothing and never completes;
    // an all-done curriculum completes only on a day with real work.
    complete: !restDay && didSomething && parts.every((part) => part.complete),
    chunksToday: learnDone,
    overallGreen,
    totalChunks,
    speakBonus: { done: speakDone, earned: speakDone > 0 },
    paceLine,
    paceState,
    pace,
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
