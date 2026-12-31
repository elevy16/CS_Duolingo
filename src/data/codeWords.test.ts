import { describe, expect, it } from 'vitest';
import { builds } from './buildSteps';
import { lineNotes, wordsIn } from './codeWords';

describe('tap-a-line help', () => {
  it('every line of every build has its own note', () => {
    for (const [id, build] of Object.entries(builds)) {
      expect(lineNotes[id], id).toHaveLength(build.code.split('\n').filter((l) => l.trim()).length);
    }
  });

  it('offers the words that confuse beginners', () => {
    expect(wordsIn('    def __init__(self):').map((w) => w.id)).toEqual(['def', 'init', 'self']);
    expect(wordsIn('        self.inbox = []').map((w) => w.id)).toEqual(['self', 'empty-list', 'equals', 'dot']);
  });
});
