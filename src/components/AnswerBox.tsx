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
      // Put the cursor at the end so she can keep typing or fix a word,
      // but only with a fine pointer: on a phone this popped the
      // keyboard up over the question after every dictation stop.
      const ta = textareaRef.current;
      if (ta && window.matchMedia?.('(pointer: fine)').matches) {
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
  const { listening, starting, interimText, micNote } = dictation;

  // Keep dictation in sync with typed edits made outside the mic. An
  // externally cleared value means a new question arrived: reset even
  // while listening, which stops the old mic instead of letting it
  // linger so the next tap toggles it off instead of starting.
  useEffect(() => {
    if (value !== dictation.committedText && (!listening || value === ''))
      dictation.reset(value);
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

  // While talking, keep the newest words in view once they pass the box.
  useEffect(() => {
    const ta = textareaRef.current;
    if (listening && ta) ta.scrollTop = ta.scrollHeight;
    syncMirrorScroll();
  });

  // While listening, the parent holds finished words plus the italic tail,
  // so render the finished part from dictation itself.
  const committedDisplay = listening ? dictation.committedText : value;
  const interimDisplay = listening ? interimText : '';
  const separator =
    committedDisplay && interimDisplay && !/[\s\n]$/.test(committedDisplay) &&
    !/^[.,!?;:]/.test(interimDisplay)
      ? ' '
      : '';
  const displayText = committedDisplay + separator + interimDisplay;

  // Grade what is on screen: Check can be tapped before the last phrase
  // has been finalized, and those words must not be left out.
  useEffect(() => {
    if (listening && displayText !== value) onChange(displayText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [displayText, listening]);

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
          onClick={() => {
            // Drop keyboard focus before starting so the on-screen
            // keyboard does not compete with dictation for the screen.
            if (!listening) textareaRef.current?.blur();
            dictation.toggleMic();
          }}
          aria-pressed={listening}
        >
          {starting
            ? '🎤 Starting microphone…'
            : listening
              ? '🔴 Listening… tap to stop'
              : micLabel}
        </button>
        <span className="hint" aria-live="polite">
          {starting
            ? 'One moment, turning the microphone on.'
            : listening
              ? 'Words appear in italics while you talk, then settle. Tap the mic to finish.'
              : hint}
        </span>
      </div>
      {micNote && (
        <p className="hint" role="status">
          {micNote}
        </p>
      )}
    </div>
  );
}
