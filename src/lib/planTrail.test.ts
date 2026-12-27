import { describe, expect, it } from 'vitest';
import { buildPlanTrail } from './planTrail';

const base = {
  today: '2026-12-26',
  phases: [
    { label: 'Light stretch', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 5, focus: 'light' as const },
    { label: 'Heavy stretch', start: '2026-12-29', end: '2027-01-11', chunksPerDay: 23, focus: 'mft' as const },
  ],
  defaultChunksPerDay: 5,
  projectionFinish: '2027-01-11',
  mftDate: '2027-01-14',
  interviewDate: '2027-01-04',
  finishBy: '2027-01-11',
  doneChunks: 90,
  totalChunks: 483,
  remainingChunks: 393,
  plannedChunks: 400,
};

describe('plan trail', () => {
  it('phases become colored stretches with dates and chunks/day', () => {
    const trail = buildPlanTrail(base);
    expect(trail.segments.map((s) => s.label)).toEqual([
      'Light stretch',
      'Heavy stretch',
      'Buffer',
    ]);
    expect(trail.segments[0].chunksPerDay).toBe(5);
    expect(trail.segments[1].chunksPerDay).toBe(23);
    expect(trail.segments[1].widthPct).toBeGreaterThan(trail.segments[0].widthPct);
    expect(trail.gapChunks).toBe(0);
  });

  it('milestones carry user dates and you-are-here', () => {
    const trail = buildPlanTrail(base);
    expect(trail.milestones.map((m) => m.key)).toEqual([
      'today',
      'interview',
      'finish-by',
      'mft',
    ]);
    expect(trail.milestones[0].label).toBe('Today');
    expect(trail.milestones[0].leftPct).toBe(0);
    expect(trail.milestones[3].leftPct).toBeGreaterThan(90);
    expect(trail.donePct).toBeCloseTo((90 / 483) * 100);
  });

  it('a short plan shows a gap stretch instead of buffer', () => {
    const trail = buildPlanTrail({ ...base, plannedChunks: 300 });
    expect(trail.gapChunks).toBe(93);
    const gap = trail.segments.find((s) => s.kind === 'gap');
    expect(gap?.label).toContain('93 chunks short');
    // Buffer days stay buffer; the gap sits before the finish flag.
    expect(trail.segments.some((s) => s.kind === 'buffer')).toBe(true);
    expect(trail.gapShare).toBeCloseTo(93 / 393);
    expect(trail.gapStones).toBe(2);
  });

  it('no phases falls back to one default-pace stretch', () => {
    const trail = buildPlanTrail({ ...base, phases: [], plannedChunks: null });
    expect(trail.segments[0].label).toBe('Default pace');
    expect(trail.segments[0].chunksPerDay).toBe(5);
  });
});

describe('plan trail scaling (screenshot regression)', () => {
  it('scales to the MFT date, not a far-off projection', () => {
    const trail = buildPlanTrail({
      ...base, phases: [], plannedChunks: 85, remainingChunks: 465,
      interviewDate: null, projectionFinish: '2027-04-01',
    });
    expect(trail.end).toBe('2027-01-14');
    const pace = trail.segments[0];
    expect(pace.label).toBe('Default pace');
    expect(pace.widthPct).toBeGreaterThan(75);
    const gap = trail.segments.find((seg) => seg.kind === 'gap');
    expect(gap?.label).toBe('Gap: 380 chunks short');
    const finish = trail.milestones.find((m) => m.key === 'finish-by');
    const mft = trail.milestones.find((m) => m.key === 'mft');
    expect(finish?.label).toBe('Finish by');
    expect(finish!.leftPct).toBeGreaterThan(75);
    expect(mft!.leftPct).toBe(100);
    expect(trail.milestones.map((m) => m.label)).toEqual(['Today', 'Finish by', 'MFT']);
  });
});

import { buildTrailStones, layoutTrailStones, trailLinkPath, zoomTrailStones } from './planTrail';

describe('snake stepping stones', () => {
  it('one stone per day, past/today/future, gap stones broken', () => {
    const trail = buildPlanTrail({
      ...base, phases: [], plannedChunks: 85, remainingChunks: 465,
      interviewDate: '2027-01-04', projectionFinish: '2027-04-01',
    });
    const stones = buildTrailStones(trail, '2026-12-28');
    expect(stones[0].date).toBe('2026-12-26');
    expect(stones[stones.length - 1].date).toBe('2027-01-14');
    expect(stones.find((s) => s.date === '2026-12-26')?.state).toBe('past');
    expect(stones.find((s) => s.date === '2026-12-28')?.state).toBe('today');
    expect(stones.find((s) => s.date === '2027-01-04')?.milestone).toBe('interview');
    const gapStones = stones.filter((s) => s.kind === 'gap');
    expect(gapStones).toHaveLength(7);
    const finishIdx = stones.findIndex((s) => s.milestone === 'finish-by');
    expect(stones[finishIdx - 1].kind).toBe('gap');
    expect(stones.find((s) => s.date === '2027-01-14')?.kind).toBe('buffer');
  });

  it('layout winds in an S, alternating direction per row', () => {
    const trail = buildPlanTrail(base);
    const laid = layoutTrailStones(buildTrailStones(trail, base.today), 7);
    expect(laid[0].xPct).toBeLessThan(laid[6].xPct);
    expect(laid[7].row).toBe(1);
    expect(laid[7].xPct).toBeGreaterThan(laid[13].xPct);
    expect(laid[14].row).toBe(2);
    expect(laid[14].xPct).toBeLessThan(laid[15].xPct);
  });

  it('home zoom keeps today in a small window', () => {
    const trail = buildPlanTrail(base);
    const stones = buildTrailStones(trail, '2027-01-04');
    const zoom = zoomTrailStones(stones, 12);
    expect(zoom).toHaveLength(12);
    expect(zoom.some((s) => s.state === 'today')).toBe(true);
  });
});


describe('proportional gap and curved trail', () => {
  it('gap stones scale with the missing share', () => {
    const small = buildPlanTrail({ ...base, plannedChunks: 380 });
    const large = buildPlanTrail({ ...base, plannedChunks: 85, remainingChunks: 465 });
    expect(small.gapStones).toBe(1);
    expect(large.gapStones).toBe(7);
    expect(large.gapShare).toBeGreaterThan(small.gapShare);
  });

  it('links are smooth cubic curves, not straight lines', () => {
    const points = [
      { xPct: 7, y: 30 }, { xPct: 30, y: 30 },
      { xPct: 55, y: 78 }, { xPct: 30, y: 78 },
    ];
    expect(trailLinkPath(points, 1)).toMatch(/^M 30 30 C /);
    expect(trailLinkPath(points, 1)).toContain('55 78');
  });
});
