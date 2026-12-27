import type { PlanPhase } from './types';
import { addDaysISO, diffDaysISO } from './planPhases';

/**
 * The plan as a vertical saga map: a few history days behind today
 * (green checks with the chunks actually done), then one winding
 * node per planned day, node size showing that day's chunks, phase
 * labels between stretches, milestone landmarks for the dates the
 * learner set, a pin on today, and cracked gap nodes when the plan
 * schedules fewer chunks than remain. Pure geometry, so the view
 * stays dumb.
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
  kind: 'phase' | 'buffer' | 'gap' | 'history';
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
  remainingChunks: number;
  plannedChunks: number | null;
  /** Missing share of the remaining work, 0..1. */
  gapShare: number;
  /** Cracked stones inserted before the finish flag, scaled by gapShare. */
  gapStones: number;
  /** Actual chunks completed per ISO day, for the history nodes. */
  history: Record<string, number>;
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
  /** Actual chunks completed per ISO day (from completion stamps). */
  history?: Record<string, number>;
}): PlanTrail {
  const phaseStarts = input.phases.map((p) => p.start);
  const phaseEnds = input.phases.map((p) => p.end);
  // A few days of history behind today, so the map shows the streak
  // already built instead of looking like it starts today. Only
  // recent days with actual completions pull the start back.
  const history = input.history ?? {};
  const historyDays = Object.keys(history)
    .filter((date) => date < input.today && (history[date] ?? 0) > 0
      && diffDaysISO(date, input.today) <= 4)
    .sort();
  const historyStart = historyDays[0] ?? null;
  const start = [input.today, ...phaseStarts,
    ...(historyStart ? [historyStart] : [])].sort()[0];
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

  const planStart = phaseStarts.length > 0
    ? [...phaseStarts].sort()[0]
    : input.today;
  const raw: Omit<TrailSegment, 'leftPct' | 'widthPct'>[] = [
    // History before the plan itself gets its own stretch; history
    // inside a phase just marks those phase days done.
    ...(historyStart && historyStart < planStart
      ? [{
          key: 'history',
          label: 'So far',
          start: historyStart,
          end: addDaysISO(
            planStart < input.today ? planStart : input.today, -1),
          chunksPerDay: null,
          focus: 'history',
          kind: 'history' as const,
        }]
      : []),
    ...(input.phases.length > 0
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
        ]),
  ];

  // The stretch between finish-by and the test is always buffer.
  // Chunks still to add are shown before the finish flag, scaled to the share
  // of remaining work the plan does not schedule, so a huge gap does
  // not hide inside the three buffer days.
  const gapShare = input.remainingChunks > 0
    ? Math.min(1, gapChunks / input.remainingChunks)
    : 0;
  const gapStones = gapChunks > 0
    ? Math.max(1, Math.min(8, Math.round(gapShare * 8)))
    : 0;
  if (gapChunks > 0 && input.finishBy) {
    raw.push({
      key: 'gap',
      label: `${gapChunks} chunks to add`,
      start: input.finishBy,
      end: input.finishBy,
      chunksPerDay: null,
      focus: 'gap',
      kind: 'gap',
    });
  }
  if (input.mftDate && input.finishBy && input.finishBy < input.mftDate) {
    raw.push({
      key: 'buffer',
      label: 'Buffer',
      start: addDaysISO(input.finishBy, 1),
      end: input.mftDate,
      chunksPerDay: null,
      focus: 'buffer',
      kind: 'buffer',
    });
  }

  const segments: TrailSegment[] = raw.map((segment) => {
    if (segment.kind === 'gap') {
      const finishPct = pct(segment.start);
      const widthPct = Math.max(4, gapShare * finishPct);
      return {
        ...segment,
        leftPct: Math.max(0, finishPct - widthPct),
        widthPct,
      };
    }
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
    remainingChunks: input.remainingChunks,
    plannedChunks: input.plannedChunks,
    gapShare,
    gapStones,
    history,
  };
}

/** One node per day on the vertical winding saga map. */
export interface TrailStone {
  id: string;
  date: string;
  state: 'past' | 'today' | 'future';
  focus: string;
  kind: 'phase' | 'buffer' | 'gap' | 'history';
  /** Actual chunks completed that day; null when not applicable. */
  actualChunks: number | null;
  /** A past day with actual completions: green check, honest. */
  done: boolean;
  /** Primary landmark on this day, if any (later milestones win). */
  milestone: TrailMilestone['key'] | null;
  /** Every landmark sharing this day, so none is silently dropped. */
  milestones: TrailMilestone['key'][];
  /** Planned new chunks that day; null for buffer and gap nodes. */
  chunksPerDay: number | null;
  segmentKey: string;
  segmentLabel: string;
  segmentStart: string;
  segmentEnd: string;
  xPct: number;
  row: number;
}

