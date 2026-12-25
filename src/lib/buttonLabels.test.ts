import { describe, expect, it } from 'vitest';

const sources = import.meta.glob(
  ['../App.tsx', '../components/ChunkPlayer.tsx', '../components/LearningModes.tsx'],
  { query: '?raw', import: 'default', eager: true },
) as Record<string, string>;

describe('button labels', () => {
  it('keeps the free-text pass button a plain Continue', () => {
    const chunkPlayer = Object.entries(sources).find(([path]) =>
      path.endsWith('ChunkPlayer.tsx'),
    )![1];
    expect(chunkPlayer).toContain("passLabel = 'Continue'");
    expect(chunkPlayer).not.toContain('That shows it');
    expect(chunkPlayer).not.toContain('chunk complete');
  });

  it('has no em-dash button labels', () => {
    for (const [path, source] of Object.entries(sources)) {
      const buttonTexts = [...source.matchAll(/<button[^>]*>([\s\S]*?)<\/button>/g)].map(
        (match) => match[1],
      );
      for (const text of buttonTexts) {
        expect(text, path).not.toContain('—');
      }
      expect(source, path).not.toMatch(/passLabel="[^"]*—/);
    }
  });
});
