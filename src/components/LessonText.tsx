import type { ReactNode } from 'react';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';

/**
 * Safe markdown-lite renderer for learn-chunk bodies.
 *
 * Supported, and nothing else:
 * - paragraphs separated by blank lines
 * - `### ` mini-headings on their own line
 * - fenced code blocks (``` ... ```)
 * - **bold** key terms and `inline code`
 * - a lone [[diagram]] line, replaced by the caller's diagram
 *
 * Everything is built as React text nodes, so raw HTML in a lesson
 * body is shown as text and can never inject markup.
 */

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const pattern = /\*\*([^*]+)\*\*|`([^`]+)`/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let i = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1] !== undefined) {
      nodes.push(
        <strong key={`${keyPrefix}-${i}`} className="lesson-term">
          {match[1]}
        </strong>,
      );
    } else {
      nodes.push(
        <code key={`${keyPrefix}-${i}`} className="lesson-code-inline">
          {match[2]}
        </code>,
      );
    }
    last = match.index + match[0].length;
    i += 1;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

export function LessonText({
  text,
  diagram,
  trace,
}: {
  text: string;
  /** Rendered where a lone [[diagram]] line appears; appended by caller if absent. */
  diagram?: ReactNode;
  /** Rendered where a lone [[trace]] line appears. */
  trace?: ReactNode;
}) {
  const blocks: ReactNode[] = [];
  const lines = text.split('\n');
  let paragraph: string[] = [];
  let code: string[] | null = null;
  let key = 0;
  let rows: string[][] = [];
  const flushTable = () => {
    if (rows.length === 0) return;
    const [head, ...body] = rows;
    rows = [];
    const k = key++;
    blocks.push(
      <table key={k} className="explain-table">
        <thead>
          <tr>{head.map((cell, c) => <th key={c}>{renderInline(cell, `h${k}-${c}`)}</th>)}</tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r}>{row.map((cell, c) => <td key={c}>{renderInline(cell, `t${k}-${r}-${c}`)}</td>)}</tr>
          ))}
        </tbody>
      </table>,
    );
  };

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    const joined = paragraph.join(' ').trim();
    paragraph = [];
    if (!joined) return;
    const isSummary = /^\*\*So (remember|the difference is):\*\*/.test(joined);
    blocks.push(
      <p key={key++} className={isSummary ? 'lesson-text lesson-summary' : 'lesson-text'}>
        {renderInline(joined, `p${key}`)}
      </p>,
    );
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (code !== null) {
      if (trimmed.startsWith('```')) {
        const source = code.join('\n').trimEnd();
        const notes = codeNotes[source];
        blocks.push(
          notes ? (
            <div key={key++} className="stepper"><CodeLines code={source} notes={notes} /></div>
          ) : (
            <pre key={key++} className="code-block lesson-code">{source}</pre>
          ),
        );
        code = null;
      } else {
        code.push(line);
      }
      continue;
    }
    if (trimmed.startsWith('|')) {
      flushParagraph();
      rows.push(trimmed.split('|').slice(1, -1).map((cell) => cell.trim()));
      continue;
    }
    flushTable();
    if (trimmed.startsWith('```')) {
      flushParagraph();
      code = [];
      continue;
    }
    if (trimmed === '[[diagram]]') {
      flushParagraph();
      if (diagram) blocks.push(<div key={key++}>{diagram}</div>);
      continue;
    }
    if (trimmed === '[[trace]]') {
      flushParagraph();
      if (trace) blocks.push(<div key={key++}>{trace}</div>);
      continue;
    }
    if (trimmed.startsWith('### ')) {
      flushParagraph();
      blocks.push(
        <h4 key={key++} className="lesson-heading">
          {renderInline(trimmed.slice(4), `h${key}`)}
        </h4>,
      );
      continue;
    }
    if (trimmed === '') {
      flushParagraph();
      continue;
    }
    paragraph.push(trimmed);
  }
  if (code !== null && code.length > 0) {
    blocks.push(
      <pre key={key++} className="code-block lesson-code">
        {code.join('\n')}
      </pre>,
    );
  }
  flushParagraph();
  flushTable();
  return <>{blocks}</>;
}

/** True when the body places its diagram inline with a [[diagram]] line. */
export function hasDiagramMarker(text: string | null | undefined): boolean {
  return !!text && text.split('\n').some((line) => line.trim() === '[[diagram]]');
}
