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
  /** Deterministic total math for an AI proposal, when computed. */
  math?: PlanProposalMath;
  /** True when validation changed dates or daily counts to make the math work. */
  adjusted?: boolean;
}

export interface PlanPhaseMath {
  phase: PlanPhase;
  /** Days of this phase counted through the finish-by date. */
  days: number;
  /** days × chunksPerDay. */
  totalChunks: number;
  eventDay: boolean;
}

export interface PlanProposalMath {
  finishBy: string;
  bufferDays: number;
  remainingChunks: number;
  totalChunks: number;
  surplusChunks: number;
  shortfallChunks: number;
  finishAll: boolean;
  coversRemaining: boolean;
  phaseTotals: PlanPhaseMath[];
}

export interface PlanProposalInput {
  today: string;
  mftDate?: string | null;
  remainingChunks: number;
  defaultChunksPerDay: number;
  interviewDate?: string | null;
  note?: string;
  finishAll?: boolean;
  bufferDays?: number;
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


function normalizedNote(note: string | undefined): string {
  return (note ?? '').toLowerCase().replace(/[’]/g, "'");
}

/** A stated daily cap is an explicit instruction not to raise counts past it. */
export function explicitPlanCap(note: string | undefined): number | null {
  const text = normalizedNote(note);
  const match = text.match(
    /\b(?:exactly|max(?:imum)?|at most|no more than|not more than|keep (?:it|them|days?) (?:to|at|under)|under|cap(?:ped)? at)\s+(\d{1,2})\s+chunks?\s*(?:a day|per day|\/day|daily)?\b/,
  );
  if (!match) return null;
  const cap = Number(match[1]);
  return Number.isFinite(cap) ? Math.min(MAX_CHUNKS_PER_DAY, Math.max(0, cap)) : null;
}

/**
 * Finishing every chunk is the default goal. Only an explicit request
 * not to finish everything, to cover only part of the material, or to
 * cap the daily count turns that goal off.
 */
export function planNoteOptsOutOfFinishAll(note: string | undefined): boolean {
  const text = normalizedNote(note);
  if (!text) return false;
  if (explicitPlanCap(text) !== null) return true;
  return [
    /\b(?:do not|don't|dont|no need|not need|not necessary|not trying|not aiming|not required|don't have to|do not have to|not have to|not going to)\b[^.]{0,50}\b(?:finish|complete|cover)\b[^.]{0,40}\b(?:all|every|everything)\b/,
    /\b(?:not|no)\s+(?:every|all)\s+chunks?\b/,
    /\b(?:finish|cover|do)\s+(?:only|just)\b/,
    /\bonly\s+(?:the\s+)?(?:interview core|core topics|core material|some topics|some chunks)\b/,
    /\b(?:skip|leave|drop)\s+(?:some|the rest|mft-only|the mft-only|remaining)\b/,
    /\beven if\b[^.]{0,50}\b(?:do not|don't|does not|doesn't|not)\s+(?:finish|cover)\b/,
  ].some((pattern) => pattern.test(text));
}

function proposalFinishBy(phases: PlanPhase[], input: PlanProposalInput, finishAll: boolean): {
  finishBy: string;
  bufferDays: number;
} {
  const today = isISODate(input.today) ? input.today : phases[0]?.start ?? '9999-12-31';
  const requestedBuffer = Math.max(0, Math.round(input.bufferDays ?? BUFFER_TARGET_DAYS));
  if (isISODate(input.mftDate) && input.mftDate >= today) {
    if (!finishAll) {
      const finishBy = input.mftDate > today ? addDaysISO(input.mftDate, -1) : today;
      return { finishBy, bufferDays: Math.max(0, diffDaysISO(finishBy, input.mftDate)) };
    }
    const candidate = addDaysISO(input.mftDate, -requestedBuffer);
    const finishBy = candidate >= today ? candidate : today;
    return { finishBy, bufferDays: Math.max(0, diffDaysISO(finishBy, input.mftDate)) };
  }
  const lastEnd = phases.reduce((last, phase) => (phase.end > last ? phase.end : last), today);
  return { finishBy: lastEnd >= today ? lastEnd : today, bufferDays: requestedBuffer };
}

function countedPhaseDays(phase: PlanPhase, today: string, finishBy: string): number {
  const start = phase.start < today ? today : phase.start;
  const end = phase.end > finishBy ? finishBy : phase.end;
  return end < start ? 0 : diffDaysISO(start, end) + 1;
}

function isEventPhase(phase: PlanPhase, interviewDate?: string | null): boolean {
  if (interviewDate && phase.start === interviewDate && phase.end === interviewDate) return true;
  if (phase.start !== phase.end) return false;
  const label = phase.label.toLowerCase();
  if (/\b(before|until|after)\b/.test(label)) return false;
  return /\b(interview|exam|final|test|event|appointment|presentation)\b/.test(label);
}

/** Exact proposal math: every phase subtotal and the counted total. */
export function planProposalMath(
  phases: PlanPhase[],
  input: PlanProposalInput,
): PlanProposalMath {
  const finishAll = input.finishAll ?? !planNoteOptsOutOfFinishAll(input.note);
  const { finishBy, bufferDays } = proposalFinishBy(phases, input, finishAll);
  const today = isISODate(input.today) ? input.today : phases[0]?.start ?? finishBy;
  const remainingChunks = Math.max(0, Math.round(input.remainingChunks || 0));
  const phaseTotals = phases.map((phase) => {
    const days = countedPhaseDays(phase, today, finishBy);
    return {
      phase,
      days,
      totalChunks: days * phase.chunksPerDay,
      eventDay: isEventPhase(phase, input.interviewDate),
    };
  });
  const totalChunks = phaseTotals.reduce((sum, item) => sum + item.totalChunks, 0);
  return {
    finishBy,
    bufferDays,
    remainingChunks,
    totalChunks,
    surplusChunks: Math.max(0, totalChunks - remainingChunks),
    shortfallChunks: Math.max(0, remainingChunks - totalChunks),
    finishAll,
    coversRemaining: totalChunks >= remainingChunks,
    phaseTotals,
  };
}

function mergeAdjacentPhases(phases: PlanPhase[]): PlanPhase[] {
  const result = phases.map((phase) => ({ ...phase }));
  while (result.length > MAX_PLAN_PHASES) {
    let mergeAt = -1;
    for (let i = 0; i < result.length - 1; i += 1) {
      const a = result[i];
      const b = result[i + 1];
      if (a.focus === b.focus && a.chunksPerDay === b.chunksPerDay) {
        mergeAt = i;
        break;
      }
    }
    if (mergeAt < 0) {
      // Merge the shortest adjacent pair, preserving its chunk total
      // by rounding the combined daily count up.
      let shortest = Number.POSITIVE_INFINITY;
      for (let i = 0; i < result.length - 1; i += 1) {
        const days = diffDaysISO(result[i].start, result[i + 1].end) + 1;
        if (days < shortest) {
          shortest = days;
          mergeAt = i;
        }
      }
    }
    const a = result[mergeAt];
    const b = result[mergeAt + 1];
    const days = diffDaysISO(a.start, b.end) + 1;
    const total = (diffDaysISO(a.start, a.end) + 1) * a.chunksPerDay
      + (diffDaysISO(b.start, b.end) + 1) * b.chunksPerDay;
    result.splice(mergeAt, 2, {
      label: a.label,
      start: a.start,
      end: b.end,
      chunksPerDay: Math.min(MAX_CHUNKS_PER_DAY, Math.ceil(total / days)),
      focus: a.focus === b.focus ? a.focus : 'balanced',
    });
  }
  return result;
}

function cleanAdjustedExplanation(
  explanation: string,
  math: PlanProposalMath,
  adjusted: boolean,
): string {
  if (!adjusted) return explanation;
  const kept = explanation
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !/\b\d+\s+chunks?\s*(?:a day|per day|\/day)\b/i.test(sentence))
    .filter((sentence) => !/\b(?:total|cover|finish(?:es|ing)? every|short of)\b[^.]*\b\d+\b/i.test(sentence))
    .join(' ')
    .trim();
  const mathSentence = math.coversRemaining
    ? `This plan totals ${math.totalChunks} chunks and covers all ${math.remainingChunks} remaining chunks by the finish date, with ${math.bufferDays} days spare.`
    : `This plan totals ${math.totalChunks} of ${math.remainingChunks} remaining chunks by the finish date.`;
  return [kept, mathSentence].filter(Boolean).join(' ').slice(0, 900);
}

