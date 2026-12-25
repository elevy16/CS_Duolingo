import { describe, expect, it } from 'vitest';
import { mftGapAdvice, type MftGroupCoverage } from './mftGap';

const groups = (pcts: Record<string, number>): MftGroupCoverage[] =>
  [
    ['Programming', '21–27%', 24],
    ['Systems', '16–24%', 20],
    ['Algorithms & Complexity', '16–22%', 19],
    ['Discrete Structures', '15–21%', 18],
    ['Software Engineering', '3–9%', 6],
  ].map(([category, weight, weightMid]) => {
    const pct = pcts[category as string] ?? 0;
    return {
      category: category as string,
      weight: weight as string,
      weightMid: weightMid as number,
      chunksDone: Math.round(pct * 100),
      chunksTotal: 100,
      pct,
    };
  });

const base = {
  bankedTopics: 0,
  totalTopics: 41,
  daysLeft: 20,
  behindHoles: [],
  currentTopicTitle: 'Hash Maps & Sets',
};

describe('stage-aware MFT gap advice', () => {
  it('early on path order: no biggest-gap callout, neutral summary', () => {
    // A learner at 0 banked, 1 chunk done: Systems is untouched only
    // because it is later on the path.
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.01 }),
      overallPct: 0.003,
    });
    expect(advice.kind).toBe('neutral');
    expect(advice.message).not.toContain('Biggest gap');
    expect(advice.message).toContain('path order');
    expect(advice.message).toContain('Programming');
    expect(advice.message).toContain('final week');
  });

  it('mid-path following order still gets no gap advice', () => {
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.9, Systems: 0.1 }),
      overallPct: 0.4,
      bankedTopics: 12,
    });
    expect(advice.kind).toBe('neutral');
    expect(advice.message).not.toContain('Biggest gap');
  });

  it('skipped or shaky topics behind her position surface as revisits', () => {
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.5 }),
      overallPct: 0.2,
      bankedTopics: 5,
      behindHoles: [
        { topicTitle: 'Recursion', category: 'Programming', kind: 'shaky' },
        { topicTitle: 'Linked Lists', category: 'Programming', kind: 'skipped' },
      ],
    });
    expect(advice.kind).toBe('behind-holes');
    expect(advice.message).toContain('Recursion');
    expect(advice.message).toContain('behind you');
  });

  it('final-week triage names the least covered heavy category', () => {
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.8, Systems: 0.2, 'Algorithms & Complexity': 0.7, 'Discrete Structures': 0.6 }),
      overallPct: 0.6,
      bankedTopics: 25,
      daysLeft: 5,
    });
    expect(advice.kind).toBe('gap');
    if (advice.kind === 'gap') {
      expect(advice.category).toBe('Systems');
      expect(advice.triage).toBe(true);
    }
    expect(advice.message).toContain('triage');
  });

  it('most of path done earns biggest-gap advice relative to coverage', () => {
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.95, Systems: 0.4, 'Algorithms & Complexity': 0.9, 'Discrete Structures': 0.85 }),
      overallPct: 0.8,
      bankedTopics: 34,
      daysLeft: 20,
    });
    expect(advice.kind).toBe('gap');
    expect(advice.message).toContain('Biggest gap worth closing: Systems');
  });

  it('even coverage late gets no invented gap', () => {
    const advice = mftGapAdvice({
      ...base,
      groups: groups({ Programming: 0.8, Systems: 0.8, 'Algorithms & Complexity': 0.8, 'Discrete Structures': 0.8 }),
      overallPct: 0.8,
      bankedTopics: 34,
      daysLeft: 3,
    });
    expect(advice.kind).toBe('neutral');
    expect(advice.message).toContain('fairly even');
  });
});
