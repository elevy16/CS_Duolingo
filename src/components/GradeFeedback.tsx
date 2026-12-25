import type { AiGrade } from '../lib/tutor';

const VERDICT_LABEL: Record<AiGrade['verdict'], string> = {
  correct: '✓ Correct',
  partly: '◐ Partly there',
  'not-yet': '↺ Not yet',
};

/**
 * Individualized AI grade for the learner's own answer: verdict, what she
 * got right in her words, the one fix, and a short model answer. Only
 * rendered when a real AI grade came back; fallback stays with the caller.
 */
export function GradeFeedback({
  grade,
  conceptDisagreed,
}: {
  grade: AiGrade;
  /** Built-in keyword check reached the opposite pass/fail. AI wins; noted subtly. */
  conceptDisagreed?: boolean;
}) {
  return (
    <div className="ai-grade">
      <p>
        <span className={`verdict-chip verdict-${grade.verdict}`}>
          {VERDICT_LABEL[grade.verdict]}
        </span>{' '}
        <span className="hint">graded by your AI tutor, on your answer</span>
      </p>
      <h4>What you got right</h4>
      <p className="lesson-text">{grade.gotRight}</p>
      <h4>{grade.verdict === 'correct' ? 'One sharpening' : 'Fix this'}</h4>
      <p className="lesson-text">{grade.fix}</p>
      <details className="model-answer">
        <summary>The short perfect answer</summary>
        <p className="lesson-text">{grade.modelAnswer}</p>
      </details>
      {conceptDisagreed && (
        <p className="hint">
          The built-in keyword check disagreed with this verdict. The AI read
          your actual answer, so its call stands.
        </p>
      )}
    </div>
  );
}
