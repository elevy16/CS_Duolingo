import type { PlanPhase } from './types';
import { addDaysISO, diffDaysISO } from './planPhases';

/**
 * The plan as a horizontal trail: colored stretches for each phase,
 * milestone pins for the dates the learner set, a you-are-here marker,
 * and a visible gap stretch when the plan schedules fewer chunks than
 * remain. Pure geometry in percentages, so the view stays dumb.
 */
export interface TrailSegment {
  key: string;
  label: string;
  start: string;
  end: string;
  chunksPerDay: number | null;
  focus: string;
  leftPct: number;
  widthPct: number;
  kind: 'phase' | 'buffer' | 'gap';
}

export interface TrailMilestone {
  key: 'start' | 'today' | 'interview' | 'finish-by' | 'mft';
  label: string;
  date: string;
  leftPct: number;
}

export interface PlanTrail {
  start: string;
  end: string;
  segments: TrailSegment[];
  milestones: TrailMilestone[];
  donePct: number;
  gapChunks: number;
}

export function buildPlanTrail(input: {
  today: string;
  phases: PlanPhase[];
  defaultChunksPerDay: number;
  projectionFinish: string;
  mftDate: string | null;
  interviewDate: string | null;
  finishBy: string | null;
  doneChunks: number;
  totalChunks: number;
  remainingChunks: number;
  plannedChunks: number | null;
}): PlanTrail {
  const phaseStarts = input.phases.map((p) => p.start);
  const phaseEnds = input.phases.map((p) => p.end);
  const start = [input.today, ...phaseStarts].sort()[0];
  const endCandidates = [
    // With a test date, scale the trail to the test, not to a far-off
    // projected finish: otherwise every stretch shrinks to an
    // unlabeled sliver and finish/test icons pile up at the left.
    ...(input.mftDate ? [] : [input.projectionFinish]),
    ...phaseEnds,
    ...(input.mftDate ? [input.mftDate] : []),
    ...(input.interviewDate ? [input.interviewDate] : []),
  ].sort();
  let end = endCandidates[endCandidates.length - 1];
  if (end <= start) end = addDaysISO(start, 1);
  const span = Math.max(1, diffDaysISO(start, end));
  const pct = (date: string) =>
    Math.min(100, Math.max(0, (diffDaysISO(start, date) / span) * 100));

  const gapChunks =
    input.plannedChunks !== null
      ? Math.max(0, input.remainingChunks - input.plannedChunks)
      : 0;

  const raw: Omit<TrailSegment, 'leftPct' | 'widthPct'>[] =
    input.phases.length > 0
      ? input.phases.map((phase, i) => ({
          key: `phase-${i}-${phase.start}`,
          label: phase.label,
          start: phase.start,
          end: phase.end,
          chunksPerDay: phase.chunksPerDay,
          focus: phase.focus,
          kind: 'phase' as const,
        }))
      : [
          {
            key: 'default',
            label: 'Default pace',
            start: input.today,
            end: input.finishBy ?? input.projectionFinish,
            chunksPerDay: input.defaultChunksPerDay,
            focus: 'balanced',
            kind: 'phase' as const,
          },
        ];

  // The stretch between finish-by and the test is buffer when the plan
  // covers everything, and a visible gap when it falls short.
  if (input.mftDate && input.finishBy && input.finishBy < input.mftDate) {
    raw.push({
      key: gapChunks > 0 ? 'gap' : 'buffer',
      label: gapChunks > 0 ? `Gap: ${gapChunks} chunks short` : 'Buffer',
      start: input.finishBy,
      end: input.mftDate,
      chunksPerDay: null,
      focus: gapChunks > 0 ? 'gap' : 'buffer',
      kind: gapChunks > 0 ? 'gap' : 'buffer',
    });
  }

  const segments: TrailSegment[] = raw.map((segment) => {
    const leftPct = pct(segment.start);
    const rightPct = pct(addDaysISO(segment.end, 1));
    return {
      ...segment,
      leftPct,
      widthPct: Math.max(1.5, Math.min(100 - leftPct, rightPct - leftPct)),
    };
  });

  const milestones: TrailMilestone[] = [
    ...(start < input.today
      ? [{ key: 'start' as const, label: 'Start', date: start, leftPct: 0 }]
      : []),
    { key: 'today', label: 'Today', date: input.today, leftPct: pct(input.today) },
    ...(input.interviewDate
      ? [{ key: 'interview' as const, label: 'Interview', date: input.interviewDate, leftPct: pct(input.interviewDate) }]
      : []),
    ...(input.finishBy
      ? [{ key: 'finish-by' as const, label: 'Finish by', date: input.finishBy, leftPct: pct(input.finishBy) }]
      : []),
    ...(input.mftDate
      ? [{ key: 'mft' as const, label: 'MFT', date: input.mftDate, leftPct: pct(input.mftDate) }]
      : []),
  ];

  return {
    start,
    end,
    segments,
    milestones,
    donePct:
      input.totalChunks > 0
        ? Math.min(100, (input.doneChunks / input.totalChunks) * 100)
        : 0,
    gapChunks,
  };
}

