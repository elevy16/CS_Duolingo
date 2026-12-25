import { describe, expect, it } from 'vitest';
import { orderChunks, topics } from '../data/curriculum';
import type { Chunk } from './types';

const styles = import.meta.glob('../styles.css', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const css = Object.values(styles)[0];

describe('matching before flashcards', () => {
  it('orders matching ahead of flashcards in every topic, ids unchanged', () => {
    expect(topics.length).toBeGreaterThan(0);
    for (const topic of topics) {
      const kinds = topic.chunks.map((c) => c.kind);
      expect(kinds.indexOf('matching'), topic.id).toBeGreaterThan(-1);
      expect(kinds.indexOf('matching'), topic.id).toBeLessThan(kinds.indexOf('flashcards'));
      // Progress is keyed by chunk id, so ids must stay the canonical ones.
      expect(topic.chunks.find((c) => c.kind === 'matching')?.id).toBe('matching');
      expect(topic.chunks.find((c) => c.kind === 'flashcards')?.id).toBe('flashcards');
    }
  });

  it('reorders a legacy flashcards-first list without dropping chunks', () => {
    const chunk = (id: string, kind: Chunk['kind']): Chunk => ({ id, kind, title: id, body: null });
    const legacy = [
      chunk('learn-1', 'learn'),
      chunk('flashcards', 'flashcards'),
      chunk('matching', 'matching'),
      chunk('spot', 'spot'),
    ];
    expect(orderChunks(legacy).map((c) => c.id)).toEqual([
      'learn-1',
      'matching',
      'flashcards',
      'spot',
    ]);
  });
});

describe('matching board layout', () => {
  it('uses balanced aligned columns and matched pairs shrink and fade', () => {
    expect(css).toContain('grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr)');
    expect(css).toMatch(/\.match\.matched \{[^}]*opacity: 0\.42/);
    expect(css).toMatch(/\.match\.matched \{[^}]*transform: scale\(0\.965\)/);
    expect(css).toContain('@media (max-width: 340px)');
  });
});
