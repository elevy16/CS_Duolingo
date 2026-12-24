import { useMemo, useState } from 'react';
import type { Chunk, Topic } from '../lib/types';
import { chunkConcepts, gradeConcepts, relevantKeyPoints } from '../lib/grading';
import { AnswerBox } from './AnswerBox';
import { ASK_TUTOR_ENDPOINT } from '../config';

export interface ChunkOutcome {
  /** Called when the learner has genuinely finished the chunk. */
  onComplete: () => void;
  onWrongAnswer: (question: string, chosen: string, correct: string, explanation: string) => void;
  onRightAnswer: () => void;
}

function Paragraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\n+/).map((para, i) => (
        <p key={i} className="lesson-text">
          {para}
        </p>
      ))}
    </>
  );
}

/**
 * Free-text check used at the end of learn chunks and for teach-back,
 * interview, and review prompts. Concept matching can pass an answer;
 * otherwise the key points are revealed and the learner judges honestly.
 * Nothing here marks progress on its own.
 */
export function FreeTextCheck({
  topic,
  chunk,
  prompt,
  concepts,
  keyPoints,
  onPass,
  passLabel = 'That shows it — chunk complete',
}: {
  topic: Topic;
  chunk: Chunk;
  prompt: string;
  concepts: string[];
  keyPoints: string[];
  onPass: () => void;
  passLabel?: string;
}) {
  const [answer, setAnswer] = useState('');
  const [phase, setPhase] = useState<'answering' | 'revealed'>('answering');
  const [feedback, setFeedback] = useState('');

  function check() {
    const result = gradeConcepts(answer, concepts);
    if (result.passed) {
      setFeedback(
        `Yes — you used ${result.matched.join(', ').toLowerCase()} in your own words. That is the idea, not just the vocabulary.`,
      );
      setPhase('revealed');
      return;
    }
    setFeedback(
      result.matched.length > 0
        ? `You have part of it (${result.matched.join(', ').toLowerCase()}). Compare with the key points below, then judge honestly.`
        : 'Compare your answer with the key points below, then judge honestly. Saying "not yet" keeps this in your review queue, which is the point.',
    );
    setPhase('revealed');
  }

  const autoPassed = phase === 'revealed' && gradeConcepts(answer, concepts).passed;

  return (
    <div>
      <p className="lesson-text prompt">{prompt}</p>
      <AnswerBox
        value={answer}
        onChange={setAnswer}
        placeholder="Answer out loud or type it here…"
      />
      {phase === 'answering' ? (
        <button className="primary" disabled={answer.trim().length < 3} onClick={check}>
          Check my answer
        </button>
      ) : (
        <div className="reveal">
          <p className="lesson-text">{feedback}</p>
          <h4>Key points to compare against</h4>
          <ul>
            {keyPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {autoPassed ? (
            <button className="primary" onClick={onPass}>
              {passLabel}
            </button>
          ) : (
            <div className="button-row">
              <button className="primary" onClick={onPass}>
                I got it — mark complete
              </button>
              <button
                className="secondary"
                onClick={() => {
                  setPhase('answering');
                  setFeedback('');
                }}
              >
                Not yet — let me retry
              </button>
            </div>
          )}
        </div>
      )}
      <AskTutor topic={topic} chunk={chunk} />
    </div>
  );
}

function AskTutor({ topic, chunk }: { topic: Topic; chunk: Chunk }) {
  const [open, setOpen] = useState(false);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <button className="link-button" onClick={() => setOpen(true)}>
        Ask a question about this chunk
      </button>
    );
  }
  if (!ASK_TUTOR_ENDPOINT) {
    return (
      <div className="tutor-note">
        <p>
          The standalone app has no tutor backend connected, so questions
          cannot be answered here yet. The chunk text and key points above
          are the full lesson. See the README roadmap for wiring up an
          endpoint.
        </p>
        <button className="link-button" onClick={() => setOpen(false)}>
          Close
        </button>
      </div>
    );
  }
  async function ask() {
    setBusy(true);
    try {
      const res = await fetch(ASK_TUTOR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicTitle: topic.title,
          chunkTitle: chunk.title,
          question,
        }),
      });
      const data = (await res.json()) as { answer?: string };
      setAnswer(data.answer ?? 'No answer came back. Try again in a moment.');
    } catch {
      setAnswer('That request failed. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="tutor-note">
      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder={`Ask about “${chunk.title}”…`}
        rows={2}
      />
      <button className="secondary" disabled={busy || !question.trim()} onClick={ask}>
        {busy ? 'Asking…' : 'Ask'}
      </button>
      {answer && <p className="lesson-text">{answer}</p>}
    </div>
  );
}