/**
 * Validate an AI proposal deterministically. The model chooses the
 * shape (light and heavy stretches, focus, event dates); this code
 * owns the arithmetic. Unless the learner explicitly opted out, it
 * clips the plan to the finish-by date (test date minus buffer),
 * fills gaps, keeps an interview/event day light, and raises the
 * non-light daily counts until the phase total covers every
 * remaining chunk. Light and rest days keep their written counts
 * whenever the heavy days can cover the rest.
 */
export function adjustPlanProposal(
  proposal: PlanProposal,
  input: PlanProposalInput,
): PlanProposal {
  const today = isISODate(input.today) ? input.today : proposal.phases[0]?.start;
  if (!today || proposal.phases.length === 0) return proposal;
  const finishAll = input.finishAll ?? !planNoteOptsOutOfFinishAll(input.note);
  const cap = explicitPlanCap(input.note) ?? MAX_CHUNKS_PER_DAY;
  const defaultChunks = cleanDefaultChunks(input.defaultChunksPerDay);
  const { finishBy } = proposalFinishBy(proposal.phases, input, finishAll);

  let phases = proposal.phases
    .map((phase) => ({
      ...phase,
      start: phase.start < today ? today : phase.start,
      end: phase.end > finishBy ? finishBy : phase.end,
      chunksPerDay: Math.min(cap, Math.max(0, Math.round(phase.chunksPerDay))),
    }))
    .filter((phase) => phase.end >= phase.start)
    .sort((a, b) => a.start.localeCompare(b.start));

  // Fill uncovered days explicitly so phase subtotals sum to the total.
  const filled: PlanPhase[] = [];
  let cursor = today;
  for (const phase of phases) {
    if (phase.start > cursor) {
      filled.push({
        label: 'Steady stretch',
        start: cursor,
        end: addDaysISO(phase.start, -1),
        chunksPerDay: Math.min(cap, defaultChunks),
        focus: 'balanced',
      });
    }
    const start = phase.start < cursor ? cursor : phase.start;
    if (phase.end >= start) filled.push({ ...phase, start });
    cursor = addDaysISO(phase.end, 1);
  }
  if (cursor <= finishBy) {
    filled.push({
      label: 'Steady stretch',
      start: cursor,
      end: finishBy,
      chunksPerDay: Math.min(cap, defaultChunks),
      focus: 'balanced',
    });
  }
  phases = filled;

  // An interview/event day stays light, even inside a heavy phase.
  const eventLight = Math.max(1, Math.min(5, defaultChunks));
  const withEventDay: PlanPhase[] = [];
  for (const phase of phases) {
    const interviewDate = isISODate(input.interviewDate) ? input.interviewDate : null;
    if (interviewDate && interviewDate >= phase.start && interviewDate <= phase.end
      && !(phase.start === interviewDate && phase.end === interviewDate)) {
      if (phase.start < interviewDate) {
        withEventDay.push({ ...phase, end: addDaysISO(interviewDate, -1) });
      }
      withEventDay.push({
        label: 'Interview day',
        start: interviewDate,
        end: interviewDate,
        chunksPerDay: Math.min(phase.chunksPerDay, eventLight, cap),
        focus: 'light',
      });
      if (phase.end > interviewDate) {
        withEventDay.push({ ...phase, start: addDaysISO(interviewDate, 1) });
      }
    } else if (isEventPhase(phase, interviewDate)) {
      withEventDay.push({
        ...phase,
        chunksPerDay: Math.min(phase.chunksPerDay, eventLight, cap),
        focus: 'light',
      });
    } else {
      withEventDay.push(phase);
    }
  }
  phases = mergeAdjacentPhases(withEventDay);

  if (finishAll) {
    const total = () => phases.reduce(
      (sum, phase) => sum + countedPhaseDays(phase, today, finishBy) * phase.chunksPerDay,
      0,
    );
    const tiers: Array<(phase: PlanPhase) => boolean> = [
      (phase) => !isEventPhase(phase, input.interviewDate)
        && phase.focus !== 'light' && phase.chunksPerDay > 0,
      (phase) => !isEventPhase(phase, input.interviewDate)
        && phase.focus === 'light' && phase.chunksPerDay > 0,
      (phase) => !isEventPhase(phase, input.interviewDate) && phase.chunksPerDay === 0,
    ];
    for (const inTier of tiers) {
      let shortfall = Math.max(0, Math.round(input.remainingChunks || 0) - total());
      if (shortfall <= 0) break;
      const tier = phases.filter(inTier);
      const tierDays = tier.reduce(
        (sum, phase) => sum + countedPhaseDays(phase, today, finishBy),
        0,
      );
      if (tierDays <= 0) continue;
      // One uniform increase across the tier preserves the shape the
      // learner asked for: heavy stays heavier than balanced.
      const increase = Math.ceil(shortfall / tierDays);
      for (const phase of tier) {
        phase.chunksPerDay = Math.min(cap, phase.chunksPerDay + increase);
      }
      shortfall = Math.max(0, Math.round(input.remainingChunks || 0) - total());
      // Only a cap can leave a remainder after the uniform increase;
      // spend remaining headroom on the shortest phases first so the
      // overshoot stays as small as possible.
      while (shortfall > 0) {
        const candidates = tier
          .filter((phase) => phase.chunksPerDay < cap)
          .sort((a, b) => countedPhaseDays(a, today, finishBy)
            - countedPhaseDays(b, today, finishBy));
        if (candidates.length === 0) break;
        candidates[0].chunksPerDay += 1;
        shortfall = Math.max(0, Math.round(input.remainingChunks || 0) - total());
      }
    }
  }

  const math = planProposalMath(phases, { ...input, today, finishAll });
  const adjusted = JSON.stringify(phases) !== JSON.stringify(proposal.phases);
  return {
    phases,
    explanation: cleanAdjustedExplanation(proposal.explanation, math, adjusted),
    math,
    adjusted,
  };
}

