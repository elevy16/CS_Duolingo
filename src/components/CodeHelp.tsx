import { useState } from 'react';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';
import { twins } from '../data/codeCoach';

/**
 * After answering: how the function works, each line on tap, and the
 * same code on a smaller input, already open if the answer was wrong.
 */
function Help({ code, wrong }: { code: string; wrong: boolean }) {
  const twin = twins[code];
  const [example, setExample] = useState(wrong);
  return (
    <div className="stepper">
      <p><b>The code, line by line</b></p>
      {twin?.how && (
        <div className="term-what">{twin.how.map((line) => <div key={line}>{line}</div>)}</div>
      )}
      <CodeLines code={code} notes={codeNotes[code]} />
      {twin && (
        <>
          <button type="button" className="secondary" aria-expanded={example} onClick={() => setExample(!example)}>
            {example ? 'Hide example' : `Picture a smaller one: ${twin.call}`}
          </button>
          {example && (
            <>
              <p><b>Smaller one: <code>{twin.call}</code></b></p>
              <pre className="code-block">{twin.picture}</pre>
            </>
          )}
        </>
      )}
    </div>
  );
}

/** The code blocks in some text, each with its help. */
export function CodeHelp({ text, wrong = false }: { text: string; wrong?: boolean }) {
  const found = [...text.matchAll(/```\w*\n([\s\S]*?)```/g)]
    .map((m) => m[1].trimEnd())
    .filter((code) => codeNotes[code]);
  return <>{found.map((code) => <Help key={code} code={code} wrong={wrong} />)}</>;
}
