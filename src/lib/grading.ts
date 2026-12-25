import type { Chunk, Topic } from './types';

/**
 * Free-text grading without a backend, hardened after the tutor audit.
 * Each prompt carries explicit concepts. A concept counts only when it
 * appears inside a real sentence (five or more words), as a phrase or
 * with all of its content words close together, so keyword soup and
 * single-word fragments of multi-word terms earn nothing. Common
 * paraphrases are accepted through synonym groups.
 */
const STOP = new Set(['the', 'a', 'an', 'of', 'vs', 'versus', 'and', 'or', 'to']);
const SYNONYMS: Record<string, string[]> = {
  collision: ['collide', 'collides', 'same bucket', 'same slot'],
  'hash map': ['hashmap', 'dictionary', 'key value store'],
  'hash set': ['hashset', 'set of keys'],
  'key value': ['key-value', 'pairs a key'],
  'base case': ['stopping condition', 'stop condition', 'smallest case'],
  'recursive case': ['smaller subproblem', 'calls itself'],
  'linked list': ['nodes linked', 'chain of nodes'],
  'binary search': ['halves the', 'half each time', 'midpoint'],
  'big o': ['growth rate', 'how it grows', 'scales'],
  'time complexity': ['how runtime grows', 'runtime growth'],
  'space complexity': ['extra memory', 'memory grows'],
  'primary key': ['unique identifier', 'identifies each row'],
  'foreign key': ['points to another table', 'references another table'],
  inheritance: ['inherits', 'subclass gets', 'extends'],
  polymorphism: ['same call', 'different behavior', 'many forms'],
  encapsulation: ['private', 'hides its', 'controlled access'],
  abstraction: ['hides details', 'simple interface'],
  'stack': ['last in first out', 'lifo'],
  'queue': ['first in first out', 'fifo'],
};

function normalize(text: string): string {
  return ` ${text.toLowerCase().replace(/[^a-z0-9+# ]/g, ' ').replace(/\s+/g, ' ')} `;
}
function contentWords(term: string): string[] {
  return term.toLowerCase().replace(/[^a-z0-9+# ]/g, ' ').split(/\s+/)
    .filter((w) => w && !STOP.has(w));
}
function stem(w: string): string { return w.endsWith('s') && w.length > 3 ? w.slice(0, -1) : w; }

function conceptInSentence(sentence: string, concept: string): boolean {
  const s = normalize(sentence);
  const phrase = contentWords(concept).join(' ');
  const variants = [phrase, phrase.replace(/ /g, ''), ...(SYNONYMS[phrase] ?? [])];
  if (variants.some((v) => v && s.includes(v))) return true;
  // All content words (stemmed) within a small window: paraphrase tolerant,
  // but a lone word from a multi-word term never counts.
  const words = s.trim().split(/\s+/).map(stem);
  const need = contentWords(concept).map(stem);
  if (need.length === 0) return false;
  if (need.length === 1) return words.includes(need[0]);
  for (let i = 0; i < words.length; i++) {
    const window = words.slice(i, i + need.length + 3);
    if (need.every((w) => window.includes(w))) return true;
  }
  return false;
}

export function chunkConcepts(topic: Topic, chunk: Chunk, max = 5): string[] {
  if (topic.promptConcepts) {
    if (chunk.kind === 'teachback') return topic.promptConcepts.teachback.slice(0, max);
    if (chunk.kind === 'interview') return topic.promptConcepts.interview.slice(0, max);
  }
  const haystack = `${chunk.title} ${chunk.body ?? ''}`.toLowerCase();
  const used = topic.cards.map((c) => c.front)
    .filter((front) => haystack.includes(front.toLowerCase()));
  const pool = used.length > 0 ? used : topic.cards.map((c) => c.front);
  return pool.slice(0, max);
}

export function promptConcepts(topic: Topic, kind: 'teachback' | 'interview' | 'review'): string[] {
  return topic.promptConcepts?.[kind] ?? topic.cards.slice(0, 5).map((c) => c.front);
}

export interface ConceptResult { matched: string[]; missed: string[]; passed: boolean }

export function gradeConcepts(answer: string, concepts: string[]): ConceptResult {
  const sentences = answer.split(/[.!?\n]+/).map((s) => s.trim()).filter(Boolean);
  const realSentences = sentences.filter((s) => s.split(/\s+/).filter(Boolean).length >= 5);
  const matched: string[] = []; const missed: string[] = [];
  for (const concept of concepts) {
    (realSentences.some((s) => conceptInSentence(s, concept)) ? matched : missed).push(concept);
  }
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const passed = words >= 12 && concepts.length > 0 &&
    matched.length >= Math.ceil(concepts.length * 0.6);
  return { matched, missed, passed };
}

/** Key points matching the prompt's concepts first, so reveal matches prompt. */
export function relevantKeyPoints(topic: Topic, chunk: Chunk, max = 4): string[] {
  const concepts = chunkConcepts(topic, chunk, 8);
  const scored = topic.keyPoints.map((point) => {
    const score = concepts.filter((c) => conceptInSentence(point, c)).length;
    return { point, score };
  }).sort((a, b) => b.score - a.score);
  const chosen = scored.slice(0, max).map((s) => s.point);
  return chosen.length ? chosen : topic.keyPoints.slice(0, max);
}

export function keyPointsForConcepts(topic: Topic, concepts: string[], max = 5): string[] {
  const scored = topic.keyPoints.map((point) => ({
    point,
    score: concepts.filter((c) => conceptInSentence(point, c)).length,
  })).sort((a, b) => b.score - a.score);
  return scored.slice(0, max).map((s) => s.point);
}
