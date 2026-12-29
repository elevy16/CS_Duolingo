import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { completeChunk, emptyProgress } from './progress';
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
});
