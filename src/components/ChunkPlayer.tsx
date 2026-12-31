import { useMemo, useRef, useState } from 'react';
import type { Chunk, FlaggedQuestion, Progress, Topic } from '../lib/types';
import type { CompleteChunkOptions } from '../lib/progress';
import { practiceQuestions } from '../lib/sampling';
import { chunkConcepts, gradeConcepts, relevantKeyPoints, keyPointsForConcepts } from '../lib/grading';
import { shuffleChoices, seededShuffle } from '../lib/shuffle';
import { Diagram, type DiagramKind } from './Diagram';
import { AnswerBox } from './AnswerBox';
import { TutorPanel } from './TutorPanel';
import { GradeFeedback } from './GradeFeedback';
import { VoiceFlashcard } from './VoiceFlashcard';
import { Explanation } from './Explanation';
import { BuildStepper } from './BuildStepper';
import { CodeLadder } from './CodeLadder';
import { TallyTrace } from './TallyTrace';
import { ladders } from '../data/ladders';
import { lineNotes } from '../data/codeWords';
import { outcomeKnown, type CardOutcome } from '../lib/flashcardVoice';
import { gradeAnswer, reactToPrediction, verdictPasses, type AiGrade } from '../lib/tutor';
import { quickCheck } from '../data/quickChecks';
import { LessonText, hasDiagramMarker } from './LessonText';
import { InlineCodeText, QuestionText } from './QuestionText';
import { StepTrace } from './StepTrace';
import { CodeHelp } from './CodeHelp';
import { traces } from '../data/traces';
import { examples } from '../data/workedExamples';
import { ComeBackFlag } from './ComeBackFlag';
import { StudyTools } from './StudyTools';
import type { Card } from '../lib/types';
import {
  briefSentence,
  cleanTeachBackGrade,
  nextUncoveredPiece,
  teachBackPieces,
} from '../lib/teachBack';

/** "Come back to this" flagging, supplied by the app shell. */
export interface FlagHandlers {
  isFlagged: (topicId: string, question: string) => boolean;
  onToggle: (snapshot: Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'>) => void;
  /** Flashcard flag = still-learning list, due tomorrow in the deck. */
  isCardFlagged: (topicId: string, front: string) => boolean;
  onToggleCard: (topic: Topic, card: Card) => void;
}

/** Recall-style flag snapshot for free-text prompts with no choices. */
export function recallFlag(
  topic: Topic,
  question: string,
  explanation: string,
  source: FlaggedQuestion['source'],
): Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'> {
  return {
    topicId: topic.id,
    topicTitle: topic.title,
    question,
    choices: [],
    correct: '',
    explanation,
    kind: 'recall',
    source,
  };
}

/**
 * Completion honesty: a chunk finished after a miss, repeated failed
 * attempts, or a teach-back move-on still completes (never a lockout),
 * and the exact question is flagged for review tomorrow through the
 * existing come-back flag, which also marks the topic shaky. Guarded
 * by isFlagged so an already-flagged question is never toggled off.
 * Returns false when no flag handlers were supplied, in which case
 * there is no shaky record (every current call site passes flags).
 */
export function flagForReview(
  flags: FlagHandlers | undefined,
  snapshot: Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'>,
): boolean {
  if (!flags || flags.isFlagged(snapshot.topicId, snapshot.question)) return false;
  flags.onToggle(snapshot);
  return true;
}

/** Feedback for the built-in concept check. The tag is rendered separately. */
export function builtInCheckFeedback(matched: string[], passed: boolean): string {
  if (passed) {
    return `You used ${matched.join(', ').toLowerCase()} in your own words. That is the idea, not just the vocabulary.`;
  }
  if (matched.length > 0) {
    return `You have part of it (${matched.join(', ').toLowerCase()}). Compare with the key points below, then hide them and retry from memory.`;
  }
  return 'Compare your answer with the key points below, then hide them and retry from memory.';
}

