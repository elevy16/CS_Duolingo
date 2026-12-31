import { useState } from 'react';
import { CodeLines } from './CodeLines';

const WORD = 'noon';
const CODE = `seen = {}
for c in "${WORD}":
    seen[c] = seen.get(c, 0) + 1`;
const NOTES = [
  'Get a blank tally sheet and call it seen.',
  `Read "${WORD}" one letter at a time. c is the letter you are on right now.`,
  'Look up this letter’s tally (0 if it is not on the sheet), add 1, and write it back.',
];

const sheetText = (sheet: Map<string, number>) =>
  sheet.size ? [...sheet].map(([letter, n]) => `${letter}: ${n}`).join('   ') : 'blank';

/** One letter per tap, with the real values swapped into the line. */
export function TallyTrace() {
  // Step 0 is the blank sheet; step n has just read the nth letter.
  const [at, setAt] = useState(0);
  const before = new Map<string, number>();
  for (const letter of WORD.slice(0, Math.max(0, at - 1))) before.set(letter, (before.get(letter) ?? 0) + 1);
  const c = at ? WORD[at - 1] : '';
  const old = before.get(c) ?? 0;
  const after = new Map(before);
  if (c) after.set(c, old + 1);
  const last = at === WORD.length;
  return (
    <div className="stepper">
      <p className="stepper-say" aria-live="polite">
        {!c ? 'This counts the letters in "noon". {} makes an empty map: a blank tally sheet that will hold each letter and its count. Tap Next.'
          : old ? `"${c}" is already on the sheet with ${old}, so it becomes ${old + 1}.`
          : `"${c}" is not on the sheet yet, so it starts at 0, then add 1.`}
      </p>
      <div className="stepper-row">
        <span className="stepper-label">word</span>
        {[...WORD].map((letter, i) => (
          <span key={i} className={i === at - 1 ? 'stepper-box marked' : 'stepper-box'}>{letter}</span>
        ))}
      </div>
      <div className="stepper-row">
        <span className="stepper-label">seen (sheet)</span>
        <b>{sheetText(after)}</b>
      </div>
      {c && (
        <pre className="code-block stepper-code">
          <span>{`seen["${c}"] = seen.get("${c}", 0) + 1`}</span>
          <span className="lit">{`seen["${c}"] =         ${old}       + 1`}</span>
          <span>{`seen["${c}"] = ${old + 1}`}</span>
        </pre>
      )}
      <div className="stepper-controls">
        <button type="button" className="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        <button type="button" className="primary" onClick={() => setAt(last ? 0 : at + 1)}>
          {last ? 'Start over' : 'Next'}
        </button>
      </div>
      <p>The whole code:</p>
      <CodeLines code={CODE} notes={NOTES} lit={c ? 2 : 0} />
    </div>
  );
}
