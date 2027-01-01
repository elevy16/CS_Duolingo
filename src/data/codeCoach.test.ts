import { describe, expect, it } from 'vitest';
import { twins } from './codeCoach';
import { codeNotes } from './codeNotes';
import { topics } from './curriculum';

describe('smaller examples for code questions', () => {
  const recursion = topics.find((t) => t.id === 'recursion')!;
  const codes = recursion.questions.flatMap((q) => /```\w*\n([\s\S]*?)```/.exec(q.q)?.[1].trimEnd() ?? []);

  it('covers every recursion code question, and nothing stale', () => {
    expect(codes.filter((c) => !twins[c])).toEqual([]);
    for (const code of Object.keys(twins)) {
      expect(codes).toContain(code);
      expect(codeNotes[code]).toBeDefined();
    }
  });
});
