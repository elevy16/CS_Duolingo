import { describe, expect, it } from 'vitest';
import { topics, topicById } from '../data/curriculum';
import { promptConcepts } from './grading';
import {
  briefSentence,
  cleanTeachBackGrade,
  nextUncoveredPiece,
  pieceCovered,
  teachBackClauses,
  teachBackPieces,
} from './teachBack';

describe('teach-back pieces', () => {
  it('every topic gets two or three short questions', () => {
    for (const topic of topics) {
      const pieces = teachBackPieces(topic);
      expect(pieces.length, topic.id).toBeGreaterThanOrEqual(2);
      expect(pieces.length, topic.id).toBeLessThanOrEqual(3);
      for (const piece of pieces) {
        expect(piece.question.endsWith('?'), `${topic.id}: ${piece.question}`).toBe(true);
        expect(piece.concepts.length, topic.id).toBeGreaterThan(0);
      }
    }
  });

  it('piece concepts belong to the visible question, never duplicated', () => {
    // Unasked topic concepts are dropped from teach-back grading rather
    // than forced into a piece whose question never asked about them.
    const authored = new Set([
      'copies the string each time',
      'smaller case builds to the next',
      'passwords cannot be reversed',
    ]);
    for (const topic of topics) {
      const pieces = teachBackPieces(topic);
      const all = pieces.flatMap((piece) => piece.concepts);
      expect(new Set(all).size, topic.id).toBe(all.length);
      for (const concept of all) {
        expect(
          promptConcepts(topic, 'teachback').includes(concept) ||
            authored.has(concept),
          `${topic.id}: ${concept}`,
        ).toBe(true);
      }
    }
  });

  it('audited mismatches stay fixed: no unasked concepts on a piece', () => {
    const bigO = teachBackPieces(topicById.get('big-o')!);
    expect(bigO[0].question).toContain('actually measure');
    expect(bigO[0].concepts).toEqual(['growth rate', 'input size n']);
    const hash = teachBackPieces(topicById.get('hash-map')!);
    expect(hash[0].concepts.join(' ')).not.toContain('collision');
    expect(hash[2].concepts.join(' ')).toContain('collision');
    const os = teachBackPieces(topicById.get('operating-systems')!);
    expect(os[0].concepts.join(' ')).not.toContain('deadlock');
    const advanced = teachBackPieces(topicById.get('advanced-data-structures')!);
    expect(advanced.flatMap((p) => p.concepts).join(' ')).not.toContain('trie');
  });

  it('meta feedback about unasked material cannot downgrade a core answer', () => {
    const cleaned = cleanTeachBackGrade({
      verdict: 'partly',
      gotRight: 'You said Big O measures how work grows as the input grows, which is the heart of the idea.',
      fix: 'The prompt also asks about the case being described, so add that Big O can describe the best, average, or worst case.',
      modelAnswer: 'Big O measures how work grows as the input grows.',
    });
    expect(cleaned.verdict).toBe('correct');
    expect(cleaned.fix).toBe('');
    const genuine = cleanTeachBackGrade({
      verdict: 'partly',
      gotRight: 'You had the growth idea.',
      fix: 'Say what grows: time or memory as the input size grows.',
      modelAnswer: 'Big O measures growth.',
    });
    expect(genuine.verdict).toBe('partly');
    expect(genuine.fix).toContain('input size');
  });

  it('hash maps ask the interview-shaped pieces, not one paragraph', () => {
    const pieces = teachBackPieces(topicById.get('hash-map')!);
    expect(pieces.map((piece) => piece.question)).toEqual([
      'Why is a hash map fast for looking something up by name?',
      'What is a hash set? How is it different from a hash map?',
      'What happens when two keys collide? What is an array better at?',
    ]);
    const collisionPiece = pieces.find((piece) =>
      piece.question.toLowerCase().includes('collide'),
    )!;
    expect(collisionPiece.concepts.join(' ').toLowerCase()).toContain('array');
  });

  it('clause splitting keeps lists inside one question', () => {
    expect(
      teachBackClauses(
        'Teach it back to me in your own words. Why are bubble, selection, and insertion sort slow, and what do merge sort and quick sort do differently?',
      ),
    ).toEqual([
      'Why are bubble, selection, and insertion sort slow',
      'what do merge sort and quick sort do differently',
    ]);
  });

  it('a single-clause prompt still gets a follow-up piece', () => {
    const pieces = teachBackPieces(topicById.get('intervals')!);
    expect(pieces).toHaveLength(2);
    expect(pieces[1].question).toContain('overlap');
  });

  it('covered pieces are skipped', () => {
    const pieces = teachBackPieces(topicById.get('hash-map')!);
    const covered = new Set(pieces[1].concepts);
    expect(pieceCovered(pieces[1], covered)).toBe(true);
    expect(nextUncoveredPiece(pieces, covered, 1)).toBe(2);
    const all = new Set(pieces.flatMap((piece) => piece.concepts));
    expect(nextUncoveredPiece(pieces, all, 0)).toBe(-1);
  });

  it('brief feedback is one sentence', () => {
    expect(briefSentence('You had the core idea. Then more detail follows here.')).toBe(
      'You had the core idea.',
    );
    expect(briefSentence('One line only')).toBe('One line only');
  });
});
