import type { PlanFocus, PlanPhase } from './types';

/**
 * Personalized study-plan phases: pure validation and pacing math.
 *
 * The AI only ever proposes phases. Everything it returns passes through
 * sanitizePlanPhases before the learner even sees it as applicable, and
 * again on apply/import, so a malformed or over-eager model response can
 * never write nonsense into progress: hours are capped at a sane 0 to 6
 * per day, dates must be real ISO days inside the planning window,
 * phases are sorted and de-overlapped, and focus is one of four values.
 * The AI cannot invent progress here because phases carry no progress.
 */

export const PLAN_FOCI: readonly PlanFocus[] = ['interview', 'mft', 'balanced', 'light'];
export const MAX_PLAN_PHASES = 8;
export const MAX_HOURS_PER_DAY = 6;
/** Honest per-chunk time range, in minutes (mirrors plan.ts). */
export const PHASE_MINUTES_PER_CHUNK: [number, number] = [5, 8];
/** Midpoint used for pace targets: a learn chunk with its voice check
 * runs longer, matching and flashcards run shorter. */
export const MID_MINUTES_PER_CHUNK = 6.5;
/** Days kept spare before the MFT for review and simulation. The goal
 * is finishing every chunk by this buffer, not on the test's eve. */
export const BUFFER_TARGET_DAYS = 3;

export interface PlanProposal {
  phases: PlanPhase[];
  explanation: string;
}

export interface SanitizeOptions {
  /** Phases may not start before this ISO day (clamped up to it). */
  today?: string;
  /** Phases may not end after this ISO day (clamped down to it). */
  mftDate?: string | null;
}

function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

