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
    expect(trail.segments.some((s) => s.kind === 'buffer')).toBe(false);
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
