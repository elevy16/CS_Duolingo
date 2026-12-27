import { useState } from 'react';
import { askTutor, isTutorConfigured, type TutorRequest, type TutorResponse } from '../lib/tutor';
import { AskTutor } from './AskTutor';

/**
 * AI tutor panel with the hint ladder always: small hint first, bigger
 * hint second, full explanation only after a genuine attempt. Feedback
 * mode reads the learner's actual answer and names the specific gap.
 * Explain-differently re-teaches with a new analogy at a simpler level.
 * At the bottom, AskTutor is the slim pill for her own question about
 * the chunk, answered inline in a compact thread.
 *
 * Without a configured endpoint this still works: askTutor returns honest
 * built-in guidance labeled as such, never pretending an AI answered.
 * Privacy: the learner's answer is sent to the tutor endpoint only when
 * they tap one of these buttons and an endpoint is configured.
 */
export function TutorPanel({
  topicTitle,
  chunkTitle,
  prompt,
  learnerAnswer,
  context,
  attempted,
  askPill: showAskPill = true,
}: {
  topicTitle: string;
  chunkTitle?: string;
  prompt?: string;
  learnerAnswer?: string;
  context?: string;
  /** True once the learner has genuinely tried (checked an answer). */
  attempted?: boolean;
  /** False when the screen already renders its own ask pill. */
  askPill?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [response, setResponse] = useState<TutorResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const hasAttempt = Boolean(attempted) || (learnerAnswer?.trim().split(/\s+/).filter(Boolean).length ?? 0) >= 8;

  async function run(req: Omit<TutorRequest, 'topicTitle' | 'chunkTitle' | 'prompt' | 'learnerAnswer' | 'context'>) {
    setBusy(true);
    try {
      setResponse(
        await askTutor({
          ...req,
          topicTitle,
          chunkTitle,
          prompt,
          learnerAnswer,
          context,
        }),
      );
    } finally {
      setBusy(false);
    }
  }

  // The ask pill is always visible: confusion should never need a
  // menu opened first. Hints and feedback expand above it on request.
  const askPill = showAskPill ? (
    <AskTutor
      key={`${topicTitle}::${chunkTitle ?? ''}::${prompt ?? ''}`}
      topicTitle={topicTitle}
      chunkTitle={chunkTitle}
      prompt={prompt}
      context={context}
    />
  ) : null;

  if (!open) {
    return (
      <div>
        <button className="link-button" onClick={() => setOpen(true)}>
          Tutor help: hint or feedback
        </button>
        {askPill}
      </div>
    );
  }

  return (
    <div className="tutor-panel">
      <p className="hint">
        Hint ladder, always: a small hint first, a bigger hint second, and the
        full explanation only after you have genuinely tried. The struggle is
        where the retention happens.
        {isTutorConfigured()
          ? ' Your answer is sent to the tutor only when you tap a button here.'
          : ' No AI tutor is connected yet, so these buttons give built-in guidance and say so honestly.'}
      </p>
      <div className="tutor-actions">
        <button
          className="secondary"
          disabled={busy}
          onClick={() => { setHintLevel(1); void run({ mode: 'hint', hintLevel: 1 }); }}
        >
          Small hint
        </button>
        <button
          className="secondary"
          disabled={busy || hintLevel < 1}
          onClick={() => { setHintLevel(2); void run({ mode: 'hint', hintLevel: 2 }); }}
        >
          Bigger hint
        </button>
        <button
          className="secondary"
          disabled={busy || hintLevel < 2 || !hasAttempt}
          title={!hasAttempt ? 'Try an answer first, then the full explanation unlocks' : undefined}
          onClick={() => { setHintLevel(3); void run({ mode: 'hint', hintLevel: 3 }); }}
        >
          Full explanation{!hasAttempt ? ' (try first)' : ''}
        </button>
        <button
          className="secondary"
          disabled={busy || !hasAttempt}
          title={!hasAttempt ? 'Write or say an answer first so feedback can be specific' : undefined}
          onClick={() => void run({ mode: 'feedback' })}
        >
          Feedback on my answer
        </button>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void run({ mode: 'explain-differently' })}
        >
          Explain it differently
        </button>
      </div>
      {response && (
        <div className="tutor-answer" aria-live="polite">
          <p className="tutor-source">
            {response.source === 'ai' ? 'AI tutor' : 'Built-in guidance · AI tutor not connected'}
          </p>
          {response.answer.split(/\n\n+/).map((para, i) => (
            <p key={i} className="lesson-text">{para}</p>
          ))}
          {response.followUp && <p className="lesson-text prompt">{response.followUp}</p>}
        </div>
      )}
      {askPill}
      <button className="link-button" onClick={() => setOpen(false)}>Close tutor</button>
    </div>
  );
}
