import type { PlanPhase, Progress, Topic } from './types';
import {
  DEFAULT_CHUNKS_PER_DAY,
  finishPace,
  type FinishPace,
  planBank,
  questLearnTarget,
  phaseForDate,
  projectPhases,
  sanitizePlanPhases,
  type PhaseProjection,
} from './planPhases';

export { bufferLabel } from './planPhases';
import { topicTags, topicsForPath } from '../data/tags';
import {
  addDays,
  chunksDoneCount,
  daysUntilMft,
  isISODate,
  streak,
  todayISO,
} from './progress';

/**
 * Pacing math for the "Your plan" view. Everything is counted in
 * chunks per day. The app does not estimate how long a chunk takes:
 * chunk types vary, and the count is the part the learner controls.
 */

/** Default pace choices offered when no phases are applied. */
export const EFFORT_LEVELS = [5, 10, 15] as const;
export const DEFAULT_EFFORT = DEFAULT_CHUNKS_PER_DAY;

export interface EffortProjection {
  chunksPerDay: number;
  daysToFinish: number;
  finishDate: string;
  /** Days between finishing and the test; negative means late. */
  bufferDays: number | null;
}

export interface PlanAnalytics {
  mftDate: string | null;
  daysLeft: number | null;
  totalChunks: number;
  doneChunks: number;
  remainingChunks: number;
  interviewRemainingChunks: number;
  bankedTopics: number;
  totalTopics: number;
  streakDays: number;
  bossBest: { score: number; total: number; day: string } | null;
  simulationsDone: number;
  /** Chosen default pace in chunks per day. */
  effort: number;
  projection: EffortProjection;
  projections: EffortProjection[];
  framing: string;
  phases: PlanPhase[];
  personalized: boolean;
  currentPhase: PlanPhase | null;
  todayTarget: {
    chunksPerDay: number;
    questLearnTarget: number;
    label: string;
  };
  phaseProjection: PhaseProjection | null;
  headline: string;
  pace: FinishPace | null;
}

function remainingIn(progress: Progress, topics: Topic[]): number {
  return topics.reduce(
    (n, t) => n + (t.chunks.length - chunksDoneCount(progress, t)),
    0,
  );
}

function project(
  remainingChunks: number,
  chunksPerDay: number,
  daysLeft: number | null,
  today: string,
): EffortProjection {
  const daysToFinish = remainingChunks === 0
    ? 0
    : Math.ceil(remainingChunks / chunksPerDay);
  return {
    chunksPerDay,
    daysToFinish,
    // Studying today counts as day one, so finishing after N study
    // days lands N-1 calendar days from today.
    finishDate: addDays(today, Math.max(0, daysToFinish - 1)),
    bufferDays: daysLeft !== null && daysLeft > 0
      ? daysLeft - Math.max(0, daysToFinish - 1)
      : null,
  };
}

