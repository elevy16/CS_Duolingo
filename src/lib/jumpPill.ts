/**
 * Direction for the floating arrow that jumps to the current topic.
 *
 * The arrow should point toward where the current topic actually is
 * relative to the viewport: up when her place is above the current
 * scroll position, down when it is below. While any part of the
 * target is on screen there is nowhere to jump, so this returns
 * null and the arrow stays hidden (the existing behavior).
 */
export type JumpDirection = 'up' | 'down';

export function jumpDirection(
  rectTop: number,
  rectBottom: number,
  viewportHeight: number,
): JumpDirection | null {
  if (rectBottom <= 0) return 'up';
  if (rectTop >= viewportHeight) return 'down';
  return null;
}

export function jumpArrow(direction: JumpDirection): string {
  return direction === 'up' ? '↑' : '↓';
}
