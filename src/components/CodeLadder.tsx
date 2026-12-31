import { useState } from 'react';
import type { Build } from '../data/buildSteps';
import { litLines } from '../data/buildSteps';
import type { Ladder } from '../data/ladders';
import { runPython, type RunResult } from '../lib/pyRunner';
import { BuildStepper } from './BuildStepper';
import { askTutor } from '../lib/tutor';

const RUNGS = ['1. Watch', '2. Guess', '3. Fill in', '4. Write it'];

/** Four rungs on one problem, each asking a bit more of you. */
export function CodeLadder({ build, notes, ladder }: { build: Build; notes: string[]; ladder: Ladder }) {
  const [rung, setRung] = useState(0);
  return (
    <div className="ladder">
      <div className="ladder-rungs">
        {RUNGS.map((label, i) => (
          <button type="button" key={label} className={i === rung ? 'on' : undefined} aria-pressed={i === rung} onClick={() => setRung(i)}>
            {label}
          </button>
        ))}
      </div>
      {rung === 0 && <BuildStepper build={build} notes={notes} />}
      {rung === 1 && <Guess build={build} />}
      {rung === 2 && <Fill build={build} ladder={ladder} />}
      {rung === 3 && <Write ladder={ladder} task={build.task} />}
    </div>
  );
}

function Guess({ build }: { build: Build }) {
  const [at, setAt] = useState(0);
  const [wrong, setWrong] = useState<number | null>(null);
  const next = build.steps[at + 1];
  const answer = next ? litLines(build.code, next.at) : [];
  return (
    <div className="stepper">
      <p className="stepper-say" aria-live="polite">{build.steps[at].say}</p>
      {build.steps[at].rows.map(([label, items]) => (
        <p key={label}><b>{label}:</b> {items.replace(/[[\]]/g, '') || 'empty'}</p>
      ))}
      {next ? (
        <>
          <p aria-live="polite">{wrong === null ? 'Tap the line that does the next step. (A for line only hands you the next letter.)' : 'Not that one. Think about what has to happen now.'}</p>
          <pre className="code-block stepper-code">
            {build.code.split('\n').map((line, i) => (
              <button type="button" key={i} className={i === wrong ? 'picked' : undefined}
                onClick={() => { if (answer.includes(i)) { setAt(at + 1); setWrong(null); } else setWrong(i); }}>
                {line || ' '}
              </button>
            ))}
          </pre>
        </>
      ) : (
        <>
          <p>You traced the whole run. Try Fill in next.</p>
          <button type="button" className="secondary" onClick={() => setAt(0)}>Start over</button>
        </>
      )}
    </div>
  );
}

function Fill({ build, ladder }: { build: Build; ladder: Ladder }) {
  const [at, setAt] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const blank = ladder.blanks[at];
  const hidden = litLines(build.code, blank.line)[0];
  const right = pick === blank.line;
  return (
    <div className="stepper">
      <p className="stepper-say">{build.task} Which line is missing?</p>
      <pre className="code-block stepper-code">
        {build.code.split('\n').map((line, i) => (
          <span key={i} className={i === hidden ? 'lit' : undefined}>
            {i === hidden && !right ? line.replace(blank.line, '________') : line || ' '}
          </span>
        ))}
      </pre>
      <div className="ladder-choices">
        {blank.choices.map((choice) => (
          <button type="button" key={choice} className={pick === choice ? (right ? 'right' : 'wrong') : undefined} onClick={() => setPick(choice)}>
            <code>{choice}</code>
          </button>
        ))}
      </div>
      <p aria-live="polite">{pick === null ? '' : `${right ? 'Yes.' : 'Not quite.'} ${blank.why}`}</p>
      {right && at < ladder.blanks.length - 1 && (
        <button type="button" className="primary" onClick={() => { setAt(at + 1); setPick(null); }}>Next blank</button>
      )}
      {right && at === ladder.blanks.length - 1 && <p>All filled. Now write it yourself.</p>}
    </div>
  );
}

function Write({ ladder, task }: { ladder: Ladder; task: string }) {
  const key = `cs-code-${ladder.fname}`;
  const [code, setCode] = useState(() => localStorage.getItem(key) ?? ladder.starter);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [help, setHelp] = useState('');
  const [asking, setAsking] = useState(false);
  const change = (next: string) => { setCode(next); localStorage.setItem(key, next); };
  const run = async () => {
    setRunning(true);
    setResult(null);
    setHelp('');
    setResult(await runPython(code, ladder.fname, ladder.tests));
    setRunning(false);
  };
  const failed = result?.kind === 'results' ? result.results.find((r) => !r.pass) : undefined;
  const explain = async () => {
    setAsking(true);
    const outcome = result?.kind === 'results'
      ? result.results.filter((r) => !r.pass).map((r) => `${r.call} gave ${r.got}, expected ${r.expected}`).join('\n')
      : result?.message ?? '';
    const reply = await askTutor({
      mode: 'code-review',
      topicTitle: 'Python practice',
      prompt: task,
      learnerAnswer: code,
      context: `What went wrong:\n${outcome}`,
    });
    setHelp(reply.source === 'ai' ? reply.answer : 'I could not reach the AI tutor. Check your connection and try again.');
    setAsking(false);
  };
  return (
    <div className="stepper">
      <p className="stepper-say">{task}</p>
      <textarea className="ladder-editor" aria-label="Your Python code" rows={11} value={code}
        autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
        onChange={(e) => change(e.target.value)} />
      <div className="stepper-controls">
        <button type="button" className="secondary" onClick={() => change(`${code}    `)}>+ 4 spaces</button>
        <button type="button" className="primary" disabled={running} onClick={run}>{running ? 'Running…' : 'Run my code'}</button>
      </div>
      <p className="code-hint">The first run downloads Python, so it takes a moment and needs internet.</p>
      {(result?.kind === 'error' || failed) && (
        <button type="button" className="secondary" disabled={asking} onClick={explain}>
          {asking ? 'Reading your code…' : 'Tutor me on this'}
        </button>
      )}
      {help && <p className="tutor-review" aria-live="polite">{help}</p>}
      <div aria-live="polite">
        {result?.kind === 'error' && <p>{result.message}</p>}
        {result?.kind === 'results' && (
          <>
            <p><b>{failed ? `Not yet. For ${failed.call} you gave ${failed.got}, but it should be ${failed.expected}.` : 'All tests passed. You wrote it.'}</b></p>
            {result.results.map((r) => <p key={r.call}>{r.pass ? '✓' : '✗'} <code>{r.call}</code></p>)}
          </>
        )}
      </div>
    </div>
  );
}
