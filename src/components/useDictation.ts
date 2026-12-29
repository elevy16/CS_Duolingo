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
 * Robustness rules, learned from a real failure where the mic worked on
 * one teach-back piece and silently did nothing on the next:
 * - A brand-new recognition instance is created for every start AND
 *   every auto-restart. iOS Safari often refuses to restart an instance
 *   that has ended, or restarts it into a dead state that never emits
 *   results, so an ended instance is never reused.
 * - `reset()` (next piece, next card, retry, externally cleared answer)
 *   fully stops any live recognition. Without this, dictation left
 *   running across a piece change made the next mic tap act as "stop"
 *   instead of "start", and speaking produced nothing.
 * - Starting is a visible state, and a watchdog retries once with a
 *   fresh instance if the recognizer never confirms it started (no
 *   onstart and no result). If that also fails, a note says so instead
 *   of failing silently.
 * - Some browsers (notably iOS Safari) end recognition after a pause
 *   even in continuous mode, so while she has not tapped stop we restart
 *   on `onend`; the pure merging logic in lib/speech de-duplicates any
 *   phrase the restarted instance re-emits, and late results delivered
 *   after tap-to-stop are ignored so nothing is duplicated.
 * - Every handler checks it still belongs to the current generation, so
 *   events from a stale instance can never touch the live session.
 */

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  grammars?: unknown;
  phrases?: unknown;
  onstart: (() => void) | null;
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
/** No onstart and no result within this long means the start died. */
const START_WATCHDOG_MS = 3500;
/** One automatic fresh-instance retry before giving up with a note. */
const MAX_START_ATTEMPTS = 2;
/** Started, but not one word back in this long: the recognizer is deaf. */
const SILENCE_MS = 7000;

export interface Dictation {
  listening: boolean;
  /** Mic tapped, recognizer has not confirmed it is hearing yet. */
  starting: boolean;
  /** Finalized text so far (plus whatever was there before dictating). */
  committedText: string;
  /** Italic live words not yet finalized. */
  interimText: string;
  micNote: string;
  /** The mic stayed silent through a restart; offer another way to answer. */
  deaf: boolean;
  toggleMic: () => void;
  /** Stop dictation now, finalizing interim words. Safe when idle. */
  stop: () => void;
  /**
   * Clear the transcript back to a starting text (next card, retry).
   * Also stops any live recognition, so a stale mic can never carry
   * over into the next question.
   */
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
  const [starting, setStarting] = useState(false);
  const [committedText, setCommittedText] = useState(initial);
  const [interimText, setInterimText] = useState('');
  const [micNote, setMicNote] = useState('');

  const [deaf, setDeaf] = useState(false);

  const silenceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heardRef = useRef(false);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const sessionRef = useRef<DictationSession>(startDictationSession(initial));
  const wantListeningRef = useRef(false);
  const stoppingRef = useRef(false);
  const listeningRef = useRef(false);
  /** Bumped whenever an instance is retired; stale handlers check it. */
  const generationRef = useRef(0);
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdogTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const quickRestartsRef = useRef(0);
  const lastStartRef = useRef(0);
  const lastErrorRef = useRef('');
  const committedRef = useRef(initial);
  const callbacksRef = useRef({ onChange, onListeningChange, onStop, onFinish });
  callbacksRef.current = { onChange, onListeningChange, onStop, onFinish };