export function buildTrailStones(trail: PlanTrail, today: string): TrailStone[] {
  const totalDays = Math.max(1, diffDaysISO(trail.start, trail.end) + 1);
  // Very long plans sample every few days so the map stays readable;
  // today and milestone days are always included.
  const step = totalDays > 56 ? Math.ceil(totalDays / 56) : 1;
  const dates = new Set<string>();
  for (let i = 0; i < totalDays; i += step) dates.add(addDaysISO(trail.start, i));
  dates.add(trail.end);
  if (today >= trail.start && today <= trail.end) dates.add(today);
  for (const m of trail.milestones) {
    if (m.date >= trail.start && m.date <= trail.end) dates.add(m.date);
  }
  const milestonesByDate = new Map<string, TrailMilestone['key'][]>();
  for (const m of trail.milestones) {
    // The pin marks today; a same-day landmark keeps its icon.
    if (m.key === 'today') continue;
    const list = milestonesByDate.get(m.date) ?? [];
    list.push(m.key);
    milestonesByDate.set(m.date, list);
  }
  const segmentFor = (date: string): TrailSegment | undefined => {
    const containing = trail.segments.filter(
      (seg) => seg.kind !== 'gap' && date >= seg.start && date <= seg.end,
    );
    if (containing.length > 0) return containing[0];
    // A day between phases belongs to the stretch most recently begun,
    // never to a phase that has not started yet.
    const begun = trail.segments.filter(
      (seg) => seg.kind !== 'gap' && seg.start <= date,
    );
    return begun[begun.length - 1]
      ?? trail.segments.find((seg) => seg.kind !== 'gap')
      ?? trail.segments[trail.segments.length - 1];
  };
  const stones: TrailStone[] = [...dates].sort().map((date) => {
    const segment = segmentFor(date);
    const milestones = milestonesByDate.get(date) ?? [];
    const actualChunks = date <= today ? (trail.history[date] ?? 0) : null;
    return {
      id: date,
      date,
      state: date < today ? 'past' : date === today ? 'today' : 'future',
      focus: segment?.focus ?? 'balanced',
      kind: segment?.kind ?? 'phase',
      actualChunks,
      done: date < today && (actualChunks ?? 0) > 0,
      milestone: milestones[milestones.length - 1] ?? null,
      milestones,
      // History nodes size by what was actually done that day.
      chunksPerDay: segment?.kind === 'phase'
        ? segment.chunksPerDay
        : segment?.kind === 'history'
          ? actualChunks
          : null,
      segmentKey: segment?.key ?? 'default',
      segmentLabel: segment?.label ?? 'Default pace',
      segmentStart: segment?.start ?? date,
      segmentEnd: segment?.end ?? date,
      xPct: 50,
      row: 0,
    };
  });
  if (trail.gapStones > 0) {
    const gapSegment = trail.segments.find((seg) => seg.kind === 'gap');
    const finishIdx = stones.findIndex((stone) => stone.milestones.includes('finish-by'));
    const mftIdx = stones.findIndex((stone) => stone.milestones.includes('mft'));
    const insertAt = finishIdx >= 0 ? finishIdx : mftIdx >= 0 ? mftIdx : stones.length;
    const gapDate = stones[insertAt]?.date ?? trail.end;
    const gapStones: TrailStone[] = Array.from({ length: trail.gapStones }, (_, i) => ({
      id: `gap-${i}`,
      date: gapDate,
      state: 'future',
      focus: 'gap',
      kind: 'gap',
      actualChunks: null,
      done: false,
      milestone: null,
      milestones: [],
      chunksPerDay: null,
      segmentKey: gapSegment?.key ?? 'gap',
      segmentLabel: gapSegment?.label ?? `${trail.gapChunks} chunks to add`,
      segmentStart: gapSegment?.start ?? gapDate,
      segmentEnd: gapSegment?.end ?? gapDate,
      xPct: 50,
      row: 0,
    }));
    stones.splice(insertAt, 0, ...gapStones);
  }
  return stones;
}

/**
 * Node diameter in px from that day's effort. Square-root scaling
 * keeps a light day a readable pebble (4 chunks, about 44px) while a
 * heavy day is unmistakably a boulder (35 chunks, about 68px).
 * Landmarks are always big; buffer days stay small and pale.
 */
export function sagaNodeSize(stone: Pick<TrailStone, 'chunksPerDay' | 'kind' | 'milestones' | 'state' | 'actualChunks'>): number {
  if (stone.kind === 'gap') return 52;
  if (stone.kind === 'buffer' && stone.milestones.length === 0) return 36;
  const effort = stone.state === 'past'
    ? (stone.actualChunks ?? stone.chunksPerDay ?? 0)
    : (stone.chunksPerDay ?? 0);
  let size = Math.min(76, Math.max(40, 32 + Math.sqrt(Math.max(0, effort)) * 6));
  if (stone.milestones.length > 0) size = Math.max(size, stone.milestones.length > 1 ? 78 : 68);
  if (stone.state === 'today') size = Math.max(size, 52);
  return Math.round(size);
}

