import { useEffect, useMemo, useRef, useState } from 'react';
import { topics, topicById, units } from '../data/curriculum';
import { topicTags } from '../data/tags';
import { fakeStudentScripts, fakeStudentTopicIds } from '../data/fakeStudent';
import { patternById } from '../data/patterns';
import type { Progress, Topic } from '../lib/types';
import { todayISO } from '../lib/progress';
import { gradeConcepts } from '../lib/grading';
import {
  BOSS_MINUTES,
  BOSS_QUESTION_COUNT,
  MOCK_RUBRIC,
  bossLockReason,
  bossQuestions,
  glossaryEntries,
  groupErrorPatterns,
  learnedTopics,
  nextMockProblem,
  searchGlossary,
} from '../lib/learningModes';
import { AnswerBox } from './AnswerBox';
import { InlineCodeText, QuestionText } from './QuestionText';
import { TutorPanel } from './TutorPanel';
import { StudyTools } from './StudyTools';
import { recallFlag, type FlagHandlers } from './ChunkPlayer';
import { GradeFeedback } from './GradeFeedback';
import { gradeAnswer, interviewFollowup, verdictPasses, type AiGrade } from '../lib/tutor';
import {
  afterAnswer,
  builtInFollowup,
  codeTransition,
  interviewTimerRunning,
  openingQuestion,
  spokenWords,
  transcriptText,
  type InterviewStage,
  type InterviewTurn,
} from '../lib/interview';

function useElapsed(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds((v) => v + 1), 1000);
    return () => clearInterval(t);
  }, [running]);
  return seconds;
}

function clock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/* ---------------- Mock interview (voice) ---------------- */

/**
 * The interviewer speaks with the browser's built-in speech synthesis
 * (free, offline, robotic) while the words reveal on screen. Mute and
 * replay are always available; where synthesis is unsupported the
 * interview is honestly text-only. Speaking stops on mute, on leaving,
 * and the moment dictation starts, so voices never overlap.
 */
