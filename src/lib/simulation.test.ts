import { describe, expect, it } from 'vitest';
import { topics } from '../data/curriculum';
import { topicTags } from '../data/tags';
import { emptyProgress, recordSeenQuestions } from './progress';
import { buildSimulation, questionId, simulationQuotas } from './simulation';

describe('ETS-weighted simulation', () => {
  it('quotas follow ETS weights and sum to 66', () => {
    const quotas = simulationQuotas();
    expect(Object.values(quotas).reduce((n, v) => n + v, 0)).toBe(66);
    expect(quotas.Programming).toBe(16);
    expect(quotas.Systems).toBe(13);
    expect(quotas['Algorithms & Complexity']).toBe(13);
    expect(quotas['Discrete Structures']).toBe(12);
    expect(quotas['Software Engineering']).toBe(4);
    expect(quotas['Information Management']).toBe(4);
    expect(quotas.Other).toBe(4);
  });

  it('deals 66 MFT-only questions in quota proportions, no repeats', () => {
    const items = buildSimulation(topics, emptyProgress(), 'test-seed');
    expect(items).toHaveLength(66);
    expect(items.every((i) => topicTags[i.topic.id].audience !== 'interview')).toBe(true);
    const ids = items.map((i) => questionId(i.topic.id, i.question.q));
    expect(new Set(ids).size).toBe(66);
    const byCategory = new Map<string, number>();
    for (const item of items) byCategory.set(item.category, (byCategory.get(item.category) ?? 0) + 1);
    expect(Object.fromEntries(byCategory)).toEqual(simulationQuotas());
  });

  it('prefers unseen questions over seen, missed, and practiced ones', () => {
    const first = buildSimulation(topics, emptyProgress(), 'seed-a');
    const seenIds = first.map((i) => questionId(i.topic.id, i.question.q));
    const progress = recordSeenQuestions(emptyProgress(), seenIds);
    const second = buildSimulation(topics, progress, 'seed-b');
    const overlap = second.filter((i) => seenIds.includes(questionId(i.topic.id, i.question.q)));
    // The MFT pool is large enough that a second simulation can avoid
    // nearly everything the first one showed.
    expect(overlap.length).toBeLessThan(10);
    expect(second.filter((i) => !i.seenBefore).length).toBeGreaterThan(56);
  });
});
