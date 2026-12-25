import type { PlanFocus, PlanPhase } from './types';

/**
 * Personalized study-plan phases: pure validation and pacing math.
 *
 * Plans are written in chunks per day, never estimated study time.
 * Chunks vary too much for a minutes-per-chunk promise to be honest,
 * while a chunk count is something the learner directly controls.
 * The AI only proposes phases; sanitizePlanPhases validates every
 * proposal, import, and edit before it can be applied.
 */

export const PLAN_FOCI: readonly PlanFocus[] = ['interview', 'mft', 'balanced', 'light'];
export const MAX_PLAN_PHASES = 8;
export const MAX_CHUNKS_PER_DAY = 60;
export const DEFAULT_CHUNKS_PER_DAY = 5;
/** Days kept spare before the test for review and simulation. */
export const BUFFER_TARGET_DAYS = 3;

export interface PlanProposal {
  phases: PlanPhase[];
  explanation: string;
}

export interface SanitizeOptions {
  today?: string;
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

/**
 * One-time migration for plans saved when phases were written in
 * hours. This preserves the old plan's relative intensity as chunk
 * counts (0.5 becomes 5, 2.5 becomes 23); it is not used for any new
 * projection or displayed time estimate.
 */
export function chunksFromLegacyHours(hours: number): number {
  if (!Number.isFinite(hours) || hours <= 0) return 0;
  return Math.min(MAX_CHUNKS_PER_DAY, Math.max(1, Math.round(hours * 9.2)));
}

function cleanChunksPerDay(entry: Record<string, unknown>): number | null {
  const raw = entry.chunksPerDay ?? entry.chunks ?? entry.dailyChunks;
  if (raw !== undefined && raw !== null && raw !== '') {
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(n)) return null;
    return Math.min(MAX_CHUNKS_PER_DAY, Math.max(0, Math.round(n)));
  }
  const legacy = entry.hoursPerDay ?? entry.hours ?? entry.dailyHours;
  if (legacy === undefined || legacy === null || legacy === '') return null;
  const hours = typeof legacy === 'number' ? legacy : Number(legacy);
  if (!Number.isFinite(hours)) return null;
  return chunksFromLegacyHours(Math.min(6, Math.max(0, hours)));
}