/**
 * One-tap repair for an already-applied plan that falls short.
 * This is the same deterministic math as a new AI proposal, applied
 * to the learner's existing phases: shape, labels, focus, and dates
 * are preserved, light days keep their count while heavy days can
 * cover the rest, and an interview/event day stays light.
 * Nothing here applies the result; callers preview it first.
 */
export function fixAppliedPlan(
  phases: PlanPhase[],
  input: PlanProposalInput,
): PlanProposal {
  const fixed = adjustPlanProposal(
    { phases, explanation: '' },
    { ...input, finishAll: true, note: undefined },
  );
  const intro = fixed.math?.coversRemaining
    ? 'Same shape, updated to finish everything. Light days stay light.'
    : 'Same shape, updated as far as the daily limit allows.';
  return {
    ...fixed,
    explanation: [intro, fixed.explanation].filter(Boolean).join(' '),
  };
}

/**
 * The daily count heavy days need if light/event days stay light.
 * This is deliberately different from the flat average across every
 * study day: with light days preserved, heavy days must exceed it.
 */
export function requiredHeavyChunksPerDay(
  phases: PlanPhase[],
  input: PlanProposalInput,
): number | null {
  if (phases.length === 0) return null;
  const fixed = fixAppliedPlan(phases, input);
  const heavy = fixed.phases.filter(
    (phase) => phase.focus !== 'light' && !isEventPhase(phase, input.interviewDate),
  );
  if (heavy.length === 0) return null;
  return Math.max(...heavy.map((phase) => phase.chunksPerDay));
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
  /** Extra chunks added today, spread over heavy days. */
  catchUpToday: number;
  /** Heavy days from today through the horizon, for spreading. */
  heavyDays: number;
}

