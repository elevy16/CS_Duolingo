import { describe, expect, it } from 'vitest';
import { topicById } from './curriculum';
import { PATH_STAGES } from './tags';
import {
  allConnectionChunks,
  connectionChunksForLevel,
} from './connectionChunks';

describe('connection chunks', () => {
  it('has at least twelve chunks with unique ids', () => {
    expect(allConnectionChunks.length).toBeGreaterThanOrEqual(12);
    const ids = allConnectionChunks.map((chunk) => chunk.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('gives every Interview level at least two chunks, plus MFT ones', () => {
    for (const level of [1, 2, 3, 4, 5]) {
      expect(
        connectionChunksForLevel(`Level ${level}`).length,
        `Level ${level}`,
      ).toBeGreaterThanOrEqual(2);
    }
    expect(connectionChunksForLevel('MFT').length).toBeGreaterThanOrEqual(2);
    expect(connectionChunksForLevel('Level 99')).toEqual([]);
  });

  it('only combines real, distinct curriculum topics', () => {
    for (const chunk of allConnectionChunks) {
      expect(chunk.topicIds, chunk.id).toHaveLength(2);
      expect(chunk.topicIds[0], chunk.id).not.toBe(chunk.topicIds[1]);
      for (const topicId of chunk.topicIds) {
        expect(topicById.has(topicId), `${chunk.id}: ${topicId}`).toBe(true);
      }
    }
  });

  it('sits at a level where both topics are already taught', () => {
    // Interview chunks: both topics appear in that Interview stage or an
    // earlier one. MFT chunks: both topics are on the MFT path.
    const taughtByLevel: string[][] = [];
    const seen = new Set<string>();
    for (const stage of PATH_STAGES.interview) {
      stage.topicIds.forEach((id) => seen.add(id));
      taughtByLevel.push([...seen]);
    }
    const mftTopics = new Set(
      PATH_STAGES.mft.flatMap((stage) => stage.topicIds),
    );
    for (const chunk of allConnectionChunks) {
      if (chunk.levelLabel === 'MFT') {
        for (const topicId of chunk.topicIds) {
          expect(mftTopics.has(topicId), `${chunk.id}: ${topicId}`).toBe(
            true,
          );
        }
      } else {
        const level = Number(chunk.levelLabel.replace('Level ', ''));
        const taught = new Set(taughtByLevel[level - 1]);
        for (const topicId of chunk.topicIds) {
          expect(taught.has(topicId), `${chunk.id}: ${topicId}`).toBe(true);
        }
      }
    }
  });

  it('asks one question with concepts a good answer can cover', () => {
    for (const chunk of allConnectionChunks) {
      expect(chunk.title.trim().length, chunk.id).toBeGreaterThan(0);
      expect(chunk.prompt.trim().endsWith('?'), chunk.id).toBe(true);
      expect(
        chunk.prompt.match(/\?/g),
        `${chunk.id}: one question`,
      ).toHaveLength(1);
      expect(chunk.concepts.length, chunk.id).toBeGreaterThanOrEqual(3);
      for (const concept of chunk.concepts) {
        expect(concept.trim().length, chunk.id).toBeGreaterThan(0);
      }
      if (chunk.followUp !== undefined) {
        expect(chunk.followUp.trim().endsWith('?'), chunk.id).toBe(true);
      }
    }
  });

  it('model answers are three to five full sentences, no analogies', () => {
    const analogyMarkers =
      /\b(think of it as|imagine|picture this|like a|like an|as if it were)\b/i;
    for (const chunk of allConnectionChunks) {
      const answer = chunk.modelAnswer.trim();
      expect(answer.length, chunk.id).toBeGreaterThan(0);
      expect(answer, chunk.id).not.toMatch(analogyMarkers);
      const sentences = answer
        .split(/[.!?]+/)
        .map((sentence) => sentence.trim())
        .filter(Boolean);
      expect(sentences.length, chunk.id).toBeGreaterThanOrEqual(3);
      expect(sentences.length, chunk.id).toBeLessThanOrEqual(5);
      for (const sentence of sentences) {
        expect(sentence.split(/\s+/).length, chunk.id).toBeGreaterThan(4);
      }
    }
  });

  it('keeps copy generic, with no personal details or hardcoded dates', () => {
    const banned = /\b(Esther|Levy|SpaceX|Touro|Shabbos|piano)\b/i;
    for (const chunk of allConnectionChunks) {
      const copy = [
        chunk.title,
        chunk.prompt,
        chunk.modelAnswer,
        chunk.followUp ?? '',
        ...chunk.concepts,
      ].join(' ');
      expect(copy, chunk.id).not.toMatch(banned);
      expect(copy, chunk.id).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
    }
  });
});
