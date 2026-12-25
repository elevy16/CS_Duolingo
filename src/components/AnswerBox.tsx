import { useEffect, useRef, useState } from 'react';
import {
  applySpeechResults,
  CS_PHRASES,
  finalizeDictation,
  noteDictationRestart,
  startDictationSession,
  type DictationSession,
  type SpeechResultSegment,
} from '../lib/speech';

/**
 * Typed answer with a microphone that writes live, like chat dictation:
 * words appear in the box in italics while she is still speaking, settle
 * into normal text as recognition finalizes each phrase, and tapping the
 * mic again stops and finalizes whatever interim words are on screen.
 * The transcript stays editable afterwards, and anything typed before
 * dictating is preserved.
 *
 * Implementation notes:
 * - continuous + interimResults, so interim hypotheses stream in.
 * - Some browsers (notably iOS Safari) end recognition after a pause
 *   even in continuous mode, so while she has not tapped stop we restart
 *   on `onend`; the pure merging logic in lib/speech de-duplicates any
 *   phrase the restarted instance re-emits.
 * - A mirror layer behind the (transparent-text) textarea renders the
 *   committed text normally and the interim tail in italic gray, since a
 *   textarea itself cannot mix styles. Scroll positions are kept in sync.
 */

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  grammars?: unknown;
  phrases?: unknown;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: { transcript: string };
  }>;
}

function recognitionConstructor():
  | (new () => RecognitionLike)
  | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => RecognitionLike)
    | undefined;
}

/**
 * Hint the recognizer toward CS vocabulary where the browser supports it:
 * JSGF grammars (older Chrome/Safari) and phrase biasing (newer Chrome).
 * Both are best-effort; the correction layer in lib/speech is the backstop.
 */
function hintCsVocabulary(recognition: RecognitionLike): void {
  const w = window as unknown as Record<string, unknown>;
  try {
    const GrammarList = (w.SpeechGrammarList ?? w.webkitSpeechGrammarList) as
      | (new () => { addFromString: (grammar: string, weight?: number) => void })
      | undefined;
    if (GrammarList) {
      const list = new GrammarList();
      const terms = CS_PHRASES.map((p) => p.toLowerCase()).join(' | ');
      list.addFromString(`#JSGF V1.0; grammar cs; public <term> = ${terms} ;`, 1);
      recognition.grammars = list;
    }
  } catch {
    // Grammar hints are optional; recognition works without them.
  }
  try {
    const Phrase = w.SpeechRecognitionPhrase as
      | (new (phrase: string, boost?: number) => unknown)
      | undefined;
    if (Phrase && 'phrases' in recognition) {
      recognition.phrases = CS_PHRASES.map((p) => new Phrase(p, 2));
    }
  } catch {
    // Phrase biasing is optional too.
  }
}

