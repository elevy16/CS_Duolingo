/**
 * Decay: honest fading for banked (green) topic segments.
 *
 * The model
 * ---------
 * Green means "this work is done" and that never changes: decay removes
 * no segment, no progress, and no XP. What fades is only the *glow* of
 * the green, as a picture of memory: freshly banked or freshly reviewed
 * material is bright, and as its spaced review comes due the green
 * softens. Reviewing re-lights it to full. The path therefore shows two
 * honest things at once — the work is yours for good, and recall is
 * freshest right after a review.
 *
 * The clock is the topic's existing review schedule, nothing new is
 * stored. `reviewDue - reviewIntervalDays` is the day the current
 * interval started (the banking day, or the day of the last graded
 * review), so elapsed / interval is how far through the interval today
 * sits. Intervals already adapt per topic (see gradeReview), so a solid
 * topic on a 30-day interval fades slowly and a new topic due tomorrow
 * fades fast — that difference is the honest part.
 *
 * Glow curve (1 = freshly lit):
 *   - Same day as banking/review (or any future-dated oddity): 1.
 *   - Through the interval: eases down to DUE_GLOW (0.72) on the due
 *     date, with a smoothstep so the first days barely dim.
 *   - Past due: eases further to GLOW_FLOOR (0.45) over the next
 *     interval, capped at OVERDUE_FADE_MAX_DAYS so a long-interval topic
 *     does not stay bright for weeks past its date.
 *   - Never below the floor, however long review waits. Done stays
 *     visibly done; the floor is a soft green, not a grey.
 *
 * Stages (for copy and any stage-based styling):
 *   - 'fresh':   first half of the interval.
 *   - 'fading':  second half, review approaching.
 *   - 'due':     today is the review date.
 *   - 'overdue': today is past the review date. Copy deliberately does
 *     not escalate here; waiting longer is not treated as a fault.
 *
 * Shaky topics are capped at SHAKY_GLOW_CAP (0.6) and read at least
 * 'fading'. This matters because a failed review or a "come back to
 * this" flag pulls reviewDue to tomorrow with a 1-day interval, which
 * would otherwise compute as freshly lit — the opposite of the truth.
 * Passing the review clears shaky and restarts the interval, so the
 * glow returns to 1: that is the re-light.
 *
 * No clock, no fade: a topic that was never banked (bankedOn null) has
 * no review schedule yet, so glow is 1 and stage is null — learning in
 * progress is never dimmed, and there is nothing to re-light. The same
 * safe answer covers a missing/invalid reviewDue, bankedOn, or today:
 * when the dates cannot be trusted, show the work at full glow rather
 * than inventing a fade. An invalid reviewIntervalDays falls back to
 * 1 day, which keeps the topic fresh until the day before its due date
 * and then fades on schedule.
 *
 * Decay is topic-level: every done segment of a topic shares one glow,
 * because review is scheduled per topic. Undone segments are untouched
 * (the UI applies glow only to done segments), and chunksDone stamps
 * are not consulted — a chunk finished long ago inside a recently
 * reviewed topic is as fresh as the review that covered it.
 */
import { addDays, isISODate, todayISO } from './progress';
import type { TopicProgress } from './types';

/** Lowest glow a done segment ever reaches. Done stays visibly done. */
export const GLOW_FLOOR = 0.45;
/** Glow on the review due date itself. */
export const DUE_GLOW = 0.72;
/** A shaky topic never glows brighter than this until review passes. */
export const SHAKY_GLOW_CAP = 0.6;
/** Fraction of the interval after which a topic reads as 'fading'. */
export const FADING_FRACTION = 0.5;
/** Longest stretch over which past-due glow eases down to the floor. */
export const OVERDUE_FADE_MAX_DAYS = 14;

export type DecayStage = 'fresh' | 'fading' | 'due' | 'overdue';

/** The slice of TopicProgress decay reads; a full TopicProgress fits. */
export type TopicDecayState = Pick<
  TopicProgress,
  'bankedOn' | 'reviewDue' | 'reviewIntervalDays' | 'shaky'
>;

