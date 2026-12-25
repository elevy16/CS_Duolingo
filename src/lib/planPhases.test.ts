import { describe, expect, it } from 'vitest';
import {
  bufferLabel,
  finishPace,
  chunksFromLegacyHours,
  questLearnTarget,
  parsePlanProposal,
  phaseForDate,
  projectPhases,
  sanitizePlanPhases,
} from './planPhases';
import type { PlanPhase } from './types';

const examplePhases: PlanPhase[] = [
  { label: 'Light until biology final', start: '2026-12-25', end: '2026-12-28', chunksPerDay: 5, focus: 'light' },
  { label: 'Heavy before my interview', start: '2026-12-29', end: '2027-01-04', chunksPerDay: 23, focus: 'interview' },
  { label: 'Heavy before the MFT', start: '2027-01-05', end: '2027-01-13', chunksPerDay: 23, focus: 'mft' },
];

describe('phase validation', () => {
  it('clamps chunk counts, dates, focus, and de-overlaps', () => {
    const phases = sanitizePlanPhases(
      [
        { label: '  Too much  ', start: '2026-12-20', end: '2027-01-20', chunksPerDay: 99, focus: 'wild' },
        { label: 'Overlap', start: '2027-01-01', end: '2027-01-03', chunksPerDay: -2, focus: 'light' },
        { label: 'Bad date', start: 'soon', end: '2027-01-03', chunksPerDay: 5, focus: 'mft' },
        'nonsense',
      ],
      { today: '2026-12-25', mftDate: '2027-01-14' },
    );
    expect(phases).toHaveLength(1);
    expect(phases[0]).toEqual({
      label: 'Too much',
      start: '2026-12-25',
      end: '2027-01-14',
      chunksPerDay: 60,
      focus: 'balanced',
    });
  });

  it('migrates legacy hour phases to approximate chunk counts', () => {
    expect(chunksFromLegacyHours(0.5)).toBe(5);
    expect(chunksFromLegacyHours(2.5)).toBe(23);
    const phases = sanitizePlanPhases([
      { label: 'Light', start: '2026-12-25', end: '2026-12-28', hoursPerDay: 0.5, focus: 'light' },
      { label: 'Heavy', start: '2026-12-29', end: '2027-01-13', hoursPerDay: 2.5, focus: 'mft' },
    ]);
    expect(phases.map((phase) => phase.chunksPerDay)).toEqual([5, 23]);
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
  it('finds today phase and preserves migrated chunk intensity', () => {
    expect(phaseForDate(examplePhases, '2026-12-26')?.label).toContain('biology');
    expect(phaseForDate(examplePhases, '2027-01-01')?.focus).toBe('interview');
    expect(phaseForDate(examplePhases, '2027-01-14')).toBeNull();
    expect(examplePhases.map((phase) => phase.chunksPerDay)).toEqual([5, 23, 23]);
  });

  it('projects finish across phases honestly', () => {
    const projection = projectPhases(430, examplePhases, '2026-12-25', '2027-01-14', 5);
    // Planned: 4 light days at 5 chunks + 16 heavy days at 23 = 388.
    expect(projection.plannedChunks).toBe(388);
    expect(projection.finishDate).toBe('2027-01-15');
    expect(projection.finishesByMft).toBe(false);
    expect(projection.bufferDays).toBe(-1);
  });

  it('says plainly when phases are insufficient, with a real finish date', () => {
    const light: PlanPhase[] = [
      { label: 'Very light', start: '2026-12-25', end: '2027-01-13', chunksPerDay: 2, focus: 'light' },
    ];
    const projection = projectPhases(401, light, '2026-12-25', '2027-01-14', 5);
    expect(projection.finishesByMft).toBe(false);
    expect(projection.bufferDays).toBeLessThan(0);
    expect(projection.finishDate > '2027-01-14').toBe(true);
    expect(bufferLabel(projection.bufferDays)).toMatch(/days short/);
    expect(bufferLabel(-3)).toBe('3 days short of finishing');
    expect(bufferLabel(3)).toBe('3 days spare for review');
    expect(bufferLabel(null)).toContain('Set a date');
  });

  it('today target is the planned phase count', () => {
    const pace = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14',
    })!;
    expect(pace.finishBy).toBe('2027-01-11');
    expect(pace.bufferDays).toBe(3);
    expect(pace.requiredPerDay).toBe(10);
    // Light today asks its written 5, whatever the pace math says.
    expect(pace.plannedChunks).toBe(342);
    expect(pace.todayShare).toBe(5);
    expect(pace.todayTarget).toBe(5);
    expect(pace.onPace).toBe(true);
    const heavy = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultChunksPerDay: 5,
      today: '2027-01-01', mftDate: '2027-01-14',
    })!;
    // Heavy today asks its written 23: well over the old cap of 8.
    expect(heavy.todayShare).toBe(23);
    expect(heavy.todayTarget).toBe(23);
    expect(heavy.todayTarget).toBeGreaterThan(8);
    expect(finishPace({ remainingChunks: 10, defaultChunksPerDay: 5, today: '2026-12-25', mftDate: null })).toBeNull();
  });
});

