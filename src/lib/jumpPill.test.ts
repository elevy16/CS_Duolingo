import { describe, expect, it } from 'vitest';
import { jumpArrow, jumpDirection } from './jumpPill';

const VIEWPORT = 800;

describe('jumpDirection', () => {
  it('points down when the current topic is below the viewport', () => {
    expect(jumpDirection(900, 1040, VIEWPORT)).toBe('down');
    expect(jumpDirection(VIEWPORT, VIEWPORT + 140, VIEWPORT)).toBe('down');
  });

  it('points up when the current topic is above the viewport', () => {
    expect(jumpDirection(-300, -160, VIEWPORT)).toBe('up');
    expect(jumpDirection(-140, 0, VIEWPORT)).toBe('up');
  });

  it('returns null while any part of the target is on screen', () => {
    expect(jumpDirection(200, 340, VIEWPORT)).toBeNull();
    expect(jumpDirection(0, VIEWPORT, VIEWPORT)).toBeNull();
    // Clipped by either edge still counts as on screen: pill hidden.
    expect(jumpDirection(-60, 80, VIEWPORT)).toBeNull();
    expect(jumpDirection(720, 860, VIEWPORT)).toBeNull();
  });

  it('flips as scrolling passes the target', () => {
    // Scrolling down toward a topic below, reaching it, then passing it.
    expect(jumpDirection(1200, 1340, VIEWPORT)).toBe('down');
    expect(jumpDirection(300, 440, VIEWPORT)).toBeNull();
    expect(jumpDirection(-400, -260, VIEWPORT)).toBe('up');
    // Scrolling back up flips it again.
    expect(jumpDirection(1200, 1340, VIEWPORT)).toBe('down');
  });
});

describe('jumpArrow', () => {
  it('renders an up arrow for up and a down arrow for down', () => {
    expect(jumpArrow('up')).toBe('↑');
    expect(jumpArrow('down')).toBe('↓');
  });
});
