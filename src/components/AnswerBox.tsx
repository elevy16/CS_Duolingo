import { useRef, useState } from 'react';

/**
 * Typed answer with an optional microphone. Speech recognition uses the
 * browser's Web Speech API where available (Chrome, Safari); the transcript
 * lands in the editable box so mishearings can be fixed before submitting.
 */
export function AnswerBox({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  const [listening, setListening] = useState(false);
  const [micNote, setMicNote] = useState('');
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const SpeechRecognition =
    typeof window !== 'undefined'
      ? (window as unknown as Record<string, unknown>).SpeechRecognition ??
        (window as unknown as Record<string, unknown>).webkitSpeechRecognition
      : undefined;

  function toggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    if (!SpeechRecognition) {
      setMicNote('This browser does not support voice input, so typing it is.');
      return;
    }
    const recognition = new (SpeechRecognition as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onend: () => void;
      onerror: () => void;
      start: () => void;
      stop: () => void;
    })();
    recognition.lang = 'en-US';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((r) => r[0].transcript)
        .join(' ');
      onChange(value ? `${value} ${transcript}` : transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => {
      setListening(false);
      setMicNote('The microphone did not catch that. You can try again or type.');
    };
    recognitionRef.current = recognition;
    setMicNote('');
    setListening(true);
    recognition.start();
  }

  return (
    <div className="answer-box">
      <textarea
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        aria-label="Your answer"
      />
      <div className="answer-box-row">
        <button type="button" className={listening ? 'mic listening' : 'mic'} onClick={toggleMic}>
          {listening ? 'Listening… tap to stop' : '🎤 Answer out loud'}
        </button>
        <span className="hint">Say it in your own words. Short is fine.</span>
      </div>
      {micNote && <p className="hint">{micNote}</p>}
    </div>
  );
}