export interface PlanBank {
  start: string;
  /** Actual minus planned chunks before today. */
  bankBeforeToday: number;
  /** Actual minus planned chunks through today. */
  bankAfterToday: number;
}

/**
 * Plan balance in chunks: actual minus planned. Extra chunks pull
 * the projected finish earlier without lowering tomorrow's target;
 * chunks still to cover spread over future heavy days.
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
 * The written plan re-fitted to what is left: every study day from
 * today to the finish-by date is scaled by the same amount, so light
 * and heavy days keep their proportion. Extra work makes later days
 * smaller, missed work makes them bigger. Without a test date there
 * is nothing to fit to, so the plan stays as written.
 */
export function fitPlanToTest(input: {
  /** Chunks not yet done when today started. */
  remainingChunks: number;
  phases?: PlanPhase[];
  defaultChunksPerDay: number;
  today: string;
  mftDate?: string | null;
  bufferDays?: number;
}): { phases: PlanPhase[]; defaultChunksPerDay: number } {
  const phases = input.phases ?? [];
  const defaultChunks = cleanDefaultChunks(input.defaultChunksPerDay);
  const written = { phases, defaultChunksPerDay: defaultChunks };
  const { today, mftDate, remainingChunks } = input;
  if (!isISODate(mftDate) || mftDate <= today || remainingChunks <= 0) return written;
  const finishBy = addDaysISO(mftDate, -(input.bufferDays ?? BUFFER_TARGET_DAYS));
  // Inside the spare days, spread what is left up to the test itself.
  const lastDay = finishBy >= today ? finishBy : addDaysISO(mftDate, -1);
  let planned = 0;
  for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
    planned += phaseForDate(phases, day)?.chunksPerDay ?? defaultChunks;
  }
  if (planned <= 0) return written;
  const fit = (chunks: number) =>
    chunks <= 0 ? 0 : Math.min(MAX_CHUNKS_PER_DAY, Math.ceil((chunks * remainingChunks) / planned));
  return {
    phases: phases.map((phase) => ({ ...phase, chunksPerDay: fit(phase.chunksPerDay) })),
    defaultChunksPerDay: fit(defaultChunks),
  };
}

