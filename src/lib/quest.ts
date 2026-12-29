import type { PlanPhase, Progress, Topic } from './types';
import {
  finishPace,
  phaseForDate,
  planBank,
  projectPhases,
  questLearnTarget,
  type FinishPace,
} from './planPhases';
import {
  addDays,
  dueCodingReviews,
  dueFlaggedQuestions,
  dueReviews,
  dueStillLearningCards,
  reviewCapFor,
  todayISO,
} from './progress';

/**
 * The daily quest: one main bar, not three obligations.
 *
 * Learn asks the planned phase count, kept as written: a light phase
 * asks little, an intense heavy phase asks a lot. No plan asks the
 * chosen default pace. Review is separate from the quest: its own
 * ring beside the Learn bar, so due work never makes the plan feel
 * behind. Extra chunks pull the projected finish earlier without
 * lowering tomorrow's target. paceLine is one short line.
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
  /** The quest bar: Learn only. Review lives in `review`, apart. */
  parts: QuestPart[];
  /** Today's review ring: due work cleared against the capped target. */
  review: QuestPart;
  complete: boolean;
  /** New chunks completed today; the progress that should feel real. */
  chunksToday: number;
  /** Chunks green overall, and the curriculum total. */
  overallGreen: number;
  totalChunks: number;
  /** Calm finish-everything pace feedback; null without a test date. */
  paceLine: string | null;
  paceState: 'on' | 'plan' | 'done' | null;
  pace: FinishPace | null;
  /** Chunk count driving today's target, from the phase or default. */
  chunksPerDay: number;
  phase: PlanPhase | null;
  /** True on a planned rest phase (0 chunks): no quest is owed. */
  restDay: boolean;
}

export function questChunks(progress: Progress, today: string): { chunks: number; phase: PlanPhase | null } {
  const applied = !progress.planCreatedOn || today >= progress.planCreatedOn;
  const phase = applied ? phaseForDate(progress.planPhases, today) : null;
  return { chunks: phase ? phase.chunksPerDay : (progress.studyChunksPerDay ?? 5), phase };
}

