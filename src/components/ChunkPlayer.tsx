import { useMemo, useRef, useState } from 'react';
import type { Chunk, FlaggedQuestion, Topic } from '../lib/types';
import { chunkConcepts, gradeConcepts, relevantKeyPoints, keyPointsForConcepts } from '../lib/grading';
import { shuffleChoices, seededShuffle } from '../lib/shuffle';
import { Diagram, type DiagramKind } from './Diagram';
import { AnswerBox } from './AnswerBox';
import { TutorPanel } from './TutorPanel';
import { GradeFeedback } from './GradeFeedback';
import { VoiceFlashcard } from './VoiceFlashcard';
import { outcomeKnown, type CardOutcome } from '../lib/flashcardVoice';
import { gradeAnswer, reactToPrediction, verdictPasses, type AiGrade } from '../lib/tutor';
import { quickCheck } from '../data/quickChecks';
import { LessonText, hasDiagramMarker } from './LessonText';
import { InlineCodeText, QuestionText } from './QuestionText';
import { ComeBackFlag } from './ComeBackFlag';

/** "Come back to this" flagging, supplied by the app shell. */
export interface FlagHandlers {
  isFlagged: (topicId: string, question: string) => boolean;
  onToggle: (snapshot: Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'>) => void;
}

export interface ChunkOutcome {
  /** Called when the learner has genuinely finished the chunk. */
  onComplete: () => void;
  onWrongAnswer: (question: string, chosen: string, correct: string, explanation: string) => void;
  onRightAnswer: () => void;
  /** First voice-graded card in a set: counts as Speak in today's quest. */
  onVoiceCards?: () => void;
}

/**
 * Free-text check used at the end of learn chunks and for teach-back,
 * interview, and review prompts. The AI tutor grades her actual answer
 * (verdict, what she got right, one fix, short model answer); the built-in
 * concept check is the honest fallback when AI is unreachable.
 * Nothing here marks progress on its own.
 */
export function FreeTextCheck({
  topic,
  chunk,
  prompt,
  concepts,
  keyPoints,
  onPass,
  passLabel = 'Continue',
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
  const [phase, setPhase] = useState<'answering' | 'grading' | 'revealed'>('answering');
  const [attempts, setAttempts] = useState(0);
  const [grade, setGrade] = useState<AiGrade | null>(null);
  const [conceptPassed, setConceptPassed] = useState(false);
  const [feedback, setFeedback] = useState('');

  async function check() {
    const snapshot = answer;
    setAttempts((a) => a + 1);
    setPhase('grading');
    const concept = gradeConcepts(snapshot, concepts);
    setConceptPassed(concept.passed);
    const { grade: aiGrade } = await gradeAnswer({
      topicTitle: topic.title,
      chunkTitle: chunk.title,
      prompt,
      learnerAnswer: snapshot,
      concepts,
      context: keyPoints.join(' '),
    });
    setGrade(aiGrade);
    if (!aiGrade) {
      // Honest fallback: AI unreachable, built-in concept check decides.
      setFeedback(
        concept.passed
          ? `The AI tutor could not be reached, so this is the built-in check: you used ${concept.matched.join(', ').toLowerCase()} in your own words. That is the idea, not just the vocabulary.`
          : concept.matched.length > 0
            ? `The AI tutor could not be reached, so this is the built-in check: you have part of it (${concept.matched.join(', ').toLowerCase()}). Compare with the key points below, then hide them and retry from memory.`
            : 'The AI tutor could not be reached, so this is the built-in check. Compare your answer with the key points below, then hide them and retry from memory. That second attempt is where the learning happens.',
      );
    }
    setPhase('revealed');
  }

  const passed = verdictPasses(grade?.verdict ?? null, conceptPassed);

  return (
    <div>
      <QuestionText text={prompt} />
      <AnswerBox
        value={answer}
        onChange={setAnswer}
        placeholder="Answer out loud or type it here…"
      />
      {phase !== 'revealed' ? (
        <button
          className="primary"
          disabled={answer.trim().length < 3 || phase === 'grading'}
          onClick={() => void check()}
        >
          {phase === 'grading' ? 'Grading your answer…' : 'Check my answer'}
        </button>
      ) : (
        <div className="reveal">
          {grade ? (
            <GradeFeedback grade={grade} />
          ) : (
            <>
              <p className="lesson-text">{feedback}</p>
              <h4>Key points to compare against</h4>
              <ul>
                {keyPoints.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </>
          )}
          {passed ? (
            <button className="primary" onClick={onPass}>
              {passLabel}
            </button>
          ) : (
            <div className="button-row">
              <button
                className="primary"
                onClick={() => {
                  setPhase('answering');
                  setGrade(null);
                  setFeedback('');
                  setAnswer('');
                }}
              >
                Hide feedback and retry
              </button>
              {attempts >= 2 && (
                <button className="secondary" onClick={onPass}>
                  Mark complete
                </button>
              )}
            </div>
          )}
        </div>
      )}
      <TutorPanel
        topicTitle={topic.title}
        chunkTitle={chunk.title}
        prompt={prompt}
        learnerAnswer={answer}
        context={keyPoints.join(' ')}
        attempted={attempts > 0}
      />
    </div>
  );
}

function LearnChunk({ topic, chunk, outcome }: { topic: Topic; chunk: Chunk; outcome: ChunkOutcome }) {
  const check = quickCheck(topic.id, chunk.id);
  const concepts = useMemo(
    () => check?.concepts ?? chunkConcepts(topic, chunk),
    [check, topic, chunk],
  );
  const keyPoints = useMemo(
    () => (check ? keyPointsForConcepts(topic, check.concepts, 4) : relevantKeyPoints(topic, chunk)),
    [check, topic, chunk],
  );
  const [predicted, setPredicted] = useState(!chunk.predict);
  const [guess, setGuess] = useState('');
  // Predict-first reaction: AI acknowledges the guess above the lesson.
  // Never graded, no hearts/XP/progress effect. The lesson shows
  // immediately; the reaction loads in, and on failure the card simply
  // never appears (no fake reaction).
  const [reaction, setReaction] = useState<'loading' | string | null>(null);
  function showLesson() {
    setPredicted(true);
    const snapshot = guess.trim();
    if (!snapshot) return;
    setReaction('loading');
    void reactToPrediction({
      topicTitle: topic.title,
      chunkTitle: chunk.title,
      prompt: chunk.predict,
      learnerAnswer: snapshot,
      context: chunk.body ?? undefined,
    }).then((text) => setReaction(text));
  }
  if (!predicted) {
    return (
      <div className="predict-first">
        <h4>Predict first</h4>
        <QuestionText text={chunk.predict ?? ''} />
        <p className="hint">Take a genuine guess before reading. Guessing first, even wrong, makes the explanation stick better. This is never graded.</p>
        <AnswerBox value={guess} onChange={setGuess} placeholder="Your best guess…" />
        <button className="primary" disabled={guess.trim().length < 2} onClick={showLesson}>
          Show me the lesson
        </button>
        <TutorPanel topicTitle={topic.title} chunkTitle={chunk.title} prompt={chunk.predict} learnerAnswer={guess} context={chunk.body ?? undefined} />
      </div>
    );
  }
  return (
    <div>
      {reaction === 'loading' && (
        <div className="predict-reaction" aria-live="polite">
          <p className="hint">Thinking about your guess…</p>
        </div>
      )}
      {reaction && reaction !== 'loading' && (
        <div className="predict-reaction" aria-live="polite">
          <h4>About your guess</h4>
          <p className="lesson-text">{reaction}</p>
        </div>
      )}
      {chunk.body && (
        <LessonText
          text={chunk.body}
          diagram={chunk.diagram ? <Diagram kind={chunk.diagram as DiagramKind} /> : undefined}
        />
      )}
      {chunk.diagram && !hasDiagramMarker(chunk.body) && (
        <Diagram kind={chunk.diagram as DiagramKind} />
      )}
      <hr />
      <h4>Quick check</h4>
      <FreeTextCheck
        topic={topic}
        chunk={chunk}
        prompt={check?.prompt ?? `What did this chunk teach you about ${topic.title}? Give one concrete example.`}
        concepts={concepts}
        keyPoints={keyPoints}
        onPass={outcome.onComplete}
      />
    </div>
  );
}

function Flashcards({ topic, outcome }: { topic: Topic; outcome: ChunkOutcome }) {
  const [queue, setQueue] = useState<number[]>(() => topic.cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [known, setKnown] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [secondPass, setSecondPass] = useState(false);
  const voiceCounted = useRef(false);
  const card = topic.cards[queue[pos]];
  if (!card) return <p>No flashcards for this topic yet.</p>;
  function rate(cardOutcome: CardOutcome) {
    if (!voiceCounted.current && cardOutcome !== 'self-got' && cardOutcome !== 'self-shaky') {
      voiceCounted.current = true;
      outcome.onVoiceCards?.();
    }
    const gotIt = outcomeKnown(cardOutcome);
    if (gotIt) setKnown((k) => k + 1);
    const nextMissed = gotIt ? missed : [...missed, queue[pos]];
    if (pos + 1 >= queue.length) {
      if (!secondPass && nextMissed.length > 0) {
        setQueue(nextMissed); setMissed([]); setPos(0); setSecondPass(true);
      } else outcome.onComplete();
    } else {
      setMissed(nextMissed); setPos(pos + 1);
    }
  }
  return (
    <div>
      <p className="hint">
        {secondPass ? 'Second pass · ' : ''}Card {pos + 1} of {queue.length} · {known} known so far
      </p>
      <VoiceFlashcard
        key={`${queue[pos]}-${pos}-${secondPass ? 'again' : 'first'}`}
        topicTitle={topic.title}
        card={card}
        gotLabel="I knew that"
        shakyLabel="Still learning"
        onOutcome={rate}
      />
    </div>
  );
}

function Matching({ topic, outcome }: { topic: Topic; outcome: ChunkOutcome }) {
  const pairs = useMemo(() => {
    const start = topic.cards.length > 6 ? (topic.id.length % (topic.cards.length - 5)) : 0;
    return seededShuffle(topic.cards, `${topic.id}-match-fronts`).slice(0, 6).length
      ? seededShuffle(topic.cards, `${topic.id}-match-${start}`).slice(0, 6)
      : topic.cards.slice(0, 6);
  }, [topic]);
  const backs = useMemo(
    () => seededShuffle(pairs, `${topic.id}-match-backs`),
    [pairs, topic.id],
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
        {pairs.flatMap((card, index) => {
          const back = backs[index];
          const termMatched = matched.has(card.front);
          const backMatched = matched.has(back.front);
          return [
              <button
                key={`term-${card.front}`}
                disabled={termMatched}
                className={[
                  'match match-term',
                  selectedFront === card.front ? 'selected' : '',
                  termMatched ? 'matched' : '',
                ].join(' ').trim()}
                onClick={() => setSelectedFront(card.front)}
              >
                {termMatched ? '✓ ' : ''}{card.front}
              </button>,
              <button
                key={`back-${back.front}`}
                disabled={backMatched}
                className={[
                  'match match-back',
                  wrong === back.front ? 'wrong' : '',
                  backMatched ? 'matched' : '',
                ].join(' ').trim()}
                onClick={() => pickBack(back.front)}
              >
                {backMatched ? '✓ ' : ''}{back.back}
              </button>,
          ];
        })}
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
  flag,
}: {
  question: string;
  choices: string[];
  answer: number;
  explanation: string;
  onDone: (correct: boolean) => void;
  outcome: ChunkOutcome;
  /** Bookmark state for this question; shown before and after answering. */
  flag?: { flagged: boolean; onToggle: () => void };
}) {
  const shuffled = useMemo(
    () => shuffleChoices(choices, answer, `${question}-${choices.join('|')}`),
    [choices, answer, question],
  );
  const [picked, setPicked] = useState<number | null>(null);
  const correct = picked === shuffled.answer;
  return (
    <div>
      {flag && <ComeBackFlag flagged={flag.flagged} onToggle={flag.onToggle} />}
      <QuestionText text={question} />
      <div className="choices">
        {shuffled.choices.map((choice, i) => (
          <button
            key={i}
            disabled={picked !== null}
            className={
              picked === null ? 'choice' : i === shuffled.answer ? 'choice right' : i === picked ? 'choice wrong' : 'choice'
            }
            onClick={() => {
              setPicked(i);
              if (i === shuffled.answer) outcome.onRightAnswer();
              else outcome.onWrongAnswer(question, choice, shuffled.choices[shuffled.answer], explanation);
            }}
          >
            <InlineCodeText text={choice} />
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text">
            {correct ? 'Right. ' : 'Not quite. '}
            <InlineCodeText text={explanation} />
          </p>
          <button className="primary" onClick={() => onDone(correct)}>
            Continue
          </button>
        </div>
      )}
    </div>
  );
}

function Practice({ topic, outcome, flags }: { topic: Topic; outcome: ChunkOutcome; flags?: FlagHandlers }) {
  const [queue, setQueue] = useState<number[]>(() => topic.questions.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [requeued, setRequeued] = useState<Set<number>>(new Set());
  const question = topic.questions[queue[pos]];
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
      <p className="hint">Question {pos + 1} of {queue.length}{requeued.size ? ' · misses return until answered correctly' : ''}</p>
      <MultipleChoice
        key={`${queue[pos]}-${pos}`}
        question={question.q}
        choices={question.choices}
        answer={question.answer}
        explanation={question.explanation}
        outcome={outcome}
        flag={
          flags
            ? {
                flagged: flags.isFlagged(topic.id, question.q),
                onToggle: () =>
                  flags.onToggle({
                    topicId: topic.id,
                    topicTitle: topic.title,
                    question: question.q,
                    choices: question.choices,
                    correct: question.choices[question.answer],
                    explanation: question.explanation,
                    source: 'practice',
                  }),
              }
            : undefined
        }
        onDone={(correct) => {
          // Missed questions are re-queued at the end; the chunk turns
          // green only after every question has been answered correctly.
          let nextQueue = queue;
          if (!correct && !requeued.has(queue[pos])) {
            nextQueue = [...queue, queue[pos]];
            setQueue(nextQueue);
            setRequeued(new Set(requeued).add(queue[pos]));
          } else if (!correct) {
            nextQueue = [...queue, queue[pos]];
            setQueue(nextQueue);
          }
          if (pos + 1 >= nextQueue.length) outcome.onComplete();
          else setPos(pos + 1);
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
  flags,
}: {
  topic: Topic;
  chunk: Chunk;
  alreadyDone: boolean;
  outcome: ChunkOutcome;
  flags?: FlagHandlers;
}) {
  const concepts = useMemo(() => chunkConcepts(topic, chunk, 5), [topic, chunk]);
  return (
    <div>
      {alreadyDone && (
        <p className="hint banner">
          You already turned this segment green. Rereading is free and never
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
            flag={
              flags
                ? {
                    flagged: flags.isFlagged(topic.id, 'Which statement is wrong?'),
                    onToggle: () =>
                      flags.onToggle({
                        topicId: topic.id,
                        topicTitle: topic.title,
                        question: 'Which statement is wrong?',
                        choices: topic.spot.options,
                        correct: topic.spot.options[topic.spot.correctIndex],
                        explanation: topic.spot.explanation,
                        source: 'spot',
                      }),
                  }
                : undefined
            }
            onDone={() => outcome.onComplete()}
          />
        </div>
      )}
      {chunk.kind === 'practice' && <Practice topic={topic} outcome={outcome} flags={flags} />}
      {chunk.kind === 'teachback' && (
        <FreeTextCheck
          topic={topic}
          chunk={chunk}
          prompt={topic.teachBackPrompt}
          concepts={concepts}
          keyPoints={keyPointsForConcepts(topic, concepts)}
          onPass={outcome.onComplete}
        />
      )}
      {chunk.kind === 'interview' && (
        <FreeTextCheck
          topic={topic}
          chunk={chunk}
          prompt={topic.interviewQuestion}
          concepts={concepts}
          keyPoints={keyPointsForConcepts(topic, concepts)}
          onPass={outcome.onComplete}
        />
      )}
    </div>
  );
}