export function addDaysISO(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/** Whole days from a to b (b minus a); negative when b is earlier. */
export function diffDaysISO(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round(
    (new Date(by, bm - 1, bd).getTime() - new Date(ay, am - 1, ad).getTime()) / 86400000,
  );
}

function cleanLabel(value: unknown, fallback: string): string {
  const label = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  return (label || fallback).slice(0, 60);
}

function cleanHours(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return null;
  // Quarter-hour steps, capped to a sane day. 0 is allowed: a planned
  // rest stretch is a legitimate phase, it just adds no study minutes.
  return Math.min(MAX_HOURS_PER_DAY, Math.max(0, Math.round(n * 4) / 4));
}

function cleanFocus(value: unknown): PlanFocus {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return (PLAN_FOCI as readonly string[]).includes(v) ? (v as PlanFocus) : 'balanced';
}

/**
 * Validate and normalize raw phases from the AI, an import file, or the
 * proposal editor. Invalid entries drop out; overlaps trim forward so no
 * day is ever double-counted; the result is sorted and capped.
 */
export function sanitizePlanPhases(raw: unknown, options: SanitizeOptions = {}): PlanPhase[] {
  if (!Array.isArray(raw)) return [];
  const today = isISODate(options.today) ? options.today : null;
  const horizon = isISODate(options.mftDate)
    ? options.mftDate
    : today
      ? addDaysISO(today, 180)
      : null;

  const cleaned: PlanPhase[] = [];
  for (const entry of raw.slice(0, MAX_PLAN_PHASES * 2)) {
    if (!entry || typeof entry !== 'object') continue;
    const e = entry as Record<string, unknown>;
    if (!isISODate(e.start) || !isISODate(e.end)) continue;
    const hours = cleanHours(e.hoursPerDay);
    if (hours === null) continue;
    let start = e.start;
    let end = e.end;
    if (today && start < today) start = today;
    if (horizon && end > horizon) end = horizon;
    if (end < start) continue;
    cleaned.push({
      label: cleanLabel(e.label, 'Study phase'),
      start,
      end,
      hoursPerDay: hours,
      focus: cleanFocus(e.focus),
    });
  }

  cleaned.sort((a, b) => a.start.localeCompare(b.start) || a.end.localeCompare(b.end));
  const result: PlanPhase[] = [];
  for (const phase of cleaned) {
    const prev = result[result.length - 1];
    const start = prev && phase.start <= prev.end ? addDaysISO(prev.end, 1) : phase.start;
    if (phase.end < start) continue;
    result.push({ ...phase, start });
    if (result.length >= MAX_PLAN_PHASES) break;
  }
  return result;
}

/** Parse an AI plan proposal payload; null when it is not usable. */
export function parsePlanProposal(data: unknown, options: SanitizeOptions = {}): PlanProposal | null {
  if (!data || typeof data !== 'object') return null;
  const root = data as Record<string, unknown>;
  const plan = (root.plan && typeof root.plan === 'object' ? root.plan : root) as Record<string, unknown>;
  const phases = sanitizePlanPhases(plan.phases, options);
  if (phases.length === 0) return null;
  const explanation = typeof plan.explanation === 'string'
    ? plan.explanation.trim().replace(/\s+/g, ' ').slice(0, 600)
    : '';
  return { phases, explanation };
}

/** The phase covering a day, or null on a gap/default day. */
export function phaseForDate(phases: PlanPhase[] | undefined, day: string): PlanPhase | null {
  if (!phases) return null;
  return phases.find((p) => day >= p.start && day <= p.end) ?? null;
}

/** Chunks a day at this many hours, as a range from the per-chunk estimate. */
export function chunksPerDayForHours(hoursPerDay: number): [number, number] {
  const minutes = Math.max(0, hoursPerDay) * 60;
  const [lo, hi] = PHASE_MINUTES_PER_CHUNK;
  return [Math.floor(minutes / hi), Math.floor(minutes / lo)];
}

/**
 * Chunks that fit in a planned study day at the midpoint estimate
 * (6.5 minutes a chunk, about 9.2 an hour): 0.5h holds 5, 2.5h
 * holds 23. This is a physical capacity, not an arbitrary cap.
 */
export function chunkCapacityForHours(hoursPerDay: number): number {
  if (hoursPerDay <= 0) return 0;
  return Math.max(1, Math.round((hoursPerDay * 60) / MID_MINUTES_PER_CHUNK));
}

/** No-plan default quest target: a sane daily finish line. */
export const DEFAULT_QUEST_LEARN_TARGET = 5;
export function learnTargetForHours(hoursPerDay: number): number {
  if (hoursPerDay <= 0) return 0;
  return Math.max(1, Math.round(hoursPerDay * 3.2));
}

export interface QuestLearnTarget {
  target: number;
  /** Today's weighted share of remaining chunks under the plan. */
  share: number;
  /** Chunks today's planned hours can hold at a realistic pace. */
  capacity: number;
  /** True when the share exceeds capacity: plan hours are short. */
  capacityBound: boolean;
  /** Total planned hours today through the finish-by horizon. */
  plannedHours: number;
}

/**
 * Today's Learn target from the learner's own plan. With applied
 * phases, today owes its weighted share of the remaining chunks:
 * remaining x today's hours / all planned hours through the
 * finish-by day (test date minus buffer, or the last phase end).
 * A light day owes little, a heavy day owes a lot, with no arbitrary
 * cap: an intense 2.5-hour phase can ask well over 8. The only bound
 * is physical: the target never exceeds what today's planned hours
 * hold at a realistic chunk pace. When the share exceeds that
 * capacity the plan's hours are simply short of finishing
 * everything, and the pace feedback says so honestly instead of
 * asking for chunks that cannot fit in the day. Without a plan the
 * target is the default 5.
 */
export function questLearnTarget(input: {
  /** Remaining chunks at the start of today (done-today included). */
  remainingChunks: number;
  phases?: PlanPhase[];
  defaultHours: number;
  today: string;
  mftDate?: string | null;
  bufferDays?: number;
}): QuestLearnTarget {
  const { remainingChunks, phases, defaultHours, today } = input;
  const hoursOn = (day: string) => {
    const phase = phaseForDate(phases, day);
    return phase ? phase.hoursPerDay : defaultHours;
  };
  const todayHours = hoursOn(today);
  const capacity = chunkCapacityForHours(todayHours);
  if (remainingChunks <= 0 || todayHours <= 0) {
    return { target: 0, share: 0, capacity, capacityBound: false, plannedHours: 0 };
  }
  if (!phases || phases.length === 0) {
    const target = Math.min(DEFAULT_QUEST_LEARN_TARGET, remainingChunks);
    return { target, share: target, capacity, capacityBound: false, plannedHours: 0 };
  }
  const bufferDays = input.bufferDays ?? BUFFER_TARGET_DAYS;
  const horizon = isISODate(input.mftDate)
    ? addDaysISO(input.mftDate, -bufferDays)
    : phases[phases.length - 1].end;
  const lastDay = horizon >= today ? horizon : today;
  let plannedHours = 0;
  for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
    plannedHours += hoursOn(day);
  }
  const share = plannedHours > 0
    ? Math.ceil((remainingChunks * todayHours) / plannedHours)
    : remainingChunks;
  const target = Math.min(share, capacity, remainingChunks);
  return {
    target: Math.max(1, target),
    share,
    capacity,
    capacityBound: share > capacity,
    plannedHours: Math.round(plannedHours * 10) / 10,
  };
}

