import { describe, expect, it } from 'vitest';
import curriculum from './curriculum.json';
import { QUICK_CHECKS, quickCheck } from './quickChecks';
import { gradeConcepts } from '../lib/grading';
import type { Topic } from '../lib/types';

const topics = (curriculum as { topics: Topic[] }).topics;
const learnChunks = topics.flatMap((t) =>
  t.chunks.filter((c) => c.kind === 'learn').map((c) => ({ topic: t, chunk: c })),
);

describe('quick checks', () => {
  it('covers every learn chunk exactly once', () => {
    expect(learnChunks.length).toBeGreaterThan(100);
    expect(Object.keys(QUICK_CHECKS).length).toBe(learnChunks.length);
    for (const { topic, chunk } of learnChunks) {
      expect(quickCheck(topic.id, chunk.id), `${topic.id}:${chunk.id}`).toBeDefined();
    }
  });

  it('never uses the generic template or quotes the chunk title', () => {
    for (const { topic, chunk } of learnChunks) {
      const check = quickCheck(topic.id, chunk.id)!;
      expect(check.prompt.toLowerCase()).not.toContain('main idea');
      expect(check.prompt.toLowerCase()).not.toContain('why does it matter');
      expect(check.prompt).not.toContain(chunk.title);
      expect(check.prompt.length).toBeGreaterThan(30);
      expect(check.concepts.length).toBeGreaterThanOrEqual(2);
      expect(check.concepts.length).toBeLessThanOrEqual(4);
    }
  });

  it('hash maps first chunk asks the concrete set-vs-map question', () => {
    const check = quickCheck('hash-map', 'learn-1')!;
    expect(check.prompt).toContain('hash set');
    expect(check.prompt).toContain('hash map');
    const good =
      'A hash set only tells whether Maya is present, so I need a hash map because it stores a value for each key, with her phone number attached to her name.';
    expect(gradeConcepts(good, check.concepts).passed).toBe(true);
  });
});
