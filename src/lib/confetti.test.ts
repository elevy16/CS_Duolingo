import { describe, expect, it } from 'vitest';
import {
  CONFETTI_FRAMES,
  CONFETTI_PIECES,
  isConfettiMilestone,
  questJustFinished,
  rankJustUp,
} from './confetti';

describe('confetti milestones', () => {
  it('never fires for an ordinary chunk', () => {
    expect(isConfettiMilestone({ ordinaryChunk: true })).toBe(false);
    // Teach-back alone banks a topic for review; with the interview
    // chunk still ahead it is an ordinary chunk, not a milestone.
    expect(
      isConfettiMilestone({ ordinaryChunk: true, topicComplete: false }),
    ).toBe(false);
    expect(isConfettiMilestone({})).toBe(false);
  });

  it('fires for each real milestone', () => {
    expect(isConfettiMilestone({ topicComplete: true })).toBe(true);
    expect(isConfettiMilestone({ checkpointPassed: true })).toBe(true);
    expect(isConfettiMilestone({ questFinished: true })).toBe(true);
    expect(isConfettiMilestone({ rankUp: true })).toBe(true);
    expect(isConfettiMilestone({ mockComplete: true })).toBe(true);
  });

  it('quest finish is the crossing only, not every round after', () => {
    expect(questJustFinished(2, 3, 3)).toBe(true);
    expect(questJustFinished(3, 4, 3)).toBe(false);
    expect(questJustFinished(0, 1, 3)).toBe(false);
  });

  it('rank up needs an actual title change', () => {
    expect(rankJustUp('Warming Up', 'Finding the Rhythm')).toBe(true);
    expect(rankJustUp('Warming Up', 'Warming Up')).toBe(false);
  });

  it('burst stays toned down', () => {
    expect(CONFETTI_PIECES).toBeLessThanOrEqual(40);
    expect(CONFETTI_FRAMES).toBeLessThanOrEqual(90);
  });
});
