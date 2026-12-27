import type { PlanPhase, Progress, Topic } from './types';
import {
  bufferLabel,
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
  const pace = finishPace({
    remainingChunks,
    phases: personalized ? phases : [],
    defaultChunksPerDay: effort,
    today,
    mftDate,
    interviewDate: progress.interviewDate ?? null,
    bankBeforeToday: bank.bankBeforeToday,
  });
  const doneToday = topics.reduce(
    (n, t) =>
      n +
      Object.values(progress.topics[t.id]?.chunksDone ?? {}).filter((d) => d === today).length,
    0,
  );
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
  const heavyNote = pace?.heavyRequiredPerDay !== null
    && pace?.heavyRequiredPerDay !== undefined
    && pace.heavyRequiredPerDay > pace.requiredPerDay
    ? ` That ${pace.requiredPerDay} is the flat average if every day were equal; keeping light and interview days light, heavy days need about ${pace.heavyRequiredPerDay} chunks a day.`
    : '';

  let framing: string;
  if (personalized && remainingChunks > 0 && daysLeft !== null && daysLeft > 0 && buffer !== null) {
    if (pace?.onPace) {
      framing = `Your phases work. They plan ${pace.plannedChunks} chunks by ${formatMftDate(pace.finishBy)}, covering the ${remainingChunks} chunks left and keeping ${pace.bufferDays} days spare before your MFT. At those daily chunk counts you finish around ${formatMftDate(projection.finishDate)}, with ${bufferLabel(buffer).toLowerCase()}. Today is ${todayTarget.label.toLowerCase()} at ${todayChunks} chunks a day, and today's quest asks ${todayTarget.questLearnTarget} new chunks.`;
    } else if (buffer >= 0) {
      framing = `Your phases finish every chunk by the MFT, around ${formatMftDate(projection.finishDate)}, but not with the full buffer. Finishing by ${formatMftDate(pace!.finishBy)} keeps ${pace!.bufferDays} days spare and needs about ${pace!.requiredPerDay} new chunks a day on average.${heavyNote} Your phases plan ${pace!.plannedChunks} of the ${remainingChunks} chunks left by then. Today is ${todayTarget.label.toLowerCase()} at ${todayChunks} chunks a day, and today's quest asks ${todayTarget.questLearnTarget} new chunks.`;
    } else {
      framing = `Straight with you: these phases do not finish every chunk with buffer to spare. The goal stays finishing everything by ${formatMftDate(pace!.finishBy)}, keeping ${pace!.bufferDays} days spare, which needs about ${pace!.requiredPerDay} new chunks a day on average.${heavyNote} Your phases plan ${pace!.plannedChunks} of the ${remainingChunks} chunks left by then, and at those counts the projected finish is ${formatMftDate(projection.finishDate)}. Adding chunks to a heavy phase is how the math closes. Today's quest asks ${todayTarget.questLearnTarget} new chunks, as planned; a shortfall spreads over heavy days.`;
    }
  } else if (remainingChunks === 0) {
    framing =
      'Every chunk is done. What is left is reviews, boss levels, and a timed simulation or two, which is exactly how you walk in feeling prepared.';
  } else if (daysLeft === null) {
    framing = `${remainingChunks} chunks remain. At ${effort} chunks a day that is ${projection.daysToFinish} study days, finishing around ${formatMftDate(projection.finishDate)}. Add your MFT date and this page will show whether that leaves a review buffer before the test.`;
  } else if (daysLeft < 0) {
    framing =
      'Your MFT date has passed, so the remaining chunks are interview prep now, at whatever daily chunk count you choose. The projections below still show how fast each pace clears them.';
  } else if (daysLeft === 0) {
    framing =
      'Today is the day. No new material: a light review if it settles you, then go show what you know.';
  } else if (pace?.onPace) {
    framing = `Here is the honest math, and it works. At ${effort} chunks a day you finish every remaining chunk around ${formatMftDate(projection.finishDate)}, keeping ${pace.bufferDays} days spare before your MFT for reviews, boss levels, and timed simulations. That buffer is what feeling super prepared is made of.`;
  } else if (buffer !== null && buffer >= 0) {
    framing = `At ${effort} chunks a day you finish around ${formatMftDate(projection.finishDate)}, before your MFT but without the full ${pace!.bufferDays}-day buffer. Finishing by ${formatMftDate(pace!.finishBy)} needs about ${pace!.requiredPerDay} chunks a day on average. A higher daily chunk count below shows exactly what it buys you.`;
  } else {
    framing = `Straight with you: finishing every chunk by ${formatMftDate(pace!.finishBy)}, keeping ${pace!.bufferDays} days spare before your MFT, needs about ${pace!.requiredPerDay} new chunks a day on average. At ${effort} chunks a day the projected finish is ${formatMftDate(projection.finishDate)}. The goal does not shrink; the daily chunk count is the lever. Today's quest asks ${todayTarget.questLearnTarget} new chunks; extra chunks bank slack and pull the finish earlier.`;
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