describe('quest learn target from an intense plan', () => {
  // Light 5 chunks for 5 days, then heavy 23; the finish-by horizon
  // (3 buffer days) leaves 324 planned chunks.
  const intense = [
    { label: 'Light', start: '2026-12-25', end: '2026-12-29', chunksPerDay: 5, focus: 'light' as const },
    { label: 'Heavy', start: '2026-12-30', end: '2027-01-13', chunksPerDay: 23, focus: 'mft' as const },
  ];
  it('light day keeps its planned target when behind, no spike', () => {
    const q = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14',
    });
    expect(q.plannedChunks).toBe(324);
    expect(q.plannedToday).toBe(5);
    expect(q.share).toBe(5);
    expect(q.target).toBe(5);
    expect(q.catchUpToday).toBe(0);
  });
  it('heavy day asks its planned count, far more than 8', () => {
    const q = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-30', mftDate: '2027-01-14',
    });
    expect(q.plannedToday).toBe(23);
    expect(q.share).toBe(23);
    expect(q.target).toBe(23);
    expect(q.target).toBeGreaterThan(8);
  });
  it('slack never lowers the planned target when ahead', () => {
    const q = questLearnTarget({
      remainingChunks: 180, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-30', mftDate: '2027-01-14',
    });
    expect(q.target).toBe(23);
    expect(q.target).toBe(q.share);
    expect(q.target).toBeGreaterThan(8);
  });
  it('no plan asks the default 5; rest asks nothing', () => {
    expect(questLearnTarget({
      remainingChunks: 474, phases: [], defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(5);
    expect(questLearnTarget({
      remainingChunks: 474,
      phases: [{ label: 'Rest', start: '2026-12-25', end: '2026-12-26', chunksPerDay: 0, focus: 'light' }],
      defaultChunksPerDay: 5, today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(0);
  });
});

describe('slack bank and heavy-day catch-up', () => {
  const intense = [
    { label: 'Light', start: '2026-12-25', end: '2026-12-29', chunksPerDay: 5, focus: 'light' as const },
    { label: 'Heavy', start: '2026-12-30', end: '2027-01-13', chunksPerDay: 23, focus: 'mft' as const },
  ];
  it('shortfall spreads over heavy days, never spikes a light day', () => {
    const light = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14', bankBeforeToday: -20,
    });
    expect(light.target).toBe(5); // light day unchanged
    const heavy = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-30', mftDate: '2027-01-14', bankBeforeToday: -20,
    });
    // 13 heavy days through the finish-by day: +2 each spreads 20.
    expect(heavy.heavyDays).toBe(13);
    expect(heavy.catchUpToday).toBe(2);
    expect(heavy.target).toBe(25);
  });
  it('slack banked does not lower a heavy day either', () => {
    const heavy = questLearnTarget({
      remainingChunks: 474, phases: intense, defaultChunksPerDay: 5,
      today: '2026-12-30', mftDate: '2027-01-14', bankBeforeToday: 20,
    });
    expect(heavy.catchUpToday).toBe(0);
    expect(heavy.target).toBe(23);
  });
});
