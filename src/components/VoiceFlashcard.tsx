import { useEffect, useState } from 'react';
import type { Card } from '../lib/types';
import { gradeAnswer, type AiGrade } from '../lib/tutor';
import {
  VERDICT_COLOR,
  VERDICT_LABEL,
  type CardOutcome,
} from '../lib/flashcardVoice';
import { useDictation } from './useDictation';

/**
 * One flashcard, two ways to answer. Tap the card to flip and self-grade,
 * exactly as before. Or tap the microphone and say what the term means:
 * transcription appears live in italics (no text box), tapping stop sends
 * it to the AI tutor, which grades the meaning in her own words and flips
 * the card green (had it), yellow (partly, missing piece shown), or red
 * (not yet, correct definition shown). If the AI cannot be reached, the
 * card flips with an honest note and she self-grades as usual.
 */
export function VoiceFlashcard({
  topicTitle,
  card,
  gotLabel,
  shakyLabel,
  shakyFirst = false,
  onOutcome,
}: {
  topicTitle: string;
  card: Card;
  gotLabel: string;
  shakyLabel: string;
  shakyFirst?: boolean;
  onOutcome: (outcome: CardOutcome) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const [grading, setGrading] = useState(false);
  const [grade, setGrade] = useState<AiGrade | null>(null);
  const [fallback, setFallback] = useState(false);
  const [note, setNote] = useState('');
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');

  const dictation = useDictation({
    onStop: (finalText) => {
      const said = finalText.trim();
      if (said.length < 3) {
        setNote('I did not catch that. Tap the mic and say what it means, or tap the card to flip it.');
        dictation.reset();
        return;
      }
      void gradeSaid(said);
    },
  });

  // A silent mic is switched off, so the keyboard's mic can use it.
  useEffect(() => {
    if (!dictation.deaf) return;
    dictation.reset();
    setTyping(true);
    setNote('The mic was on but no words came through.');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dictation.deaf]);

  async function gradeSaid(said: string) {
    setGrading(true);
    setNote('');
    const { grade: aiGrade } = await gradeAnswer({
      topicTitle,
      chunkTitle: 'Flashcards',
      prompt: `What does "${card.front}" mean? Say it in your own words.`,
      learnerAnswer: said,
      concepts: [card.front],
      context: `Definition: ${card.back}`,
    });
    setGrading(false);
    setFlipped(true);
    if (aiGrade) setGrade(aiGrade);
    else setFallback(true);
  }

  const color = grade ? VERDICT_COLOR[grade.verdict] : null;
  const transcript = dictation.committedText;
  const interim = dictation.listening ? dictation.interimText : '';

  return (
    <div>
      <button
        className={`flashcard${color ? ` flashcard-${color}` : ''}`}
        onClick={() => {
          if (!dictation.listening && !grading && !grade) setFlipped(!flipped);
        }}
        aria-label={flipped ? `Meaning of ${card.front}` : `Term: ${card.front}. Tap to flip, or say it out loud.`}
      >
        <span className="flashcard-label">
          {grade ? VERDICT_LABEL[grade.verdict] : flipped ? 'Meaning' : 'Term · tap to flip, or say it'}
        </span>
        <span className="flashcard-text">{flipped ? card.back : card.front}</span>
        {grade && grade.verdict !== 'correct' && (
          <span className="flashcard-fix">{grade.fix}</span>
        )}
      </button>

      {(dictation.listening || transcript) && !flipped && (
        <p className="voice-transcript" aria-live="polite">
          {transcript}
          {interim && <span className="answer-interim">{transcript ? ' ' : ''}{interim}</span>}
          {dictation.listening && !transcript && !interim && (
            <span className="answer-interim">
              {dictation.starting ? 'Starting microphone…' : 'Listening… say what it means'}
            </span>
          )}
        </p>
      )}
      {grading && <p className="hint" aria-live="polite">Grading what you said…</p>}
      {note && <p className="hint">{note}</p>}
      {dictation.micNote && <p className="hint">{dictation.micNote}</p>}

      {grade ? (
        <button className="primary" onClick={() => onOutcome(grade.verdict)}>
          Continue
        </button>
      ) : flipped ? (
        <>
          {fallback && (
            <p className="hint">Built-in check · Grade yourself honestly.</p>
          )}
          <div className="button-row">
            {shakyFirst ? (
              <>
                <button className="secondary" onClick={() => onOutcome('self-shaky')}>{shakyLabel}</button>
                <button className="primary" onClick={() => onOutcome('self-got')}>{gotLabel}</button>
              </>
            ) : (
              <>
                <button className="primary" onClick={() => onOutcome('self-got')}>{gotLabel}</button>
                <button className="secondary" onClick={() => onOutcome('self-shaky')}>{shakyLabel}</button>
              </>
            )}
          </div>
        </>
      ) : typing ? (
        <form
          className="flashcard-typed"
          onSubmit={(event) => {
            event.preventDefault();
            const said = typed.trim();
            if (said.length < 3 || grading) return;
            dictation.reset();
            void gradeSaid(said);
          }}
        >
          <textarea
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            rows={3}
            aria-label={`What ${card.front} means`}
            placeholder="Type it, or tap the mic on your keyboard and talk"
          />
          <button type="submit" className="primary" disabled={grading || typed.trim().length < 3}>
            Check my answer
          </button>
          <button type="button" className="secondary" onClick={() => { setTyping(false); setNote(''); }}>
            Use the app mic
          </button>
        </form>
      ) : (
        <div className="button-row">
          <button
            type="button"
            className={dictation.listening ? 'mic listening' : 'mic'}
            onClick={dictation.toggleMic}
            disabled={grading}
            aria-pressed={dictation.listening}
          >
            {dictation.starting
              ? '🎤 Starting microphone…'
              : dictation.listening
                ? '🔴 Listening… tap to stop'
                : '🎤 Say what it means'}
          </button>
          {!dictation.listening && (
            <button type="button" className="secondary" disabled={grading} onClick={() => setTyping(true)}>
              Type instead
            </button>
          )}
        </div>
      )}
    </div>
  );
}
