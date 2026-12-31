import { describe, expect, it } from 'vitest';
import { topics } from './curriculum';
import { examples, workedExamples } from './workedExamples';
import { codeNotes } from './codeNotes';
import { traces } from './traces';

describe('worked examples', () => {
  it('every topic with code questions teaches tracing in its last lesson', () => {
    for (const topic of topics) {
      if (!topic.questions.some((q) => q.q.includes('```'))) continue;
      const learn = topic.chunks.filter((c) => c.kind === 'learn');
      expect(learn[learn.length - 1].workedExample, topic.id).toContain('### Trace it');
    }
  });

  it('every traced snippet has line notes and a walkthrough', () => {
    for (const [id, e] of Object.entries(examples)) {
      expect(topics.some((t) => t.id === id), id).toBe(true);
      if (id === 'hash-map') continue; // has its own walkthrough, TallyTrace
      expect(codeNotes[e.code], id).toBeDefined();
      const lines = e.code.split('\n');
      for (const [line] of traces[id]) expect(line === -1 || !!lines[line]?.trim(), `${id} line ${line}`).toBe(true);
      expect(workedExamples[id]).toContain('[[trace]]');
    }
  });

  it('every code block shown in a question or lesson is explained line by line', () => {
    const missing: string[] = [];
    const scan = (text: string | null | undefined) => {
      for (const [, lang, body] of (text ?? '').matchAll(/```(\w*)\n([\s\S]*?)```/g)) {
        const code = body.trimEnd();
        if (lang !== 'text' && lang !== 'json' && !codeNotes[code]) missing.push(code);
      }
    };
    for (const topic of topics) {
      for (const q of topic.questions) scan(q.q);
      for (const chunk of topic.chunks) {
        if (chunk.kind !== 'learn') continue;
        scan(chunk.body);
        scan(chunk.workedExample);
      }
    }
    expect(missing).toEqual([]);
  });

  it('has one note for each non-blank line', () => {
    for (const [code, notes] of Object.entries(codeNotes)) {
      expect(notes, code).toHaveLength(code.split('\n').filter((l) => l.trim()).length);
    }
  });
});
