import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { mftExamples } from './mftExamples';

describe('solved examples', () => {
  it('each one is shown in its topic’s last lesson', () => {
    for (const [id, text] of Object.entries(mftExamples)) {
      const learn = topics.find((t) => t.id === id)?.chunks.filter((c) => c.kind === 'learn');
      expect(learn?.[learn.length - 1].workedExample, id).toContain(text);
    }
  });
});
