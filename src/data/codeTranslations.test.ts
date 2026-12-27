import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { codingPatterns } from './coding';

/**
 * Pseudocode must teach what the code means, not just state the answer.
 * Every fenced code question's explanation translates the code in plain
 * English line by line and names the idiom; lessons that introduce code
 * translate it right after the block, before any question uses it.
 */
describe('code questions teach the code', () => {
  const fenced = topics.flatMap((t) =>
    t.questions.filter((q) => q.q.includes('```')).map((q) => ({ topic: t, q })),
  );

  it('every fenced code question explains line by line in plain English', () => {
    expect(fenced.length).toBeGreaterThanOrEqual(35);
    for (const { topic, q } of fenced) {
      expect(q.explanation, `${topic.id}: ${q.q.slice(0, 40)}`).toContain(
        'In plain English, line by line',
      );
      // A real translation, not a one-line restatement of the answer.
      expect(q.explanation.split(/\s+/).length, topic.id).toBeGreaterThan(60);
    }
  });

  it('names the idiom in the counting question', () => {
    const hash = topics.find((t) => t.id === 'hash-map')!;
    const counting = hash.questions.find((q) => q.q.includes('counts.get'))!;
    expect(counting.explanation).toContain('get-with-default');
    expect(counting.explanation).toContain('frequency-counting');
  });

  it('the hash-map lesson teaches get-with-default before practice asks it', () => {
    const hash = topics.find((t) => t.id === 'hash-map')!;
    const lessonText = hash.chunks
      .filter((c) => c.kind === 'learn')
      .map((c) => c.body ?? '')
      .join('\n');
    expect(lessonText).toContain('get-with-default');
    expect(lessonText).toContain('frequency-counting');
    expect(lessonText).toContain('counts.get(word, 0)');
  });

  it('lessons introducing pseudocode translate it after the code block', () => {
    const mustTranslate: [string, string][] = [
      ['hash-map', 'learn-1'],
      ['hash-map', 'learn-4'],
      ['linked-list', 'learn-3'],
      ['big-o', 'learn-2'],
      ['recursion', 'learn-2'],
      ['programming-fundamentals', 'learn-4'],
      ['programming-fundamentals', 'learn-5'],
      ['strings', 'learn-1'],
      ['strings', 'learn-2'],
      ['pseudocode', 'learn-2'],
      ['oop-pillars', 'learn-2'],
      ['polymorphism', 'learn-2'],
      ['memory', 'learn-3'],
      ['sql', 'learn-1'],
      ['sql', 'learn-4'],
      ['graphs', 'learn-3'],
    ];
    for (const [topicId, chunkId] of mustTranslate) {
      const chunk = topics
        .find((t) => t.id === topicId)!
        .chunks.find((c) => c.id === chunkId)!;
      const body = chunk.body ?? '';
      const fenceEnd = body.indexOf('```', body.indexOf('```') + 3);
      const translationAt = body.search(/plain English/);
      expect(translationAt, `${topicId}:${chunkId}`).toBeGreaterThan(fenceEnd);
    }
  });

  it('every coding pattern model has a plain-English walkthrough', () => {
    for (const pattern of codingPatterns) {
      expect(pattern.walkthrough, pattern.id).toContain('In plain English');
      expect(pattern.walkthrough.split(/\s+/).length, pattern.id).toBeGreaterThan(40);
    }
    const anagram = codingPatterns.find((p) => p.id === 'valid-anagram')!;
    expect(anagram.walkthrough).toContain('get-with-default');
  });
});
