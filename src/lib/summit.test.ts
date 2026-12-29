import { describe, expect, it } from 'vitest';
import { placeCamps, pointAt, shareBy, TRAIL, weekOf } from './summit';

describe('summit climb', () => {
  it('starts at base camp and ends on the summit', () => {
    expect(pointAt(0).point).toEqual(TRAIL[0]);
    expect(pointAt(1).point[0]).toBeCloseTo(TRAIL[TRAIL.length - 1][0]);
    expect(pointAt(1).point[1]).toBeCloseTo(TRAIL[TRAIL.length - 1][1]);
    expect(pointAt(7).point[0]).toBeCloseTo(TRAIL[TRAIL.length - 1][0]);
    expect(pointAt(7).point[1]).toBeCloseTo(TRAIL[TRAIL.length - 1][1]);
  });

  it('places a dated flag by following the plan from today', () => {
    const input = {
      today: '2026-03-01', phases: [], defaultChunksPerDay: 5,
      doneChunks: 10, totalChunks: 100, doneToday: 2,
    };
    expect(shareBy('2026-03-01', input)).toBeCloseTo(0.1);
    // 3 left today, then 5 tomorrow.
    expect(shareBy('2026-03-03', input)).toBeCloseTo(0.18);
    expect(shareBy('2027-03-01', input)).toBe(1);
  });

  it('shows the Sunday to Saturday week around today', () => {
    const week = weekOf('2026-12-28');
    expect(week[0]).toBe('2026-12-27');
    expect(week[6]).toBe('2027-01-02');
  });

  it('shares one badge between crowded camps and keeps it off a flag', () => {
    const placed = placeCamps(
      [{ number: 2, point: [100, 200] }, { number: 3, point: [108, 198] }, { number: 4, point: [200, 100] }],
      [[104, 199]],
    );
    expect(placed).toEqual([
      { numbers: [2, 3], point: [104, 219] },
      { numbers: [4], point: [200, 100] },
    ]);
  });
});
