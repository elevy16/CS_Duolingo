import { describe, expect, it } from 'vitest';
import {
  DUE_GLOW,
  GLOW_FLOOR,
  SHAKY_GLOW_CAP,
  decayStage,
  glowForTopic,
  relightCopy,
  segmentGlow,
  type DecayStage,
  type TopicDecayState,
} from './decay';
import { addDays, emptyProgress, gradeReview } from './progress';
import type { Topic } from './types';

function state(overrides: Partial<TopicDecayState> = {}): TopicDecayState {
  return {
    bankedOn: '2027-01-01',
    reviewDue: '2027-01-15',
    reviewIntervalDays: 14,
    shaky: false,
    ...overrides,
  };
}

describe('segmentGlow', () => {
  it('is fully lit on the banking day and the day of a review', () => {
    expect(segmentGlow(state(), '2027-01-01')).toBe(1);
    // Reviewed on Jan 15, next review Jan 29 on a 14-day interval.
    const reviewed = state({ reviewDue: '2027-01-29' });
    expect(segmentGlow(reviewed, '2027-01-15')).toBe(1);
  });

  it('barely dims in the first days of a long interval', () => {
    expect(segmentGlow(state(), '2027-01-02')).toBeGreaterThan(0.99);
    expect(segmentGlow(state(), '2027-01-08')).toBeCloseTo(0.86, 2);
  });

  it('reaches DUE_GLOW exactly on the due date', () => {
    expect(segmentGlow(state(), '2027-01-15')).toBe(DUE_GLOW);
    const oneDay = state({ reviewDue: '2027-01-02', reviewIntervalDays: 1 });
    expect(segmentGlow(oneDay, '2027-01-01')).toBe(1);
    expect(segmentGlow(oneDay, '2027-01-02')).toBe(DUE_GLOW);
  });

  it('fades monotonically from banking through long past due', () => {
    let previous = 1;
    for (let offset = 0; offset <= 120; offset += 1) {
      const glow = segmentGlow(state(), addDays('2027-01-01', offset));
      expect(glow).toBeLessThanOrEqual(previous);
      previous = glow;
    }
  });

  it('never falls below the floor, however long review waits', () => {
    for (const today of ['2027-01-29', '2027-03-01', '2028-01-01', '2030-06-15']) {
      expect(segmentGlow(state(), today)).toBe(GLOW_FLOOR);
    }
    expect(GLOW_FLOOR).toBeGreaterThan(0);
  });

  it('eases past due toward the floor instead of dropping at once', () => {
    const dayAfterDue = segmentGlow(state(), '2027-01-16');
    expect(dayAfterDue).toBeLessThan(DUE_GLOW);
    expect(dayAfterDue).toBeGreaterThan(GLOW_FLOOR);
  });

  it('caps a shaky topic even when its due date was just pulled to tomorrow', () => {
    // A flag or failed review sets interval 1, due tomorrow: without the
    // cap this would compute as freshly lit.
    const shaky = state({ reviewDue: '2027-01-02', reviewIntervalDays: 1, shaky: true });
    expect(segmentGlow(shaky, '2027-01-01')).toBe(SHAKY_GLOW_CAP);
    expect(segmentGlow(shaky, '2027-02-01')).toBe(GLOW_FLOOR);
  });

  it('re-lights to full after a passed review moves the due date out', () => {
    const topic = { id: 'hash-map' } as Topic;
    const p = emptyProgress();
    p.topics['hash-map'] = {
      chunksDone: { teachback: '2027-01-01' },
      reviewDue: '2027-01-02',
      reviewIntervalDays: 1,
      timesReviewed: 0,
      shaky: false,
      bankedOn: '2027-01-01',
      ease: 2.5,
      reviewStreak: 0,
    };
    expect(segmentGlow(p.topics['hash-map'], '2027-01-10')).toBe(GLOW_FLOOR);
    const after = gradeReview(p, topic, true, '2027-01-10');
    expect(segmentGlow(after.topics['hash-map'], '2027-01-10')).toBe(1);
    expect(decayStage(after.topics['hash-map'], '2027-01-10')).toBe('fresh');
  });

  it('does not re-light after a failed review', () => {
    const topic = { id: 'hash-map' } as Topic;
    const p = emptyProgress();
    p.topics['hash-map'] = {
      chunksDone: { teachback: '2027-01-01' },
      reviewDue: '2027-01-15',
      reviewIntervalDays: 14,
      timesReviewed: 1,
      shaky: false,
      bankedOn: '2027-01-01',
      ease: 2.5,
      reviewStreak: 1,
    };
    const after = gradeReview(p, topic, false, '2027-01-15');
    expect(segmentGlow(after.topics['hash-map'], '2027-01-15')).toBe(SHAKY_GLOW_CAP);
  });
});

