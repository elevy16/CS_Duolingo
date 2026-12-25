import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import {
  completeChunk,
  daysUntilMft,
  emptyProgress,
  exportProgress,
  gradeReview,
  maxReviewInterval,
  migrateProgress,
  parseProgressImport,
  setMftDate,
  setStudyHours,
  setPlanPhases,
  clearPlanPhases,
  skipMftSetup,
} from './progress';
import { countdownLabel, planAnalytics, shouldShowMftSetup } from './plan';

describe('MFT date storage', () => {
  it('sets, clears, and survives export/import and migration', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    expect(p.mftDate).toBe('2027-01-14');
    expect(p.mftSetupSeen).toBe(true);
    const roundTripped = parseProgressImport(exportProgress(p));
    expect(roundTripped.mftDate).toBe('2027-01-14');
    p = setMftDate(p, null);
    expect(p.mftDate).toBeNull();
    // Old progress without the fields migrates with sensible defaults.
    const legacy = { ...emptyProgress() } as Record<string, unknown>;
    delete legacy.mftDate;
    delete legacy.mftSetupSeen;
    delete legacy.studyHoursPerDay;
    const migrated = migrateProgress(legacy);
    expect(migrated.mftDate).toBeNull();
    expect(migrated.mftSetupSeen).toBe(false);
    expect(migrated.studyHoursPerDay).toBe(1.5);
    // Garbage dates never stick.
    expect(migrateProgress({ ...emptyProgress(), mftDate: 'soon' }).mftDate).toBeNull();
    expect(setMftDate(emptyProgress(), '2027-02-30').mftDate).toBeNull();
  });

  it('counts days and labels the countdown calmly', () => {
    expect(daysUntilMft('2027-01-14', '2026-12-24')).toBe(21);
    const p = setMftDate(emptyProgress(), '2027-01-14');
    expect(countdownLabel(p, '2026-12-24')).toContain('21 days to your MFT');
    expect(countdownLabel(p, '2027-01-14')).toContain('today');
    expect(countdownLabel(p, '2027-01-20')).toContain('has passed');
    expect(countdownLabel(emptyProgress(), '2026-12-24')).toBeNull();
  });

  it('review interval cap follows the chosen date, no assumed horizon', () => {
    expect(maxReviewInterval('2026-12-24')).toBe(60); // no date chosen, no horizon assumed
    expect(maxReviewInterval('2027-02-01')).toBe(60);
    // A later chosen date keeps the weekly cap until that date.
    expect(maxReviewInterval('2027-02-01', '2027-03-01')).toBe(7);
    expect(maxReviewInterval('2027-03-02', '2027-03-01')).toBe(60);
    // gradeReview uses the stored date end to end.
    let p = setMftDate(emptyProgress(), '2027-03-01');
    const topic = topics[0];
    p.topics[topic.id] = {
      chunksDone: {}, reviewDue: '2027-02-01', reviewIntervalDays: 7,
      timesReviewed: 0, shaky: false, bankedOn: '2027-01-01',
      ease: 2.5, reviewStreak: 0,
    };
    const graded = gradeReview(p, topic, true, '2027-02-01');
    expect(graded.topics[topic.id].reviewIntervalDays).toBeLessThanOrEqual(7);
  });
});

describe('first-run setup', () => {
  it('shows only for fresh learners who have not answered or skipped', () => {
    expect(shouldShowMftSetup(emptyProgress(), topics)).toBe(true);
    expect(shouldShowMftSetup(skipMftSetup(emptyProgress()), topics)).toBe(false);
    expect(shouldShowMftSetup(setMftDate(emptyProgress(), '2027-01-14'), topics)).toBe(false);
    // Deep into the path: never interrupted.
    let p = emptyProgress();
    for (const topic of topics.slice(0, 3)) {
      for (const chunk of topic.chunks) p = completeChunk(p, topic, chunk.id, '2026-12-24');
    }
    expect(shouldShowMftSetup(p, topics)).toBe(false);
  });
});

