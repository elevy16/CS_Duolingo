import { useState } from 'react';
import { CodeLines } from './CodeLines';
import { codeNotes } from '../data/codeNotes';
import type { TraceStep } from '../data/traces';

/** One small step per tap: the line that is running, and what each thing holds now. */
export function StepTrace({ code, steps }: { code: string; steps: TraceStep[] }) {
  const [at, setAt] = useState(0);
  const [line, say, boxes] = steps[at];
  const last = at === steps.length - 1;
  return (
    <div className="stepper">
      <CodeLines code={code} notes={codeNotes[code] ?? []} lit={line} />
      <p className="stepper-say" aria-live="polite">{say}</p>
      <dl className="trace-state">
        {boxes.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="stepper-controls">
        <button type="button" className="secondary" disabled={at === 0} onClick={() => setAt(at - 1)}>Back</button>
        <button type="button" className="primary" onClick={() => setAt(last ? 0 : at + 1)}>
          {last ? 'Start over' : 'Next'}
        </button>
      </div>
    </div>
  );
}