function cleanFocus(value: unknown): PlanFocus {
  const v = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return (PLAN_FOCI as readonly string[]).includes(v) ? (v as PlanFocus) : 'balanced';
}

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
    const chunksPerDay = cleanChunksPerDay(e);
    if (chunksPerDay === null) continue;
    let start = e.start;
    let end = e.end;
    if (today && start < today) start = today;
    if (horizon && end > horizon) end = horizon;
    if (end < start) continue;
    cleaned.push({
      label: cleanLabel(e.label, 'Study phase'),
      start,
      end,
      chunksPerDay,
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

export function phaseForDate(phases: PlanPhase[] | undefined, day: string): PlanPhase | null {
  if (!phases) return null;
  return phases.find((p) => day >= p.start && day <= p.end) ?? null;
}

function cleanDefaultChunks(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return DEFAULT_CHUNKS_PER_DAY;
  return Math.min(MAX_CHUNKS_PER_DAY, Math.max(1, Math.round(value)));
}

export interface QuestLearnTarget {
  target: number;
  /** Alias of target, kept for pace reporting. */
  share: number;
  /** Chunk count written in today's phase (or the default pace). */
  plannedToday: number;
  /** Total planned chunks from today through the finish-by horizon. */
  plannedChunks: number;
  /** Extra chunks added today to spread a shortfall over heavy days. */
  catchUpToday: number;
  /** Heavy days from today through the horizon, for spreading. */
  heavyDays: number;
}

export interface PlanBank {
  start: string;
  /** Actual minus planned chunks before today: positive is slack. */
  bankBeforeToday: number;
  /** Actual minus planned chunks through today. */
  bankAfterToday: number;
}

/**
 * Slack bank: how far ahead or behind the written plan the learner
 * is, in chunks. Extra chunks bank slack; missed chunks leave a
 * shortfall. The bank never lowers tomorrow's planned target: slack
 * pulls the projected finish earlier and eases the heavy stretch as
 * a whole, while a shortfall spreads over future heavy days.
 */
export function planBank(input: {
  phases?: PlanPhase[];
  defaultChunksPerDay: number;
  planCreatedOn?: string | null;
  doneDates: string[];
  today: string;
}): PlanBank {
  const { phases, today } = input;
  const defaultChunks = cleanDefaultChunks(input.defaultChunksPerDay);
  const hasPlan = Boolean(phases && phases.length > 0);
  let start = hasPlan && isISODate(input.planCreatedOn) ? input.planCreatedOn : today;
  if (start > today) start = today;
  if (diffDaysISO(start, today) > 730) start = addDaysISO(today, -730);
  const chunksOn = (day: string) => {
    const phase = phaseForDate(phases, day);
    return phase ? phase.chunksPerDay : defaultChunks;
  };
  let expectedBefore = 0;
  let expectedThrough = 0;
  for (let day = start; day <= today; day = addDaysISO(day, 1)) {
    expectedThrough += chunksOn(day);
    if (day < today) expectedBefore += chunksOn(day);
  }
  const actualBefore = input.doneDates.filter((d) => d >= start && d < today).length;
  const actualThrough = input.doneDates.filter((d) => d >= start && d <= today).length;
  return {
    start,
    bankBeforeToday: actualBefore - expectedBefore,
    bankAfterToday: actualThrough - expectedThrough,
  };
}

/**
 * Today's Learn target: the planned phase count, kept as written.
 * Extra chunks do not lower it and a shortfall does not spike a light
 * day. Only a heavy day absorbs catch-up, spread evenly over the
 * heavy days left, so behind-ness is paid down where the plan is
 * already intense instead of tomorrow morning.
 */
export function questLearnTarget(input: {
  remainingChunks: number;
  phases?: PlanPhase[];
  defaultChunksPerDay: number;
  today: string;
  mftDate?: string | null;
  bufferDays?: number;
  bankBeforeToday?: number;
}): QuestLearnTarget {
  const { remainingChunks, phases, today } = input;
  const defaultChunks = cleanDefaultChunks(input.defaultChunksPerDay);
  const chunksOn = (day: string) => {
    const phase = phaseForDate(phases, day);
    return phase ? phase.chunksPerDay : defaultChunks;
  };
  const plannedToday = chunksOn(today);
  if (remainingChunks <= 0 || plannedToday <= 0) {
    return { target: 0, share: 0, plannedToday, plannedChunks: 0, catchUpToday: 0, heavyDays: 0 };
  }
  if (!phases || phases.length === 0) {
    const target = Math.min(defaultChunks, remainingChunks);
    return { target, share: target, plannedToday, plannedChunks: 0, catchUpToday: 0, heavyDays: 0 };
  }
  const bufferDays = input.bufferDays ?? BUFFER_TARGET_DAYS;
  const horizon = isISODate(input.mftDate)
    ? addDaysISO(input.mftDate, -bufferDays)
    : phases[phases.length - 1].end;
  const lastDay = horizon >= today ? horizon : today;
  let plannedChunks = 0;
  let maxChunks = 0;
  for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
    plannedChunks += chunksOn(day);
    maxChunks = Math.max(maxChunks, chunksOn(day));
  }
  let heavyDays = 0;
  for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
    if (maxChunks > 0 && chunksOn(day) === maxChunks) heavyDays += 1;
  }
  const bank = input.bankBeforeToday ?? 0;
  const catchUpToday =
    bank < 0 && plannedToday === maxChunks && heavyDays > 0
      ? Math.ceil(-bank / heavyDays)
      : 0;
  const target = Math.min(plannedToday + catchUpToday, remainingChunks);
  return {
    target: Math.max(1, target),
    share: Math.max(1, target),
    plannedToday,
    plannedChunks,
    catchUpToday,
    heavyDays,
  };
}

export const REVIEW_QUEST_CAP = 3;

export interface PhaseProjection {
  finishDate: string;
  daysToFinish: number;
  /** Days between finishing and the test; negative means late. */
  bufferDays: number | null;
  /** Planned chunks from today through the last phase. */
  plannedChunks: number;
  finishesByMft: boolean | null;
}

/**
 * Exact chunk-count projection across phases. Gap days use the
 * default pace. After the last phase, the last positive phase pace
 * continues (or the default), so an insufficient plan still gets a
 * real finish date.
 */
