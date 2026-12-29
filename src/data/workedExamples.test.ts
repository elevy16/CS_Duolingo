import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { examples, workedExamples } from './workedExamples';

describe('worked examples', () => {
  it('every topic with code questions teaches tracing in its last lesson', () => {
    for (const topic of topics) {
      if (!topic.questions.some((q) => q.q.includes('```'))) continue;
      const learn = topic.chunks.filter((c) => c.kind === 'learn');
      expect(learn[learn.length - 1].workedExample, topic.id).toContain('### Trace it');
    }
  });

  it('every example belongs to a real topic and has even tables', () => {
    for (const [id, e] of Object.entries(examples)) {
      expect(topics.some((t) => t.id === id), id).toBe(true);
      for (const row of e.rows) expect(row, id).toHaveLength(e.head.length);
      expect(workedExamples[id]).not.toContain('—');
    }
  });
});
