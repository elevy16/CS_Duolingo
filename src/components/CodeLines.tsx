import { useState } from 'react';
import { codeWords, wordsIn } from '../data/codeWords';

/**
 * A code listing where any line can be tapped for what it means, and
 * each word in it for what that word is in general.
 */
export function CodeLines({ code, notes, lit }: { code: string; notes: string[]; lit?: number }) {
  const lines = code.split('\n');
  const [open, setOpen] = useState<number | null>(null);
  const [wordId, setWordId] = useState<string | null>(null);
  const words = open === null ? [] : wordsIn(lines[open]);
  const word = codeWords.find((w) => w.id === wordId);
  const noteFor = (i: number) => notes[lines.slice(0, i).filter((l) => l.trim()).length];
  return (
    <>
      <p className="code-hint">Tap any line to see what it means.</p>
      <pre className="code-block stepper-code">
        {lines.map((line, i) =>
          line.trim() ? (
            <button
              type="button"
              key={i}
              className={i === lit ? 'lit' : i === open ? 'picked' : undefined}
              aria-expanded={i === open}
              onClick={() => { setOpen(i === open ? null : i); setWordId(null); }}
            >
              {line}
            </button>
          ) : (
            <span key={i}> </span>
          ),
        )}
      </pre>
      {open !== null && (
        <div className="code-help" aria-live="polite">
          <code>{lines[open].trim()}</code>
          <p>{noteFor(open)}</p>
          <div className="code-chips">
            {words.map((w) => (
              <button type="button" key={w.id} className={w.id === wordId ? 'on' : undefined}
                onClick={() => setWordId(w.id === wordId ? null : w.id)}>
                {w.label}
              </button>
            ))}
          </div>
          {word && (
            <div className="code-word">
              <p><b>What it is:</b> {word.what}</p>
              <p><b>When you use it:</b> {word.when}</p>
              {word.examples.map(([example, result]) => (
                <div key={example}>
                  <pre className="code-block">{example}</pre>
                  <p>{result}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
