import { useState } from 'react';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';
import { terms, twins } from '../data/codeCoach';

/**
 * Help for a code question before it is answered: what the words mean,
 * what each line does, and the same code run on a smaller input. Closed
 * until asked for, so the question can still be tried cold.
 */
export function CodeCoach({ text }: { text: string }) {
  const code = /```\w*\n([\s\S]*?)```/.exec(text)?.[1].trimEnd();
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState<string | null>(null);
  const [shown, setShown] = useState(0);
  if (!code || !codeNotes[code]) return null;
  const found = terms.filter((t) => t.match.test(text));
  const twin = twins[code];
  const picked = found.find((t) => t.label === term);
  return (
    <div className="code-coach">
      <button type="button" className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide help' : 'Help me read this code'}
      </button>
      {open && (
        <div className="stepper">
          {found.length > 0 && (
            <>
              <p><b>Words in this question</b></p>
              <div className="code-chips">
                {found.map((t) => (
                  <button type="button" key={t.label} className={t.label === term ? 'on' : undefined}
                    onClick={() => setTerm(t.label === term ? null : t.label)}>
                    {t.label}
                  </button>
                ))}
              </div>
              {picked && <p aria-live="polite">{picked.what}</p>}
            </>
          )}
          <CodeLines code={code} notes={codeNotes[code]} />
          {twin && (
            <>
              <p><b>Watch it run on a smaller one: <code>{twin.call}</code></b></p>
              <ol className="twin-steps">
                {twin.steps.slice(0, shown).map((step) => <li key={step}>{step}</li>)}
              </ol>
              {shown < twin.steps.length ? (
                <button type="button" className="secondary" onClick={() => setShown(shown + 1)}>
                  {shown === 0 ? 'Show the first step' : 'Next step'}
                </button>
              ) : (
                <p className="code-hint">Now try the question the same way.</p>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