export interface SagaNode extends TrailStone {
  sizePx: number;
  /** Center y in px from the top of the map. */
  y: number;
  /** Meaningful, sparse: coffee on a heavy stretch, moon on buffer. */
  decoration: 'coffee' | 'moon' | null;
  decorationXPct: number;
}

export interface SagaBanner {
  key: string;
  label: string;
  start: string;
  end: string;
  chunksPerDay: number | null;
  focus: string;
  kind: TrailStone['kind'];
  /** Top y in px from the top of the map. */
  y: number;
}

export interface SagaLayout {
  nodes: SagaNode[];
  banners: SagaBanner[];
  levelMarkers: SagaLevelMarker[];
  height: number;
}

/**
 * One stretch of the learning path, in study order, with the chunks
 * still remaining in it. The saga map projects cumulative planned
 * chunks against these thresholds, so side notations can say which
 * level the learner reaches, and where they will be by the interview
 * and at the finish flag. Honest projection, not decoration: it uses
 * the plan's own daily counts and each level's actual remaining work.
 */
export interface SagaLevelGroup {
  /** Short name, e.g. "Level 1" or "MFT-only". */
  label: string;
  /** What the level covers, e.g. "Core Structures". */
  title: string;
  remainingChunks: number;
}

export interface SagaLevelMarker {
  key: string;
  kind: 'level' | 'interview' | 'finish';
  text: string;
  /** Center y in px, aligned with its node. */
  y: number;
  /** Which side of the trail the notation sits on. */
  side: 'left' | 'right';
  nodeId: string;
}

/** Left-right swing of the trail, as x percentages, repeating. */
const SAGA_WAVE = [50, 63, 71, 63, 50, 37, 29, 37];

/**
 * Lay the plan out as a vertical saga map: nodes wind left and right
 * down the page, a slim phase label heads each stretch, today gets
 * clear room above for its pin and bubble (never under the label),
 * landmarks get room below for their date pill, and the only side
 * icons mean something: coffee where a heavy stretch begins, a moon
 * where the buffer begins.
 */
