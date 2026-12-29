import { describe, expect, it } from 'vitest';
import { tracingQuestions } from './tracingQuestions';
import { topicById } from './curriculum';

const expression = (text: string) =>
  text
    .replace(/←/g, '=')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!==')
    .replace(/ mod /g, ' % ')
    .replace(/ and /g, ' && ')
    .replace(/(\([^()]*\)|\b\w+) div (\w+)/g, 'Math.trunc($1 / $2)')
    .replace(/new stack/g, '[]')
    .replace(/new queue/g, '[]')
    .replace(/\.enqueue \(/g, '.push (')
    .replace(/\.dequeue \(/g, '.shift (');

/** Translate the house pseudocode dialect to JavaScript, line by line. */
function toJs(line: string): string {
  const l = line.trim();
  let m: RegExpMatchArray | null;
  if ((m = l.match(/^(?:int|void) (\w+) \( (.*?) ?\)$/))) {
    const params = m[2] ? m[2].split(',').map((p) => p.trim().split(' ').pop()) : [];
    return `function ${m[1]}(${params.join(',')}) {`;
  }
  if (/^end \w+$/.test(l)) return '}';
  if ((m = l.match(/^for (\w+) ← (.+) to (.+)$/)))
    return `for (let ${m[1]} = ${expression(m[2])}; ${m[1]} <= ${expression(m[3])}; ${m[1]}++) {`;
  if ((m = l.match(/^else if \( (.+) \)$/))) return `} else if (${expression(m[1])}) {`;
  if (l === 'else') return '} else {';
  if ((m = l.match(/^(if|while) \( (.+) \)$/))) return `${m[1]} (${expression(m[2])}) {`;
  if ((m = l.match(/^print \( (.+) \)$/))) return `out.push(${expression(m[1])});`;
  return `${expression(l.replace(/^(int\[\]|int|string|stack|queue) /, 'let '))};`;
}

function run(code: string): string {
  const js = code.split('\n').map(toJs).join('\n');
  const output = new Function('length', `const out = [];\n${js}\nreturn out;`)(
    (s: string) => s.length,
  ) as unknown[];
  return output.flat().join(' ');
}

describe('pseudocode tracing questions', () => {
  for (const [topicId, questions] of Object.entries(tracingQuestions)) {
    it(`${topicId}: the marked choice is what the code prints`, () => {
      expect(topicById.has(topicId)).toBe(true);
      for (const question of questions) {
        const code = question.q.split('```')[1].trim();
        expect(run(code), code).toBe(question.choices[question.answer]);
        expect(new Set(question.choices).size).toBe(4);
      }
    });
  }
});