function useInterviewerVoice() {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const [voiceOn, setVoiceOn] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [revealed, setRevealed] = useState(0);
  const currentRef = useRef('');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopReveal() {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
  }

  function stop() {
    stopReveal();
    setSpeaking(false);
    if (supported) window.speechSynthesis.cancel();
  }

  function speak(text: string) {
    currentRef.current = text;
    const words = spokenWords(text);
    stopReveal();
    if (!voiceOn) {
      setRevealed(words.length);
      setSpeaking(false);
      return;
    }
    // Reveal words as they are spoken. Boundary events give real timing
    // where the browser fires them; the interval is the fallback pacing.
    setRevealed(0);
    let shown = 0;
    timerRef.current = setInterval(() => {
      shown = Math.min(words.length, shown + 1);
      setRevealed(shown);
      if (shown >= words.length) stopReveal();
    }, 260);
    if (!supported) {
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 1;
    utterance.onboundary = (event) => {
      if (typeof event.charIndex !== 'number') return;
      const upto = text.slice(0, event.charIndex).split(/\s+/).filter(Boolean).length;
      setRevealed(Math.max(1, upto));
    };
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => {
      setSpeaking(false);
      stopReveal();
      setRevealed(words.length);
    };
    utterance.onerror = () => {
      setSpeaking(false);
      stopReveal();
      setRevealed(words.length);
    };
    window.speechSynthesis.speak(utterance);
  }

  function toggleVoice() {
    if (voiceOn) {
      setVoiceOn(false);
      stop();
      setRevealed(spokenWords(currentRef.current).length);
    } else {
      setVoiceOn(true);
    }
  }

  useEffect(() => () => {
    stopReveal();
    if (supported) window.speechSynthesis.cancel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { supported, voiceOn, speaking, revealed, speak, stop, toggleVoice,
    replay: () => { if (currentRef.current) speak(currentRef.current); } };
}

export function MockInterview({
  progress,
  onExit,
  onFinish,
  flags,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (patternId: string, rubricDone: number) => void;
  flags?: FlagHandlers;
}) {
  const [problem] = useState(() => nextMockProblem(progress, topics));
  const { pattern, spin, pool } = problem;
  const [stage, setStage] = useState<InterviewStage>('ready');
  const [turns, setTurns] = useState<InterviewTurn[]>([]);
  const [answer, setAnswer] = useState('');
  const [followupsAsked, setFollowupsAsked] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [builtInNote, setBuiltInNote] = useState(false);
  const [code, setCode] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [rubric, setRubric] = useState<Record<string, boolean>>({});
  const [grade, setGrade] = useState<AiGrade | null>(null);
  const [grading, setGrading] = useState(false);
  const elapsed = useElapsed(interviewTimerRunning(stage));
  const voice = useInterviewerVoice();
  const lastInterviewer = [...turns].reverse().find((t) => t.speaker === 'interviewer');

  function exit() {
    voice.stop();
    onExit();
  }

  function start() {
    const question = openingQuestion(spin.prompt);
    setTurns([{ speaker: 'interviewer', text: question }]);
    setStage('conversation');
    voice.speak(question);
  }

  async function submitAnswer() {
    const said = answer.trim();
    if (wordCount(said) < 3 || thinking) return;
    voice.stop();
    const withMine: InterviewTurn[] = [...turns, { speaker: 'you', text: said }];
    setTurns(withMine);
    setAnswer('');

    if (afterAnswer(followupsAsked) === 'code') {
      const line = codeTransition();
      setTurns([...withMine, { speaker: 'interviewer', text: line }]);
      setStage('code');
      voice.speak(line);
      return;
    }

    setThinking(true);
    // The second follow-up is the one interviewer twist: a small spin
    // she may not have seen in the chunks. The AI may ask exactly that
    // twist, in its own words; the built-in fallback asks it verbatim.
    const isTwist = followupsAsked === 1;
    const followup = await interviewFollowup({
      topicTitle: pattern.title,
      prompt: spin.prompt,
      learnerAnswer: said,
      context:
        `Interview so far:\n${transcriptText(withMine)}` +
        (isTwist
          ? `\n\nAllowed twist (ask this one small twist as your follow-up, in natural interviewer words; introduce no other new concept): ${spin.twist}`
          : ''),
    });
    setThinking(false);
    const question = followup ?? (isTwist ? spin.twist : builtInFollowup(followupsAsked));
    setBuiltInNote(followup === null);
    setFollowupsAsked(followupsAsked + 1);
    setTurns([...withMine, { speaker: 'interviewer', text: question }]);
    voice.speak(question);
  }

  async function submitCode() {
    if (wordCount(code) < 8 || grading) return;
    voice.stop();
    setStage('feedback');
    setGrading(true);
    const { grade: aiGrade } = await gradeAnswer({
      topicTitle: pattern.title,
      prompt: `${spin.prompt} Explain your approach, its time and space complexity, and the edge cases you checked.`,
      learnerAnswer: `${transcriptText(turns)}\n\nPseudocode:\n${code}`,
      concepts: [...spin.concepts, ...MOCK_RUBRIC.map((r) => r.label)].slice(0, 12),
      context:
        `Model solution:\n${spin.model}\n${spin.complexity}\n\n` +
        `Interviewer twist (a stretch she may not have been taught; missing it is learning, not failure): ${spin.twist}\n` +
        `What the twist teaches: ${spin.twistTeach}`,
    });
    setGrade(aiGrade);
    setGrading(false);
  }

  if (stage === 'ready') {
    return (
      <main className="page interview-page">
        <button className="link-button" onClick={exit}>← Home</button>
        <h2>Mock interview</h2>
        <p className="lesson-text">One problem, out loud, like the real thing. About 25 minutes, no lockout.</p>
        <p className="hint">
          {pool.note ??
            'Drawn only from topics you have banked or mostly finished, with a spin on it, the way an interviewer would. A follow-up may teach you one small new thing; that is part of the point.'}
        </p>
        <button className="primary interview-start" onClick={start}>Start interview</button>
        <p className="hint">
          {voice.supported
            ? 'Your interviewer will speak the question. You answer by voice or typing.'
            : 'Voice is not available in this browser, so this interview is text-only here.'}
        </p>
      </main>
    );
  }

  return (
    <main className="page interview-page">
      <button className="link-button" onClick={exit}>← Home</button>
      <div className="interview-head">
        <h2>Mock interview</h2>
        <span className="hint mock-timer" aria-label="Elapsed time">⏱ {clock(elapsed)}</span>
      </div>
      <div className="interview-controls">
        <button className="secondary" onClick={voice.toggleVoice} aria-pressed={!voice.voiceOn}>
          {voice.voiceOn ? '🔊 Voice on' : '🔇 Muted'}
        </button>
        <button className="secondary" onClick={voice.replay} disabled={!voice.voiceOn || !lastInterviewer}>
          ↻ Replay question
        </button>
      </div>
      {!voice.supported && (
        <p className="hint">Voice is not available in this browser, so this interview is text-only here.</p>
      )}

      <div className="interview-transcript" aria-live="polite">
        {turns.map((turn, i) => {
          const isLastInterviewer =
            turn.speaker === 'interviewer' && turn === lastInterviewer && stage !== 'feedback';
          const words = spokenWords(turn.text);
          return (
            <div key={i} className={`interview-bubble ${turn.speaker}`}>
              <span className="interview-who">{turn.speaker === 'interviewer' ? 'Interviewer' : 'You'}</span>
              <p>
                {isLastInterviewer && voice.voiceOn
                  ? words.map((word, w) => (
                      <span key={w} className={w < voice.revealed ? 'spoken' : 'unspoken'}>
                        {word}{' '}
                      </span>
                    ))
                  : <InlineCodeText text={turn.text} />}
              </p>
            </div>
          );
        })}
        {thinking && (
          <div className="interview-bubble interviewer">
            <span className="interview-who">Interviewer</span>
            <p className="hint">Thinking…</p>
          </div>
        )}
      </div>
      {builtInNote && stage === 'conversation' && (
        <p className="hint">The AI interviewer could not be reached, so that was a built-in follow-up question.</p>
      )}

      {stage === 'conversation' && (
        <>
          <AnswerBox
            key={followupsAsked}
            value={answer}
            onChange={setAnswer}
            placeholder="Answer out loud…"
            hint="Short is fine. Talk like you would to a person."
            onListeningChange={(listening) => { if (listening) voice.stop(); }}
          />
          <button
            className="primary"
            disabled={wordCount(answer) < 3 || thinking}
            onClick={() => void submitAnswer()}
          >
            {thinking ? 'Interviewer is thinking…' : 'Send answer'}
          </button>
        </>
      )}

      {stage === 'code' && (
        <>
          <div className="answer-box">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={10}
              placeholder="Write your pseudocode here…"
              aria-label="Your pseudocode"
            />
          </div>
          {showHint ? (
            <p className="hint">Hint: <InlineCodeText text={spin.hint} /></p>
          ) : (
            <button className="link-button" onClick={() => setShowHint(true)}>Need a hint?</button>
          )}
          <button
            className="primary"
            disabled={wordCount(code) < 8}
            onClick={() => void submitCode()}
          >
            Get feedback
          </button>
        </>
      )}

      {stage === 'feedback' && (
        <div className="reveal">
          {grading ? (
            <p className="lesson-text">Grading your interview…</p>
          ) : grade ? (
            <GradeFeedback grade={grade} />
          ) : (
            <>
              <p className="lesson-text">
                The AI tutor could not be reached, so compare against the model
                yourself and check the rubric honestly.
              </p>
              <h4>Model solution</h4>
              <pre className="code-block">{spin.model}</pre>
              <p className="lesson-text"><InlineCodeText text={spin.complexity} /></p>
            </>
          )}
          <div className="reveal">
            <h4>One new thing from this interview</h4>
            <p className="lesson-text">
              <strong><InlineCodeText text={spin.twistConcept} />.</strong> <InlineCodeText text={spin.twistTeach} />
            </p>
          </div>
          {grade && (
            <details className="model-answer">
              <summary>Model pseudocode</summary>
              <pre className="code-block">{spin.model}</pre>
              <p className="lesson-text"><InlineCodeText text={spin.complexity} /></p>
            </details>
          )}
          <details className="model-answer">
            <summary>Honest rubric</summary>
            <div className="rubric-list">
              {MOCK_RUBRIC.map((item) => (
                <label key={item.id} className="rubric-row">
                  <input
                    type="checkbox"
                    checked={Boolean(rubric[item.id])}
                    onChange={(e) => setRubric({ ...rubric, [item.id]: e.target.checked })}
                  />
                  <span><strong>{item.label}.</strong> {item.detail}</span>
                </label>
              ))}
            </div>
          </details>
          <StudyTools
            topicTitle={pattern.title}
            chunkTitle="Mock interview"
            prompt={spin.prompt}
            context={`Problem: ${spin.prompt} Model: ${spin.model} ${spin.complexity} Twist: ${spin.twistTeach}`}
            placeholder="Ask about this problem…"
            flag={
              flags
                ? {
                    flagged: flags.isFlagged(`mock-${pattern.id}`, spin.prompt),
                    onToggle: () =>
                      flags.onToggle({
                        topicId: `mock-${pattern.id}`,
                        topicTitle: pattern.title,
                        question: spin.prompt,
                        choices: [],
                        correct: '',
                        explanation: `${spin.complexity} ${spin.twistTeach}`,
                        kind: 'recall',
                        source: 'mock',
                      }),
                  }
                : undefined
            }
          />
          <button
            className="primary"
            disabled={grading}
            onClick={() => onFinish(pattern.id, Object.values(rubric).filter(Boolean).length)}
          >
            Finish mock interview
          </button>
        </div>
      )}
    </main>
  );
}

/* ---------------- Boss level ---------------- */

export function BossLevel({
  progress,
  onExit,
  onFinish,
  onWrong,
  flags,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string, patternId: string) => void;
  flags?: FlagHandlers;
}) {
  const lock = bossLockReason(progress, topics);
  const [started, setStarted] = useState(false);
  const [items] = useState(() => bossQuestions(progress, topics));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [answers, setAnswers] = useState<{ topic: Topic; patternId: string; correct: boolean }[]>([]);
  const [result, setResult] = useState<{ score: number; total: number } | null>(null);
  const elapsed = useElapsed(started && !result);
  const secondsLeft = Math.max(0, BOSS_MINUTES * 60 - elapsed);

  if (lock) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Boss level</h2>
        <p className="lesson-text">{lock}</p>
        <p className="lesson-text">
          When it unlocks, it is {BOSS_QUESTION_COUNT} mixed questions in {BOSS_MINUTES} minutes,
          drawn only from topics you have banked, with no topic labels. Recognizing
          what kind of problem you are looking at is half the test, so the boss
          trains exactly that.
        </p>
      </main>
    );
  }

  if (!started) {
    const learned = learnedTopics(progress, topics);
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Boss level</h2>
        <p className="lesson-text">
          {BOSS_QUESTION_COUNT} questions, {BOSS_MINUTES} minutes, mixed across your{' '}
          {learned.length} banked topics with no labels. Explanations come at the
          end, and misses go to your error log grouped by pattern.
          {progress.bossBest
            ? ` Your best so far is ${progress.bossBest.score} of ${progress.bossBest.total}.`
            : ''}
        </p>
        <button className="primary" onClick={() => setStarted(true)}>Start boss level</button>
      </main>
    );
  }

  if (result) {
    const byCategory = new Map<string, { right: number; total: number }>();
    const byPattern = new Map<string, { right: number; total: number }>();
    for (const a of answers) {
      const cat = topicTags[a.topic.id]?.ets ?? 'Other';
      const c = byCategory.get(cat) ?? { right: 0, total: 0 };
      c.total += 1;
      if (a.correct) c.right += 1;
      byCategory.set(cat, c);
      const p = byPattern.get(a.patternId) ?? { right: 0, total: 0 };
      p.total += 1;
      if (a.correct) p.right += 1;
      byPattern.set(a.patternId, p);
    }
    return (
      <main className="page">
        <h2>Boss level result</h2>
        <p className="lesson-text">
          {result.score} of {result.total} correct, all from topics you have learned.
          Misses are in your error log and clear only on a correct re-answer on a later day.
        </p>
        <h4>By category</h4>
        {[...byCategory.entries()].map(([cat, v]) => (
          <p key={cat} className="lesson-text">{cat}: {v.right} of {v.total}</p>
        ))}
        <h4>By error pattern</h4>
        {[...byPattern.entries()]
          .sort((a, b) => a[1].right / a[1].total - b[1].right / b[1].total)
          .map(([id, v]) => (
            <p key={id} className="lesson-text">
              {patternById.get(id)?.label ?? id}: {v.right} of {v.total}
            </p>
          ))}
        <button className="primary" onClick={() => onFinish(result.score, result.total)}>
          Back home
        </button>
      </main>
    );
  }

  const current = items[index];
  if (!current) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <p className="lesson-text">No boss questions available yet.</p>
      </main>
    );
  }
  const { topic, question } = current;
  const finish = (finalScore: number) => setResult({ score: finalScore, total: items.length });

  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Boss level</h2>
      <p className="hint">
        Question {index + 1} of {items.length} · score {score} · {clock(secondsLeft)} left
      </p>
      {secondsLeft === 0 && (
        <p className="banner">Time is up. Finish this question, then see your breakdown.</p>
      )}
      <StudyTools
        topicTitle={topic.title}
        chunkTitle="Boss level"
        prompt={question.q}
        ask={false}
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
                    source: 'boss',
                  }),
              }
            : undefined
        }
      />
      <QuestionText text={question.q} />
      <div className="choices">
        {question.choices.map((choice, i) => (
          <button
            key={i}
            disabled={picked !== null}
            className={
              picked === null
                ? 'choice'
                : i === question.answer
                  ? 'choice right'
                  : i === picked
                    ? 'choice wrong'
                    : 'choice'
            }
            onClick={() => {
              setPicked(i);
              const correct = i === question.answer;
              if (correct) setScore(score + 1);
              else onWrong(topic, question.q, choice, question.choices[question.answer], question.explanation, current.patternId);
              setAnswers([...answers, { topic, patternId: current.patternId, correct }]);
            }}
          >
            <InlineCodeText text={choice} />
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="hint">Explanations and the pattern breakdown come at the end, like the real test.</p>
          <button
            className="primary"
            onClick={() => {
              if (index + 1 >= items.length || secondsLeft === 0) finish(score);
              else {
                setIndex(index + 1);
                setPicked(null);
              }
            }}
          >
            {index + 1 >= items.length ? 'Finish boss level' : 'Next question'}
          </button>
        </div>
      )}
    </main>
  );
}