export interface TopicGlow {
  /** 1 = freshly lit, GLOW_FLOOR = softest a done segment ever gets. */
  glow: number;
  /** Null when the topic has no review clock (never banked / no dates). */
  stage: DecayStage | null;
  /** Short neutral line for the UI, or null when nothing needs saying. */
  copy: string | null;
}

interface DecayClock {
  intervalDays: number;
  /** Days from the interval's start (banking / last review) to today. */
  elapsedDays: number;
  /** Days from the due date to today; 0 on the due date, negative before. */
  daysPastDue: number;
}

function daysBetween(fromISO: string, toISO: string): number {
  const [fy, fm, fd] = fromISO.split('-').map(Number);
  const [ty, tm, td] = toISO.split('-').map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000);
}

/** The review clock for a topic, or null when there is nothing to fade by. */
function decayClock(
  state: TopicDecayState | null | undefined,
  today: string,
): DecayClock | null {
  if (!state || !isISODate(state.bankedOn) || !isISODate(state.reviewDue)) return null;
  if (!isISODate(today)) return null;
  const rawInterval = state.reviewIntervalDays;
  const intervalDays =
    typeof rawInterval === 'number' && Number.isFinite(rawInterval) && rawInterval >= 1
      ? Math.min(60, Math.floor(rawInterval))
      : 1;
  const anchor = addDays(state.reviewDue, -intervalDays);
  return {
    intervalDays,
    elapsedDays: daysBetween(anchor, today),
    daysPastDue: daysBetween(state.reviewDue, today),
  };
}

function smoothstep(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return clamped * clamped * (3 - 2 * clamped);
}

/**
 * Glow for a topic's done segments: 1 freshly lit, easing toward
 * GLOW_FLOOR as review comes due and passes, never below the floor.
 * Topics with no review clock (never banked, missing dates) glow at 1.
 */
export function segmentGlow(
  state: TopicDecayState | null | undefined,
  today: string = todayISO(),
): number {
  const clock = decayClock(state, today);
  if (!clock) return 1;
  let glow: number;
  if (clock.elapsedDays <= 0) {
    glow = 1;
  } else if (clock.daysPastDue < 0) {
    const fraction = clock.elapsedDays / clock.intervalDays;
    glow = 1 - (1 - DUE_GLOW) * smoothstep(fraction);
  } else {
    const window = Math.min(Math.max(clock.intervalDays, 2), OVERDUE_FADE_MAX_DAYS);
    glow = DUE_GLOW - (DUE_GLOW - GLOW_FLOOR) * smoothstep(clock.daysPastDue / window);
  }
  if (state?.shaky) glow = Math.min(glow, SHAKY_GLOW_CAP);
  return Math.round(Math.max(GLOW_FLOOR, Math.min(1, glow)) * 1000) / 1000;
}

/**
 * Where a topic sits in its review interval, or null when it has no
 * review clock (never banked or missing dates) and nothing to show.
 */
export function decayStage(
  state: TopicDecayState | null | undefined,
  today: string = todayISO(),
): DecayStage | null {
  const clock = decayClock(state, today);
  if (!clock) return null;
  if (clock.daysPastDue > 0) return 'overdue';
  if (clock.daysPastDue === 0) return 'due';
  const fraction = clock.elapsedDays / clock.intervalDays;
  if (fraction >= FADING_FRACTION || state?.shaky) return 'fading';
  return 'fresh';
}

/**
 * Short, calm copy for a stage, or null when nothing needs saying
 * ('fresh', or no review clock). The past-due line reassures first and
 * does not escalate: the work is still the learner's, review re-lights.
 */
export function relightCopy(stage: DecayStage | null): string | null {
  switch (stage) {
    case 'fading':
      return 'A review will re-light this';
    case 'due':
      return 'Review re-lights this';
    case 'overdue':
      return 'Still yours. Review re-lights this';
    default:
      return null;
  }
}

/** Glow, stage, and copy for one topic in a single call, for the UI. */
export function glowForTopic(
  state: TopicDecayState | null | undefined,
  today: string = todayISO(),
): TopicGlow {
  const stage = decayStage(state, today);
  return { glow: segmentGlow(state, today), stage, copy: relightCopy(stage) };
}
