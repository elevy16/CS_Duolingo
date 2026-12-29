import { describe, expect, it } from 'vitest';
import {
  adjustPlanProposal,
  bufferLabel,
  finishPace,
  chunksFromLegacyHours,
  fixAppliedPlan,
  questLearnTarget,
  requiredHeavyChunksPerDay,
  parsePlanProposal,
  phaseForDate,
  planNoteOptsOutOfFinishAll,
  planProposalMath,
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
    expect(bufferLabel(projection.bufferDays)).toMatch(/days past the test date/);
    expect(bufferLabel(-3)).toBe('finish 3 days past the test date');
    expect(bufferLabel(3)).toBe('3 days spare for review');
    expect(bufferLabel(null)).toContain('Set a date');
  });

  it('today target is today\'s share of what is left', () => {
    const pace = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14',
    })!;
    expect(pace.finishBy).toBe('2027-01-11');
    expect(pace.bufferDays).toBe(3);
    expect(pace.requiredPerDay).toBe(10);
    // The plan holds more than is left, so goals shrink in proportion.
    expect(pace.plannedChunks).toBe(342);
    expect(pace.todayShare).toBe(3);
    expect(pace.todayTarget).toBe(3);
    expect(pace.onPace).toBe(true);
    const heavy = finishPace({
      remainingChunks: 180, phases: examplePhases, defaultChunksPerDay: 5,
      today: '2027-01-01', mftDate: '2027-01-14',
    })!;
    // Heavy days stay the heavier ones.
    expect(heavy.todayTarget).toBeGreaterThan(pace.todayTarget);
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
  const ask = (today: string, remainingChunks: number) => questLearnTarget({
    remainingChunks, phases: intense, defaultChunksPerDay: 5, today, mftDate: '2027-01-14',
  }).target;
  it('scales every day up when behind, keeping light days lighter', () => {
    // 474 left against 324 planned.
    expect(ask('2026-12-25', 474)).toBe(8);
    expect(ask('2026-12-30', 474)).toBeGreaterThan(23);
  });
  it('scales down when ahead', () => {
    expect(ask('2026-12-30', 180)).toBeLessThan(23);
  });
  it('without a plan shares what is left across the days left', () => {
    expect(questLearnTarget({
      remainingChunks: 180, phases: [], defaultChunksPerDay: 5,
      today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(10);
    // No test date: the chosen daily pace.
    expect(questLearnTarget({
      remainingChunks: 180, phases: [], defaultChunksPerDay: 5, today: '2026-12-25',
    }).target).toBe(5);
  });
  it('a rest day asks nothing', () => {
    expect(questLearnTarget({
      remainingChunks: 474,
      phases: [{ label: 'Rest', start: '2026-12-25', end: '2026-12-26', chunksPerDay: 0, focus: 'light' }],
      defaultChunksPerDay: 5, today: '2026-12-25', mftDate: '2027-01-14',
    }).target).toBe(0);
  });
});

describe('AI proposal finish-everything math', () => {
  const screenshotProposal = {
    explanation:
      'Light until the final, then heavy. The heavy days are set at about 20 chunks a day.',
    phases: [
      { label: 'Light until final', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 4, focus: 'light' as const },
      { label: 'Heavy to interview', start: '2026-12-29', end: '2027-01-03', chunksPerDay: 20, focus: 'interview' as const },
      { label: 'Interview prep on the day', start: '2027-01-04', end: '2027-01-04', chunksPerDay: 20, focus: 'interview' as const },
      { label: 'Heavy until the test', start: '2027-01-05', end: '2027-01-13', chunksPerDay: 20, focus: 'mft' as const },
    ],
  };
  const input = {
    today: '2026-12-26',
    mftDate: '2027-01-14',
    remainingChunks: 465,
    defaultChunksPerDay: 5,
    note: 'Light until my final, then heavy until my interview, then stay heavy.',
  };

  it('raises heavy phases, keeps light and interview day light, and covers all by buffer date', () => {
    const adjusted = adjustPlanProposal(screenshotProposal, input);
    expect(adjusted.math?.finishBy).toBe('2027-01-11');
    expect(adjusted.math?.bufferDays).toBe(3);
    expect(adjusted.phases.map((phase) => phase.chunksPerDay)).toEqual([4, 35, 5, 35]);
    expect(adjusted.phases[2].focus).toBe('light');
    expect(adjusted.phases[3].end).toBe('2027-01-11');
    expect(adjusted.math?.phaseTotals.map((item) => item.totalChunks)).toEqual([12, 210, 5, 245]);
    expect(adjusted.math?.totalChunks).toBe(472);
    expect(adjusted.math?.coversRemaining).toBe(true);
    expect(adjusted.explanation).not.toContain('20 chunks a day');
    expect(adjusted.explanation).toContain('totals 472 chunks');
    expect(adjusted.adjusted).toBe(true);
  });

  it('only skips finish-everything when the learner explicitly asks otherwise', () => {
    expect(planNoteOptsOutOfFinishAll(input.note)).toBe(false);
    expect(planNoteOptsOutOfFinishAll('I do not need to finish every chunk.')).toBe(true);
    expect(planNoteOptsOutOfFinishAll('Heavy after my final, but max 20 chunks a day.')).toBe(true);
    const optedOut = adjustPlanProposal(screenshotProposal, {
      ...input,
      note: 'I do not need to finish every chunk, max 20 chunks a day.',
    });
    expect(optedOut.math?.finishAll).toBe(false);
    expect(optedOut.phases.map((phase) => phase.chunksPerDay)).toEqual([4, 20, 5, 20]);
    expect(optedOut.math?.totalChunks).toBe(317);
    expect(optedOut.math?.shortfallChunks).toBe(148);
  });

  it('splits a known interview date out of a heavy phase and fills gaps', () => {
    const adjusted = adjustPlanProposal(
      {
        explanation: 'Heavy throughout.',
        phases: [
          { label: 'Heavy', start: '2026-12-29', end: '2027-01-11', chunksPerDay: 20, focus: 'interview' },
        ],
      },
      { ...input, interviewDate: '2027-01-04' },
    );
    expect(adjusted.phases[0].label).toBe('Steady stretch');
    const event = adjusted.phases.find((phase) => phase.start === '2027-01-04');
    expect(event?.chunksPerDay).toBe(5);
    expect(event?.focus).toBe('light');
    expect(adjusted.math?.coversRemaining).toBe(true);
    expect(adjusted.phases.length).toBeLessThanOrEqual(8);
  });

  it('does not lower an already-covering plan and reports impossible caps honestly', () => {
    const covering = adjustPlanProposal(screenshotProposal, {
      ...input,
      remainingChunks: 200,
    });
    expect(covering.phases[1].chunksPerDay).toBe(20);
    expect(covering.math?.coversRemaining).toBe(true);

    const impossible = adjustPlanProposal(screenshotProposal, {
      ...input,
      remainingChunks: 5000,
    });
    expect(Math.max(...impossible.phases.map((phase) => phase.chunksPerDay))).toBe(60);
    expect(impossible.math?.coversRemaining).toBe(false);
    expect(impossible.math?.shortfallChunks).toBeGreaterThan(0);
  });

  it('phase math subtotals sum to the counted total', () => {
    const math = planProposalMath(screenshotProposal.phases, input);
    expect(math.phaseTotals.reduce((sum, item) => sum + item.totalChunks, 0))
      .toBe(math.totalChunks);
    expect(math.totalChunks).toBe(292);
    expect(math.shortfallChunks).toBe(173);
  });

  it('fixes an already-applied short plan, preserving shape, light, and interview day', () => {
    // The applied plan from the screenshot: interview day sits inside
    // the heavy MFT phase, and the plan is 173 chunks short.
    const applied: PlanPhase[] = [
      { label: 'Light until biology final', start: '2026-12-26', end: '2026-12-28', chunksPerDay: 4, focus: 'light' },
      { label: 'Heavy before interview', start: '2026-12-29', end: '2027-01-03', chunksPerDay: 20, focus: 'interview' },
      { label: 'Heavy until the MFT', start: '2027-01-04', end: '2027-01-13', chunksPerDay: 20, focus: 'mft' },
    ];
    const fixInput = { ...input, interviewDate: '2027-01-04' };
    const fixed = fixAppliedPlan(applied, fixInput);
    expect(fixed.phases.map((phase) => phase.chunksPerDay)).toEqual([4, 35, 5, 35]);
    expect(fixed.phases.map((phase) => phase.label)).toEqual([
      'Light until biology final',
      'Heavy before interview',
      'Interview day',
      'Heavy until the MFT',
    ]);
    expect(fixed.phases[0].focus).toBe('light');
    expect(fixed.phases[2]).toMatchObject({
      start: '2027-01-04', end: '2027-01-04', focus: 'light',
    });
    expect(fixed.phases[3].end).toBe('2027-01-11');
    expect(fixed.math?.phaseTotals.map((item) => item.totalChunks))
      .toEqual([12, 210, 5, 245]);
    expect(fixed.math?.totalChunks).toBe(472);
    expect(fixed.math?.coversRemaining).toBe(true);
    expect(fixed.explanation).toContain('Same shape');

    // 28 is only the flat average; heavy days need 35 with light kept.
    expect(requiredHeavyChunksPerDay(applied, fixInput)).toBe(35);
    const pace = finishPace({
      remainingChunks: 465,
      phases: applied,
      defaultChunksPerDay: 5,
      today: '2026-12-26',
      mftDate: '2027-01-14',
      interviewDate: '2027-01-04',
    });
    expect(pace?.plannedChunks).toBe(292);
    expect(pace?.requiredPerDay).toBe(28);
    expect(pace?.heavyRequiredPerDay).toBe(35);
    expect(pace?.onPace).toBe(false);
  });
});
