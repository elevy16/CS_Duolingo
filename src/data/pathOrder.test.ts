import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { topicConnections } from './connections';
import { PATH_ORDER, PATH_STAGES, topicTags, type PathMode } from './tags';

/**
 * Path order versus the prerequisite graph in connections.ts.
 *
 * Hard edges are the ones where the later topic cannot really be
 * learned first: traversals need trees, graph algorithms need
 * graphs, digital logic needs logic and sets, binary search needs
 * sorted data. Soft edges (the hash map opening the Interview Path
 * before programming fundamentals, MFT keeping its ETS-category
 * stages) are deliberate trade-offs, so they are not pinned here.
 * What is pinned is that the hard edges hold on every path that
 * contains both topics, and that the total number of prerequisite
 * edges satisfied in order never slides back below the level the
 * December 26 audit reorder reached (Interview 77 of 86 edges whose
 * prerequisite is on the path, up from 68; MFT 83 of 91, up from 69).
 */
const HARD_EDGES: [string, string][] = [
  ['linked-list', 'stacks-queues'],
  ['stacks-queues', 'tree-traversals'],
  ['recursion', 'trees'],
  ['trees', 'tree-traversals'],
  ['trees', 'graphs'],
  ['graphs', 'graph-algorithms'],
  ['tree-traversals', 'graph-algorithms'],
  ['logic-sets', 'discrete-math'],
  ['logic-sets', 'digital-logic'],
  ['logic-sets', 'data-representation'],
  ['data-representation', 'digital-logic'],
  ['digital-logic', 'architecture'],
  ['discrete-math', 'probability-and-number-theory'],
  ['relations-and-proofs', 'sql'],
  ['sorting', 'binary-search'],
  ['binary-search', 'binary-search-patterns'],
  ['sorting', 'two-pointers-sliding-window'],
  ['two-pointers-sliding-window', 'prefix-sums'],
  ['two-pointers-sliding-window', 'intervals'],
  ['hash-map', 'prefix-sums'],
  ['advanced-data-structures', 'heap-top-k'],
  ['tree-traversals', 'graph-traversal-patterns'],
  ['graphs', 'graph-traversal-patterns'],
  ['pseudocode', 'programming-fundamentals'],
  ['programming-fundamentals', 'oop-pillars'],
  ['oop-pillars', 'polymorphism'],
  ['processes-threads', 'operating-systems'],
  ['operating-systems', 'concurrency-and-scheduling'],
  ['sql', 'databases-deep'],
  ['networking', 'web-apis'],
];

const MODES: PathMode[] = ['interview', 'mft'];

describe('path order respects prerequisites', () => {
  it('keeps every hard prerequisite edge in order on both paths', () => {
    for (const mode of MODES) {
      const position = new Map(PATH_ORDER[mode].map((id, i) => [id, i]));
      for (const [before, after] of HARD_EDGES) {
        if (!position.has(before) || !position.has(after)) continue;
        expect(
          position.get(before)!,
          `${mode}: ${before} must come before ${after}`,
        ).toBeLessThan(position.get(after)!);
      }
    }
  });

  it('satisfies at least as many prerequisite edges as the audit reorder', () => {
    const floor: Record<PathMode, number> = { interview: 77, mft: 83 };
    for (const mode of MODES) {
      const position = new Map(PATH_ORDER[mode].map((id, i) => [id, i]));
      let satisfied = 0;
      for (const topicId of PATH_ORDER[mode]) {
        for (const prerequisite of topicConnections[topicId]?.buildsOn ?? []) {
          if (position.has(prerequisite) && position.get(prerequisite)! < position.get(topicId)!) {
            satisfied += 1;
          }
        }
      }
      expect(satisfied, `${mode} satisfied prerequisite edges`).toBeGreaterThanOrEqual(floor[mode]);
    }
  });

  it('loses no topic and duplicates none when reordering', () => {
    for (const mode of MODES) {
      const order = PATH_ORDER[mode];
      expect(new Set(order).size, mode).toBe(order.length);
      for (const topicId of order) {
        expect(topicTags[topicId], `${mode}: ${topicId}`).toBeDefined();
        // A path never carries the other path's exclusive topics.
        expect(topicTags[topicId].audience, `${mode}: ${topicId}`).not.toBe(
          mode === 'interview' ? 'mft' : 'interview',
        );
      }
    }
    // Every topic is on at least one path.
    const covered = new Set([...PATH_ORDER.interview, ...PATH_ORDER.mft]);
    for (const topic of topics) expect(covered.has(topic.id), topic.id).toBe(true);
    expect(PATH_STAGES.interview).toHaveLength(5);
    expect(PATH_STAGES.mft).toHaveLength(5);
  });

  it('keeps the dead mftCategory field spelled like the ETS tag', () => {
    // Topic.mftCategory is legacy data nothing reads, but it used to
    // carry ten spellings and disagree with tags.ts once. It now
    // mirrors the ETS category exactly, so it cannot mislead anyone.
    for (const topic of topics) {
      expect(topic.mftCategory, topic.id).toBe(topicTags[topic.id].ets);
    }
  });
});
