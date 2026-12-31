import { useState } from 'react';
import { litLines, type Build } from '../data/buildSteps';
import { InlineCodeText } from './QuestionText';
import { CodeLines } from './CodeLines';

/** One step at a time: what happens, the boxes, and the line doing it. */
export function BuildStepper({ build, notes }: { build: Build; notes: string[] }) {
  const [at, setAt] = useState(0);
  const step = build.steps[at];
  const lit = litLines(build.code, step.at)[0];
  const last = at === build.steps.length - 1;
  return (
    <div className="stepper">
      {build.easy && (
        <>
          <p className="lesson-text">{build.easy.say}</p>
          <CodeLines code={build.easy.code} notes={build.easy.notes} />
          <p className="lesson-text">{build.easy.then}</p>
        </>
      )}
      {build.intro && <p className="lesson-text"><InlineCodeText text={build.intro.replace(/\*\*/g, '')} /></p>}
      <p className="lesson-text"><InlineCodeText text={build.use} /></p>
      <p className="stepper-say" aria-live="polite">{step.say}</p>
      {step.rows.map(([label, items]) => (
        <div className="stepper-row" key={label}>
          <span className="stepper-label">{label}</span>
          {items.split(' ').filter(Boolean).map((item, i) => {
            const marked = /^\[.+\]$/.test(item);
            return (
              <span className={marked ? 'stepper-box marked' : 'stepper-box'} key={i}>
                {marked ? item.slice(1, -1) : item}
              </span>
            );
          })}
          {!items && <span className="stepper-empty">empty</span>}
        </div>
      ))}
      {step.work && (
        <pre className="code-block stepper-code">
          {step.work.map((line) => (
            <span key={line} className={line.startsWith('>') ? 'lit' : undefined}>{line.replace('>', '')}</span>
          ))}
        </pre>
      )}
      <CodeLines code={build.code} notes={notes} lit={lit} />
      <div className="stepper-controls">
        <button type="button" className="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        <button type="button" className="primary" onClick={() => setAt(last ? 0 : at + 1)}>
          {last ? 'Start over' : 'Next'}
        </button>
      </div>
      <p className="stepper-count">Step {at + 1} of {build.steps.length}</p>
    </div>
  );
}