/**
 * Today's Learn target: today's share of what is left (see
 * fitPlanToTest). Callers pass the count from the start of the day, so
 * the finish line does not move while she is working.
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
  const chunksOn = (day: string) => phaseForDate(phases, day)?.chunksPerDay ?? defaultChunks;
  const plannedToday = chunksOn(today);
  if (remainingChunks <= 0 || plannedToday <= 0) {
    return { target: 0, share: 0, plannedToday, plannedChunks: 0, catchUpToday: 0, heavyDays: 0 };
  }
  const fitted = fitPlanToTest(input);
  const goal = phaseForDate(fitted.phases, today)?.chunksPerDay ?? fitted.defaultChunksPerDay;
  const target = Math.max(1, Math.min(goal, remainingChunks));
  let plannedChunks = 0;
  let maxChunks = 0;
  let heavyDays = 0;
  if (phases && phases.length > 0) {
    const horizon = isISODate(input.mftDate)
      ? addDaysISO(input.mftDate, -(input.bufferDays ?? BUFFER_TARGET_DAYS))
      : phases[phases.length - 1].end;
    const lastDay = horizon >= today ? horizon : today;
    for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
      plannedChunks += chunksOn(day);
      maxChunks = Math.max(maxChunks, chunksOn(day));
    }
    for (let day = today; day <= lastDay; day = addDaysISO(day, 1)) {
      if (maxChunks > 0 && chunksOn(day) === maxChunks) heavyDays += 1;
    }
  }
  return {
    target,
    share: target,
    plannedToday,
    plannedChunks,
    catchUpToday: Math.max(0, target - plannedToday),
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
  return `finish ${short} day${short === 1 ? '' : 's'} past the test date`;
}

export interface FinishPace {
  finishBy: string;
  bufferDays: number;
  studyDays: number;
  /** Flat average if every study day carried the same count. */
  requiredPerDay: number;
  /**
   * Heavy-day count needed when light/event days stay light.
   * Null with no applied phases or no heavy phase to carry a gap.
   */
  heavyRequiredPerDay: number | null;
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
  interviewDate?: string | null;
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
    heavyRequiredPerDay:
      phases && phases.length > 0 && plannedChunks < remainingChunks
        ? requiredHeavyChunksPerDay(phases, {
            today,
            mftDate: input.mftDate,
            remainingChunks,
            defaultChunksPerDay: defaultChunks,
            interviewDate: input.interviewDate ?? null,
            bufferDays,
          })
        : null,
    todayTarget: quest.target,
    todayShare: quest.share,
    plannedToday: quest.plannedToday,
    plannedChunks,
    surplusChunks: plannedChunks - remainingChunks,
    onPace: plannedChunks >= remainingChunks,
  };
}
