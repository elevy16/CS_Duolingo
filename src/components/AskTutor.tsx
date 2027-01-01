import { useEffect, useRef, useState } from 'react';
import { askQuestion, type AskTurn } from '../lib/tutor';
import {
  applySpeechResults,
  finalizeDictation,
  noteDictationRestart,
  startDictationSession,
  type DictationSession,
  type SpeechResultSegment,
} from '../lib/speech';
import { LessonText } from './LessonText';

/**
 * Ask a question about this chunk: a slim pill at the bottom of Tutor
 * help, not a word box and not a page switch. Her own wondering is the
 * most helpful thing she can do while reading, so asking is one tap
 * away, by voice or typing, and the answer lands in a compact thread
 * right here. Follow-ups continue the same thread, with the chunk as
 * context. The thread lives for this chunk session only; Clear wipes it.
 */

interface ThreadMessage {
  role: 'learner' | 'tutor';
  text: string;
  /** Only on tutor bubbles: 'fallback' is labeled built-in, honestly. */
  source?: 'ai' | 'fallback';
}

interface RecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: RecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

interface RecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}

function recognitionConstructor(): (new () => RecognitionLike) | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as
    | (new () => RecognitionLike)
    | undefined;
}

const FATAL_ERRORS = new Set(['not-allowed', 'service-not-allowed', 'audio-capture']);