/** Review items asked per day at most, so the queue never becomes debt. */
export const REVIEW_QUEST_CAP = 3;

export interface PhaseProjection {
  /** Projected finish window [earliest, latest] as ISO days. */
  finishWindow: [string, string];
  /** Study days from today until finishing, range. */
  daysToFinish: [number, number];
  /** Days between finishing and the MFT; negative means short. Null w/o date. */
  bufferDays: [number, number] | null;
  /** Total planned study hours from today through the last phase. */
  plannedHours: number;
  /** True when even the slow end of the estimate finishes by the MFT. */
  finishesByMft: boolean | null;
}

/**
 * Honest finish projection across phases. Each day contributes its
 * phase's hours (gap days contribute the default effort). After the last
 * phase ends, the projection continues at the last phase's pace, or the
 * default effort when that pace is zero, so an insufficient plan still
 * gets a real finish date instead of a shrug.
 */
export function projectPhases(
  remainingChunks: number,
  phases: PlanPhase[],
  today: string,
  mftDate: string | null,
  defaultHours: number,
): PhaseProjection {
  const [lo, hi] = PHASE_MINUTES_PER_CHUNK;
  const minutesNeeded: [number, number] = [remainingChunks * lo, remainingChunks * hi];
  const lastPhase = phases[phases.length - 1];
  const tailHours = lastPhase && lastPhase.hoursPerDay > 0 ? lastPhase.hoursPerDay : defaultHours;

  const finishFor = (minutes: number): { day: string; days: number } => {
    if (minutes <= 0) return { day: today, days: 0 };
    let remaining = minutes;
    for (let offset = 0; offset < 730; offset += 1) {
      const day = addDaysISO(today, offset);
      const phase = phaseForDate(phases, day);
      const hours = phase
        ? phase.hoursPerDay
        : lastPhase && day > lastPhase.end
          ? tailHours
          : defaultHours;
      remaining -= hours * 60;
      if (remaining <= 0) return { day, days: offset + 1 };
    }
    return { day: addDaysISO(today, 730), days: 730 };
  };

  const fast = finishFor(minutesNeeded[0]);
  const slow = finishFor(minutesNeeded[1]);

  let plannedMinutes = 0;
  if (lastPhase) {
    for (let day = today; day <= lastPhase.end; day = addDaysISO(day, 1)) {
      const phase = phaseForDate(phases, day);
      plannedMinutes += (phase ? phase.hoursPerDay : defaultHours) * 60;
    }
  }

  return {
    finishWindow: [fast.day, slow.day],
    daysToFinish: [fast.days, slow.days],
    bufferDays: mftDate
      ? [diffDaysISO(slow.day, mftDate), diffDaysISO(fast.day, mftDate)]
      : null,
    plannedHours: Math.round((plannedMinutes / 60) * 10) / 10,
    finishesByMft: mftDate ? slow.day <= mftDate : null,
  };
}

