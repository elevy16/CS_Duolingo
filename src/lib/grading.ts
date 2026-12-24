import type { Chunk, Topic } from './types';

/**
 * Free-text grading without a backend.
 *
 * The honest version of this: we look for the topic's own key terms (the
 * flashcard fronts) inside the learner's answer. Hitting most of the terms
 * a chunk actually taught counts as showing the idea. Anything less is not
 * auto-failed and never auto-passed either: the app reveals the key points
 * and asks the learner to judge honestly ("I got it" / "Not yet").
 */

const STOP = new Set(['the', 'a', 'an', 'of', 'vs', 'versus']);

function termVariants(term: string): string[] {
  const base = term.toLowerCase().replace(/[^a-z0-9+# ]/g, ' ').trim();
  const words = base.split(/\s+/).filter((w) => w && !STOP.has(w));
  const variants = new Set<string>([base, words.join(' ')]);
  // "hash map" should also match "hashmap", and plurals should match.
  variants.add(words.join(''));
  for (const w of words) {
    variants.add(w);
    if (w.endsWith('s')) variants.add(w.slice(0, -1));
    else variants.add(`${w}s`);
  }
  return [...variants].filter((v) => v.length >= 3);
}

/** Key terms from the topic's flashcards that this chunk's text actually uses. */
export function chunkConcepts(topic: Topic, chunk: Chunk, max = 4): string[] {
  const haystack = `${chunk.title} ${chunk.body ?? ''}`.toLowerCase();
  const used = topic.cards
    .map((c) => c.front)
    .filter((front) =>
      termVariants(front).some((v) => haystack.includes(v)),
    );
  const pool = used.length > 0 ? used : topic.cards.map((c) => c.front);
  return pool.slice(0, max);
}

export interface ConceptResult {
  matched: string[];
  missed: string[];
  /** True when the answer shows most of the concepts the chunk taught. */
  passed: boolean;
}

export function gradeConcepts(answer: string, concepts: string[]): ConceptResult {
  const text = ` ${answer.toLowerCase().replace(/[^a-z0-9+# ]/g, ' ')} `;
  const matched: string[] = [];
  const missed: string[] = [];
  for (const concept of concepts) {
    const hit = termVariants(concept).some((v) => text.includes(v));
    (hit ? matched : missed).push(concept);
  }
  const enoughWords = answer.trim().split(/\s+/).filter(Boolean).length >= 5;
  const passed =
    enoughWords &&
    concepts.length > 0 &&
    matched.length >= Math.ceil(concepts.length * 0.6);
  return { matched, missed, passed };
}

/** Key points worth revealing after an attempt, most relevant to the chunk first. */
export function relevantKeyPoints(topic: Topic, chunk: Chunk, max = 3): string[] {
  const body = (chunk.body ?? '').toLowerCase();
  const scored = topic.keyPoints
    .map((point) => {
      const words = point
        .toLowerCase()
        .replace(/[^a-z0-9 ]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length > 4);
      const score = words.filter((w) => body.includes(w)).length;
      return { point, score };
    })
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((s) => s.point);
}
