import { useState, type ReactNode } from 'react';
import { terms } from '../data/codeCoach';
import { CodeWithWords } from './CodeWithWords';
import { ScratchPad } from './ScratchPad';

/**
 * Question rendering: English and code never share a paragraph.
 *
 * Question text may carry fenced code blocks (``` ... ```) between an
 * English prompt paragraph and a separate question paragraph, plus
 * `inline code` terms. On top of that, obvious code tokens in prose
 * (O(n log n), f(4), counts["a"], A -> B -> C, [1, 3, 5], JOIN) are
 * styled as inline code automatically, so choices, explanations, spot
 * statements, and quick checks read cleanly without every author having
 * to remember backticks. Everything is built as React text nodes, so
 * question text can never inject markup.
 */

// Ordered: longer / more specific shapes first so they win over the
// generic call and assignment patterns.
const AUTO_CODE = new RegExp(
  [
    // Arrow chains: A -> B -> C, 5 -> 9 -> 2
    String.raw`\b[\w]+(?:\s*->\s*[\w]+){1,}`,
    // Big O: O(1), O(n log n), O(n^2), O(n squared)
    String.raw`\bO\([^)]*\)`,
    // Array / set literals: [1, 3, 5], ["a", "b"], {1, 2, 3}
    String.raw`\[(?:\s*(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?)\s*,?)+\s*\]`,
    String.raw`\{(?:\s*-?\d+(?:\.\d+)?\s*,?)+\s*\}`,
    // Calls and indexing: f(4), swap(a, b), animal.speak(), counts["a"], dp[x]
    String.raw`\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\([^()]*\)`,
    String.raw`\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)*\[[^\]]*\]`,
    // Assignments: x = 5, x ← 5, total = total + i (stops at commas/semicolons)
    String.raw`\b[A-Za-z_]\w*(?:\.[A-Za-z_]\w*)?\s*(?:=|←)\s*(?:\[[^\]]*\]|\{[^}]*\}|[^\s,;.]+)(?:\s*[+\-*/]\s*[^\s,;.]+)?`,
    // Dotted identifiers: newNode.next, Students.id
    String.raw`\b[A-Za-z_]\w*\.[A-Za-z_]\w*\b`,
    // Decimal arithmetic: 0.1 + 0.2
    String.raw`\b\d+\.\d+\s*[+\-*/]\s*\d+\.\d+\b`,
    // SQL keywords in prose (uppercase only, so plain English is untouched)
    String.raw`\b(?:LEFT JOIN|GROUP BY|ORDER BY|JOIN|HAVING|WHERE|SELECT|DISTINCT)\b`,
  ].join('|'),
  'g',
);

function renderAutoCode(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const match of text.matchAll(AUTO_CODE)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(text.slice(last, start));
    nodes.push(
      <code key={`${keyPrefix}-a${i}`} className="lesson-code-inline">
        {match[0]}
      </code>,
    );
    last = start + match[0].length;
    i += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Inline rendering: **bold**, `explicit code`, and auto-detected code tokens. */
export function InlineCodeText({ text }: { text: string }) {
  // A whole SQL statement as a choice reads best as one code run.
  if (/^\s*(SELECT|INSERT|UPDATE|DELETE)\b/.test(text)) {
    return <code className="choice-code">{text.trim()}</code>;
  }
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let i = 0;
  for (const match of text.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > last) nodes.push(...renderAutoCode(text.slice(last, start), `t${i}`));
    if (match[1] !== undefined) {
      nodes.push(
        <strong key={`b${i}`} className="lesson-term">
          {match[1]}
        </strong>,
      );
    } else {
      nodes.push(
        <code key={`c${i}`} className="lesson-code-inline">
          {match[2]}
        </code>,
      );
    }
    last = start + match[0].length;
    i += 1;
  }
  if (last < text.length) nodes.push(...renderAutoCode(text.slice(last), `t${i}`));
  return <>{nodes}</>;
}

const TERM = new RegExp(`(${terms.map((t) => t.match.source).join('|')})`, 'gi');

/** A question paragraph whose jargon can be tapped for what it means. */
function Prompt({ text }: { text: string }) {
  const [open, setOpen] = useState<string | null>(null);
  // Backticked code is left whole; only the English around it is searched.
  const parts = text.split(/(`[^`]*`)/).flatMap((chunk) => (chunk.startsWith('`') ? [chunk] : chunk.split(TERM)));
  const picked = terms.find((t) => t.label === open);
  return (
    <>
      <p className="lesson-text prompt">
        {parts.map((part, i) => {
          const term = part.startsWith('`') ? undefined : terms.find((t) => part.match(t.match)?.[0] === part);
          return term ? (
            <button type="button" key={i} className="term" aria-expanded={open === term.label}
              onClick={() => setOpen(open === term.label ? null : term.label)}>
              {part}
            </button>
          ) : (
            <InlineCodeText key={i} text={part} />
          );
        })}
      </p>
      {picked && <p className="term-what" aria-live="polite"><b>{picked.label}:</b> {picked.what}</p>}
    </>
  );
}

/**
 * Full question: English prompt paragraph, monospace code block with
 * line breaks and indentation preserved, then the question itself as
 * its own paragraph. Plain questions render as a single prompt line.
 */
export function QuestionText({ text, plain = false, answered = false }: { text: string; plain?: boolean; answered?: boolean }) {
  const blocks: ReactNode[] = [];
  const lines = text.split('\n');
  let paragraph: string[] = [];
  let code: string[] | null = null;
  let key = 0;

  const flushParagraph = () => {
    const joined = paragraph.join(' ').trim();
    paragraph = [];
    if (!joined) return;
    blocks.push(plain
      ? <p key={key++} className="lesson-text prompt"><InlineCodeText text={joined} /></p>
      : <Prompt key={`${key++}-${joined}`} text={joined} />);
  };
  const flushCode = () => {
    if (code && code.length > 0) {
      const source = code.join('\n').trimEnd();
      blocks.push(plain || answered
        ? <pre key={key++} className="code-block question-code">{source}</pre>
        : <CodeWithWords key={`${key++}-${source}`} code={source} />);
      // Scrap paper sits right under the code, and stays after answering.
      blocks.push(<ScratchPad key={`pad-${source}`} />);
    }
    code = null;
  };

  for (const line of lines) {
    if (code !== null) {
      if (line.trim().startsWith('```')) flushCode();
      else code.push(line);
      continue;
    }
    if (line.trim().startsWith('```')) {
      flushParagraph();
      code = [];
      continue;
    }
    if (line.trim() === '') {
      flushParagraph();
      continue;
    }
    paragraph.push(line.trim());
  }
  flushCode();
  flushParagraph();
  return <div className="question-text">{blocks}</div>;
}
