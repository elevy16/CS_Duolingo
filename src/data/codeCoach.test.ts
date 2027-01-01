import { describe, expect, it } from 'vitest';
import { twins } from './codeCoach';
import { codeNotes } from './codeNotes';
import { topics } from './curriculum';

describe('smaller examples for code questions', () => {
  const codes = topics.flatMap((t) => t.questions).flatMap((q) => /```\w*\n([\s\S]*?)```/.exec(q.q)?.[1].trimEnd() ?? []);

  it('covers every code question, and nothing stale', () => {
    expect(codes.filter((c) => !twins[c])).toEqual([]);
    for (const code of Object.keys(twins)) {
      expect(codes).toContain(code);
      expect(codeNotes[code]).toBeDefined();
    }
  });

  it('keeps every picture small enough for a phone', () => {
    for (const { picture } of Object.values(twins)) {
      const lines = picture.split('\n');
      expect(lines.length).toBeLessThanOrEqual(7);
      for (const line of lines) expect(line.length, line).toBeLessThanOrEqual(36);
    }
  });
});
