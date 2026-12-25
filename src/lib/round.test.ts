import { describe, expect, it } from 'vitest';
import { topics, topicById } from '../data/curriculum';
import { twoMinuteVersions } from '../data/twoMinute';
import { topicConnections } from '../data/connections';
import {
  dueCodingReviews,
  emptyProgress,
  gradeCodingReview,
  migrateProgress,
  recordCoding,
} from './progress';

describe('two-minute versions', () => {
  it('covers every topic with a real elevator explanation', () => {
    expect(topics).toHaveLength(52);
    for (const topic of topics) {
      const text = twoMinuteVersions[topic.id];
      expect(text, topic.id).toBeTruthy();
      const words = text.trim().split(/\s+/).length;
      expect(words, topic.id).toBeGreaterThanOrEqual(70);
      expect(words, topic.id).toBeLessThanOrEqual(170);
    }
    expect(Object.keys(twoMinuteVersions)).toHaveLength(52);
  });
});

describe('topic connections', () => {
  it('links only real topics, never itself, reciprocally', () => {
    for (const topic of topics) {
      const conn = topicConnections[topic.id];
      expect(conn, topic.id).toBeTruthy();
      for (const id of [...conn.buildsOn, ...conn.leadsTo]) {
        expect(topicById.has(id), `${topic.id} -> ${id}`).toBe(true);
        expect(id).not.toBe(topic.id);
      }
      for (const id of conn.leadsTo) {
        expect(topicConnections[id].buildsOn, `${id} buildsOn ${topic.id}`).toContain(topic.id);
      }
      for (const id of conn.buildsOn) {
        expect(topicConnections[id].leadsTo, `${id} leadsTo ${topic.id}`).toContain(topic.id);
      }
    }
  });
});

describe('spaced coding-pattern review', () => {
  it('schedules a review the day after first completion', () => {
    const p = recordCoding(emptyProgress(), 'two-sum', '2026-12-24');
    expect(p.codingReviews?.['two-sum']?.due).toBe('2026-12-25');
    expect(dueCodingReviews(p, '2026-12-24')).toEqual([]);
    expect(dueCodingReviews(p, '2026-12-25').map((d) => d.patternId)).toEqual(['two-sum']);
  });

  it('stretches on clean recall and returns tomorrow when shaky', () => {
    let p = recordCoding(emptyProgress(), 'two-sum', '2026-12-24');
    p = gradeCodingReview(p, 'two-sum', true, '2026-12-25');
    expect((p.codingReviews?.['two-sum']?.due ?? '') > '2026-12-26').toBe(true);
    expect(p.codingReviews?.['two-sum']?.shaky).toBe(false);
    const due = p.codingReviews!['two-sum'].due;
    p = gradeCodingReview(p, 'two-sum', false, due);
    expect(p.codingReviews?.['two-sum']?.shaky).toBe(true);
    expect(p.codingReviews?.['two-sum']?.intervalDays).toBe(1);
  });

  it('does not farm XP or rounds on same-day repeats', () => {
    let p = recordCoding(emptyProgress(), 'two-sum', '2026-12-24');
    p = gradeCodingReview(p, 'two-sum', true, '2026-12-25');
    const xp = p.xp;
    const rounds = p.roundsByDay['2026-12-25'];
    p = gradeCodingReview(p, 'two-sum', true, '2026-12-25');
    expect(p.xp).toBe(xp);
    expect(p.roundsByDay['2026-12-25']).toBe(rounds);
  });

  it('migrates legacy codingDone into the review schedule', () => {
    const legacy = { ...emptyProgress(), codingDone: { 'two-sum': '2026-12-20' } };
    delete (legacy as { codingReviews?: unknown }).codingReviews;
    const migrated = migrateProgress(legacy);
    expect(migrated.codingReviews?.['two-sum']?.due).toBe('2026-12-21');
    expect(dueCodingReviews(migrated, '2026-12-24')).toHaveLength(1);
  });
});