export function planAnalytics(
  progress: Progress,
  topics: Topic[],
  today = todayISO(),
): PlanAnalytics {
  const mftDate = isISODate(progress.mftDate) ? progress.mftDate : null;
  const daysLeft = mftDate ? daysUntilMft(mftDate, today) : null;
  const totalChunks = topics.reduce((n, t) => n + t.chunks.length, 0);
  const remainingChunks = remainingIn(progress, topics);
  const interviewRemainingChunks = remainingIn(
    progress,
    topicsForPath(topics, 'interview'),
  );
  const effort = (EFFORT_LEVELS as readonly number[]).includes(
    progress.studyChunksPerDay ?? 0,
  )
    ? (progress.studyChunksPerDay as number)
    : DEFAULT_EFFORT;
  const projections = EFFORT_LEVELS.map((chunks) =>
    project(remainingChunks, chunks, daysLeft, today),
  );
  const defaultProjection = projections.find((p) => p.chunksPerDay === effort)!;
  const phases = sanitizePlanPhases(progress.planPhases, { mftDate });
  const personalized = phases.length > 0;
  const currentPhase = personalized ? phaseForDate(phases, today) : null;
  const phaseProjection = personalized
    ? projectPhases(remainingChunks, phases, today, mftDate, effort)
    : null;
  const todayChunks = currentPhase ? currentPhase.chunksPerDay : effort;
  const bank = planBank({
    phases: personalized ? phases : [],
    defaultChunksPerDay: effort,
    planCreatedOn: progress.planCreatedOn,
    doneDates: topics.flatMap((t) =>
      Object.values(progress.topics[t.id]?.chunksDone ?? {}),
    ),
    today,
  });
  const doneToday = topics.reduce(
    (n, t) =>
      n +
      Object.values(progress.topics[t.id]?.chunksDone ?? {}).filter((d) => d === today).length,
    0,
  );
  const pace = finishPace({
    remainingChunks,
    remainingAtDayStart: remainingChunks + doneToday,
    phases: personalized ? phases : [],
    defaultChunksPerDay: effort,
    today,
    mftDate,
    interviewDate: progress.interviewDate ?? null,
    bankBeforeToday: bank.bankBeforeToday,
  });
  const todayTarget = {
    chunksPerDay: todayChunks,
    questLearnTarget: questLearnTarget({
      remainingChunks: remainingChunks + doneToday,
      phases: personalized ? phases : [],
      defaultChunksPerDay: effort,
      today,
      mftDate,
      bankBeforeToday: bank.bankBeforeToday,
    }).target,
    label: currentPhase ? currentPhase.label : 'Default pace',
  };
  const projection: EffortProjection = phaseProjection
    ? {
        chunksPerDay: todayChunks,
        daysToFinish: phaseProjection.daysToFinish,
        finishDate: phaseProjection.finishDate,
        bufferDays: phaseProjection.bufferDays,
      }
    : defaultProjection;
  const buffer = projection.bufferDays;
  const heavyClause = pace?.heavyRequiredPerDay !== null
    && pace?.heavyRequiredPerDay !== undefined
    && pace.heavyRequiredPerDay > pace.requiredPerDay
    ? `, with heavy days at about ${pace.heavyRequiredPerDay}`
    : '';

  // One sentence. The numbers beside it carry the detail.
  let framing: string;
  if (personalized && remainingChunks > 0 && daysLeft !== null && daysLeft > 0 && buffer !== null) {
    if (pace?.onPace) {
      framing = `Today: ${todayTarget.questLearnTarget} chunks. Finish everything by ${formatMftDate(pace.finishBy)}, with ${pace.bufferDays} days spare.`;
    } else if (buffer >= 0) {
      framing = `Today: ${todayTarget.questLearnTarget} chunks. Finishing everything by ${formatMftDate(pace!.finishBy)} averages about ${pace!.requiredPerDay} chunks a day${heavyClause}.`;
    } else {
      framing = `These phases do not finish every chunk by ${formatMftDate(pace!.finishBy)}; the goal stays finishing everything, at about ${pace!.requiredPerDay} chunks a day${heavyClause}.`;
    }
  } else if (remainingChunks === 0) {
    framing = 'Every chunk is done.';
  } else if (daysLeft === null) {
    framing = `${remainingChunks} chunks remain, finishing around ${formatMftDate(projection.finishDate)} at ${effort} chunks a day.`;
  } else if (daysLeft < 0) {
    framing = 'Your MFT date has passed; the remaining chunks are interview prep at your chosen pace.';
  } else if (daysLeft === 0) {
    framing = 'Today is the day. Light review only.';
  } else if (pace?.onPace) {
    framing = `At ${effort} chunks a day, finish everything by ${formatMftDate(pace.finishBy)}, with ${pace.bufferDays} days spare for review.`;
  } else if (buffer !== null && buffer >= 0) {
    framing = `At ${effort} chunks a day you finish ${formatMftDate(projection.finishDate)}; finishing everything by ${formatMftDate(pace!.finishBy)} averages about ${pace!.requiredPerDay} chunks a day${heavyClause}.`;
  } else {
    framing = `Finishing everything by ${formatMftDate(pace!.finishBy)}, with ${pace!.bufferDays} days spare, averages about ${pace!.requiredPerDay} chunks a day${heavyClause}; at ${effort} chunks a day the finish is ${formatMftDate(projection.finishDate)}.`;
  }

  return {
    mftDate,
    daysLeft,
    totalChunks,
    doneChunks: totalChunks - remainingChunks,
    remainingChunks,
    interviewRemainingChunks,
    bankedTopics: topics.filter((t) => progress.topics[t.id]?.bankedOn).length,
    totalTopics: topics.length,
    streakDays: streak(progress, today),
    bossBest: progress.bossBest ?? null,
    simulationsDone: progress.simulationDays?.length ?? 0,
    effort,
    projection,
    projections,
    framing,
    phases,
    personalized,
    currentPhase,
    todayTarget,
    phaseProjection,
    pace,
    headline:
      remainingChunks === 0
        ? 'Every chunk done 🎉'
        : pace
          ? `Finish every chunk by ${formatMftDate(pace.finishBy)} · ${pace.bufferDays} days spare`
          : `${remainingChunks} chunks left · set your MFT date`,
  };
}

/** Calm countdown line for the dashboard; null when no date is set. */
export function countdownLabel(
  progress: Progress,
  today = todayISO(),
): string | null {
  if (!isISODate(progress.mftDate)) return null;
  const days = daysUntilMft(progress.mftDate, today);
  const when = formatMftDate(progress.mftDate);
  if (days > 1) return `${days} days to your MFT · ${when}`;
  if (days === 1) return `Tomorrow is your MFT · ${when}. Light review only.`;
  if (days === 0) return 'Your MFT is today. You have got this.';
  return 'MFT day has passed. Hope it went well.';
}

export function interviewCountdownLabel(
  progress: Progress,
  today = todayISO(),
): string | null {
  if (!isISODate(progress.interviewDate)) return null;
  const days = daysUntilMft(progress.interviewDate, today);
  const when = formatMftDate(progress.interviewDate);
  if (days > 1) return `${days} days to your interview · ${when}`;
  if (days === 1) return `Tomorrow is your interview · ${when}. Light review only.`;
  if (days === 0) return 'Your interview is today. You have got this.';
  return 'Interview day has passed. Hope it went well.';
}

export function formatMftDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * First-run setup shows only for a fresh-ish learner who has not answered
 * or skipped it yet. Someone deep into the path is never interrupted;
 * they can set the date from the menu instead.
 */
export function shouldShowMftSetup(progress: Progress, topics: Topic[]): boolean {
  if (progress.mftDate || progress.mftSetupSeen) return false;
  const done = topics.reduce((n, t) => n + chunksDoneCount(progress, t), 0);
  const banked = topics.some((t) => progress.topics[t.id]?.bankedOn);
  return done < 20 && !banked;
}

/** MFT-only topics are the post-interview-path gap; used in the plan view. */
export function mftOnlyRemaining(progress: Progress, topics: Topic[]): number {
  return remainingIn(
    progress,
    topics.filter((t) => topicTags[t.id]?.audience === 'mft'),
  );
}