const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);
const MAX_QUICK_RESTARTS = 6;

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
  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [micNote, setMicNote] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const sessionRef = useRef<DictationSession>(startDictationSession(value));
  const wantListeningRef = useRef(false);
  const stoppingRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickRestartsRef = useRef(0);
  const lastStartRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const valueRef = useRef(value);
  valueRef.current = value;

  // Keep the mirror aligned when the textarea scrolls.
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

  // Stop cleanly if the chunk changes mid-dictation.
  useEffect(
    () => () => {
      wantListeningRef.current = false;
      if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
      try {
        recognitionRef.current?.abort?.() ?? recognitionRef.current?.stop();
      } catch {
        // Already stopped.
      }
    },
    [],
  );

  function commitSession(session: DictationSession) {
    sessionRef.current = session;
    setInterimText(session.interimText);
    if (session.committedText !== valueRef.current) {
      onChangeRef.current(session.committedText);
    }
  }

  function finishListening(note = '') {
    wantListeningRef.current = false;
    // Keep the stopping flag set until the next mic start. iOS Safari
    // often delivers the final result AFTER stop() returns; resetting
    // the flag here let that late final append a duplicate of the
    // interim text tap-to-stop had just finalized. Detaching the
    // handlers makes late events no-ops as well.
    stoppingRef.current = true;
    const recognition = recognitionRef.current;
    if (recognition) {
      recognition.onresult = null;
      recognition.onend = null;
      recognition.onerror = null;
    }
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    setListening(false);
    onListeningChange?.(false);
    setInterimText('');
    if (note) setMicNote(note);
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
  }

  function handleResult(event: RecognitionEventLike) {
    if (stoppingRef.current) return; // Already finalized on tap-to-stop.
    quickRestartsRef.current = 0;
    const segments: SpeechResultSegment[] = [];
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const result = event.results[i];
      segments.push({
        index: i,
        transcript: result[0]?.transcript ?? '',
        isFinal: result.isFinal,
      });
    }
    // Also re-check earlier finals in case resultIndex skipped one; the
    // merger ignores indexes it has already committed.
    for (let i = 0; i < event.resultIndex; i++) {
      const result = event.results[i];
      if (result?.isFinal) {
        segments.push({ index: i, transcript: result[0]?.transcript ?? '', isFinal: true });
      }
    }
    commitSession(applySpeechResults(sessionRef.current, segments));
    // Keep the newest words in view.
    requestAnimationFrame(() => {
      const ta = textareaRef.current;
      if (ta) ta.scrollTop = ta.scrollHeight;
      syncMirrorScroll();
    });
  }

  function startRecognition(recognition: RecognitionLike) {
    lastStartRef.current = Date.now();
    recognition.start();
  }

  function toggleMic() {
    if (listening) {
      // Tap to stop: finalize the italic interim words into the answer
      // right now, then stop recognition. Any late result from the
      // recognizer is ignored so nothing is duplicated.
      stoppingRef.current = true;
      commitSession(finalizeDictation(sessionRef.current));
      try {
        recognitionRef.current?.stop();
      } catch {
        // Already stopped.
      }
      finishListening();
      return;
    }

    const Recognition = recognitionConstructor();
    if (!Recognition) {
      setMicNote(
        'This browser does not support voice input here, so typing it is. ' +
          'Safari on iPhone usually does; an installed home-screen app sometimes does not.',
      );
      return;
    }

    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    hintCsVocabulary(recognition);

    sessionRef.current = startDictationSession(valueRef.current);
    stoppingRef.current = false;
    wantListeningRef.current = true;
    quickRestartsRef.current = 0;

    recognition.onresult = handleResult;
    recognition.onerror = (event) => {
      const error = event.error ?? '';
      if (FATAL_ERRORS.has(error)) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening(
          error === 'audio-capture'
            ? 'No microphone was found. You can type instead.'
            : 'Microphone access was blocked. Allow it in the browser settings, or type instead.',
        );
      }
      // no-speech / aborted / network: onend follows and we restart
      // while she still wants to be listening.
    };
    recognition.onend = () => {
      if (!wantListeningRef.current || stoppingRef.current) return;
      // The browser ended recognition on its own (a pause on iOS, a
      // network hiccup on Chrome). Restart so dictation feels continuous
      // until she taps stop — unless it keeps dying instantly.
      const ranFor = Date.now() - lastStartRef.current;
      quickRestartsRef.current = ranFor < 1200 ? quickRestartsRef.current + 1 : 0;
      if (quickRestartsRef.current > MAX_QUICK_RESTARTS) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening('The microphone kept stopping. You can try again or type.');
        return;
      }
      sessionRef.current = noteDictationRestart(sessionRef.current);
      restartTimerRef.current = setTimeout(() => {
        if (!wantListeningRef.current || stoppingRef.current) return;
        try {
          startRecognition(recognition);
        } catch {
          commitSession(finalizeDictation(sessionRef.current));
          finishListening('The microphone stopped. You can try again or type.');
        }
      }, 250);
    };

    recognitionRef.current = recognition;
    setMicNote('');
    setInterimText('');
    setListening(true);
    onListeningChange?.(true);
    try {
      startRecognition(recognition);
    } catch {
      finishListening('The microphone could not start. You can try again or type.');
    }
  }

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
          onClick={toggleMic}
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
