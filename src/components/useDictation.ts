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
 * Live dictation shared by the answer box and voice flashcards: words
 * stream in as italic interim text while she speaks, settle into normal
 * committed text as phrases finalize, and tapping the mic again stops
 * and finalizes whatever interim words are on screen.
 *
 * - continuous + interimResults, so interim hypotheses stream in.
 * - Some browsers (notably iOS Safari) end recognition after a pause
 *   even in continuous mode, so while she has not tapped stop we restart
 *   on `onend`; the pure merging logic in lib/speech de-duplicates any
 *   phrase the restarted instance re-emits, and late results delivered
 *   after tap-to-stop are ignored so nothing is duplicated.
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

function recognitionConstructor(): (new () => RecognitionLike) | undefined {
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

export interface Dictation {
  listening: boolean;
  /** Finalized text so far (plus whatever was there before dictating). */
  committedText: string;
  /** Italic live words not yet finalized. */
  interimText: string;
  micNote: string;
  toggleMic: () => void;
  /** Clear the transcript back to a starting text (next card, retry). */
  reset: (text?: string) => void;
}

export function useDictation({
  initial = '',
  onChange,
  onListeningChange,
  onStop,
  onFinish,
}: {
  initial?: string;
  onChange?: (text: string) => void;
  onListeningChange?: (listening: boolean) => void;
  /** Called with the finalized transcript when she taps the mic to stop. */
  onStop?: (finalText: string) => void;
  /** Called whenever listening ends, for any reason. */
  onFinish?: () => void;
} = {}): Dictation {
  const [listening, setListening] = useState(false);
  const [committedText, setCommittedText] = useState(initial);
  const [interimText, setInterimText] = useState('');
  const [micNote, setMicNote] = useState('');

  const recognitionRef = useRef<RecognitionLike | null>(null);
  const sessionRef = useRef<DictationSession>(startDictationSession(initial));
  const wantListeningRef = useRef(false);
  const stoppingRef = useRef(false);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickRestartsRef = useRef(0);
  const lastStartRef = useRef(0);
  const committedRef = useRef(initial);
  const callbacksRef = useRef({ onChange, onListeningChange, onStop, onFinish });
  callbacksRef.current = { onChange, onListeningChange, onStop, onFinish };

  // Stop cleanly if the component unmounts mid-dictation.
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
    if (session.committedText !== committedRef.current) {
      committedRef.current = session.committedText;
      setCommittedText(session.committedText);
      callbacksRef.current.onChange?.(session.committedText);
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
    callbacksRef.current.onListeningChange?.(false);
    setInterimText('');
    if (note) setMicNote(note);
    callbacksRef.current.onFinish?.();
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
  }

  function startRecognition(recognition: RecognitionLike) {
    lastStartRef.current = Date.now();
    recognition.start();
  }

  function toggleMic() {
    if (listening) {
      // Tap to stop: finalize the italic interim words right now, then
      // stop recognition. Any late result is ignored, no duplicates.
      stoppingRef.current = true;
      commitSession(finalizeDictation(sessionRef.current));
      try {
        recognitionRef.current?.stop();
      } catch {
        // Already stopped.
      }
      finishListening();
      callbacksRef.current.onStop?.(committedRef.current);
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

    sessionRef.current = startDictationSession(committedRef.current);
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
    callbacksRef.current.onListeningChange?.(true);
    try {
      startRecognition(recognition);
    } catch {
      finishListening('The microphone could not start. You can try again or type.');
    }
  }

  function reset(text = '') {
    sessionRef.current = startDictationSession(text);
    committedRef.current = text;
    setCommittedText(text);
    setInterimText('');
    setMicNote('');
  }

  return { listening, committedText, interimText, micNote, toggleMic, reset };
}