/** Plain-words buffer label; never a bare negative range. */
export function bufferLabel(buffer: [number, number] | null): string {
  if (!buffer) return 'Set a date to see your review buffer';
  const [low, high] = buffer;
  if (low >= 0) return `${low}–${high} days spare for review`;
  if (high < 0) return `${Math.abs(high)}–${Math.abs(low)} days short of finishing`;
  return `${Math.abs(low)} days short to ${high} days spare`;
}


export interface FinishPace {
  /** Day every chunk should be done by, keeping the buffer spare. */
  finishBy: string;
  bufferDays: number;
  /** Study days from today through finishBy, inclusive. */
  studyDays: number;
  /** Average new chunks a day needed across those days. */
  requiredPerDay: number;
  /** Today's quest Learn target: weighted plan share, capacity-bound. */
  todayTarget: number;
  /** Today's weighted share before the capacity bound. */
  todayShare: number;
  /** Chunks today's planned hours hold at a realistic pace. */
  todayCapacity: number;
  /** True when the share exceeds capacity: planned hours are short. */
  capacityBound: boolean;
  /** Planned chunk capacity through finishBy at the midpoint estimate. */
  plannedCapacity: number;
  /** True when planned hours cover the remaining chunks with buffer. */
  onPace: boolean;
  /** Average hours a day the finish-everything goal actually needs. */
  requiredHoursPerDay: number;
}

/**
 * Pace needed to finish every remaining chunk with buffer days spare
 * before the MFT: required chunks a day, whether planned hours cover
 * the work, and the hours a day the goal needs. Today's quest target
 * is today's weighted share of that work under the applied plan
 * (see questLearnTarget), bounded only by what today's planned
 * hours physically hold; when the share exceeds capacity, the pace
 * feedback says the hours are short. Null without an MFT date.
 */
export function finishPace(input: {
  remainingChunks: number;
  /** Remaining at start of today, for a stable target; defaults above. */
  remainingAtDayStart?: number;
  phases?: PlanPhase[];
  defaultHours: number;
  today: string;
  mftDate?: string | null;
  bufferDays?: number;
}): FinishPace | null {
  const { remainingChunks, phases, defaultHours, today } = input;
  if (!isISODate(input.mftDate) || input.mftDate < today) return null;
  const bufferDays = input.bufferDays ?? BUFFER_TARGET_DAYS;
  const finishBy = addDaysISO(input.mftDate, -bufferDays);
  const lastStudyDay = finishBy >= today ? finishBy : today;
  const hoursOn = (day: string) => {
    const phase = phaseForDate(phases, day);
    return phase ? phase.hoursPerDay : defaultHours;
  };
  let plannedMinutes = 0;
  let studyDays = 0;
  for (let day = today; day <= lastStudyDay; day = addDaysISO(day, 1)) {
    plannedMinutes += hoursOn(day) * 60;
    studyDays += 1;
  }
  const plannedCapacity = plannedMinutes / MID_MINUTES_PER_CHUNK;
  const quest = questLearnTarget({
    remainingChunks: input.remainingAtDayStart ?? remainingChunks,
    phases,
    defaultHours,
    today,
    mftDate: input.mftDate,
    bufferDays,
  });
  return {
    finishBy,
    bufferDays,
    studyDays,
    requiredPerDay: studyDays > 0 ? Math.ceil(remainingChunks / studyDays) : remainingChunks,
    todayTarget: quest.target,
    todayShare: quest.share,
    todayCapacity: quest.capacity,
    capacityBound: quest.capacityBound,
    plannedCapacity: Math.floor(plannedCapacity),
    onPace: plannedCapacity >= remainingChunks,
    requiredHoursPerDay:
      studyDays > 0
        ? Math.round(((remainingChunks * MID_MINUTES_PER_CHUNK) / 60 / studyDays) * 10) / 10
        : 0,
  };
}
