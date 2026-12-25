import { useEffect, useMemo, useState } from 'react';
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
  nextMockPattern,
  searchGlossary,
} from '../lib/learningModes';
import { AnswerBox } from './AnswerBox';
import { TutorPanel } from './TutorPanel';
import { GradeFeedback } from './GradeFeedback';
import { gradeAnswer, verdictPasses, type AiGrade } from '../lib/tutor';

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

/* ---------------- Mock interview ---------------- */

export function MockInterview({
  progress,
  onExit,
  onFinish,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (patternId: string, rubricDone: number) => void;
}) {
  const [pattern] = useState(() => nextMockPattern(progress, topics));
  const [stage, setStage] = useState<'approach' | 'code' | 'compare'>('approach');
  const [approach, setApproach] = useState('');
  const [code, setCode] = useState('');
  const [rubric, setRubric] = useState<Record<string, boolean>>({});
  const elapsed = useElapsed(stage !== 'compare');
  const learnedNames = pattern.topicIds
    .filter((id) => progress.topics[id]?.bankedOn)
    .map((id) => topicById.get(id)?.short)
    .filter(Boolean);

  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Mock interview</h2>
      <p className="hint">
        One problem, talked through out loud like the real thing. The timer is
        gentle pressure, not a lockout: most new-grad interviews give about
        25 minutes a problem. Finishing counts as one quest round.
      </p>
      <p className="hint mock-timer" aria-label="Elapsed time">⏱ {clock(elapsed)} elapsed</p>
      <h3>{pattern.title}</h3>
      <p className="lesson-text prompt">{pattern.prompt}</p>
      {learnedNames.length > 0 && (
        <p className="hint">Draws on topics you have banked: {learnedNames.join(', ')}.</p>
      )}

      {stage === 'approach' && (
        <>
          <p className="lesson-text">
            First, talk. Before any code, say your approach out loud the way
            you would to an interviewer: restate the problem, name the brute
            force, then say how you would do better. The microphone writes it
            into the box, and you can fix the transcript before moving on.
          </p>
          <AnswerBox
            value={approach}
            onChange={setApproach}
            placeholder="My approach is… first I would clarify… the brute force is… I can do better by…"
          />
          <button
            className="primary"
            disabled={wordCount(approach) < 15}
            onClick={() => setStage('code')}
          >
            Approach said out loud — now write it
          </button>
          {wordCount(approach) < 15 && (
            <p className="hint">Give the approach a real sentence or two first. Talking is the skill being trained.</p>
          )}
        </>
      )}

      {stage === 'code' && (
        <>
          <p className="lesson-text">
            Now write the pseudocode, narrating as you go. A hint if you need
            one: {pattern.hint}
          </p>
          <div className="answer-box">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={10}
              placeholder="Write your pseudocode here…"
              aria-label="Your pseudocode"
            />
          </div>
          <button
            className="primary"
            disabled={wordCount(code) < 8}
            onClick={() => setStage('compare')}
          >
            Compare with the model and rubric
          </button>
        </>
      )}

      {stage === 'compare' && (
        <div className="reveal">
          <h4>Model solution</h4>
          <pre className="code-block">{pattern.model}</pre>
          <p className="lesson-text">{pattern.complexity}</p>
          <h4>Honest rubric</h4>
          <p className="hint">
            Check only what you actually did. This is self-assessment after a
            real attempt, so an unchecked box is information, not failure.
          </p>
          <div className="rubric-list">
            {MOCK_RUBRIC.map((item) => (
              <label key={item.id} className="rubric-row">
                <input
                  type="checkbox"
                  checked={Boolean(rubric[item.id])}
                  onChange={(e) => setRubric({ ...rubric, [item.id]: e.target.checked })}
                />
                <span>
                  <strong>{item.label}.</strong> {item.detail}
                </span>
              </label>
            ))}
          </div>
          <p className="lesson-text">
            You checked {Object.values(rubric).filter(Boolean).length} of {MOCK_RUBRIC.length}.
            Tomorrow&apos;s mock rotates to a different problem, preferring topics you have banked.
          </p>
          <TutorPanel
            topicTitle={pattern.title}
            prompt={pattern.prompt}
            learnerAnswer={`Approach: ${approach}\n\nPseudocode:\n${code}`}
            context={`Model solution:\n${pattern.model}\n${pattern.complexity}`}
            attempted
          />
          <button
            className="primary"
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
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string, patternId: string) => void;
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
      <p className="lesson-text prompt">{question.q}</p>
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
            {choice}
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
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (topicId: string) => void;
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
      <p className="lesson-text prompt">“{current.question}”</p>
      <AnswerBox
        value={answer}
        onChange={setAnswer}
        placeholder="Explain it like a teacher, in full sentences…"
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
            <GradeFeedback
              grade={revealed.grade}
              conceptDisagreed={revealed.conceptPassed !== (revealed.grade.verdict === 'correct')}
            />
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
}: {
  progress: Progress;
  onExit: () => void;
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
