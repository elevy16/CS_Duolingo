import type { PlanPhase, Progress, Topic } from './types';
import {
  finishPace,
  phaseForDate,
  planBank,
  projectPhases,
  questLearnTarget,
  REVIEW_QUEST_CAP,
  type FinishPace,
} from './planPhases';
import { addDays, dueFlaggedQuestions, dueReviews, todayISO } from './progress';

/**
 * The daily quest: one main bar, not three obligations.
 *
 * Learn asks the planned phase count, kept as written: a light phase
 * asks little, an intense heavy phase asks a lot. No plan asks the
 * chosen default pace. Review appears only when something is due
 * (spaced reviews plus flagged questions, capped at 3).
 *
 * Extra chunks bank slack: tomorrow's target stays as planned, the
 * projected finish pulls earlier, and the heavy stretch has that
 * many fewer chunks to cover. A shortfall spreads over future heavy
 * days instead of spiking tomorrow. paceLine is one short line.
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

  // Today's target is the planned phase count. Only a heavy day
  // absorbs catch-up from a shortfall banked before today, spread
  // over the heavy days left; slack never lowers the target.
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
        ? `Plan schedules ${pace.plannedChunks} chunks by ${shortDate(pace.finishBy)}; ~${pace.requiredPerDay}/day if every day were equal, so heavy days need ~${pace.heavyRequiredPerDay}/day keeping light days light.`
        : `Plan schedules ${pace.plannedChunks} chunks by ${shortDate(pace.finishBy)}; finishing all averages about ${pace.requiredPerDay}/day. Heavy phases can carry it, or adjust the plan.`;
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
    // A rest day owes nothing and never completes;
    // an all-done curriculum completes only on a day with real work.
    complete: !restDay && didSomething && parts.every((part) => part.complete),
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
  /** Slack banked against the plan through today (0 when behind). */
  slackBanked: number;
  /** Chunks behind the written plan through today (0 when ahead). */
  shortfall: number;
  tomorrow: string;
  /** Tomorrow's planned Learn target; slack never lowers it. */
  tomorrowTarget: number;
  tomorrowRestDay: boolean;
  /** Heavy days ahead that a shortfall spreads over. */
  heavyDaysAhead: number;
  /** Catch-up added to each future heavy day when behind. */
  catchUpPerHeavyDay: number;
  /** Projected finish at planned pace, and without today's extra. */
  projectedFinish: string;
  projectedFinishWithoutExtra: string;
  /** Short popup line: slack, finish, tomorrow. */
  recalcLine: string;
  /** Short plan-page line explaining the same recalculation. */
  planLine: string;
}

/**
 * What finishing (and any extra) bought. Tomorrow's target stays as
 * planned: extra chunks bank slack, pull the projected finish
 * earlier, and leave that many fewer chunks in the heavy stretch,
 * with more covered before any interview date. A shortfall spreads
 * over future heavy days, a little each, never a tomorrow spike.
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
  const finishMoved = projectedFinish < projectedFinishWithoutExtra;

  let recalcLine: string;
  if (remainingChunks === 0) {
    recalcLine = 'Every chunk is done. Tomorrow is reviews only.';
  } else if (slackBanked > 0) {
    recalcLine =
      `${slackBanked} chunk${slackBanked === 1 ? '' : 's'} banked as slack. ` +
      (tomorrowRestDay
        ? 'Tomorrow is a rest day, as planned. '
        : `Tomorrow still asks ${tomorrowTarget}, as planned. `) +
      (finishMoved
        ? `Projected finish moves to ${shortDate(projectedFinish)} instead of ${shortDate(projectedFinishWithoutExtra)}, with ${slackBanked} fewer chunks in the heavy stretch.`
        : `Projected finish stays ${shortDate(projectedFinish)}, with ${slackBanked} fewer chunks to cover in the heavy stretch.`);
  } else if (shortfall > 0 && heavyDaysAhead > 0) {
    recalcLine =
      `${shortfall} chunk${shortfall === 1 ? '' : 's'} carry forward. ` +
      (tomorrowRestDay
        ? 'Tomorrow is a rest day, as planned. '
        : `Tomorrow asks ${tomorrowTarget}, as planned. `) +
      `Heavy days absorb them (+${catchUpPerHeavyDay} each), not a tomorrow spike.`;
  } else if (shortfall > 0) {
    recalcLine =
      `${shortfall} chunk${shortfall === 1 ? '' : 's'} carry forward. ` +
      `Tomorrow asks ${tomorrowTarget}, as planned; extra chunks add slack.`;
  } else {
    recalcLine =
      `Right on plan. Tomorrow asks ${tomorrowTarget}, as planned. ` +
      'Extra chunks bank slack and pull the finish earlier.';
  }

  const planLine =
    remainingChunks === 0
      ? 'Every chunk is done; reviews and simulations from here.'
      : slackBanked > 0
        ? `Slack bank: ${slackBanked} chunks. Tomorrow asks ${tomorrowTarget} as planned; the bank pulls the projected finish to ${shortDate(projectedFinish)} and eases the heavy stretch.`
        : shortfall > 0 && heavyDaysAhead > 0
          ? `${shortfall} chunks carry forward. Tomorrow asks ${tomorrowTarget} as planned; heavy days absorb them (+${catchUpPerHeavyDay} each).`
          : `Tomorrow asks ${tomorrowTarget} as planned. Extra chunks bank slack and pull the finish earlier; carry-forward chunks spread over heavy days.`;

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
