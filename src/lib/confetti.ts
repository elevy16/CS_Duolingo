/**
 * Confetti is for real milestones only. Finishing an ordinary chunk gets
 * a subtle check/XP pop on its row instead — a full-screen burst for
 * every chunk (or for the chunk that happens to close the daily quest
 * at full intensity) is, a bit much.
 *
 * The burst itself is also toned down: fewer, smaller pieces for a
 * shorter time than the original 90 pieces over 150 frames.
 */
export const CONFETTI_PIECES = 36;
export const CONFETTI_FRAMES = 80;

export interface ConfettiSignals {
  /**
   * Every chunk of a topic is now green. Teach-back alone banks the
   * topic for spaced review, but it is not the finish: the interview
   * chunk usually still follows, so confetti waits for all chunks.
   */
  topicComplete?: boolean;
  /** A level checkpoint was passed for the first time. */
  checkpointPassed?: boolean;
  /** Today's quest goal was just reached. */
  questFinished?: boolean;
  /** XP crossed into a new rank. */
  rankUp?: boolean;
  /** A mock interview was completed. */
  mockComplete?: boolean;
  /** An ordinary chunk finished. Never enough on its own. */
  ordinaryChunk?: boolean;
}

export function isConfettiMilestone(signals: ConfettiSignals): boolean {
  return Boolean(
    signals.topicComplete ||
      signals.checkpointPassed ||
      signals.questFinished ||
      signals.rankUp ||
      signals.mockComplete,
  );
}

/** True only on the transition across the quest goal, not after it. */
export function questJustFinished(
  roundsBefore: number,
  roundsAfter: number,
  questGoal: number,
): boolean {
  return roundsBefore < questGoal && roundsAfter >= questGoal;
}

/** True only when the rank title actually changed. */
export function rankJustUp(titleBefore: string, titleAfter: string): boolean {
  return titleBefore !== titleAfter;
}