/* ---------------- Fake student teach-back ---------------- */

export function FakeStudent({
  progress,
  onExit,
  onFinish,
  flags,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (topicId: string) => void;
  flags?: FlagHandlers;
}) {
  const [topicId, setTopicId] = useState<string | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [revealed, setRevealed] = useState<null | { passed: boolean; missed: string[]; grade: AiGrade | null; conceptPassed: boolean }>(null);
  const [grading, setGrading] = useState(false);
  const [passedCount, setPassedCount] = useState(0);

  const ordered = useMemo(
    () =>
      [...fakeStudentTopicIds].sort((a, b) => {
        const learnedA = progress.topics[a]?.bankedOn ? 0 : 1;
        const learnedB = progress.topics[b]?.bankedOn ? 0 : 1;
        return learnedA - learnedB;
      }),
    [progress],
  );

  if (!topicId) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Teach the fake student</h2>
        <p className="lesson-text">
          Pick a topic and your student will ask the follow-up questions a real
          student asks, the “but why not just…” ones. Answer out loud in your
          own words. The model answer appears only after you have genuinely tried.
        </p>
        <div className="chunk-list">
          {ordered.map((id) => {
            const topic = topicById.get(id);
            if (!topic) return null;
            const learned = Boolean(progress.topics[id]?.bankedOn);
            const doneDay = progress.fakeStudentDone?.[id];
            return (
              <button
                key={id}
                className={doneDay ? 'chunk-row done' : 'chunk-row'}
                onClick={() => {
                  setTopicId(id);
                  setIndex(0);
                  setAnswer('');
                  setRevealed(null);
                  setPassedCount(0);
                }}
              >
                <span className="chunk-check">{doneDay ? '✓' : '○'}</span>
                <span>{topic.short}</span>
                <span className="chunk-kind">{learned ? 'banked' : 'not banked yet'}</span>
              </button>
            );
          })}
        </div>
      </main>
    );
  }

  const topic = topicById.get(topicId)!;
  const script = fakeStudentScripts[topicId];
  const current = script[index];

  if (!current) {
    return (
      <main className="page">
        <h2>Lesson taught</h2>
        <p className="lesson-text">
          You answered {script.length} follow-up questions on {topic.short} and
          covered the key ideas on {passedCount} of them. Teaching it is how it sticks.
        </p>
        <button className="primary" onClick={() => onFinish(topicId)}>Back home</button>
      </main>
    );
  }

  return (
    <main className="page">
      <button className="link-button" onClick={() => setTopicId(null)}>← Topics</button>
      <h2>Teach: {topic.short}</h2>
      <p className="hint">Your student asks, question {index + 1} of {script.length}:</p>
      <div className="question-text"><p className="lesson-text prompt">“<InlineCodeText text={current.question} />”</p></div>
      <AnswerBox
        value={answer}
        onChange={setAnswer}
        placeholder="Explain it like a teacher, in full sentences…"
      />
      <StudyTools
        topicTitle={topic.title}
        chunkTitle="Teach the fake student"
        prompt={current.question}
        context={
          revealed
            ? `Student question: ${current.question} Model answer: ${current.model}`
            : `Student question: ${current.question}. Do not give the model answer unless asked directly; help her think it through.`
        }
        placeholder="Ask about this question…"
        flag={
          flags
            ? {
                flagged: flags.isFlagged(topic.id, current.question),
                onToggle: () =>
                  flags.onToggle(
                    recallFlag(topic, current.question, current.model, 'fake-student'),
                  ),
              }
            : undefined
        }
      />
      {!revealed ? (
        <button
          className="primary"
          disabled={wordCount(answer) < 8 || grading}
          onClick={() => {
            const snapshot = answer;
            const graded = gradeConcepts(snapshot, current.concepts);
            setGrading(true);
            void gradeAnswer({
              topicTitle: topic.title,
              prompt: current.question,
              learnerAnswer: snapshot,
              concepts: current.concepts,
              context: current.model,
            }).then(({ grade }) => {
              const passed = verdictPasses(grade?.verdict ?? null, graded.passed);
              if (passed) setPassedCount((c) => c + 1);
              setRevealed({ passed, missed: graded.missed, grade, conceptPassed: graded.passed });
              setGrading(false);
            });
          }}
        >
          {grading ? 'Grading your answer…' : 'Answer your student'}
        </button>
      ) : (
        <div className="reveal">
          {revealed.grade ? (
<GradeFeedback grade={revealed.grade} />
          ) : (
            <>
              <p className="lesson-text">
                {revealed.passed
                  ? 'The AI tutor could not be reached, so this is the built-in check: that covers it. Your student gets it now.'
                  : `The AI tutor could not be reached, so this is the built-in check. Close. The piece still missing: ${revealed.missed.join(', ')}. Read the model answer, then say it back in your own words before moving on.`}
              </p>
              <h4>Model answer</h4>
              <p className="lesson-text">{current.model}</p>
            </>
          )}
          <TutorPanel
            topicTitle={topic.title}
            prompt={current.question}
            learnerAnswer={answer}
            context={current.model}
            attempted
            askPill={false}
          />
          <button
            className="primary"
            onClick={() => {
              setAnswer('');
              setRevealed(null);
              setIndex(index + 1);
            }}
          >
            {index + 1 >= script.length ? 'Finish the lesson' : 'Next student question'}
          </button>
        </div>
      )}
    </main>
  );
}