export function AskTutor({
  topicTitle,
  chunkTitle,
  prompt,
  context,
  placeholder = 'Ask about this chunk…',
}: {
  topicTitle: string;
  chunkTitle?: string;
  prompt?: string;
  context?: string;
  placeholder?: string;
}) {
  const [thread, setThread] = useState<ThreadMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [interim, setInterim] = useState('');
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const threadEndRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<RecognitionLike | null>(null);
  const sessionRef = useRef<DictationSession>(startDictationSession(''));
  const wantListeningRef = useRef(false);
  const stoppingRef = useRef(false);
  const restartsRef = useRef(0);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // The pill grows a little with a longer question, then scrolls inside.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.min(ta.scrollHeight, 96)}px`;
  }, [draft, interim]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [thread, busy]);

  useEffect(
    () => () => {
      wantListeningRef.current = false;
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
    setInterim(session.interimText);
    if (session.committedText !== draftRef.current) setDraft(session.committedText);
  }

  function finishListening(message = '') {
    wantListeningRef.current = false;
    stoppingRef.current = false;
    setListening(false);
    setInterim('');
    if (message) setNote(message);
    textareaRef.current?.focus();
  }

  function toggleMic() {
    if (listening) {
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
      setNote('Voice input is not available here, so typing it is.');
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    sessionRef.current = startDictationSession(draftRef.current);
    stoppingRef.current = false;
    wantListeningRef.current = true;
    restartsRef.current = 0;
    recognition.onresult = (event) => {
      if (stoppingRef.current) return;
      restartsRef.current = 0;
      const segments: SpeechResultSegment[] = [];
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        if (i >= event.resultIndex || result?.isFinal) {
          segments.push({
            index: i,
            transcript: result[0]?.transcript ?? '',
            isFinal: result.isFinal,
          });
        }
      }
      commitSession(applySpeechResults(sessionRef.current, segments));
    };
    recognition.onerror = (event) => {
      if (FATAL_ERRORS.has(event.error ?? '')) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening('Microphone access was blocked. You can type instead.');
      }
    };
    recognition.onend = () => {
      if (!wantListeningRef.current || stoppingRef.current) return;
      // Browsers end recognition after a pause; restart until she taps
      // stop, unless it keeps dying instantly.
      if (++restartsRef.current > 6) {
        commitSession(finalizeDictation(sessionRef.current));
        finishListening('The microphone kept stopping. You can try again or type.');
        return;
      }
      sessionRef.current = noteDictationRestart(sessionRef.current);
      setTimeout(() => {
        if (!wantListeningRef.current || stoppingRef.current) return;
        try {
          recognition.start();
        } catch {
          commitSession(finalizeDictation(sessionRef.current));
          finishListening('The microphone stopped. You can try again or type.');
        }
      }, 250);
    };
    recognitionRef.current = recognition;
    setNote('');
    setInterim('');
    setListening(true);
    try {
      recognition.start();
    } catch {
      finishListening('The microphone could not start. You can try again or type.');
    }
  }

  async function send() {
    const question = draft.trim();
    if (!question || busy) return;
    if (listening) toggleMic();
    const history: AskTurn[] = thread.map((m) => ({ role: m.role, text: m.text }));
    setThread((t) => [...t, { role: 'learner', text: question }]);
    setDraft('');
    setInterim('');
    setBusy(true);
    try {
      const res = await askQuestion({
        topicTitle,
        chunkTitle,
        prompt,
        context,
        question,
        history,
      });
      setThread((t) => [...t, { role: 'tutor', text: res.answer, source: res.source }]);
    } finally {
      setBusy(false);
    }
  }

  // While talking, keep the newest words in view; the visible text is a
  // mirror behind the textarea, so it has to scroll along with it.
  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta || !mirrorRef.current) return;
    if (listening) ta.scrollTop = ta.scrollHeight;
    mirrorRef.current.scrollTop = ta.scrollTop;
  });

  const separator =
    draft && interim && !/\s$/.test(draft) && !/^[.,!?;:]/.test(interim) ? ' ' : '';
  const displayText = draft + separator + (listening ? interim : '');

  return (
    <div className="ask-tutor">
      {thread.length > 0 && (
        <>
          <div className="ask-thread" aria-live="polite">
            {thread.map((m, i) => (
              <div key={i} className={`ask-bubble ${m.role}`}>
                {m.role === 'tutor' && m.source === 'fallback' && (
                  <span className="ask-source">Built-in check</span>
                )}
                {m.role === 'tutor' ? <LessonText text={m.text} /> : <p>{m.text}</p>}
              </div>
            ))}
            {busy && (
              <div className="ask-bubble tutor ask-typing" aria-label="Tutor is answering">
                <span /><span /><span />
              </div>
            )}
            <div ref={threadEndRef} />
          </div>
          <button
            type="button"
            className="link-button ask-clear"
            onClick={() => setThread([])}
          >
            Clear thread
          </button>
        </>
      )}
      <div className={`ask-pill${listening ? ' listening' : ''}`}>
        <div className="ask-field">
          <div className="ask-mirror" ref={mirrorRef} aria-hidden="true">
            {displayText ? (
              <>
                <span>{draft}</span>
                {listening && interim && (
                  <span className="answer-interim">{separator}{interim}</span>
                )}
                <span>{'\u200b'}</span>
              </>
            ) : (
              <span className="answer-placeholder">{placeholder}</span>
            )}
          </div>
          <textarea
            ref={textareaRef}
            onScroll={(e) => { if (mirrorRef.current) mirrorRef.current.scrollTop = e.currentTarget.scrollTop; }}
            value={displayText}
            rows={1}
            readOnly={listening}
            aria-label={placeholder.replace(/…$/, '')}
            onChange={(e) => {
              if (!listening) setDraft(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
          />
        </div>
        <button
          type="button"
          className={`ask-icon${listening ? ' listening' : ''}`}
          onClick={toggleMic}
          aria-pressed={listening}
          aria-label={listening ? 'Stop dictating' : 'Ask by voice'}
          title={listening ? 'Tap to stop' : 'Ask by voice'}
        >
          🎤
        </button>
        <button
          type="button"
          className="ask-icon ask-send"
          onClick={() => void send()}
          disabled={busy || !draft.trim()}
          aria-label="Send question"
          title="Send"
        >
          ↑
        </button>
      </div>
      {note && <p className="hint ask-note">{note}</p>}
    </div>
  );
}