export interface ChunkOutcome {
  /** Called when the learner has genuinely finished the chunk. */
  onComplete: (options?: CompleteChunkOptions) => void;
  onWrongAnswer: (question: string, chosen: string, correct: string, explanation: string) => void;
  onRightAnswer: () => void;
  /** First voice-graded card in a set: counts as Speak in today's quest. */
  onVoiceCards?: () => void;
  /**
   * Flashcard chunk finished: cards recalled cleanly clear any
   * still-learning record; cards still missed are recorded and
   * resurface tomorrow. Nothing is dropped.
   */
  onFlashcardsSettled?: (known: Card[], stillLearning: Card[]) => void;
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
  flags,
  flagSource = 'learn',
}: {
  topic: Topic;
  chunk: Chunk;
  prompt: string;
  concepts: string[];
  keyPoints: string[];
  onPass: (options?: CompleteChunkOptions) => void;
  passLabel?: string;
  flags?: FlagHandlers;
  flagSource?: FlaggedQuestion['source'];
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
      setFeedback(builtInCheckFeedback(concept.matched, concept.passed));
    }
    setPhase('revealed');
  }

  const passed = verdictPasses(grade?.verdict ?? null, conceptPassed);

  return (
    <div>
      {flags && (
        <ComeBackFlag
          flagged={flags.isFlagged(topic.id, prompt)}
          onToggle={() =>
            flags.onToggle(recallFlag(topic, prompt, keyPoints.join(' '), flagSource))
          }
        />
      )}
      <QuestionText text={prompt} />
      <AnswerBox
        key={prompt}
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
              <p className="hint">Built-in check</p>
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
            <button className="primary" onClick={() => onPass()}>
              {passLabel}
            </button>
          ) : (
            <>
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
                Retry
              </button>
              {attempts >= 2 && (
                <button
                  className="secondary"
                  onClick={() => {
                    onPass({ outcome: 'marked-complete', failures: attempts });
                    flagForReview(
                      flags,
                      recallFlag(topic, prompt, keyPoints.join(' '), flagSource),
                    );
                  }}
                >
                  Mark complete
                </button>
              )}
            </div>
            {attempts >= 2 && <p className="hint">Review tomorrow.</p>}
            </>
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


interface TeachBackResult {
  pieceIndex: number;
  question: string;
  answer: string;
  status: 'got-it' | 'partly' | 'skipped' | 'moved-on';
  fix?: string;
  modelAnswer?: string;
}

/**
 * Teach-back as a short conversation, not a paragraph to recite: one
 * answer box, one short question at a time, brief feedback on each
 * piece, and pieces already covered in an earlier answer are skipped.
 * The chunk turns green only from the final summary, once every piece
 * has been covered. Voice dictation and typing share the same box;
 * when the AI tutor is unreachable the built-in concept check grades
 * each piece, labeled as such.
 */
function TeachBackCheck({ topic, chunk, outcome, flags }: { topic: Topic; chunk: Chunk; outcome: ChunkOutcome; flags?: FlagHandlers }) {
  const pieces = useMemo(() => teachBackPieces(topic), [topic]);
  const allConcepts = useMemo(
    () => pieces.flatMap((piece) => piece.concepts),
    [pieces],
  );
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [phase, setPhase] = useState<'answering' | 'grading' | 'feedback' | 'done'>('answering');
  const [attempts, setAttempts] = useState(0);
  const [covered, setCovered] = useState<ReadonlySet<string>>(new Set());
  const [results, setResults] = useState<TeachBackResult[]>([]);
  const [feedback, setFeedback] = useState<{
    passed: boolean;
    verdict: 'correct' | 'partly' | 'not-yet';
    source: 'ai' | 'built-in';
    brief: string;
    fix?: string;
  } | null>(null);
  const [skippedNotice, setSkippedNotice] = useState('');

  const piece = pieces[index];
  const pieceKeyPoints = useMemo(
    () => (piece ? keyPointsForConcepts(topic, piece.concepts, 3) : []),
    [topic, piece],
  );
  const nextIndex = nextUncoveredPiece(pieces, covered, index + 1);

  async function check() {
    if (!piece) return;
    const snapshot = answer;
    setAttempts((a) => a + 1);
    setPhase('grading');
    const offlineAll = gradeConcepts(snapshot, allConcepts);
    const offlinePiece = gradeConcepts(snapshot, piece.concepts);
    const { grade: rawGrade } = await gradeAnswer({
      topicTitle: topic.title,
      chunkTitle: chunk.title,
      prompt:
        `The learner was asked exactly this question and nothing else: ${piece.question} ` +
        'Grade only whether the answer covers the core idea that question asks about. ' +
        'The listed concepts are the core points for this question, not a checklist: ' +
        'a clear core answer in a few sentences is correct, never partly, even if ' +
        'background material or other parts of the topic are not mentioned. ' +
        'Never refer to a prompt, a piece, or a case being described; ' +
        'talk only about the question and the answer.',
      learnerAnswer: snapshot,
      concepts: piece.concepts,
      context: pieceKeyPoints.join(' '),
    });
    const grade = rawGrade ? cleanTeachBackGrade(rawGrade) : rawGrade;
    const words = snapshot.trim().split(/\s+/).filter(Boolean).length;
    // Partly there moves on: the fix is shown, and chasing a perfect
    // paragraph is not the skill being taught.
    const passed = grade
      ? grade.verdict !== 'not-yet'
      : offlinePiece.passed || (offlinePiece.matched.length >= 1 && words >= 6);
    const coveredNext = new Set(covered);
    offlineAll.matched.forEach((concept) => coveredNext.add(concept));
    if (passed) piece.concepts.forEach((concept) => coveredNext.add(concept));
    setCovered(coveredNext);
    if (passed) {
      setResults((prev) => [
        ...prev.filter((r) => r.pieceIndex !== index),
        {
          pieceIndex: index,
          question: piece.question,
          answer: snapshot,
          status: grade?.verdict === 'partly' ? 'partly' : 'got-it',
          fix: grade && grade.verdict !== 'correct' ? briefSentence(grade.fix) : undefined,
          modelAnswer: grade?.modelAnswer,
        },
      ]);
    }
    setFeedback({
      passed,
      verdict: grade?.verdict ?? (passed ? 'correct' : 'not-yet'),
      source: grade ? 'ai' : 'built-in',
      brief: grade
        ? briefSentence(grade.gotRight)
        : passed
          ? `You covered ${offlinePiece.matched.join(', ').toLowerCase()} in your own words.`
          : 'That piece is not quite there yet. Compare with the key point below, then say it again from memory.',
      fix: grade
        ? grade.verdict !== 'correct'
          ? briefSentence(grade.fix)
          : undefined
        : passed
          ? undefined
          : pieceKeyPoints[0],
    });
    setPhase('feedback');
  }

  function advance(coveredSet: ReadonlySet<string>, baseResults: TeachBackResult[]) {
    const next = nextUncoveredPiece(pieces, coveredSet, index + 1);
    const skipped: TeachBackResult[] = [];
    const lastSkipped = next === -1 ? pieces.length : next;
    for (let i = index + 1; i < lastSkipped; i += 1) {
      if (!baseResults.some((r) => r.pieceIndex === i)) {
        skipped.push({
          pieceIndex: i,
          question: pieces[i].question,
          answer: '',
          status: 'skipped',
        });
      }
    }
    const allResults = [...baseResults, ...skipped];
    setResults(allResults);
    setFeedback(null);
    setAnswer('');
    setAttempts(0);
    if (next === -1) {
      setPhase('done');
    } else {
      setSkippedNotice(
        skipped.length > 0
          ? 'You already covered the next piece in an earlier answer, so it is skipped.'
          : '',
      );
      setIndex(next);
      setPhase('answering');
    }
  }

  function moveOn() {
    if (!piece) return;
    flagForReview(
      flags,
      recallFlag(topic, piece.question, pieceKeyPoints.join(' '), 'teachback'),
    );
    const coveredNext = new Set(covered);
    piece.concepts.forEach((concept) => coveredNext.add(concept));
    setCovered(coveredNext);
    advance(coveredNext, [
      ...results.filter((r) => r.pieceIndex !== index),
      {
        pieceIndex: index,
        question: piece.question,
        answer,
        status: 'moved-on',
      },
    ]);
  }

  if (phase === 'done') {
    const sorted = [...results].sort((a, b) => a.pieceIndex - b.pieceIndex);
    const modelAnswers = sorted.filter((r) => r.modelAnswer);
    return (
      <div>
        <h4>The pieces together</h4>
        {sorted.map((result) => (
          <div key={result.pieceIndex} className="reveal">
            <p className="lesson-text">
              {result.status === 'skipped' ? '✓ ' : result.status === 'moved-on' ? '→ ' : '✓ '}
              <strong>{result.question}</strong>
            </p>
            {result.status === 'skipped' ? (
              <p className="hint">Already covered in your earlier answer.</p>
            ) : (
              <>
                <p className="lesson-text">{result.answer}</p>
                {result.fix && <p className="hint">Sharpen: {result.fix}</p>}
                {result.status === 'moved-on' && (
                  <p className="hint">Review tomorrow.</p>
                )}
              </>
            )}
          </div>
        ))}
        {modelAnswers.length > 0 && (
          <details className="model-answer">
            <summary>Short answers to compare</summary>
            {modelAnswers.map((result) => (
              <p key={result.pieceIndex} className="lesson-text">
                <strong>{result.question}</strong> {result.modelAnswer}
              </p>
            ))}
          </details>
        )}
        {flags && (
          <ComeBackFlag
            flagged={flags.isFlagged(topic.id, topic.teachBackPrompt)}
            onToggle={() =>
              flags.onToggle(
                recallFlag(topic, topic.teachBackPrompt, topic.keyPoints.join(' '), 'teachback'),
              )
            }
          />
        )}
        <button
          className="primary"
          onClick={() =>
            outcome.onComplete(
              sorted.some((r) => r.status === 'moved-on') ? { outcome: 'moved-on' } : undefined,
            )
          }
        >
          Continue
        </button>
      </div>
    );
  }

  if (!piece) return null;
  return (
    <div>
      <p className="hint">Piece {index + 1} of {pieces.length}</p>
      {skippedNotice && phase === 'answering' && <p className="hint">{skippedNotice}</p>}
      {flags && (
        <ComeBackFlag
          flagged={flags.isFlagged(topic.id, piece.question)}
          onToggle={() =>
            flags.onToggle(
              recallFlag(topic, piece.question, pieceKeyPoints.join(' '), 'teachback'),
            )
          }
        />
      )}
      <QuestionText text={piece.question} />
      <AnswerBox
        key={`piece-${index}`}
        value={answer}
        onChange={setAnswer}
        placeholder="Answer out loud or type it here…"
      />
      {phase !== 'feedback' ? (
        <button
          className="primary"
          disabled={answer.trim().length < 3 || phase === 'grading'}
          onClick={() => void check()}
        >
          {phase === 'grading' ? 'Grading your answer…' : 'Check my answer'}
        </button>
      ) : feedback ? (
        <div className="reveal">
          <p>
            <span className={`verdict-chip verdict-${feedback.verdict}`}>
              {feedback.verdict === 'correct'
                ? '✓ Got it'
                : feedback.verdict === 'partly'
                  ? '◐ Partly there'
                  : '↺ Not yet'}
            </span>
            {feedback.source !== 'ai' && <span className="hint"> Built-in check</span>}
          </p>
          <p className="lesson-text">{feedback.brief}</p>
          {feedback.fix && <p className="lesson-text">{feedback.fix}</p>}
          {feedback.passed ? (
            <button className="primary" onClick={() => advance(covered, results)}>
              {nextIndex === -1 ? 'See summary' : 'Next question'}
            </button>
          ) : (
            <>
            <div className="button-row">
              <button
                className="primary"
                onClick={() => {
                  setPhase('answering');
                  setFeedback(null);
                  setAnswer('');
                }}
              >
                Retry
              </button>
              {attempts >= 2 && (
                <button className="secondary" onClick={moveOn}>
                  Move on
                </button>
              )}
            </div>
            {attempts >= 2 && <p className="hint">Review tomorrow.</p>}
            </>
          )}
        </div>
      ) : null}
      <TutorPanel
        topicTitle={topic.title}
        chunkTitle={chunk.title}
        prompt={piece.question}
        learnerAnswer={answer}
        context={pieceKeyPoints.join(' ')}
        attempted={attempts > 0}
      />
    </div>
  );
}

function LearnChunk({ topic, chunk, outcome, flags }: { topic: Topic; chunk: Chunk; outcome: ChunkOutcome; flags?: FlagHandlers }) {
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
        {flags && chunk.predict && (
          <ComeBackFlag
            flagged={flags.isFlagged(topic.id, chunk.predict)}
            onToggle={() =>
              flags.onToggle(recallFlag(topic, chunk.predict ?? '', chunk.body ?? '', 'learn'))
            }
          />
        )}
        <QuestionText text={chunk.predict ?? ''} />
        <p className="hint">Guess first. Never graded.</p>
        <AnswerBox value={guess} onChange={setGuess} placeholder="Your best guess…" />
        <button className="primary" disabled={guess.trim().length < 2} onClick={showLesson}>
          Show lesson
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
      {chunk.workedExample && (
        <section className="worked-example">
          <h3>Worked example</h3>
          <LessonText
            key={chunk.id}
            text={chunk.workedExample}
            trace={topic.id === 'hash-map' ? <TallyTrace />
            : traces[topic.id] && <StepTrace code={examples[topic.id].code} steps={traces[topic.id]} />}
            diagram={chunk.build && (ladders[topic.id]
              ? <CodeLadder build={chunk.build} notes={lineNotes[topic.id]} ladder={ladders[topic.id]} />
              : <BuildStepper build={chunk.build} notes={lineNotes[topic.id]} />)}
          />
        </section>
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
        flags={flags}
        flagSource="learn"
      />
    </div>
  );
}

function Flashcards({ topic, outcome, flags }: { topic: Topic; outcome: ChunkOutcome; flags?: FlagHandlers }) {
  const [queue, setQueue] = useState<number[]>(() => topic.cards.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [known, setKnown] = useState(0);
  const [missed, setMissed] = useState<number[]>([]);
  const [secondPass, setSecondPass] = useState(false);
  const [knownCards, setKnownCards] = useState<Card[]>([]);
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
    const nextKnownCards = gotIt ? [...knownCards, card] : knownCards;
    if (gotIt) setKnownCards(nextKnownCards);
    const nextMissed = gotIt ? missed : [...missed, queue[pos]];
    if (pos + 1 >= queue.length) {
      if (!secondPass && nextMissed.length > 0) {
        setQueue(nextMissed); setMissed([]); setPos(0); setSecondPass(true);
      } else {
        // Still missed after the second pass: recorded, never dropped.
        // They resurface in the review deck from tomorrow until recalled.
        outcome.onFlashcardsSettled?.(
          nextKnownCards,
          nextMissed.map((i) => topic.cards[i]),
        );
        outcome.onComplete();
      }
    } else {
      setMissed(nextMissed); setPos(pos + 1);
    }
  }
  const stillCount = missed.length + (secondPass ? queue.length - pos : 0);
  return (
    <div>
      <p className="hint">
        {secondPass ? 'Second pass · ' : ''}Card {pos + 1} of {queue.length} · {known} known so far
        {stillCount > 0 ? ` · ${stillCount} still learning` : ''}
      </p>
      <VoiceFlashcard
        key={`${queue[pos]}-${pos}-${secondPass ? 'again' : 'first'}`}
        topicTitle={topic.title}
        card={card}
        gotLabel="I knew that"
        shakyLabel="Still learning"
        onOutcome={rate}
      />
      <StudyTools
        topicTitle={topic.title}
        chunkTitle="Flashcards"
        prompt={`What does "${card.front}" mean?`}
        context={`Term: ${card.front}. Meaning: ${card.back}`}
        placeholder="Ask about this card…"
        flag={
          flags
            ? {
                flagged: flags.isCardFlagged(topic.id, card.front),
                flaggedLabel: 'Still learning · review tomorrow',
                onToggle: () => flags.onToggleCard(topic, card),
              }
            : undefined
        }
      />
    </div>
  );
}

function Matching({ topic, outcome, flags }: { topic: Topic; outcome: ChunkOutcome; flags?: FlagHandlers }) {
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
      <p className="hint">{matched.size} of {pairs.length} matched</p>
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
      {wrong && <p className="hint">Not that one. Try again.</p>}
      {(() => {
        const focus =
          pairs.find((c) => c.front === selectedFront) ??
          pairs.find((c) => !matched.has(c.front)) ??
          pairs[0];
        if (!focus) return null;
        const question = `What does "${focus.front}" mean?`;
        return (
          <StudyTools
            topicTitle={topic.title}
            chunkTitle="Matching"
            prompt={question}
            context={`Matching pairs: ${pairs.map((c) => `${c.front} = ${c.back}`).join('; ')}`}
            placeholder="Ask about this matching…"
            flag={
              flags
                ? {
                    flagged: flags.isFlagged(topic.id, question),
                    onToggle: () =>
                      flags.onToggle({
                        topicId: topic.id,
                        topicTitle: topic.title,
                        question,
                        choices: pairs.map((c) => c.back),
                        correct: focus.back,
                        explanation: `${focus.front}: ${focus.back}`,
                        source: 'matching',
                      }),
                  }
                : undefined
            }
          />
        );
      })()}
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
  topicTitle,
  reviewOnWrong = false,
}: {
  question: string;
  choices: string[];
  answer: number;
  explanation: string;
  onDone: (correct: boolean) => void;
  outcome: ChunkOutcome;
  /** Bookmark state for this question; shown before and after answering. */
  flag?: { flagged: boolean; onToggle: () => void };
  topicTitle?: string;
  /** A wrong pick completes anyway and returns in review tomorrow. */
  reviewOnWrong?: boolean;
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
          <Explanation text={explanation} lead={correct ? 'Right.' : 'Not quite.'} />
          <CodeHelp text={question} />
          {reviewOnWrong && !correct && <p className="hint">Review tomorrow.</p>}
          <button className="primary" onClick={() => onDone(correct)}>
            Continue
          </button>
        </div>
      )}
      {topicTitle && (
        <StudyTools
          topicTitle={topicTitle}
          prompt={question}
          context={
            picked !== null
              ? `Question: ${question} Correct answer: ${shuffled.choices[shuffled.answer]}. ${explanation}`
              : `Question: ${question} Choices: ${shuffled.choices.join(' | ')}. Do not reveal the answer unless asked directly; help her think it through.`
          }
          placeholder="Ask about this question…"
        />
      )}
    </div>
  );
}