/* ---------------- Growing glossary ---------------- */

export function Glossary({
  progress,
  onExit,
  flags,
}: {
  progress: Progress;
  onExit: () => void;
  flags?: FlagHandlers;
}) {
  const [query, setQuery] = useState('');
  const all = useMemo(() => glossaryEntries(progress, topics, units), [progress]);
  const entries = searchGlossary(all, query);
  const groups = new Map<string, typeof entries>();
  for (const entry of entries) {
    const key = `Level ${entry.level}: ${entry.levelTitle} · ${entry.topicTitle}`;
    groups.set(key, [...(groups.get(key) ?? []), entry]);
  }

  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Your glossary</h2>
      <p className="lesson-text">
        This glossary builds itself. A term appears here only after you have
        actually met it in a chunk or its flashcards, so it grows with you
        instead of overwhelming you. You have met {all.length} terms so far.
      </p>
      <div className="answer-box">
        <input
          className="glossary-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search terms you have met…"
          aria-label="Search your glossary"
        />
      </div>
      {all.length === 0 && (
        <p className="lesson-text">
          Nothing here yet. Finish a learn chunk and the terms it used will
          show up here in plain words.
        </p>
      )}
      {all.length > 0 && entries.length === 0 && (
        <p className="lesson-text">No met term matches “{query}” yet.</p>
      )}
      {[...groups.entries()].map(([group, groupEntries]) => (
        <section key={group}>
          <h3>{group}</h3>
          <div className="chunk-list">
            {groupEntries.map((entry) => (
              <div key={`${entry.topicId}-${entry.term}`} className="glossary-entry">
                <strong>{entry.term}</strong>
                <p className="lesson-text">{entry.definition}</p>
                <StudyTools
                  topicTitle={entry.topicTitle}
                  chunkTitle="Glossary"
                  prompt={`What does "${entry.term}" mean?`}
                  context={`Term: ${entry.term}. Definition: ${entry.definition}`}
                  placeholder="Ask about this term…"
                  flag={
                    flags
                      ? {
                          flagged: flags.isCardFlagged(entry.topicId, entry.term),
                          flaggedLabel: 'Still learning · back tomorrow',
                          onToggle: () => {
                            const topic = topicById.get(entry.topicId);
                            if (topic) {
                              flags.onToggleCard(topic, {
                                front: entry.term,
                                back: entry.definition,
                              });
                            }
                          },
                        }
                      : undefined
                  }
                />
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

/* ---------------- Your traps (error patterns) ---------------- */

export function TrapsView({ progress }: { progress: Progress }) {
  const groups = groupErrorPatterns(progress.errors).filter(
    (g) => g.unresolved.length > 0,
  );
  if (groups.length === 0) return null;
  return (
    <section className="traps-section">
      <h3>Your traps</h3>
      <p className="hint">
        Your misses, grouped by the named pattern behind them. A pattern
        clears only when its misses are re-answered correctly on a later day.
        Today is {todayISO()}, so same-day retests are practice, not proof.
      </p>
      <div className="chunk-list">
        {groups.map(({ pattern, unresolved, resolvedCount }) => (
          <div key={pattern.id} className="trap-entry">
            <p className="lesson-text">
              <strong>{pattern.label}</strong> · {unresolved.length} open
              {resolvedCount > 0 ? ` · ${resolvedCount} cleared` : ''}
            </p>
            <p className="lesson-text">{pattern.trap}</p>
            <p className="hint">Check next time: {pattern.check}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
