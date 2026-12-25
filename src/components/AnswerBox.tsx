import { useEffect, useRef } from 'react';
import { useDictation } from './useDictation';

/**
 * Typed answer with a microphone that writes live, like chat dictation:
 * words appear in the box in italics while she is still speaking, settle
 * into normal text as recognition finalizes each phrase, and tapping the
 * mic again stops and finalizes whatever interim words are on screen.
 * The transcript stays editable afterwards, and anything typed before
 * dictating is preserved. Dictation itself lives in useDictation, shared
 * with voice flashcards. A mirror layer behind the (transparent-text)
 * textarea renders committed text normally and the interim tail in
 * italic gray, since a textarea itself cannot mix styles.
 */

export function AnswerBox({
  value,
  onChange,
  placeholder,
  micLabel = '🎤 Answer out loud',
  hint = 'Say it in your own words. Short is fine.',
  onListeningChange,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  micLabel?: string;
  hint?: string;
  /** Lets a speaking interviewer fall silent the moment dictation starts. */
  onListeningChange?: (listening: boolean) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);

  const dictation = useDictation({
    initial: value,
    onChange,
    onListeningChange,
    onFinish: () => {
      // Put the cursor at the end so she can keep typing or fix a word.
      const ta = textareaRef.current;
      if (ta) {
        ta.focus();
        const end = ta.value.length;
        try {
          ta.setSelectionRange(end, end);
        } catch {
          // Selection APIs can throw on some mobile browsers; harmless.
        }
      }
    },
  });
  const { listening, interimText, micNote } = dictation;

  // Keep dictation in sync with typed edits made outside the mic.
  useEffect(() => {
    if (!listening && value !== dictation.committedText) dictation.reset(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, listening]);

  function syncMirrorScroll() {
    const ta = textareaRef.current;
    const mirror = mirrorRef.current;
    if (ta && mirror) {
      mirror.scrollTop = ta.scrollTop;
      mirror.scrollLeft = ta.scrollLeft;
    }
  }

  useEffect(() => {
    syncMirrorScroll();
  });

  const committedDisplay = value;
  const interimDisplay = listening ? interimText : '';
  const separator =
    committedDisplay && interimDisplay && !/[\s\n]$/.test(committedDisplay) &&
    !/^[.,!?;:]/.test(interimDisplay)
      ? ' '
      : '';
  const displayText = committedDisplay + separator + interimDisplay;

  return (
    <div className="answer-box">
      <div className="answer-field">
        <div className="answer-mirror" ref={mirrorRef} aria-hidden="true">
          {displayText ? (
            <>
              <span>{committedDisplay}</span>
              {interimDisplay && (
                <span className="answer-interim">
                  {separator}
                  {interimDisplay}
                </span>
              )}
              {/* Trailing space keeps the last line height stable. */}
              <span>{'\u200b'}</span>
            </>
          ) : (
            <span className="answer-placeholder">{placeholder}</span>
          )}
        </div>
        <textarea
          ref={textareaRef}
          value={displayText}
          onChange={(e) => {
            if (!listening) onChange(e.target.value);
          }}
          onScroll={syncMirrorScroll}
          readOnly={listening}
          placeholder=""
          rows={4}
          aria-label="Your answer"
        />
      </div>
      <div className="answer-box-row">
        <button
          type="button"
          className={listening ? 'mic listening' : 'mic'}
          onClick={dictation.toggleMic}
          aria-pressed={listening}
        >
          {listening ? '🔴 Listening… tap to stop' : micLabel}
        </button>
        <span className="hint" aria-live="polite">
          {listening
            ? 'Words appear in italics while you talk, then settle. Tap the mic to finish.'
            : hint}
        </span>
      </div>
      {micNote && <p className="hint">{micNote}</p>}
    </div>
  );
}
