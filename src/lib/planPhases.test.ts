import { describe, expect, it } from 'vitest';
import {
  bufferLabel,
  finishPace,
  chunksPerDayForHours,
  chunkCapacityForHours,
  learnTargetForHours,
  questLearnTarget,
  parsePlanProposal,
  phaseForDate,
  projectPhases,
  sanitizePlanPhases,
} from './planPhases';
import type { PlanPhase } from './types';

const examplePhases: PlanPhase[] = [
  { label: 'Light until biology final', start: '2026-12-25', end: '2026-12-28', hoursPerDay: 0.5, focus: 'light' },
  { label: 'Heavy before my interview', start: '2026-12-29', end: '2027-01-04', hoursPerDay: 2.5, focus: 'interview' },
  { label: 'Heavy before the MFT', start: '2027-01-05', end: '2027-01-13', hoursPerDay: 2.5, focus: 'mft' },
];

describe('phase validation', () => {
  it('clamps hours, dates, focus, and de-overlaps', () => {
    const phases = sanitizePlanPhases(
      [
        { label: '  Too much  ', start: '2026-12-20', end: '2027-01-20', hoursPerDay: 99, focus: 'wild' },
        { label: 'Overlap', start: '2027-01-01', end: '2027-01-03', hoursPerDay: -2, focus: 'light' },
        { label: 'Bad date', start: 'soon', end: '2027-01-03', hoursPerDay: 1, focus: 'mft' },
        'nonsense',
      ],
      { today: '2026-12-25', mftDate: '2027-01-14' },
    );
    expect(phases).toHaveLength(1);
    expect(phases[0]).toEqual({
      label: 'Too much',
      start: '2026-12-25',
      end: '2027-01-14',
      hoursPerDay: 6,
      focus: 'balanced',
    });
  });

  it('parses proposals and rejects unusable ones', () => {
    const proposal = parsePlanProposal(
      { plan: { phases: examplePhases, explanation: 'Light, then heavy.' } },
      { today: '2026-12-25', mftDate: '2027-01-14' },
    );
    expect(proposal?.phases).toHaveLength(3);
    expect(proposal?.explanation).toContain('Light');
    expect(parsePlanProposal({ plan: { phases: [] } })).toBeNull();
    expect(parsePlanProposal({ answer: 'prose only' })).toBeNull();
  });
});

describe('phase math and quest target', () => {
  it('finds today phase and scales quest Learn target and chunks', () => {
    expect(phaseForDate(examplePhases, '2026-12-26')?.label).toContain('biology');
    expect(phaseForDate(examplePhases, '2027-01-01')?.focus).toBe('interview');
    expect(phaseForDate(examplePhases, '2027-01-14')).toBeNull();
    expect(chunksPerDayForHours(0.5)).toEqual([3, 6]);
    expect(chunksPerDayForHours(2.5)).toEqual([18, 30]);
    expect(learnTargetForHours(0)).toBe(0);
    expect(learnTargetForHours(1.5)).toBe(5);
    // Capacity is physical: about 9.2 chunks an hour, no cap at 8.
    expect(chunkCapacityForHours(0.5)).toBe(5);
    expect(chunkCapacityForHours(2.5)).toBe(23);
    expect(chunkCapacityForHours(4)).toBe(37);
  });

  it('projects finish across phases honestly', () => {
    const projection = projectPhases(401, examplePhases, '2026-12-25', '2027-01-14', 1.5);
    // Planned: 4 light days at 0.5h + 16 heavy days at 2.5h = 42 hours.
    // At a realistic 5-8 minutes a chunk, 401 chunks are 33.4-53.5
    // hours, so the fast end finishes and the slow end does not.
    expect(projection.plannedHours).toBe(42);
    expect(projection.finishesByMft).toBe(false);
    expect(projection.finishWindow[0] <= '2027-01-14').toBe(true);
    expect(projection.bufferDays![0]).toBeLessThan(0);
  });

  it('says plainly when phases are insufficient, with a real finish date', () => {
    const light: PlanPhase[] = [
      { label: 'Very light', start: '2026-12-25', end: '2027-01-13', hoursPerDay: 0.25, focus: 'light' },
    ];
    const projection = projectPhases(401, light, '2026-12-25', '2027-01-14', 1.5);
    expect(projection.finishesByMft).toBe(false);
    expect(projection.bufferDays![1]).toBeLessThan(0);
    expect(projection.finishWindow[0] > '2027-01-14').toBe(true);
    expect(bufferLabel(projection.bufferDays)).toMatch(/days short/);
    expect(bufferLabel([-3, 6])).toBe('3 days short to 6 days spare');
    expect(bufferLabel([3, 6])).toBe('3–6 days spare for review');
    expect(bufferLabel(null)).toContain('Set a date');
  });

  it('today target is the weighted plan share, capacity-bound only', () => {
    const pace = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultHours: 1.5,
      today: '2026-12-25', mftDate: '2027-01-14',
    })!;
    expect(pace.finishBy).toBe('2027-01-11');
    expect(pace.bufferDays).toBe(3);
    expect(pace.requiredPerDay).toBe(10);
    // Light today: share of 180 weighted by 0.5h of 37 planned hours.
    expect(pace.todayShare).toBe(3);
    expect(pace.todayTarget).toBe(3);
    expect(pace.capacityBound).toBe(false);
    const heavy = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultHours: 1.5,
      today: '2027-01-01', mftDate: '2027-01-14',
    })!;
    // Heavy today owes its full share: well over the old cap of 8.
    expect(heavy.todayShare).toBe(17);
    expect(heavy.todayTarget).toBe(17);
    expect(heavy.todayTarget).toBeGreaterThan(8);
    expect(finishPace({ remainingChunks: 10, defaultHours: 1.5, today: '2026-12-25', mftDate: null })).toBeNull();
  });
});

