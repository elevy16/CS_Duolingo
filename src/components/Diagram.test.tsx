import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { Diagram, type DiagramKind } from './Diagram';
import { topics } from '../data/curriculum';

/**
 * Chunk.diagram is a plain string in the data, so a typo there would
 * only surface as a crash in the lesson. Rendering every wired
 * diagram here pins the data strings to real registry entries and
 * checks each one carries its accessible title, description, and
 * caption.
 */
const wired = topics.flatMap((topic) =>
  topic.chunks
    .filter((chunk) => chunk.diagram)
    .map((chunk) => ({ topicId: topic.id, chunkId: chunk.id, kind: chunk.diagram! })),
);

describe('diagrams wired into lessons', () => {
  it('covers the interview pattern topics, not just the original set', () => {
    const topicsWithDiagrams = new Set(wired.map((w) => w.topicId));
    for (const topicId of [
      'binary-search',
      'binary-search-patterns',
      'prefix-sums',
      'intervals',
      'heap-top-k',
      'graph-traversal-patterns',
      'two-pointers-sliding-window',
      'bit-basics',
    ]) {
      expect(topicsWithDiagrams.has(topicId), topicId).toBe(true);
    }
    expect(wired.length).toBeGreaterThanOrEqual(21);
  });

  it('renders every wired kind as an accessible svg with a caption', () => {
    for (const { topicId, chunkId, kind } of wired) {
      const html = renderToString(<Diagram kind={kind as DiagramKind} />);
      const label = `${topicId}:${chunkId} (${kind})`;
      expect(html, label).toContain('<svg');
      expect(html, label).toContain('role="img"');
      expect(html, label).toContain('<title');
      expect(html, label).toContain('<desc');
      expect(html, label).toContain('diagram-caption');
      expect(html, label).not.toContain('NaN');
      expect(html, label).not.toContain('undefined');
    }
  });
});