describe('plan analytics pacing math', () => {
  it('projects finish and buffer at daily effort levels, no rest buffer', () => {
    const p = setMftDate(emptyProgress(), '2027-01-14');
    const plan = planAnalytics(p, topics, '2026-12-24');
    expect(plan.daysLeft).toBe(21);
    expect(plan.remainingChunks).toBe(483);
    expect(plan.remainingHours).toEqual([40.3, 64.4]);
    expect(plan.effort).toBe(1.5);
    // 1.5 hrs/day = 90 min = 11-18 chunks/day at 5-8 min a chunk.
    expect(plan.projection.chunksPerDay).toEqual([11, 18]);
    expect(plan.projection.daysToFinish).toEqual([27, 43]);
    expect(plan.projection.finishWindow).toEqual(['2027-01-20', '2027-02-05']);
    expect(plan.projection.bufferDays).toEqual([-22, -6]);
    // Finish-everything pace keeps 3 buffer days; with no applied
    // plan the quest target is the default 5, not the pace average.
    expect(plan.pace?.finishBy).toBe('2027-01-11');
    expect(plan.pace?.requiredPerDay).toBe(26);
    expect(plan.pace?.onPace).toBe(false);
    expect(plan.todayTarget.questLearnTarget).toBe(5);
    expect(plan.headline).toContain('26');
    expect(plan.headline).toContain('share');
    expect(plan.headline).toContain('finish every chunk');
    // Effort levels: more hours, earlier finish, bigger buffer.
    const [one, , two] = plan.projections;
    expect(one.hoursPerDay).toBe(1);
    expect(two.daysToFinish[1]).toBeLessThan(one.daysToFinish[1]);
    expect(two.bufferDays![0]).toBeGreaterThan(one.bufferDays![0]);
    // Framing is confident and honest, never guilt or rest-day softening.
    expect(plan.framing).not.toMatch(/rest day|behind|guilt|debt/i);
  });

  it('chosen effort persists and drives the headline projection', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setStudyHours(p, 2);
    const plan = planAnalytics(p, topics, '2026-12-24');
    expect(plan.effort).toBe(2);
    expect(plan.projection.hoursPerDay).toBe(2);
    expect(plan.framing).toContain('2 hours a day');
    expect(setStudyHours(p, 99).studyHoursPerDay).toBe(1.5);
  });

  it('with a comfortable date, framing names the review buffer', () => {
    const p = setStudyHours(setMftDate(emptyProgress(), '2027-02-28'), 2);
    const plan = planAnalytics(p, topics, '2026-12-24');
    expect(plan.projection.bufferDays![0]).toBeGreaterThanOrEqual(3);
    expect(plan.framing).toContain('buffer');
    expect(plan.framing).toContain('super prepared');
  });

  it('no date still shows honest hours and projections', () => {
    const plan = planAnalytics(emptyProgress(), topics, '2026-12-24');
    expect(plan.daysLeft).toBeNull();
    expect(plan.projection.bufferDays).toBeNull();
    expect(plan.remainingHours).toEqual([40.3, 64.4]);
    expect(plan.framing).toContain('hours');
  });
});

describe('personalized phase plan', () => {
  const phases = [
    { label: 'Light until biology final', start: '2026-12-25', end: '2026-12-28', hoursPerDay: 0.5, focus: 'light' as const },
    { label: 'Heavy before my interview', start: '2026-12-29', end: '2027-01-04', hoursPerDay: 2.5, focus: 'interview' as const },
    { label: 'Heavy before the MFT', start: '2027-01-05', end: '2027-01-13', hoursPerDay: 2.5, focus: 'mft' as const },
  ];

  it('drives today target, quest, projection, and survives export/import', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(p, phases, 'Light, then heavy.', '2026-12-25');
    const plan = planAnalytics(p, topics, '2026-12-25');
    expect(plan.personalized).toBe(true);
    expect(plan.currentPhase?.label).toContain('biology');
    expect(plan.todayTarget.hoursPerDay).toBe(0.5);
    expect(plan.todayTarget.chunksPerDay).toEqual([3, 6]);
    // Light phase target is its weighted share of 483 chunks,
    // bounded by what 0.5 planned hours hold: 5.
    expect(plan.todayTarget.questLearnTarget).toBe(5);
    expect(plan.pace?.requiredPerDay).toBeGreaterThan(20);
    expect(plan.phaseProjection?.finishesByMft).toBe(false);
    expect(plan.framing).toContain('Finishing every chunk');
    expect(plan.framing).not.toMatch(/guilt|behind|debt/i);

    const heavy = planAnalytics(p, topics, '2027-01-01');
    expect(heavy.todayTarget.questLearnTarget).toBe(23); // heavy share, capacity-bound, no cap at 8
    expect(heavy.todayTarget.chunksPerDay).toEqual([18, 30]);

    const roundTripped = parseProgressImport(exportProgress(p));
    expect(roundTripped.planPhases).toEqual(phases);
    expect(roundTripped.planExplanation).toBe('Light, then heavy.');

    const cleared = clearPlanPhases(p);
    expect(cleared.planPhases).toEqual([]);
    expect(planAnalytics(cleared, topics, '2026-12-25').personalized).toBe(false);
    expect(planAnalytics(cleared, topics, '2026-12-25').todayTarget.questLearnTarget).toBe(5);
  });

  it('migration sanitizes stored phases and defaults legacy progress', () => {
    const legacy = { ...emptyProgress() } as Record<string, unknown>;
    delete legacy.planPhases;
    expect(migrateProgress(legacy).planPhases).toEqual([]);
    const dirty = migrateProgress({
      ...emptyProgress(),
      mftDate: '2027-01-14',
      planPhases: [
        { label: 'Wild', start: '2026-12-25', end: '2027-03-01', hoursPerDay: 40, focus: 'nope' },
        { label: 'Bad', start: 'x', end: 'y', hoursPerDay: 1, focus: 'mft' },
      ],
    });
    expect(dirty.planPhases).toHaveLength(1);
    expect(dirty.planPhases![0].hoursPerDay).toBe(6);
    expect(dirty.planPhases![0].end).toBe('2027-01-14');
    expect(dirty.planPhases![0].focus).toBe('balanced');
  });

  it('insufficient phases get plain options, no guilt or red language', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(p, [
      { label: 'Very light', start: '2026-12-25', end: '2027-01-13', hoursPerDay: 0.25, focus: 'light' },
    ], '', '2026-12-25');
    const plan = planAnalytics(p, topics, '2026-12-25');
    expect(plan.phaseProjection?.finishesByMft).toBe(false);
    expect(plan.framing).toContain('do not finish every chunk');
    expect(plan.framing).toContain('goal stays');
    expect(plan.framing).not.toMatch(/guilt|behind|debt|alarm/i);
  });
});