function LearnChunk({ topic, chunk, outcome }: { topic: Topic; chunk: Chunk; outcome: ChunkOutcome }) {
  const concepts = useMemo(() => chunkConcepts(topic, chunk), [topic, chunk]);
  const keyPoints = useMemo(() => relevantKeyPoints(topic, chunk), [topic, chunk]);
  return (
    <div>
      {chunk.body && <Paragraphs text={chunk.body} />}
      <hr />
      <h4>Quick check</h4>
      <FreeTextCheck
        topic={topic}
        chunk={chunk}
        prompt={`In your own words: what is the main idea of “${chunk.title}”, and why does it matter?`}
        concepts={concepts}
        keyPoints={keyPoints}
        onPass={outcome.onComplete}
      />
    </div>
  );
}

function Flashcards({ topic, outcome }: { topic: Topic; outcome: ChunkOutcome }) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [known, setKnown] = useState(0);
  const card = topic.cards[index];
  if (!card) return <p>No flashcards for this topic yet.</p>;

  function rate(gotIt: boolean) {
    if (gotIt) setKnown((k) => k + 1);
    if (index + 1 >= topic.cards.length) {
      outcome.onComplete();
    } else {
      setIndex(index + 1);
      setFlipped(false);
    }
  }

  return (
    <div>
      <p className="hint">
        Card {index + 1} of {topic.cards.length} · {known} known so far
      </p>
      <button className="flashcard" onClick={() => setFlipped(!flipped)}>
        <span className="flashcard-label">{flipped ? 'Meaning' : 'Term — tap to flip'}</span>
        <span className="flashcard-text">{flipped ? card.back : card.front}</span>
      </button>
      {flipped && (
        <div className="button-row">
          <button className="primary" onClick={() => rate(true)}>
            I knew that
          </button>
          <button className="secondary" onClick={() => rate(false)}>
            Still learning
          </button>
        </div>
      )}
    </div>
  );
}

function Matching({ topic, outcome }: { topic: Topic; outcome: ChunkOutcome }) {
  const pairs = useMemo(() => topic.cards.slice(0, 6), [topic]);
  const backs = useMemo(
    () => [...pairs].sort((a, b) => a.back.length - b.back.length),
    [pairs],
  );
  const [selectedFront, setSelectedFront] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrong, setWrong] = useState<string | null>(null);

  function pickBack(front: string) {
    if (!selectedFront) return;
    if (front === selectedFront) {
      const next = new Set(matched).add(front);
      setMatched(next);
      setSelectedFront(null);
      setWrong(null);
      if (next.size === pairs.length) outcome.onComplete();
    } else {
      setWrong(front);
    }
  }

  return (
    <div>
      <p className="hint">Tap a term, then tap its meaning. {matched.size} of {pairs.length} matched.</p>
      <div className="match-grid">
        <div>
          {pairs.map((card) => (
            <button
              key={card.front}
              disabled={matched.has(card.front)}
              className={selectedFront === card.front ? 'match selected' : 'match'}
              onClick={() => setSelectedFront(card.front)}
            >
              {matched.has(card.front) ? '✓ ' : ''}{card.front}
            </button>
          ))}
        </div>
        <div>
          {backs.map((card) => (
            <button
              key={card.front}
              disabled={matched.has(card.front)}
              className={wrong === card.front ? 'match wrong' : 'match'}
              onClick={() => pickBack(card.front)}
            >
              {matched.has(card.front) ? '✓ ' : ''}{card.back}
            </button>
          ))}
        </div>
      </div>
      {wrong && <p className="hint">Not that one. Think about what the term actually does, then try again.</p>}
    </div>
  );
}