export function projectPhases(
  remainingChunks: number,
  phases: PlanPhase[],
  today: string,
  mftDate: string | null,
  defaultChunksPerDay: number,
): PhaseProjection {
  const defaultChunks = cleanDefaultChunks(defaultChunksPerDay);
  const lastPhase = phases[phases.length - 1];
  const tailChunks = lastPhase && lastPhase.chunksPerDay > 0
    ? lastPhase.chunksPerDay
    : defaultChunks;

  let remaining = remainingChunks;
  let finishDate = today;
  let daysToFinish = 0;
  if (remaining > 0) {
    for (let offset = 0; offset < 730; offset += 1) {
      const day = addDaysISO(today, offset);
      const phase = phaseForDate(phases, day);
      const chunks = phase
        ? phase.chunksPerDay
        : lastPhase && day > lastPhase.end
          ? tailChunks
          : defaultChunks;
      remaining -= chunks;
      if (remaining <= 0) {
        finishDate = day;
        daysToFinish = offset + 1;
        break;
      }
      if (offset === 729) {
        finishDate = day;
        daysToFinish = offset + 1;
      }
    }
  }

  let plannedChunks = 0;
  if (lastPhase) {
    for (let day = today; day <= lastPhase.end; day = addDaysISO(day, 1)) {
      const phase = phaseForDate(phases, day);
      plannedChunks += phase ? phase.chunksPerDay : defaultChunks;
    }
  }

  return {
    finishDate,
    daysToFinish,
    bufferDays: mftDate ? diffDaysISO(finishDate, mftDate) : null,
    plannedChunks,
    finishesByMft: mftDate ? finishDate <= mftDate : null,
  };
}

export function bufferLabel(buffer: number | null): string {
  if (buffer === null) return 'Set a date to see your review buffer';
  if (buffer >= 0) return `${buffer} day${buffer === 1 ? '' : 's'} spare for review`;
  const short = Math.abs(buffer);
  return `${short} day${short === 1 ? '' : 's'} short of finishing`;
}

export interface FinishPace {
  finishBy: string;
  bufferDays: number;
  studyDays: number;
  requiredPerDay: number;
  todayTarget: number;
  todayShare: number;
  plannedToday: number;
  plannedChunks: number;
  /** Planned chunks minus remaining chunks through finishBy. */
  surplusChunks: number;
  onPace: boolean;
}

/**
 * Pace needed to finish every chunk with buffer days spare. The
 * plan's chunk total through finishBy is compared directly with the
 * remaining chunk count; no duration estimate enters the math.
 */
export function finishPace(input: {
  remainingChunks: number;
  remainingAtDayStart?: number;
  bankBeforeToday?: number;
  phases?: PlanPhase[];
  defaultChunksPerDay: number;
  today: string;
  mftDate?: string | null;
  bufferDays?: number;
}): FinishPace | null {
  const { remainingChunks, phases, today } = input;
  if (!isISODate(input.mftDate) || input.mftDate < today) return null;
  const defaultChunks = cleanDefaultChunks(input.defaultChunksPerDay);
  const bufferDays = input.bufferDays ?? BUFFER_TARGET_DAYS;
  const finishBy = addDaysISO(input.mftDate, -bufferDays);
  const lastStudyDay = finishBy >= today ? finishBy : today;
  const chunksOn = (day: string) => {
    const phase = phaseForDate(phases, day);
    return phase ? phase.chunksPerDay : defaultChunks;
  };
  let plannedChunks = 0;
  let studyDays = 0;
  for (let day = today; day <= lastStudyDay; day = addDaysISO(day, 1)) {
    plannedChunks += chunksOn(day);
    studyDays += 1;
  }
  const quest = questLearnTarget({
    remainingChunks: input.remainingAtDayStart ?? remainingChunks,
    phases,
    defaultChunksPerDay: defaultChunks,
    today,
    mftDate: input.mftDate,
    bufferDays,
    bankBeforeToday: input.bankBeforeToday,
  });
  return {
    finishBy,
    bufferDays,
    studyDays,
    requiredPerDay: studyDays > 0 ? Math.ceil(remainingChunks / studyDays) : remainingChunks,
    todayTarget: quest.target,
    todayShare: quest.share,
    plannedToday: quest.plannedToday,
    plannedChunks,
    surplusChunks: plannedChunks - remainingChunks,
    onPace: plannedChunks >= remainingChunks,
  };
}
