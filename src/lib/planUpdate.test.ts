import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { completeChunk, emptyProgress, setMftDate, setPlanPhases } from './progress';
import { planUpdate } from './planUpdate';

const topic = topics[0];
function studied(count: number, day: string) {
  // No test date, so the goal stays at the chosen five a day.
  let p = emptyProgress();
  for (const chunk of topic.chunks.slice(0, count)) p = completeChunk(p, topic, chunk.id, day, {});
  return p;
}

describe('plan update note', () => {
  it('says nothing to a brand-new learner', () => {
    expect(planUpdate(emptyProgress(), topics, '2027-01-05')).toBeNull();
  });

  it('reports extra and short days against the default five', () => {
    expect(planUpdate(studied(7, '2027-01-04'), topics, '2027-01-05')?.title).toBe('Yesterday you did 2 chunks extra');
    const short = planUpdate(studied(4, '2027-01-04'), topics, '2027-01-05');
    expect(short?.title).toBe('Yesterday was 1 chunk short of plan');
    expect(short?.detail).toContain('Today’s goal: 5.');
  });

  it('stays quiet on an exact day and once dismissed', () => {
    expect(planUpdate(studied(5, '2027-01-04'), topics, '2027-01-05')).toBeNull();
    const seen = { ...studied(7, '2027-01-04'), planNoticeSeenOn: '2027-01-05' };
    expect(planUpdate(seen, topics, '2027-01-05')).toBeNull();
  });

  it('says why the goal held still when spare room covers a short day', () => {
    // 30 a day has far more room than the chunks left, but the goal
    // is only unchanged when the fit rounds back to the written number.
    const total = topics.reduce((n, t) => n + t.chunks.length, 0);
    const days = 20;
    const perDay = Math.ceil((total - 3) / days);
    let p = setMftDate(emptyProgress(), '2027-01-27');
    p = setPlanPhases(p, [
      { label: 'Push', start: '2027-01-04', end: '2027-01-26', chunksPerDay: perDay, focus: 'mft' },
    ], '', '2027-01-04');
    for (const chunk of topic.chunks.slice(0, 3)) p = completeChunk(p, topic, chunk.id, '2027-01-04', {});
    const note = planUpdate(p, topics, '2027-01-05');
    expect(note?.detail).toContain(`Your goal stays at ${perDay} because your plan still has spare room.`);
  });
});