  function clearTimers() {
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current);
    if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
    if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
    restartTimerRef.current = null;
    watchdogTimerRef.current = null;
    silenceTimerRef.current = null;
  }

  function detach(recognition: RecognitionLike | null) {
    if (!recognition) return;
    recognition.onstart = null;
    recognition.onresult = null;
    recognition.onend = null;
    recognition.onerror = null;
  }

  /** Retire the current instance for good: no handler of its can fire. */
  function retireCurrent(abort: boolean) {
    generationRef.current += 1;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    detach(recognition);
    if (abort && recognition) {
      try {
        if (recognition.abort) recognition.abort();
        else recognition.stop();
      } catch {
        // Already stopped.
      }
    }
  }

  // Stop cleanly if the component unmounts mid-dictation.
  useEffect(
    () => () => {
      wantListeningRef.current = false;
      clearTimers();
      retireCurrent(true);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    clearTimers();
    // Abort, not just stop: the words are already finalized, and iPhone
    // can leave a merely stopped recognizer holding the microphone, so
    // the next card's recognizer starts but hears nothing.
    retireCurrent(true);
    listeningRef.current = false;
    setListening(false);
    setStarting(false);
    callbacksRef.current.onListeningChange?.(false);
    setInterimText('');
    if (note) setMicNote(note);
    callbacksRef.current.onFinish?.();
  }

  function handleResult(event: RecognitionEventLike) {
    if (stoppingRef.current) return; // Already finalized on tap-to-stop.
    quickRestartsRef.current = 0;
    heardRef.current = true;
    setDeaf(false);
    setMicNote('');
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

  /**
   * Launch one fresh recognition instance. `attempt` counts consecutive
   * starts that never confirmed (watchdog or instant throw); ordinary
   * pause-restarts after a confirmed start reset it.
   */
  function launch(attempt: number) {
    const Recognition = recognitionConstructor();
    if (!Recognition) {
      finishListening(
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

    const generation = generationRef.current + 1;
    generationRef.current = generation;
    recognitionRef.current = recognition;
    const isCurrent = () =>
      generationRef.current === generation && recognitionRef.current === recognition;
    let confirmed = false;

    const confirmStarted = () => {
      if (!isCurrent() || confirmed) return;
      confirmed = true;
      if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
      setStarting(false);
      setMicNote('');
    };

    const retryOrGiveUp = (note: string) => {
      if (!wantListeningRef.current || stoppingRef.current) return;
      retireCurrent(true);
      if (attempt + 1 < MAX_START_ATTEMPTS) {
        setStarting(true);
        setMicNote('Starting microphone…');
        restartTimerRef.current = setTimeout(() => {
          if (!wantListeningRef.current || stoppingRef.current) return;
          launch(attempt + 1);
        }, 350);
      } else {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening(note);
      }
    };

    recognition.onstart = confirmStarted;
    recognition.onresult = (event) => {
      if (!isCurrent()) return;
      confirmStarted();
      handleResult(event);
    };
    recognition.onerror = (event) => {
      if (!isCurrent()) return;
      const error = event.error ?? '';
      lastErrorRef.current = error;
      if (FATAL_ERRORS.has(error)) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening(
          error === 'audio-capture'
            ? 'No microphone was found. You can type instead.'
            : 'Microphone access was blocked. Allow it in the browser settings, or type instead.',
        );
      }
      // no-speech / aborted / network: onend follows and we restart
      // with a fresh instance while she still wants to be listening.
    };
    recognition.onend = () => {
      if (!isCurrent() || !wantListeningRef.current || stoppingRef.current) return;
      if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
      const ranFor = Date.now() - lastStartRef.current;
      if (!confirmed && ranFor < 1200) {
        // Ended before ever confirming it started: a dead start, not a
        // pause. Retry fresh once, then say so out loud.
        retryOrGiveUp(
          'The microphone did not start. Tap Answer out loud to try again, or type instead.',
        );
        return;
      }
      quickRestartsRef.current = ranFor < 1200 ? quickRestartsRef.current + 1 : 0;
      if (quickRestartsRef.current > MAX_QUICK_RESTARTS) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening(
          lastErrorRef.current === 'network'
            ? 'Voice input lost its connection. You can try again or type.'
            : 'The microphone kept stopping. You can try again or type.',
        );
        return;
      }
      // Pause-restart with a FRESH instance; the ended one is retired.
      sessionRef.current = noteDictationRestart(sessionRef.current);
      retireCurrent(false);
      // Stay in the listening state across the brief restart gap; the
      // button should not flicker back to "starting" at every pause.
      restartTimerRef.current = setTimeout(() => {
        if (!wantListeningRef.current || stoppingRef.current) return;
        launch(0);
      }, 250);
    };

    lastStartRef.current = Date.now();
    // Watchdog: a start that never confirms and never errors would
    // otherwise look like listening while hearing nothing.
    watchdogTimerRef.current = setTimeout(() => {
      if (!isCurrent() || confirmed) return;
      if (!wantListeningRef.current || stoppingRef.current) return;
      retryOrGiveUp(
        'The microphone did not start. Tap Answer out loud to try again, or type instead.',
      );
    }, START_WATCHDOG_MS);

    try {
      recognition.start();
    } catch {
      if (watchdogTimerRef.current) clearTimeout(watchdogTimerRef.current);
      watchdogTimerRef.current = null;
      retryOrGiveUp(
        'The microphone could not start. Tap Answer out loud to try again, or type instead.',
      );
    }
  }

  /**
   * iPhone sometimes starts a recognizer that never returns a word and
   * never errors. Swap in a fresh one once; if that is silent too, say so.
   */
  function watchForSilence(restarted: boolean) {
    silenceTimerRef.current = setTimeout(() => {
      if (heardRef.current || !wantListeningRef.current || stoppingRef.current) return;
      if (restarted) {
        setDeaf(true);
        setMicNote('The mic is on but no words are coming through.');
        return;
      }
      clearTimers();
      retireCurrent(true);
      setStarting(true);
      restartTimerRef.current = setTimeout(() => {
        if (!wantListeningRef.current || stoppingRef.current) return;
        launch(0);
        watchForSilence(true);
      }, 400);
    }, SILENCE_MS);
  }

  function stop() {
    if (!listeningRef.current) return;
    // Finalize the italic interim words right now, then stop
    // recognition. Any late result is ignored, no duplicates.
    stoppingRef.current = true;
    commitSession(finalizeDictation(sessionRef.current));
    const recognition = recognitionRef.current;
    try {
      recognition?.stop();
    } catch {
      // Already stopped.
    }
    finishListening();
    callbacksRef.current.onStop?.(committedRef.current);
  }

  function toggleMic() {
    if (listeningRef.current) {
      stop();
      return;
    }

    if (!recognitionConstructor()) {
      setMicNote(
        'This browser does not support voice input here, so typing it is. ' +
          'Safari on iPhone usually does; an installed home-screen app sometimes does not.',
      );
      return;
    }

    // Never let a previous instance linger into a new start.
    clearTimers();
    retireCurrent(true);
    sessionRef.current = startDictationSession(committedRef.current);
    stoppingRef.current = false;
    wantListeningRef.current = true;
    quickRestartsRef.current = 0;
    lastErrorRef.current = '';

    setMicNote('');
    setInterimText('');
    listeningRef.current = true;
    setListening(true);
    setStarting(true);
    callbacksRef.current.onListeningChange?.(true);
    heardRef.current = false;
    setDeaf(false);
    launch(0);
    watchForSilence(false);
  }

  function reset(text = '') {
    // A reset means a new question: any live mic belongs to the old one
    // and must die here, or the next mic tap toggles it off instead of
    // starting fresh.
    const wasListening = listeningRef.current;
    wantListeningRef.current = false;
    stoppingRef.current = true;
    clearTimers();
    retireCurrent(true);
    listeningRef.current = false;
    setListening(false);
    setStarting(false);
    if (wasListening) callbacksRef.current.onListeningChange?.(false);
    sessionRef.current = startDictationSession(text);
    committedRef.current = text;
    setCommittedText(text);
    setInterimText('');
    setMicNote('');
    setDeaf(false);
  }

  return {
    listening,
    starting,
    committedText,
    interimText,
    micNote,
    deaf,
    toggleMic,
    stop,
    reset,
  };
}
