import { describe, expect, it } from 'vitest';
import {
  bufferLabel,
  chunksPerDayForHours,
  dailyQuestGoal,
  parsePlanProposal,
  phaseForDate,
  projectPhases,
  questRoundsForHours,
  sanitizePlanPhases,
} from './planPhases';
import type { PlanPhase } from './types';

const estherPhases: PlanPhase[] = [
  { label: 'Light until biology final', start: '2026-12-25', end: '2026-12-28', hoursPerDay: 0.5, focus: 'light' },
  { label: 'Heavy before SpaceX interview', start: '2026-12-29', end: '2027-01-04', hoursPerDay: 2.5, focus: 'interview' },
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
      { plan: { phases: estherPhases, explanation: 'Light, then heavy.' } },
      { today: '2026-12-25', mftDate: '2027-01-14' },
    );
    expect(proposal?.phases).toHaveLength(3);
    expect(proposal?.explanation).toContain('Light');
    expect(parsePlanProposal({ plan: { phases: [] } })).toBeNull();
    expect(parsePlanProposal({ answer: 'prose only' })).toBeNull();
  });
});

describe('phase math and quest target', () => {
  it('finds today phase and scales quest rounds and chunks', () => {
    expect(phaseForDate(estherPhases, '2026-12-26')?.label).toContain('biology');
    expect(phaseForDate(estherPhases, '2027-01-01')?.focus).toBe('interview');
    expect(phaseForDate(estherPhases, '2027-01-14')).toBeNull();
    expect(chunksPerDayForHours(0.5)).toEqual([6, 10]);
    expect(chunksPerDayForHours(2.5)).toEqual([30, 50]);
    expect(questRoundsForHours(0)).toBe(1);
    expect(questRoundsForHours(0.5)).toBe(2);
    expect(questRoundsForHours(1.5)).toBe(3);
    expect(questRoundsForHours(2.5)).toBe(4);
    expect(dailyQuestGoal(estherPhases, '2026-12-26', '2026-12-25')).toBe(2);
    expect(dailyQuestGoal(estherPhases, '2027-01-01', '2026-12-25')).toBe(4);
    // Before the plan was applied, and on gap days, the default holds.
    expect(dailyQuestGoal(estherPhases, '2026-12-24', '2026-12-25')).toBe(3);
    expect(dailyQuestGoal(undefined, '2026-12-26')).toBe(3);
  });

  it('projects finish across phases honestly', () => {
    const projection = projectPhases(401, estherPhases, '2026-12-25', '2027-01-14', 1.5);
    // Planned: 4 light days at 0.5h + 16 heavy days at 2.5h = 42 hours,
    // comfortably covering 20.1-33.4 hours of remaining chunks.
    expect(projection.plannedHours).toBe(42);
    expect(projection.finishesByMft).toBe(true);
    expect(projection.finishWindow[1] <= '2027-01-14').toBe(true);
    expect(projection.bufferDays![0]).toBeGreaterThanOrEqual(0);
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
});
