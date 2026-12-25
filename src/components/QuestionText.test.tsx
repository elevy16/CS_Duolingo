import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { InlineCodeText, QuestionText } from './QuestionText';
import { topics } from '../data/curriculum';

describe('QuestionText', () => {
  it('renders prompt, code block, and question as separate blocks in order', () => {
    const html = renderToString(
      <QuestionText
        text={
          'Trace this pseudocode. `counts` starts as an empty hash map.\n\n```\nfor word in ["a", "b", "a", "a", "b"]:\n    counts[word] = counts.get(word, 0) + 1\n```\n\nWhat is `counts["a"]` at the end?'
        }
      />,
    );
    expect(html).toContain('question-code');
    expect(html).not.toContain('```');
    // Indentation survives inside the code block.
    expect(html).toContain('    counts[word]');
    const promptAt = html.indexOf('Trace this pseudocode');
    const codeAt = html.indexOf('for word in');
    const questionAt = html.indexOf('at the end?');
    expect(promptAt).toBeGreaterThanOrEqual(0);
    expect(codeAt).toBeGreaterThan(promptAt);
    expect(questionAt).toBeGreaterThan(codeAt);
    // The question line is its own paragraph, not glued to the code.
    expect(html).toContain('lesson-text prompt');
    expect(html.match(/lesson-text prompt/g)).toHaveLength(2);
  });

  it('styles inline code terms in prose automatically', () => {
    const html = renderToString(
      <InlineCodeText text="A singly linked list is A -> B -> C. Which operation is O(1), and what does f(4) return for [1, 3, 5]?" />,
    );
    expect(html).toContain('<code class="lesson-code-inline">A -&gt; B -&gt; C</code>');
    expect(html).toContain('<code class="lesson-code-inline">O(1)</code>');
    expect(html).toContain('<code class="lesson-code-inline">f(4)</code>');
    expect(html).toContain('<code class="lesson-code-inline">[1, 3, 5]</code>');
  });

  it('renders a whole SQL choice as one code run', () => {
    const html = renderToString(
      <InlineCodeText text="SELECT student_id FROM Enrollments GROUP BY student_id HAVING COUNT(*) > 2" />,
    );
    expect(html).toContain('choice-code');
    expect(html).toContain('SELECT student_id');
  });

  it('leaves plain English alone', () => {
    const html = renderToString(
      <InlineCodeText text="After one full pass of bubble sort (largest bubbles to the end), what is the list?" />,
    );
    expect(html).not.toContain('<code');
    expect(html).toContain('bubble sort (largest bubbles to the end)');
  });

  it('never injects raw HTML from question text', () => {
    const html = renderToString(<QuestionText text={'Watch out: <script>alert(1)</script>'} />);
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;script&gt;');
  });
});

describe('curriculum question formatting audit', () => {
  const questions = topics.flatMap((t) => t.questions.map((q) => ({ topic: t.id, q })));

  it('every code-bearing trace question uses a fenced block with prompt and question apart', () => {
    const fenced = questions.filter(({ q }) => q.q.includes('```'));
    // hash-map, linked-list, stacks-queues, big-o, recursion,
    // programming-fundamentals, strings, pseudocode x2, sql
    expect(fenced).toHaveLength(10);
    for (const { topic, q } of fenced) {
      const parts = q.q.split('```');
      expect(parts, topic).toHaveLength(3);
      expect(parts[0].trim().length, topic).toBeGreaterThan(0); // English prompt
      expect(parts[1].trim().length, topic).toBeGreaterThan(0); // code
      expect(parts[2].trim(), topic).toMatch(/\?$/); // separate question line
    }
  });

  it('no question mixes semicolon pseudocode into its English prose', () => {
    for (const { topic, q } of questions) {
      const prose = q.q.replace(/```[\s\S]*?```/g, '');
      expect(prose, `${topic}: ${q.q}`).not.toMatch(/\w+\s*=\s*[^;]+;\s*\w+/);
      expect(prose, `${topic}: ${q.q}`).not.toMatch(/for \w+ in .*:/);
    }
  });

  it('every question renders without leaking fence markers', () => {
    for (const { q } of questions) {
      const html = renderToString(<QuestionText text={q.q} />);
      expect(html).not.toContain('```');
      for (const choice of q.choices) {
        expect(renderToString(<InlineCodeText text={choice} />)).not.toContain('```');
      }
    }
  });
});
