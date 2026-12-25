import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { shortWhy } from './topicPage';

const appSource = Object.values(
  import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }),
)[0] as string;

describe('topic page why line', () => {
  it('gives every topic one short sentence for the first screen', () => {
    for (const topic of topics) {
      const line = shortWhy(topic.id, topic.why);
      expect(line.length, topic.id).toBeGreaterThan(0);
      // One sentence: a single terminal punctuation, at the end.
      expect(line.match(/[.!?]/g), topic.id).toHaveLength(1);
      expect(line.endsWith('.'), topic.id).toBe(true);
      // Short enough that title + chips + line + Next chunk fit a phone screen.
      expect(line.split(/\s+/).length, topic.id).toBeLessThanOrEqual(28);
    }
  });

  it('shortens the long hash-map intro without losing the decision it names', () => {
    const topic = topics.find((t) => t.id === 'hash-map')!;
    const line = shortWhy(topic.id, topic.why);
    expect(line).toContain('hash map');
    expect(line).toContain('hash set');
    expect(line.length).toBeLessThan(topic.why.length / 2);
  });

  it('orders the topic page: why line, Next chunk, chunks, then reference', () => {
    const topicView = appSource.slice(appSource.indexOf("view.name === 'topic'"));
    const order = [
      'topic-why',
      'Next chunk:',
      'chunk-list',
      'topic-reference',
      'The two-minute version',
      'Why this topic matters',
      'Recap: story, definition, and example',
      'How this connects',
    ].map((marker) => topicView.indexOf(marker));
    for (const index of order) expect(index).toBeGreaterThan(-1);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    // The full intro is preserved in the collapsed reference, not deleted.
    expect(topicView).toContain('{topic.why}');
  });
});
