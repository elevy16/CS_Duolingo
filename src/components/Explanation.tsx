import type { ReactNode } from 'react';
import { InlineCodeText } from './QuestionText';

/**
 * Explanations: short labelled parts instead of one paragraph. A run of
 * lines starting with "|" is a table (first line is the header); every
 * other line is its own paragraph. Plain one-line explanations render as
 * a single paragraph, as before.
 */
export function Explanation({ text, lead }: { text: string; lead?: string }) {
  const blocks: ReactNode[] = [];
  let rows: string[][] = [];
  const flush = () => {
    if (!rows.length) return;
    const [head, ...body] = rows;
    rows = [];
    blocks.push(
      <table key={blocks.length} className="explain-table">
        <thead>
          <tr>{head.map((cell, i) => <th key={i}><InlineCodeText text={cell} /></th>)}</tr>
        </thead>
        <tbody>
          {body.map((row, r) => (
            <tr key={r}>{row.map((cell, i) => <td key={i}><InlineCodeText text={cell} /></td>)}</tr>
          ))}
        </tbody>
      </table>,
    );
  };
  for (const line of text.split('\n')) {
    if (line.startsWith('|')) {
      rows.push(line.split('|').slice(1, -1).map((cell) => cell.trim()));
      continue;
    }
    flush();
    if (line.trim()) {
      blocks.push(<p key={blocks.length} className="lesson-text"><InlineCodeText text={line} /></p>);
    }
  }
  flush();
  return (
    <div className="explanation">
      {lead && <p className="lesson-text explain-lead">{lead}</p>}
      {blocks}
    </div>
  );
}
