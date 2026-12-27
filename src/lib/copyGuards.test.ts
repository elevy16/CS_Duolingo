import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { emptyProgress, setMftDate, setPlanPhases } from './progress';
import { planAnalytics } from './plan';
import { questCompletionSummary, questStatus } from './quest';
import { bufferLabel, fixAppliedPlan } from './planPhases';
import { mftGapAdvice } from './mftGap';
import { bossLockReason, mockPool } from './learningModes';

/**
 * Copy guards for strings generated in lib: no internal scheduling
 * vocabulary, no em dashes, and plan/quest lines stay one short
 * sentence or two short counts. Internal identifiers may keep their
 * names; learner-facing text may not use them.
 */

const BANNED = /\b(slack|shortfall|absorb|absorbs|carry forward|carry-forward|weak spot|shakiest)\b/i;

const sources = import.meta.glob('./*.ts', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

describe('lib copy guards', () => {
  it('no banned vocabulary or em dashes inside lib string literals', () => {
    const files = Object.entries(sources).filter(
      ([path]) => !/\.test\.ts$/.test(path),
    );
    expect(files.length).toBeGreaterThan(10);
    for (const [path, source] of files) {
      for (const line of source.split('\n')) {
        const trimmed = line.trim();
        if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
        const literals = line.match(/'[^']*'|"[^"]*"|`[^`]*`/g) ?? [];
        for (const literal of literals) {
          expect(literal, `${path}: ${line.trim()}`).not.toMatch(BANNED);
          expect(literal, `${path}: ${line.trim()}`).not.toContain('—');
        }
      }
    }
  });

  it('plan framing is one short neutral sentence in every case', () => {
    const cases = [
      planAnalytics(emptyProgress(), topics, '2026-12-24'),
      planAnalytics(setMftDate(emptyProgress(), '2027-01-14'), topics, '2026-12-24'),
      planAnalytics(setMftDate(emptyProgress(), '2027-06-01'), topics, '2026-12-24'),
      planAnalytics(
        setPlanPhases(
          setMftDate(emptyProgress(), '2027-01-14'),
          [{ label: 'Light', start: '2026-12-25', end: '2027-01-13', chunksPerDay: 2, focus: 'light' }],
          '',
          '2026-12-25',
        ),
        topics,
        '2026-12-25',
      ),
    ];
    for (const plan of cases) {
      expect(plan.framing).not.toMatch(BANNED);
      expect(plan.framing).not.toContain('—');
      expect(plan.framing.length).toBeLessThanOrEqual(180);
      expect(plan.framing.split('. ').length).toBeLessThanOrEqual(2);
      expect(plan.headline).not.toMatch(BANNED);
    }
  });

  it('quest lines are counts only, with neutral pace', () => {
    let p = setMftDate(emptyProgress(), '2027-01-14');
    p = setPlanPhases(
      p,
      [{ label: 'Heavy', start: '2026-12-25', end: '2027-01-13', chunksPerDay: 20, focus: 'mft' }],
      '',
      '2026-12-25',
    );
    const status = questStatus(p, topics, '2026-12-26');
    const summary = questCompletionSummary(p, topics, '2026-12-26');
    for (const line of [status.paceLine ?? '', summary.recalcLine, summary.planLine]) {
      expect(line).not.toMatch(BANNED);
      expect(line).not.toContain('—');
      expect(line).not.toMatch(/\bbehind\b/i);
      expect(line.length).toBeLessThanOrEqual(140);
    }
    expect(summary.recalcLine).toMatch(/chunks today/);
  });

  it('plan fix, buffer, gap advice, and lock reasons stay plain', () => {
    const fixed = fixAppliedPlan(
      [{ label: 'Light', start: '2026-12-25', end: '2027-01-13', chunksPerDay: 2, focus: 'light' }],
      {
        today: '2026-12-25',
        mftDate: '2027-01-14',
        remainingChunks: 200,
        defaultChunksPerDay: 5,
      },
    );
    const advice = mftGapAdvice({
      groups: [{
        category: 'Systems', weight: '20%', weightMid: 20,
        chunksDone: 1, chunksTotal: 10, pct: 0.1,
      }],
      overallPct: 0.9,
      bankedTopics: 30,
      totalTopics: 42,
      daysLeft: 5,
      behindHoles: [{ topicTitle: 'Trees', category: 'Algorithms', kind: 'shaky' }],
      currentTopicTitle: 'Graphs',
    });
    const lines = [
      fixed.explanation,
      bufferLabel(-3),
      bufferLabel(3),
      advice.message,
      bossLockReason(emptyProgress(), topics) ?? '',
      mockPool(emptyProgress(), topics).note ?? '',
    ];
    for (const line of lines) {
      expect(line).not.toMatch(BANNED);
      expect(line).not.toContain('—');
    }
  });
});