describe('quest learn target from an intense plan', () => {
  // Light 0.5h for 5 days, then heavy 2.5h; test 17 days out so the
  // finish-by horizon (3 buffer days) leaves 35 planned hours.
  const intense = [
    { label: 'Light', start: '2026-12-25', end: '2026-12-29', hoursPerDay: 0.5, focus: 'light' as const },
    { label: 'Heavy', start: '2026-12-30', end: '2027-01-13', hoursPerDay: 2.5, focus: 'mft' as const },
  ];
  it('light day asks its small share, bounded by capacity', () => {
    const q = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultHours: 1.5,
      today: '2026-12-25', mftDate: '2027-01-14',
    });
    expect(q.plannedHours).toBe(35);
    expect(q.share).toBe(7); // 474 x 0.5 / 35
    expect(q.capacity).toBe(5); // what 0.5h holds
    expect(q.target).toBe(5);
    expect(q.capacityBound).toBe(true); // plan hours are short, said plainly
  });
  it('heavy day asks far more than 8, up to its capacity', () => {
    const q = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultHours: 1.5,
      today: '2026-12-30', mftDate: '2027-01-14',
    });
    expect(q.share).toBe(37); // 474 x 2.5 / 32.5 planned hours left
    expect(q.capacity).toBe(23); // 2.5h at ~9.2 chunks an hour
    expect(q.target).toBe(23);
    expect(q.target).toBeGreaterThan(8);
  });
  it('a sufficient plan asks the exact share, under capacity', () => {
    const q = questLearnTarget({
      remainingChunks: 180, phases: intense, defaultHours: 1.5,
      today: '2026-12-30', mftDate: '2027-01-14',
    });
    expect(q.capacityBound).toBe(false);
    expect(q.target).toBe(q.share);
    expect(q.target).toBeGreaterThan(8);
  });
  it('no plan asks the default 5; rest asks nothing', () => {
    expect(questLearnTarget({
      remainingChunks: 474, phases: [], defaultHours: 1.5,
      today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(5);
    expect(questLearnTarget({
      remainingChunks: 474,
      phases: [{ label: 'Rest', start: '2026-12-25', end: '2026-12-26', hoursPerDay: 0, focus: 'light' }],
      defaultHours: 1.5, today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(0);
  });
});

describe('catch-up redistribution', () => {
  const steady = [
    { label: 'Steady', start: '2026-12-25', end: '2027-01-13', hoursPerDay: 2, focus: 'mft' as const },
  ];
  it('behind raises the share, ahead lowers it, same plan', () => {
    const base = questLearnTarget({
      remainingChunks: 180, phases: steady, defaultHours: 1.5,
      today: '2027-01-01', mftDate: '2027-01-14',
    });
    const behind = questLearnTarget({
      remainingChunks: 180, phases: steady, defaultHours: 1.5,
      today: '2027-01-05', mftDate: '2027-01-14',
    });
    const ahead = questLearnTarget({
      remainingChunks: 90, phases: steady, defaultHours: 1.5,
      today: '2027-01-01', mftDate: '2027-01-14',
    });
    // Same remaining work with fewer planned hours left re-spreads
    // into a bigger daily share; half the work left asks about half.
    expect(behind.share).toBeGreaterThan(base.share);
    expect(ahead.share).toBeLessThan(base.share);
    expect(base.target).toBe(base.share); // exact plan share, under capacity
  });
});
