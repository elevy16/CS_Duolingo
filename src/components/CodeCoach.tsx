import { useEffect, useState } from 'react';
import { codeWords, wordsIn } from '../data/codeWords';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';
import { twins } from '../data/codeCoach';

/**
 * Help for a code question before it is answered: what each line
 * does, and the same code run on a smaller input. Closed
 * until asked for, so the question can still be tried cold.
 */
const MET = 'code-words-met';
/** A word counts as new for the first few pieces of code it shows up in. */
const NEW_FOR = 3;

const readMet = (): Record<string, number> => {
  try { return JSON.parse(localStorage.getItem(MET) ?? '{}'); } catch { return {}; }
};

export function CodeCoach({ text }: { text: string }) {
  const code = /```\w*\n([\s\S]*?)```/.exec(text)?.[1].trimEnd();
  const [open, setOpen] = useState(false);
  const [meaning, setMeaning] = useState(false);
  const [example, setExample] = useState(false);
  const here = code ? codeWords.filter((w) => code.split('\n').some((line) => wordsIn(line).includes(w))) : [];
  const [fresh] = useState(() => { const met = readMet(); return here.filter((w) => (met[w.id] ?? 0) < NEW_FOR).slice(0, 4); });
  const [wordId, setWordId] = useState<string | null>(null);
  const ids = here.map((w) => w.id).join(' ');
  useEffect(() => {
    if (!ids) return;
    const met = readMet();
    for (const id of ids.split(' ')) met[id] = (met[id] ?? 0) + 1;
    try { localStorage.setItem(MET, JSON.stringify(met)); } catch { /* help stays "new" */ }
  }, [ids]);
  const word = fresh.find((w) => w.id === wordId);
  if (!code || !codeNotes[code]) return null;
  const twin = twins[code];
  return (
    <div className="code-coach">
      {fresh.length > 0 && (
        <div className="code-chips">
          <span className="code-hint">New here:</span>
          {fresh.map((w) => (
            <button type="button" key={w.id} className={w.id === wordId ? 'on' : undefined} aria-expanded={w.id === wordId}
              onClick={() => setWordId(w.id === wordId ? null : w.id)}>
              {w.label}
            </button>
          ))}
        </div>
      )}
      {word && (
        <p className="term-what" aria-live="polite">
          {word.what}{word.examples[0] && <> <code>{word.examples[0][0]}</code> → {word.examples[0][1]}</>}
        </p>
      )}
      <button type="button" className="secondary" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Hide help' : 'Help me read this code'}
      </button>
      {open && (
        <div className="stepper">
          {twin && (twin.name ? (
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
          ) : (
            <p className="term-what">{twin.means}</p>
          ))}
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