/** One stepping stone per day on the winding S path. */
export interface TrailStone {
  date: string;
  state: 'past' | 'today' | 'future';
  focus: string;
  kind: 'phase' | 'buffer' | 'gap';
  milestone: TrailMilestone['key'] | null;
  xPct: number;
  row: number;
}

export function buildTrailStones(trail: PlanTrail, today: string): TrailStone[] {
  const totalDays = Math.max(1, diffDaysISO(trail.start, trail.end) + 1);
  // Very long plans sample every few days so stones stay readable;
  // today and milestone days are always included.
  const step = totalDays > 56 ? Math.ceil(totalDays / 56) : 1;
  const dates = new Set<string>();
  for (let i = 0; i < totalDays; i += step) dates.add(addDaysISO(trail.start, i));
  dates.add(trail.end);
  if (today >= trail.start && today <= trail.end) dates.add(today);
  for (const m of trail.milestones) {
    if (m.date >= trail.start && m.date <= trail.end) dates.add(m.date);
  }
  const milestoneByDate = new Map<string, TrailMilestone['key']>();
  // Later milestones win a shared day (MFT over finish-by, etc.),
  // except today, which is where the character stands.
  for (const m of trail.milestones) {
    // The character marks today; a same-day landmark keeps its icon.
    if (m.key !== 'today') milestoneByDate.set(m.date, m.key);
  }
  return [...dates].sort().map((date) => {
    const segment =
      trail.segments.find((s) => date >= s.start && date <= s.end) ??
      trail.segments[trail.segments.length - 1];
    return {
      date,
      state: date < today ? 'past' : date === today ? 'today' : 'future',
      focus: segment?.focus ?? 'balanced',
      kind: segment?.kind ?? 'phase',
      milestone: milestoneByDate.get(date) ?? null,
      xPct: 0,
      row: 0,
    };
  });
}

/**
 * Lay stones out as a winding S: row 0 left-to-right, row 1
 * right-to-left, and so on. xPct is the stone center.
 */
export function layoutTrailStones(stones: TrailStone[], perRow: number): TrailStone[] {
  return stones.map((stone, i) => {
    const row = Math.floor(i / perRow);
    const colInRow = i % perRow;
    const col = row % 2 === 0 ? colInRow : perRow - 1 - colInRow;
    const xPct = perRow === 1 ? 50 : 7 + (col / (perRow - 1)) * 86;
    return { ...stone, row, xPct };
  });
}

/** Home zoom: a window of stones around today. */
export function zoomTrailStones(stones: TrailStone[], count = 12): TrailStone[] {
  if (stones.length <= count) return stones;
  const todayIdx = Math.max(0, stones.findIndex((s) => s.state === 'today'));
  const start = Math.min(
    Math.max(0, todayIdx - 2),
    stones.length - count,
  );
  return stones.slice(start, start + count);
}