function count(n: number): string {
  return `${n} ${n === 1 ? 'chunk' : 'chunks'}`;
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
  const { chunks, phase } = questChunks(progress, today);
  const restDay = chunks <= 0;

  let learnDone = 0;
  let remainingChunks = 0;
  let overallGreen = 0;
  let totalChunks = 0;
  const doneDates: string[] = [];
  for (const topic of topics) {
    const done = progress.topics[topic.id]?.chunksDone ?? {};
    for (const chunk of topic.chunks) {
      totalChunks += 1;
      if (done[chunk.id]) {
        overallGreen += 1;
        doneDates.push(done[chunk.id]);
        if (done[chunk.id] === today) {
          learnDone += 1;
        }
      } else {
        remainingChunks += 1;
      }
    }
  }

  // Today's target is today's share of what was left this morning
  // (fitPlanToTest), so it holds still while she works.
  const appliedPhases =
    !progress.planCreatedOn || today >= progress.planCreatedOn ? progress.planPhases : [];
  const bank = planBank({
    phases: appliedPhases,
    defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
    planCreatedOn: progress.planCreatedOn,
    doneDates,
    today,
  });
  const learnTarget = restDay
    ? 0
    : questLearnTarget({
        remainingChunks: remainingChunks + learnDone,
        phases: appliedPhases,
        defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
        today,
        mftDate: progress.mftDate,
        bankBeforeToday: bank.bankBeforeToday,
      }).target;

  const pace = finishPace({
    remainingChunks,
    remainingAtDayStart: remainingChunks + learnDone,
    phases: appliedPhases,
    defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
    today,
    mftDate: progress.mftDate,
    interviewDate: progress.interviewDate ?? null,
    bankBeforeToday: bank.bankBeforeToday,
  });
  let paceLine: string | null = null;
  let paceState: QuestStatus['paceState'] = null;
  if (pace) {
    if (remainingChunks === 0) {
      paceState = 'done';
      paceLine = 'Every chunk is done. Reviews and simulations from here.';
    } else if (pace.onPace) {
      paceState = 'on';
      paceLine = `On pace to finish by ${shortDate(pace.finishBy)} (${pace.bufferDays} days spare).`;
    } else {
      paceState = 'plan';
      paceLine = pace.heavyRequiredPerDay !== null
        && pace.heavyRequiredPerDay > pace.requiredPerDay
        ? `Finishing everything by ${shortDate(pace.finishBy)} averages about ${pace.requiredPerDay} chunks a day, with heavy days at about ${pace.heavyRequiredPerDay}.`
        : `Finishing everything by ${shortDate(pace.finishBy)} averages about ${pace.requiredPerDay} chunks a day.`;
    }
  }

  const dueCount =
    dueReviews(progress, topics, today, Number.MAX_SAFE_INTEGER).length +
    dueFlaggedQuestions(progress, today).length +
    dueStillLearningCards(progress, today).length +
    dueCodingReviews(progress, today, Number.MAX_SAFE_INTEGER).length;
  const activity = progress.questByDay?.[today] ?? { review: 0, speak: 0 };
  // Sessions recorded before quest counters existed still count once.
  const legacyReview =
    progress.reviewDeckDays.includes(today) || progress.mixedReviewDays.includes(today) ? 1 : 0;
  const reviewDone = Math.max(activity.review, legacyReview);
  // What was due at the start of the work: items already reviewed today
  // plus what is still due, capped. Reviewing shrinks the due list, so
  // the target must not shrink out from under the learner mid-quest.
  const reviewTarget = restDay
    ? 0
    : Math.min(dueCount + reviewDone, reviewCapFor(progress, today, dueCount + reviewDone));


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
    detail: 'due and flagged',
    complete: reviewDone >= reviewTarget,
  };
  const parts = [learn];
  return {
    parts,
    review,
    // A rest day owes nothing and never completes;
    // an all-done curriculum completes only on a day with real work.
    // Review never gates quest completion.
    complete: !restDay && learnDone > 0 && learn.complete,
    chunksToday: learnDone,
    overallGreen,
    totalChunks,
    paceLine,
    paceState,
    pace,
    chunksPerDay: chunks,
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

export interface QuestCompletionSummary {
  chunksToday: number;
  learnTarget: number;
  /** Chunks done past today's Learn target. */
  extraChunks: number;
  remainingChunks: number;
  overallGreen: number;
  totalChunks: number;
  /** Chunks ahead of the written plan through today. Internal count. */
  slackBanked: number;
  /** Chunks still to cover against the written plan. Internal count. */
  shortfall: number;
  tomorrow: string;
  /** Tomorrow's Learn target, fitted to what is left. */
  tomorrowTarget: number;
  tomorrowRestDay: boolean;
  /** Heavy days ahead. */
  heavyDaysAhead: number;
  /** Extra chunks added to each future heavy day. */
  catchUpPerHeavyDay: number;
  /** Projected finish at planned pace, and without today's extra. */
  projectedFinish: string;
  projectedFinishWithoutExtra: string;
  /** Short popup line: today and tomorrow counts only. */
  recalcLine: string;
  /** Short plan-page line: tomorrow count and finish date only. */
  planLine: string;
}

/**
 * What finishing bought, in counts. Tomorrow's target is refitted to
 * what is left, so extra chunks make it smaller.
 */
export function questCompletionSummary(
  progress: Progress,
  topics: Topic[],
  today = todayISO(),
): QuestCompletionSummary {
  const status = questStatus(progress, topics, today);
  const learn = status.parts[0];
  const extraChunks = Math.max(0, learn.done - learn.target);
  const remainingChunks = status.totalChunks - status.overallGreen;
  const tomorrow = addDays(today, 1);
  const phases =
    !progress.planCreatedOn || tomorrow >= progress.planCreatedOn
      ? progress.planPhases
      : [];
  const doneDates = topics.flatMap((topic) =>
    Object.values(progress.topics[topic.id]?.chunksDone ?? {}),
  );
  const bank = planBank({
    phases: !progress.planCreatedOn || today >= progress.planCreatedOn
      ? progress.planPhases
      : [],
    defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
    planCreatedOn: progress.planCreatedOn,
    doneDates,
    today,
  });
  const slackBanked = Math.max(0, bank.bankAfterToday);
  const shortfall = Math.max(0, -bank.bankAfterToday);
  const tomorrowQuest = questLearnTarget({
    remainingChunks,
    phases,
    defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
    today: tomorrow,
    mftDate: progress.mftDate,
    bankBeforeToday: bank.bankAfterToday,
  });
  const tomorrowTarget = tomorrowQuest.target;
  const tomorrowPhase = phaseForDate(phases, tomorrow);
  const tomorrowRestDay = tomorrowPhase !== null && tomorrowPhase.chunksPerDay <= 0;
  const heavyDaysAhead = tomorrowQuest.heavyDays;
  const catchUpPerHeavyDay =
    shortfall > 0 && heavyDaysAhead > 0
      ? Math.ceil(shortfall / heavyDaysAhead)
      : 0;
  const finishFor = (remaining: number) =>
    remaining <= 0
      ? today
      : projectPhases(
          remaining,
          phases ?? [],
          tomorrow,
          progress.mftDate ?? null,
          progress.studyChunksPerDay ?? 5,
        ).finishDate;
  const projectedFinish = finishFor(remainingChunks);
  const projectedFinishWithoutExtra = finishFor(remainingChunks + extraChunks);

  const recalcLine =
    remainingChunks === 0
      ? 'Every chunk is done.'
      : tomorrowRestDay
        ? `${status.chunksToday} chunks today. Tomorrow is a rest day.`
        : `${status.chunksToday} chunks today. Tomorrow: ${count(tomorrowTarget)}.`;

  const planLine =
    remainingChunks === 0
      ? 'Every chunk is done.'
      : tomorrowRestDay
        ? `Tomorrow is a rest day. Finish by ${shortDate(projectedFinish)}.`
        : `Tomorrow: ${count(tomorrowTarget)}. Finish by ${shortDate(projectedFinish)}.`;

  return {
    chunksToday: status.chunksToday,
    learnTarget: learn.target,
    extraChunks,
    remainingChunks,
    overallGreen: status.overallGreen,
    totalChunks: status.totalChunks,
    slackBanked,
    shortfall,
    tomorrow,
    tomorrowTarget,
    tomorrowRestDay,
    heavyDaysAhead,
    catchUpPerHeavyDay,
    projectedFinish,
    projectedFinishWithoutExtra,
    recalcLine,
    planLine,
  };
}
