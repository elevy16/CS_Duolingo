import { useState } from 'react';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';
import { twins } from '../data/codeCoach';

/**
 * Help for a code question before it is answered: what each line
 * does, and the same code run on a smaller input. Closed
 * until asked for, so the question can still be tried cold.
 */
export function CodeCoach({ text }: { text: string }) {
  const code = /```\w*\n([\s\S]*?)```/.exec(text)?.[1].trimEnd();
  const [open, setOpen] = useState(false);
  const [meaning, setMeaning] = useState(false);
  const [example, setExample] = useState(false);
  if (!code || !codeNotes[code]) return null;
  const twin = twins[code];
  return (
    <div className="code-coach">
      <button type="button" className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide help' : 'Help me read this code'}
      </button>
      {open && (
        <div className="stepper">
          {twin && (
            <>
              <p>
                What does{' '}
                <button type="button" className="term" aria-expanded={meaning} onClick={() => setMeaning(!meaning)}>
                  {twin.name}
                </button>{' '}
                mean?
              </p>
              {meaning && <p className="term-what">{twin.means}</p>}
            </>
          )}
          <CodeLines code={code} notes={codeNotes[code]} />
          {twin && (
            <>
              <button type="button" className="secondary" aria-expanded={example} onClick={() => setExample(!example)}>
                {example ? 'Hide example' : `Picture a smaller one: ${twin.call}`}
              </button>
              {example && <pre className="code-block">{twin.picture}</pre>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
