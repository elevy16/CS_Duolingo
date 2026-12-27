import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { QUICK_CHECKS } from './quickChecks';

/**
 * Teaching-format guardrails, added in the redesign that replaced
 * wall-of-text learn chunks (story and definitions duplicated, up to
 * 502 words) with one woven pass: short paragraphs, bold key terms,
 * tiny code anchors, and a one-sentence summary before the quick
 * check. These tests keep chunks from quietly growing back.
 */

const learnChunks = topics.flatMap((t) =>
  t.chunks.filter((c) => c.kind === 'learn').map((c) => ({ topic: t, chunk: c })),
);

function words(text: string): string[] {
  return text
    .replace(/\[\[diagram\]\]/g, ' ')
    .replace(/[*`#]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function sentences(text: string): string[] {
  const prose = text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^### .*$/gm, ' ')
    .replace(/\[\[diagram\]\]/g, ' ')
    .replace(/[*`]/g, '');
  return prose
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter((s) => s.split(' ').length >= 4);
}

const STOP = new Set([
  'the', 'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'are', 'it', 'its',
  'that', 'this', 'with', 'for', 'on', 'by', 'as', 'at', 'be', 'each', 'one',
  'you', 'your', 'when', 'what', 'how', 'than', 'then', 'so', 'if', 'into',
]);

function contentWords(phrase: string): string[] {
  return phrase
    .toLowerCase()
    .replace(/[^a-z0-9() ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/** Loose stem match: "checking" in the lesson covers "checks" in a concept. */
function present(word: string, bodyWords: Set<string>): boolean {
  if (bodyWords.has(word)) return true;
  const stem = word.slice(0, Math.max(4, word.length - 3));
  for (const w of bodyWords) {
    if (w.startsWith(stem) || word.startsWith(w.slice(0, Math.max(4, w.length - 3)))) {
      return true;
    }
  }
  return false;
}

describe('learn chunk teaching format', () => {
  it('keeps every chunk short enough to reach the quick check fresh', () => {
    const counts = learnChunks.map(({ chunk }) => words(chunk.body ?? '').length);
    const sorted = [...counts].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    expect(Math.max(...counts)).toBeLessThanOrEqual(220);
    expect(median).toBeLessThanOrEqual(125);
  });

  it('uses short paragraphs, bold key terms, and a closing summary', () => {
    for (const { topic, chunk } of learnChunks) {
      const body = chunk.body ?? '';
      const label = `${topic.id}:${chunk.id}`;
      const paragraphs = body
        .replace(/```[\s\S]*?```/g, '')
        .split(/\n\n+/)
        .map((p) => p.trim())
        .filter((p) => p && p !== '[[diagram]]' && !p.startsWith('### '));
      for (const para of paragraphs) {
        const count = para.split(/(?<=[.!?])\s+/).filter(Boolean).length;
        expect(count, `${label} paragraph too long: ${para.slice(0, 60)}`).toBeLessThanOrEqual(3);
      }
      expect((body.match(/\*\*[^*]+\*\*/g) ?? []).length, label).toBeGreaterThanOrEqual(2);
      const last = paragraphs[paragraphs.length - 1] ?? '';
      expect(last, label).toMatch(/^\*\*So (remember|the difference is):\*\*/);
      expect(body, label).not.toContain('—');
    }
  });

  it('never repeats a sentence inside one chunk', () => {
    for (const { topic, chunk } of learnChunks) {
      const seen = new Set<string>();
      for (const sentence of sentences(chunk.body ?? '')) {
        expect(seen.has(sentence), `${topic.id}:${chunk.id} repeats: ${sentence}`).toBe(false);
        seen.add(sentence);
      }
    }
  });

  it('still teaches every quick-check concept', () => {
    for (const { topic, chunk } of learnChunks) {
      const check = QUICK_CHECKS[`${topic.id}:${chunk.id}`];
      expect(check, `${topic.id}:${chunk.id}`).toBeDefined();
      const bodyWords = new Set(
        (chunk.body ?? '')
          .toLowerCase()
          .replace(/[^a-z0-9() ]/g, ' ')
          .split(/\s+/)
          .filter(Boolean),
      );
      for (const concept of check.concepts) {
        const needed = contentWords(concept);
        if (needed.length === 0) continue;
        const covered = needed.filter((w) => present(w, bodyWords)).length;
        expect(
          covered / needed.length,
          `${topic.id}:${chunk.id} concept "${concept}" not taught`,
        ).toBeGreaterThanOrEqual(0.6);
      }
    }
  });

  it('places each diagram inside its chunk, exactly once', () => {
    let diagrams = 0;
    for (const { topic, chunk } of learnChunks) {
      const markers = (chunk.body ?? '').split('\n').filter((l) => l.trim() === '[[diagram]]');
      if (chunk.diagram) {
        diagrams += 1;
        expect(markers.length, `${topic.id}:${chunk.id}`).toBe(1);
      } else {
        expect(markers.length, `${topic.id}:${chunk.id}`).toBe(0);
      }
    }
    // 11 original diagrams plus the interview-pattern set (binary
    // search, boundary, prefix sums, intervals, top-K heap, grid
    // islands, two pointers, sliding window, bit operations, and
    // BFS/DFS reused for graph traversal patterns).
    expect(diagrams).toBe(21);
  });

  it('does not teach O(1) before the hash speed chunk', () => {
    const first = topics
      .find((t) => t.id === 'hash-map')!
      .chunks.find((c) => c.id === 'learn-1')!;
    expect(first.body).not.toContain('O(1)');
    expect(first.body?.toLowerCase()).not.toContain('constant time');
  });
});