function Practice({ topic, outcome, flags, progress }: { topic: Topic; outcome: ChunkOutcome; flags?: FlagHandlers; progress?: Progress }) {
  // Deal five unseen-first questions; only the dealt ids are recorded
  // as seen, so the rest of the bank stays unseen for simulation.
  const [items] = useState(() => practiceQuestions(topic, progress, progress?.topics[topic.id]?.timesReviewed ?? 0));
  const [queue, setQueue] = useState<number[]>(() => items.map((_, i) => i));
  const [pos, setPos] = useState(0);
  const [requeued, setRequeued] = useState<Set<number>>(new Set());
  const item = items[queue[pos]];
  const question = item?.question;
  if (!question) {
    return (
      <div>
        <p className="lesson-text">No practice questions for this topic yet.</p>
        <button className="primary" onClick={() => outcome.onComplete()}>Mark complete</button>
      </div>
    );
  }
  return (
    <div>
      <p className="hint">Question {pos + 1} of {queue.length}</p>
      <MultipleChoice
        key={`${queue[pos]}-${pos}`}
        topicTitle={topic.title}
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
          let nextQueue = queue;
          if (!correct && !requeued.has(queue[pos])) {
            nextQueue = [...queue, queue[pos]];
            setQueue(nextQueue);
            setRequeued(new Set(requeued).add(queue[pos]));
          } else if (!correct) {
            nextQueue = [...queue, queue[pos]];
            setQueue(nextQueue);
          }
          if (pos + 1 >= nextQueue.length)
            outcome.onComplete({ seenQuestionIds: items.map((i) => i.questionId) });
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
  progress,
}: {
  topic: Topic;
  chunk: Chunk;
  alreadyDone: boolean;
  outcome: ChunkOutcome;
  flags?: FlagHandlers;
  progress?: Progress;
}) {
  const concepts = useMemo(() => chunkConcepts(topic, chunk, 5), [topic, chunk]);
  return (
    <div>
      {alreadyDone && (
        <p className="hint banner">✓ Already green.</p>
      )}
      {chunk.kind === 'learn' && <LearnChunk topic={topic} chunk={chunk} outcome={outcome} flags={flags} />}
      {chunk.kind === 'flashcards' && <Flashcards topic={topic} outcome={outcome} flags={flags} />}
      {chunk.kind === 'matching' && <Matching topic={topic} outcome={outcome} flags={flags} />}
      {chunk.kind === 'spot' && (
        <div>
          <p className="hint">One of these is wrong. Find it.</p>
          <MultipleChoice
            topicTitle={topic.title}
            question="Which statement is wrong?"
            choices={topic.spot.options}
            answer={topic.spot.correctIndex}
            explanation={topic.spot.explanation}
            outcome={outcome}
            reviewOnWrong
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
            onDone={(correct) => {
              outcome.onComplete();
              if (!correct) {
                flagForReview(flags, {
                  topicId: topic.id,
                  topicTitle: topic.title,
                  question: 'Which statement is wrong?',
                  choices: topic.spot.options,
                  correct: topic.spot.options[topic.spot.correctIndex],
                  explanation: topic.spot.explanation,
                  source: 'spot',
                });
              }
            }}
          />
        </div>
      )}
      {chunk.kind === 'practice' && <Practice topic={topic} outcome={outcome} flags={flags} progress={progress} />}
      {chunk.kind === 'teachback' && (
        <TeachBackCheck topic={topic} chunk={chunk} outcome={outcome} flags={flags} />
      )}
      {chunk.kind === 'interview' && (
        <FreeTextCheck
          topic={topic}
          chunk={chunk}
          prompt={topic.interviewQuestion}
          concepts={concepts}
          keyPoints={keyPointsForConcepts(topic, concepts)}
          onPass={outcome.onComplete}
          flags={flags}
          flagSource="interview"
        />
      )}
    </div>
  );
}
