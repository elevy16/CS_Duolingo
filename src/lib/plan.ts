import type { PlanPhase, Progress, Topic } from './types';
import {
  bufferLabel,
  chunksPerDayForHours,
  finishPace,
  type FinishPace,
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
 * Pacing math for the "Your plan" view. The tone is confidence through
 * clarity, not softening: assume a real daily study commitment, show the
 * honest hours, project a finish date at each effort level, and name the
 * buffer left before the MFT for review and simulation. No guilt, no red
 * alarms, and no forced rest-day messaging: if the math works, say so
 * plainly so she can trust it.
 */

/** Honest per-chunk time range, in minutes. */
export const MINUTES_PER_CHUNK: [number, number] = [5, 8];
/** Effort levels offered in the plan, hours of study per day. */
export const EFFORT_LEVELS = [1, 1.5, 2] as const;
export const DEFAULT_EFFORT = 1.5;

export interface EffortProjection {
  hoursPerDay: number;
  /** Chunks a day at this effort, as a range from the per-chunk estimate. */
  chunksPerDay: [number, number];
  /** Days of daily study to finish every remaining chunk, range. */
  daysToFinish: [number, number];
  /** Projected finish window [earliest, latest] as ISO days. */
  finishWindow: [string, string];
  /** Days between finishing and the MFT for review/simulation; null w/o date. */
  bufferDays: [number, number] | null;
}

export interface PlanAnalytics {
  mftDate: string | null;
  /** Days until the MFT; null when no date is set, negative once passed. */
  daysLeft: number | null;
  totalChunks: number;
  doneChunks: number;
  remainingChunks: number;
  /** Interview-path chunks still to do (the minimum-effective core). */
  interviewRemainingChunks: number;
  bankedTopics: number;
  totalTopics: number;
  streakDays: number;
  bossBest: { score: number; total: number; day: string } | null;
  simulationsDone: number;
  /** Estimated hours to finish every remaining chunk, as a range. */
  remainingHours: [number, number];
  /** Chosen effort level the headline projection uses. */
  effort: number;
  /** Projection at the chosen effort. */
  projection: EffortProjection;
  /** Projections at every offered effort level. */
  projections: EffortProjection[];
  /** Confident, honest one-paragraph framing of where things stand. */
  framing: string;
  /** Applied personalized phases; empty means the default plan. */
  phases: PlanPhase[];
  personalized: boolean;
  /** Phase covering today, when personalized and today is inside one. */
  currentPhase: PlanPhase | null;
  /** Today's target under the active plan. */
  todayTarget: {
    hoursPerDay: number;
    chunksPerDay: [number, number];
    questLearnTarget: number;
    label: string;
  };
  /** Finish projection across phases; null on the default plan. */
  phaseProjection: PhaseProjection | null;
  /** Short summary for the top of Your plan; framing has the full math. */
  headline: string;
  /** Pace to finish every chunk with buffer spare; null without a date. */
  pace: FinishPace | null;
}

function remainingIn(progress: Progress, topics: Topic[]): number {
  return topics.reduce(
    (n, t) => n + (t.chunks.length - chunksDoneCount(progress, t)),
    0,
  );
}

const round1 = (n: number) => Math.round(n * 10) / 10;

function project(
  remainingChunks: number,
  hoursPerDay: number,
  daysLeft: number | null,
  today: string,
): EffortProjection {
  const [lo, hi] = MINUTES_PER_CHUNK;
  const minutesPerDay = hoursPerDay * 60;
  const daysFast = Math.ceil((remainingChunks * lo) / minutesPerDay);
  const daysSlow = Math.ceil((remainingChunks * hi) / minutesPerDay);
  return {
    hoursPerDay,
    chunksPerDay: [
      Math.floor(minutesPerDay / hi),
      Math.floor(minutesPerDay / lo),
    ],
    daysToFinish: [daysFast, daysSlow],
    finishWindow: [addDays(today, daysFast), addDays(today, daysSlow)],
    bufferDays:
      daysLeft !== null && daysLeft > 0
        ? [daysLeft - daysSlow, daysLeft - daysFast]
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
  const [lo, hi] = MINUTES_PER_CHUNK;
  const remainingHours: [number, number] = [
    round1((remainingChunks * lo) / 60),
    round1((remainingChunks * hi) / 60),
  ];
  const effort = (EFFORT_LEVELS as readonly number[]).includes(
    progress.studyHoursPerDay ?? 0,
  )
    ? (progress.studyHoursPerDay as number)
    : DEFAULT_EFFORT;
  const projections = EFFORT_LEVELS.map((h) =>
    project(remainingChunks, h, daysLeft, today),
  );
  const defaultProjection = projections.find((p) => p.hoursPerDay === effort)!;
  const phases = sanitizePlanPhases(progress.planPhases, { mftDate });
  const personalized = phases.length > 0;
  const currentPhase = personalized ? phaseForDate(phases, today) : null;
  const phaseProjection = personalized
    ? projectPhases(remainingChunks, phases, today, mftDate, effort)
    : null;
  const todayHours = currentPhase ? currentPhase.hoursPerDay : effort;
  const pace = finishPace({
    remainingChunks,
    phases: personalized ? phases : [],
    defaultHours: effort,
    today,
    mftDate,
  });
  const doneToday = topics.reduce(
    (n, t) =>
      n +
      Object.values(progress.topics[t.id]?.chunksDone ?? {}).filter((d) => d === today).length,
    0,
  );
  const todayTarget = {
    hoursPerDay: todayHours,
    chunksPerDay: chunksPerDayForHours(todayHours),
    // Quest target is today's weighted share under the applied plan,
    // bounded by capacity; no plan asks the default 5.
    questLearnTarget: questLearnTarget({
      remainingChunks: remainingChunks + doneToday,
      phases: personalized ? phases : [],
      defaultHours: effort,
      today,
      mftDate,
    }).target,
    label: currentPhase ? currentPhase.label : 'Default pace',
  };
  const projection: EffortProjection = phaseProjection
    ? {
        hoursPerDay: todayHours,
        chunksPerDay: todayTarget.chunksPerDay,
        daysToFinish: phaseProjection.daysToFinish,
        finishWindow: phaseProjection.finishWindow,
        bufferDays: phaseProjection.bufferDays,
      }
    : defaultProjection;
  const buffer = projection.bufferDays;

  let framing: string;
  if (personalized && remainingChunks > 0 && daysLeft !== null && daysLeft > 0 && buffer) {
    if (buffer[0] >= 0) {
      framing = `Your phases work. About ${remainingHours[0]} to ${remainingHours[1]} hours remain, your plan schedules ${phaseProjection!.plannedHours} hours before the MFT, and you finish around ${formatMftDate(projection.finishWindow[0])} to ${formatMftDate(projection.finishWindow[1])}, with ${bufferLabel(buffer).toLowerCase()}. Today is ${todayTarget.label.toLowerCase()} at ${todayHours} hours, and today's Learn target is ${todayTarget.questLearnTarget} new chunks.`;
    } else if (buffer[1] >= 0) {
      framing = `Your phases are close. About ${remainingHours[0]} to ${remainingHours[1]} hours remain and the finish window is ${formatMftDate(projection.finishWindow[0])} to ${formatMftDate(projection.finishWindow[1])}, which is ${bufferLabel(buffer).toLowerCase()} before your MFT. Finishing every chunk by ${formatMftDate(pace!.finishBy)} keeps ${pace!.bufferDays} days spare and needs about ${pace!.requiredPerDay} new chunks a day on average. Today is ${todayTarget.label.toLowerCase()} at ${todayHours} hours, and today's Learn target is ${todayTarget.questLearnTarget} new chunks.`;
    } else {
      framing = `Straight with you: these phases do not finish every chunk with buffer to spare. The goal stays finishing everything by ${formatMftDate(pace!.finishBy)}, keeping ${pace!.bufferDays} days spare, which needs about ${pace!.requiredPerDay} new chunks a day on average, roughly ${pace!.requiredHoursPerDay} hours a day at a realistic chunk pace. Adding time to a heavy phase is how the math closes. Today's quest asks ${todayTarget.questLearnTarget} new chunks, your plan's share for today; adding planned hours is how the math closes.`;
    }
  } else if (remainingChunks === 0) {
    framing =
      'Every chunk is done. What is left is reviews, boss levels, and a timed simulation or two, which is exactly how you walk in feeling prepared.';
  } else if (daysLeft === null) {
    framing = `The whole remaining curriculum is about ${remainingHours[0]} to ${remainingHours[1]} hours of real work. At ${effort} hours a day that is roughly ${projection.daysToFinish[0]} to ${projection.daysToFinish[1]} days of studying. Add your MFT date and this page will show your finish projection and the review buffer before the test.`;
  } else if (daysLeft < 0) {
    framing =
      'Your MFT date has passed, so the remaining chunks are interview prep now, at whatever daily effort you choose. The projections below still show how fast each effort level clears them.';
  } else if (daysLeft === 0) {
    framing =
      'Today is the day. No new material: a light review if it settles you, then go show what you know.';
  } else if (buffer && buffer[0] >= 3) {
    framing = `Here is the honest math, and it works. About ${remainingHours[0]} to ${remainingHours[1]} hours of chunks remain, and at ${effort} hours a day you finish the entire curriculum around ${formatMftDate(projection.finishWindow[0])} to ${formatMftDate(projection.finishWindow[1])}, leaving roughly ${buffer[0]} to ${buffer[1]} days before your MFT purely for reviews, boss levels, and timed simulations. That buffer is what feeling super prepared is made of.`;
  } else if (buffer && buffer[1] >= 0) {
    framing = `The math works at ${effort} hours a day: about ${remainingHours[0]} to ${remainingHours[1]} hours remain, finishing around ${formatMftDate(projection.finishWindow[0])} to ${formatMftDate(projection.finishWindow[1])}, right up against your MFT with a small review buffer. If you want a bigger buffer, the 2-hours-a-day line below shows exactly what it buys you.`;
  } else {
    framing = `Straight with you: finishing every chunk by ${formatMftDate(pace!.finishBy)}, keeping ${pace!.bufferDays} days spare before your MFT, needs about ${pace!.requiredPerDay} new chunks a day on average, roughly ${pace!.requiredHoursPerDay} hours a day at a realistic chunk pace. At ${effort} hours a day the finish window is ${formatMftDate(projection.finishWindow[0])} to ${formatMftDate(projection.finishWindow[1])}. The goal does not shrink; the hours are the lever. Today's quest asks ${todayTarget.questLearnTarget} new chunks; extra chunks beyond it close the gap.`;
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
    remainingHours,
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
        ? 'Every chunk is done. Reviews and simulations from here.'
        : pace
          ? `Goal: finish every chunk by ${formatMftDate(pace.finishBy)}, keeping ${pace.bufferDays} days spare. That averages about ${pace.requiredPerDay} new chunks a day; today's quest asks ${todayTarget.questLearnTarget}, your share for today.`
          : `${remainingChunks} chunks left. Set your MFT date and the pace to finish everything, with buffer, appears here.`,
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