function MultipleChoice({
  question,
  choices,
  answer,
  explanation,
  onDone,
  outcome,
}: {
  question: string;
  choices: string[];
  answer: number;
  explanation: string;
  onDone: (correct: boolean) => void;
  outcome: ChunkOutcome;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const correct = picked === answer;
  return (
    <div>
      <p className="lesson-text prompt">{question}</p>
      <div className="choices">
        {choices.map((choice, i) => (
          <button
            key={i}
            disabled={picked !== null}
            className={
              picked === null ? 'choice' : i === answer ? 'choice right' : i === picked ? 'choice wrong' : 'choice'
            }
            onClick={() => {
              setPicked(i);
              if (i === answer) outcome.onRightAnswer();
              else outcome.onWrongAnswer(question, choice, choices[answer], explanation);
            }}
          >
            {choice}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text">
            {correct ? 'Right. ' : 'Not quite. '}
            {explanation}
          </p>
          <button className="primary" onClick={() => onDone(correct)}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

function Practice({ topic, outcome }: { topic: Topic; outcome: ChunkOutcome }) {
  const [index, setIndex] = useState(0);
  const question = topic.questions[index];
  if (!question) {
    return (
      <div>
        <p className="lesson-text">No practice questions for this topic yet.</p>
        <button className="primary" onClick={outcome.onComplete}>Mark complete</button>
      </div>
    );
  }
  return (
    <div>
      <p className="hint">Question {index + 1} of {topic.questions.length}</p>
      <MultipleChoice
        key={index}
        question={question.q}
        choices={question.choices}
        answer={question.answer}
        explanation={question.explanation}
        outcome={outcome}
        onDone={() => {
          if (index + 1 >= topic.questions.length) outcome.onComplete();
          else setIndex(index + 1);
        }}
      />
    </div>
  );
}

export function ChunkPlayer({
  topic,
  chunk,
  alreadyDone,
  outcome,
}: {
  topic: Topic;
  chunk: Chunk;
  alreadyDone: boolean;
  outcome: ChunkOutcome;
}) {
  const concepts = useMemo(() => chunkConcepts(topic, chunk, 5), [topic, chunk]);
  return (
    <div>
      {alreadyDone && (
        <p className="hint banner">
          You already turned this segment green. Rereading is free — it never
          takes progress away.
        </p>
      )}
      {chunk.kind === 'learn' && <LearnChunk topic={topic} chunk={chunk} outcome={outcome} />}
      {chunk.kind === 'flashcards' && <Flashcards topic={topic} outcome={outcome} />}
      {chunk.kind === 'matching' && <Matching topic={topic} outcome={outcome} />}
      {chunk.kind === 'spot' && (
        <div>
          <p className="hint">Three statements. One of them is the mistake. Find it.</p>
          <MultipleChoice
            question="Which statement is wrong?"
            choices={topic.spot.options}
            answer={topic.spot.correctIndex}
            explanation={topic.spot.explanation}
            outcome={outcome}
            onDone={() => outcome.onComplete()}
          />
        </div>
      )}
      {chunk.kind === 'practice' && <Practice topic={topic} outcome={outcome} />}
      {chunk.kind === 'teachback' && (
        <FreeTextCheck
          topic={topic}
          chunk={chunk}
          prompt={topic.teachBackPrompt}
          concepts={concepts}
          keyPoints={topic.keyPoints.slice(0, 4)}
          onPass={outcome.onComplete}
          passLabel="Teach-back passed — topic banked"
        />
      )}
      {chunk.kind === 'interview' && (
        <FreeTextCheck
          topic={topic}
          chunk={chunk}
          prompt={topic.interviewQuestion}
          concepts={concepts}
          keyPoints={topic.keyPoints.slice(0, 4)}
          onPass={outcome.onComplete}
          passLabel="That would land in an interview — chunk complete"
        />
      )}
    </div>
  );
}