describe('decayStage', () => {
  it('walks fresh, fading, due, overdue across a 14-day interval', () => {
    expect(decayStage(state(), '2027-01-01')).toBe('fresh');
    expect(decayStage(state(), '2027-01-07')).toBe('fresh');
    expect(decayStage(state(), '2027-01-08')).toBe('fading');
    expect(decayStage(state(), '2027-01-14')).toBe('fading');
    expect(decayStage(state(), '2027-01-15')).toBe('due');
    expect(decayStage(state(), '2027-01-16')).toBe('overdue');
    expect(decayStage(state(), '2027-06-01')).toBe('overdue');
  });

  it('goes fresh to due overnight on a 1-day interval', () => {
    const oneDay = state({ reviewDue: '2027-01-02', reviewIntervalDays: 1 });
    expect(decayStage(oneDay, '2027-01-01')).toBe('fresh');
    expect(decayStage(oneDay, '2027-01-02')).toBe('due');
    expect(decayStage(oneDay, '2027-01-03')).toBe('overdue');
  });

  it('reads a shaky topic as at least fading', () => {
    expect(decayStage(state({ shaky: true }), '2027-01-02')).toBe('fading');
    expect(decayStage(state({ shaky: true }), '2027-01-15')).toBe('due');
    expect(decayStage(state({ shaky: true }), '2027-01-16')).toBe('overdue');
  });
});

describe('missing, invalid, and future dates', () => {
  it('never-banked topics glow at full with no stage', () => {
    const neverBanked = state({ bankedOn: null, reviewDue: null });
    expect(segmentGlow(neverBanked, '2027-01-10')).toBe(1);
    expect(decayStage(neverBanked, '2027-01-10')).toBeNull();
    expect(glowForTopic(neverBanked, '2027-01-10')).toEqual({
      glow: 1,
      stage: null,
      copy: null,
    });
  });

  it('is safe with no state at all', () => {
    for (const missing of [undefined, null]) {
      expect(segmentGlow(missing, '2027-01-10')).toBe(1);
      expect(decayStage(missing, '2027-01-10')).toBeNull();
    }
  });

  it('does not invent a fade from unusable dates', () => {
    const cases: TopicDecayState[] = [
      state({ reviewDue: null }),
      state({ reviewDue: 'soon' }),
      state({ bankedOn: '2027-13-40' }),
      state({ bankedOn: null }),
    ];
    for (const bad of cases) {
      expect(segmentGlow(bad, '2027-01-10')).toBe(1);
      expect(decayStage(bad, '2027-01-10')).toBeNull();
    }
    expect(segmentGlow(state(), 'not-a-date')).toBe(1);
    expect(decayStage(state(), 'not-a-date')).toBeNull();
  });

  it('falls back to a 1-day interval when the stored interval is unusable', () => {
    for (const reviewIntervalDays of [0, -3, Number.NaN]) {
      const bad = state({ reviewIntervalDays });
      expect(segmentGlow(bad, '2027-01-10')).toBe(1);
      expect(segmentGlow(bad, '2027-01-15')).toBe(DUE_GLOW);
      expect(decayStage(bad, '2027-01-16')).toBe('overdue');
    }
  });

  it('treats future-dated schedules as freshly lit', () => {
    const future = state({ bankedOn: '2027-02-01', reviewDue: '2027-02-15' });
    expect(segmentGlow(future, '2027-01-10')).toBe(1);
    expect(decayStage(future, '2027-01-10')).toBe('fresh');
  });
});

describe('relightCopy', () => {
  it('says nothing when fresh or when there is no review clock', () => {
    expect(relightCopy('fresh')).toBeNull();
    expect(relightCopy(null)).toBeNull();
  });

  it('offers a calm re-light line once review approaches', () => {
    expect(relightCopy('fading')).toBe('A review will re-light this');
    expect(relightCopy('due')).toBe('Review re-lights this');
    expect(relightCopy('overdue')).toBe('Still yours. Review re-lights this');
  });

  it('contains no guilt or alarm words in any stage', () => {
    const banned = [
      'behind',
      'forget',
      'forgot',
      'lost',
      'late',
      'missed',
      'overdue',
      'decay',
      'fading',
      'guilt',
      'fail',
    ];
    const stages: (DecayStage | null)[] = ['fresh', 'fading', 'due', 'overdue', null];
    for (const stage of stages) {
      const copy = relightCopy(stage)?.toLowerCase() ?? '';
      for (const word of banned) expect(copy).not.toContain(word);
    }
  });
});

describe('glowForTopic', () => {
  it('bundles glow, stage, and copy for the UI', () => {
    expect(glowForTopic(state(), '2027-01-15')).toEqual({
      glow: DUE_GLOW,
      stage: 'due',
      copy: 'Review re-lights this',
    });
    expect(glowForTopic(state(), '2027-01-01')).toEqual({
      glow: 1,
      stage: 'fresh',
      copy: null,
    });
  });
});