export function buildSagaLayout(
  trail: PlanTrail,
  today: string,
  levelGroups: SagaLevelGroup[] = [],
  doneToday = 0,
): SagaLayout {
  const stones = buildTrailStones(trail, today);
  const nodes: SagaNode[] = [];
  const banners: SagaBanner[] = [];
  const levelMarkers: SagaLevelMarker[] = [];
  // Level projection: cumulative planned new chunks from today onward
  // (today's already-done chunks are not counted twice) against each
  // level's remaining-chunk threshold, in study order.
  const levelThresholds: number[] = [];
  let levelTotal = 0;
  for (const group of levelGroups) {
    levelTotal += Math.max(0, group.remainingChunks);
    levelThresholds.push(levelTotal);
  }
  const plannedThrough = (date: string, inclusive: boolean): number => {
    if (date < today) return 0;
    const last = inclusive ? date : addDaysISO(date, -1);
    if (last < today) return 0;
    let planned = 0;
    for (let day = today; day <= last; day = addDaysISO(day, 1)) {
      const segment = trail.segments.find(
        (seg) => seg.kind === 'phase' && day >= seg.start && day <= seg.end,
      );
      planned += segment?.chunksPerDay ?? 0;
    }
    return Math.max(0, planned - doneToday);
  };
  const describeLevel = (cumulative: number, prefix: string): string => {
    if (levelTotal === 0 || cumulative >= levelTotal) {
      return `${prefix}: all levels done`;
    }
    const index = levelThresholds.findIndex((thr) => cumulative < thr);
    const group = levelGroups[index];
    const previous = index > 0 ? levelGroups[index - 1] : null;
    if (previous && cumulative === levelThresholds[index - 1] && cumulative > 0) {
      return `${prefix}: through ${previous.label} · ${previous.title}`;
    }
    if (cumulative === 0) return `${prefix}: in ${group.label} · ${group.title}`;
    return `${prefix}: into ${group.label} · ${group.title}`;
  };
  let cursor = 10;
  let previousSegmentKey: string | null = null;
  const decoratedSegments = new Set<string>();
  stones.forEach((stone, index) => {
    if (stone.segmentKey !== previousSegmentKey) {
      banners.push({
        key: `banner-${stone.segmentKey}-${index}`,
        label: stone.segmentLabel,
        start: stone.kind === 'phase' ? stone.segmentStart : stone.date,
        end: stone.segmentEnd,
        chunksPerDay: stone.chunksPerDay,
        focus: stone.focus,
        kind: stone.kind,
        y: cursor,
      });
      // Slim left-aligned date label: a time marker, not a header.
      cursor += 40;
      previousSegmentKey = stone.segmentKey;
    }
    // Clear room for the pin and Today bubble above the node, so a
    // phase label right before today can never cover the bubble.
    if (stone.state === 'today') cursor += 64;
    const sizePx = sagaNodeSize(stone);
    const xPct = SAGA_WAVE[index % SAGA_WAVE.length];
    const y = cursor + sizePx / 2;
    cursor += sizePx + 20;
    // Room for the landmark date pill under the node.
    if (stone.milestones.length > 0) cursor += 18;
    // Sparse and meaningful only: a coffee where a heavy stretch
    // begins. Buffer nodes already carry a moon inside them, so a
    // second floating moon beside the buffer label is just clutter.
    const firstOfSegment = !decoratedSegments.has(stone.segmentKey);
    if (firstOfSegment) decoratedSegments.add(stone.segmentKey);
    const decoration = firstOfSegment && stone.milestones.length === 0
      && stone.kind === 'phase' && (stone.chunksPerDay ?? 0) > 18
      ? 'coffee' as const
      : null;
    nodes.push({
      ...stone,
      xPct,
      row: index,
      sizePx,
      y,
      decoration,
      decorationXPct: xPct > 50 ? 13 : xPct < 50 ? 87 : (index % 2 === 0 ? 13 : 87),
    });
    if (levelGroups.length > 0 && stone.state !== 'past' && stone.kind !== 'gap') {
      const before = plannedThrough(stone.date, false);
      const after = plannedThrough(stone.date, true);
      const side: 'left' | 'right' = xPct > 50 ? 'left' : xPct < 50 ? 'right'
        : (index % 2 === 0 ? 'left' : 'right');
      const texts: { kind: SagaLevelMarker['kind']; text: string }[] = [];
      const crossed = levelThresholds
        .map((thr, i) => ({ thr, i }))
        .filter(({ thr }) => thr > 0 && before < thr && thr <= after);
      if (crossed.length > 0) {
        // Just the level being entered, with a flag in the view.
        // "Level 1 done, Level 2 starts" says one thing twice.
        const next = levelGroups[crossed[crossed.length - 1].i + 1];
        texts.push({
          kind: 'level',
          text: next ? next.label : 'All levels done',
        });
      }
      if (stone.milestones.includes('interview')) {
        // By the interview means work planned before that day, not
        // chunks squeezed into interview day itself.
        texts.push({ kind: 'interview', text: describeLevel(before, 'By interview') });
      }
      if (stone.milestones.includes('finish-by')) {
        const short = levelTotal - after;
        texts.push({
          kind: 'finish',
          text: short > 0
            ? `${describeLevel(after, 'At the flag')} · ${short} chunks to add`
            : describeLevel(after, 'At the flag'),
        });
      }
      if (texts.length > 0) {
        // One notation per node. A landmark note already says where
        // you stand ("At the flag: all levels done"), so a level
        // crossing on the same day does not repeat it ("All levels
        // done · At the flag: all levels done" said it twice).
        const landmark = texts.find((t) => t.kind !== 'level');
        const kind = landmark?.kind ?? 'level';
        levelMarkers.push({
          key: `level-marker-${stone.id}`,
          kind,
          text: landmark ? landmark.text : texts.map((t) => t.text).join(' · '),
          y,
          side,
          nodeId: stone.id,
        });
      }
    }
  });
  return { nodes, banners, levelMarkers, height: cursor + 6 };
}

export interface TrailPoint {
  xPct: number;
  y: number;
}

/**
 * Smooth dotted curve through the nodes. Each link is one
 * Catmull-Rom segment converted to a cubic Bezier, so the trail
 * bends through the wave instead of zig-zagging in straight lines.
 */
export function trailLinkPath(points: TrailPoint[], index: number): string {
  const p1 = points[index];
  const p2 = points[index + 1];
  if (!p1 || !p2) return '';
  const p0 = points[index - 1] ?? p1;
  const p3 = points[index + 2] ?? p2;
  const c1x = p1.xPct + (p2.xPct - p0.xPct) / 6;
  const c1y = p1.y + (p2.y - p0.y) / 6;
  const c2x = p2.xPct - (p3.xPct - p1.xPct) / 6;
  const c2y = p2.y - (p3.y - p1.y) / 6;
  const n = (value: number) => Math.round(value * 100) / 100;
  return `M ${n(p1.xPct)} ${n(p1.y)} C ${n(c1x)} ${n(c1y)}, ${n(c2x)} ${n(c2y)}, ${n(p2.xPct)} ${n(p2.y)}`;
}
