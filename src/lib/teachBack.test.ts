import { describe, expect, it } from 'vitest';
import { topics, topicById } from '../data/curriculum';
import { promptConcepts } from './grading';
import {
  briefSentence,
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

  it('concepts are partitioned exactly once across the pieces', () => {
    for (const topic of topics) {
      const pieces = teachBackPieces(topic);
      const all = pieces.flatMap((piece) => piece.concepts);
      expect([...all].sort(), topic.id).toEqual(
        [...promptConcepts(topic, 'teachback')].sort(),
      );
    }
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
    expect(pieces[1].question).toContain('catch');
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
