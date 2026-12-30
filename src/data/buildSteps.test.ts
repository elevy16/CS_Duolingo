import { describe, expect, it } from 'vitest';
import { builds, litLines } from './buildSteps';
import { topics } from './curriculum';

describe('build walkthroughs', () => {
  it('every step points at a line that exists', () => {
    for (const [id, build] of Object.entries(builds)) {
      for (const step of build.steps) {
        expect(litLines(build.code, step.at).length, `${id}: ${step.at}`).toBeGreaterThan(0);
      }
    }
  });

  it('a full line wins over a longer line that contains it', () => {
    expect(litLines(builds['linked-list'].code, 'return head')).toEqual([11]);
  });

  it('every walkthrough is in a lesson, and its code fits a phone', () => {
    for (const [id, build] of Object.entries(builds)) {
      expect(topics.find((t) => t.id === id)?.chunks.some((c) => c.build === build), id).toBe(true);
      for (const line of build.code.split('\n')) expect(line.length, `${id}: ${line}`).toBeLessThanOrEqual(40);
    }
  });
});
