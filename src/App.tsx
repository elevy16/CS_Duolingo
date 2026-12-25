import { useEffect, useMemo, useRef, useState } from 'react';
import { topics, topicsInUnit, topicById, units } from './data/curriculum';
import { ETS_ORDER, audienceLabel, topicTags, topicsForPath, type PathMode } from './data/tags';
import type { Chunk, Progress, Topic, Unit } from './lib/types';
import {
  DAILY_ROUND_GOAL,
  chunksDoneCount,
  completeChunk,
  currentTopic,
  dueReviews,
  gradeReview,
  heartsToday,
  isTopicComplete,
  loadProgress,
  loseHeart,
  gradeDeckSession,
  mixedReviewTopic,
  mixedReviewTopics,
  recordErrorRetest,
  recordSimulation,
  recordCoding,
  recordMockInterview,
  recordBoss,
  recordFakeStudent,
  todayISO,
  exportProgress,
  parseProgressImport,
  recordMixedReview,
  reviewDeck,
  rank,
  recordError,
  roundsToday,
  saveProgress,
  streak,
  weakSpots,
} from './lib/progress';
import { promptConcepts, keyPointsForConcepts } from './lib/grading';
import { shuffleChoices, seededShuffle } from './lib/shuffle';
import { codingPatterns } from './data/coding';
import { ChunkPlayer, FreeTextCheck } from './components/ChunkPlayer';
import { BossLevel, FakeStudent, Glossary, MockInterview, TrapsView } from './components/LearningModes';
import { bossLockReason, learnedTopics } from './lib/learningModes';

type View =
  | { name: 'home' }
  | { name: 'topic'; topicId: string }
  | { name: 'chunk'; topicId: string; chunkId: string }
  | { name: 'review'; topicId: string; mixed?: boolean }
  | { name: 'checkpoint'; unitId: string }
  | { name: 'deck' }
  | { name: 'mixed' }
  | { name: 'errors' }
  | { name: 'coding' }
  | { name: 'simulation' }
  | { name: 'mock' }
  | { name: 'boss' }
  | { name: 'fake-student' }
  | { name: 'glossary' };

function SegmentedRing({ topic, progress, color }: { topic: Topic; progress: Progress; color: string }) {
  // Segments use butt caps and a wide gap so each chunk is visibly separate
  // and countable (e.g. Hash Maps' 11 chunks), not one smooth ring.
  const done = progress.topics[topic.id]?.chunksDone ?? {};
  const n = topic.chunks.length;
  const r = 34;
  const circumference = 2 * Math.PI * r;
  const segment = circumference / n;
  return (
    <svg viewBox="0 0 84 84" className="ring" aria-hidden="true">
      {topic.chunks.map((chunk, i) => (
        <circle
          key={chunk.id}
          cx="42"
          cy="42"
          r={r}
          fill="none"
          stroke={done[chunk.id] ? '#0aa06e' : '#b9c9da'}
          strokeWidth="9"
          strokeDasharray={`${Math.max(segment - 6, 2)} ${circumference - segment + 6}`}
          strokeDashoffset={-i * segment + circumference / 4}
          strokeLinecap="butt"
        />
      ))}
      <circle cx="42" cy="42" r="26" fill={color} />
      <text x="42" y="48" textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">
        {chunksDoneCount(progress, topic)}/{n}
      </text>
    </svg>
  );
}

/**
 * Lightweight canvas confetti, fired only for milestones: finishing a whole
 * topic, passing a checkpoint, or completing the daily quest. Never per
 * chunk. Skipped entirely when the user prefers reduced motion.
 */
let lastConfettiBurst = 0;

function Confetti({ burst }: { burst: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    // Fire once per milestone, even though the overlay remounts per view.
    if (burst === 0 || burst === lastConfettiBurst) return;
    lastConfettiBurst = burst;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ['#0aa06e', '#7c3aed', '#c2187a', '#d92b4f', '#12805c', '#1273b8', '#4263eb'];
    const pieces = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.3,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      vy: 2 + Math.random() * 3,
      vx: -1.5 + Math.random() * 3,
      angle: Math.random() * Math.PI,
      spin: -0.15 + Math.random() * 0.3,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let frame = 0;
    let raf = 0;
    const tick = () => {
      frame += 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const piece of pieces) {
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.angle += piece.spin;
        ctx.save();
        ctx.translate(piece.x, piece.y);
        ctx.rotate(piece.angle);
        ctx.fillStyle = piece.color;
        ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        ctx.restore();
      }
      if (frame < 150) raf = requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [burst]);
  return <canvas ref={canvasRef} className="confetti" aria-hidden="true" />;
}

function TrophyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="trophy-icon" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 21h8" />
      <path d="M12 17v4" />
      <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />
      <path d="M7 6H4a1 1 0 0 0-1 1c0 2.2 1.8 4 4 4" />
      <path d="M17 6h3a1 1 0 0 1 1 1c0 2.2-1.8 4-4 4" />
    </svg>
  );
}

export default function App() {
  const [progress, setProgress] = useState<Progress>(loadProgress);
  const [view, setView] = useState<View>({ name: 'home' });
  const [celebration, setCelebration] = useState('');
  const [pathMode, setPathMode] = useState<PathMode>(() => {
    try {
      const saved = localStorage.getItem('cs-duolingo-path');
      return saved === 'interview' || saved === 'mft' ? saved : 'all';
    } catch {
      return 'all';
    }
  });
  const choosePath = (mode: PathMode) => {
    setPathMode(mode);
    try {
      localStorage.setItem('cs-duolingo-path', mode);
    } catch {
      // Private mode: the choice just will not persist.
    }
  };
  const [confettiBurst, setConfettiBurst] = useState(0);
  const [pendingImport, setPendingImport] = useState<Progress | null>(null);
  const [importError, setImportError] = useState('');
  const fireConfetti = () => setConfettiBurst((b) => b + 1);
  const currentRef = useRef<HTMLButtonElement | null>(null);
  const [currentVisible, setCurrentVisible] = useState(true);

  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => window.scrollTo({ top: 0 }), [view]);

  const reviews = useMemo(() => dueReviews(progress, topics), [progress]);
  const weak = useMemo(() => weakSpots(progress, topics), [progress]);
  const pathTopics = useMemo(() => topicsForPath(topics, pathMode), [pathMode]);
  const current = useMemo(
    () => currentTopic(progress, pathTopics),
    [progress, pathTopics],
  );
  const mixed = useMemo(() => mixedReviewTopic(progress, topics), [progress]);
  const rounds = roundsToday(progress);
  const hearts = heartsToday(progress);
  const totalSegments = topics.reduce((sum, t) => sum + t.chunks.length, 0);
  const doneSegments = topics.reduce((sum, t) => sum + chunksDoneCount(progress, t), 0);
  const banked = topics.filter((t) => progress.topics[t.id]?.bankedOn).length;

  useEffect(() => {
    const el = currentRef.current;
    if (!el || view.name !== 'home') return;
    const observer = new IntersectionObserver(
      ([entry]) => setCurrentVisible(entry.isIntersecting),
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [view, current]);

  function finishChunk(topic: Topic, chunk: Chunk) {
    const wasDone = Boolean(progress.topics[topic.id]?.chunksDone[chunk.id]);
    const next = completeChunk(progress, topic, chunk.id);
    setProgress(next);
    // Milestones only: whole topic finished, or the daily quest completed.
    if (
      !wasDone &&
      (isTopicComplete(next, topic) ||
        (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL))
    ) {
      fireConfetti();
    }
    setCelebration(
      wasDone
        ? 'Reviewed. Your green segment stays green.'
        : chunk.kind === 'teachback'
          ? `Topic banked. ${topic.short} joins your spaced-review queue tomorrow.`
          : 'Segment green. That chunk is genuinely done.',
    );
    setView({ name: 'topic', topicId: topic.id });
  }

  const outcomeFor = (topic: Topic, chunk: Chunk) => ({
    onComplete: () => finishChunk(topic, chunk),
    onRightAnswer: () => { if (!progress.topics[topic.id]?.chunksDone[chunk.id]) setProgress((p) => ({ ...p, xp: p.xp + 5 })); },
    onWrongAnswer: (question: string, chosen: string, correct: string, explanation: string) => {
      setProgress((p) =>
        recordError(loseHeart(p), {
          topicId: topic.id,
          topicTitle: topic.title,
          question,
          chosen,
          correct,
          explanation,
          day: new Date().toISOString().slice(0, 10),
        }),
      );
    },
  });

  if (view.name === 'chunk') {
    const topic = topicById.get(view.topicId)!;
    const chunk = topic.chunks.find((c) => c.id === view.chunkId)!;
    return (
      <main className="page">
        <Confetti burst={confettiBurst} />
        <button className="link-button" onClick={() => setView({ name: 'topic', topicId: topic.id })}>
          ← {topic.short}
        </button>
        <p className="hint breadcrumb">Level {units.find((u) => u.id === topic.unit)?.level}: {units.find((u) => u.id === topic.unit)?.title} · {topic.short}</p>
        <h2>{chunk.title}</h2>
        <p className="hint">♥ {hearts} hearts today · {progress.xp} XP{hearts === 0 ? ' · Hearts empty: misses go to review-later, nothing locks. Pass a review to earn one back.' : ''}</p>
        <ChunkPlayer
          topic={topic}
          chunk={chunk}
          alreadyDone={Boolean(progress.topics[topic.id]?.chunksDone[chunk.id])}
          outcome={outcomeFor(topic, chunk)}
        />
      </main>
    );
  }

  if (view.name === 'review') {
    const topic = topicById.get(view.topicId)!;
    const teachback = topic.chunks.find((c) => c.kind === 'teachback')!;
    return (
      <main className="page">
        <Confetti burst={confettiBurst} />
        <button className="link-button" onClick={() => setView({ name: 'home' })}>← Home</button>
        <h2>{view.mixed ? 'Mixed review' : 'Review'}: {topic.short}</h2>
        <p className="hint">
          Answer from memory first. Passing pushes the next review further out;
          missing brings it back tomorrow and flags the topic as a weak spot.
        </p>
        <FreeTextCheck
          topic={topic}
          chunk={teachback}
          prompt={topic.reviewQuestion}
          concepts={promptConcepts(topic, 'review')}
          keyPoints={keyPointsForConcepts(topic, promptConcepts(topic, 'review'))}
          passLabel="Review passed"
          onPass={() => {
            const graded = gradeReview(progress, topic, true);
            const next = view.mixed ? recordMixedReview(graded) : graded;
            setProgress(next);
            if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti();
            setCelebration(`Review passed. ${topic.short} comes back later, not tomorrow.`);
            setView({ name: 'home' });
          }}
        />
        <button
          className="link-button danger"
          onClick={() => {
            const graded = gradeReview(progress, topic, false);
            const next = view.mixed ? recordMixedReview(graded) : graded;
            setProgress(next);
            if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti();
            setCelebration(`${topic.short} is flagged as a weak spot and returns tomorrow. That is the system working.`);
            setView({ name: 'home' });
          }}
        >
          I could not recall it — bring it back tomorrow
        </button>
      </main>
    );
  }


  if (view.name === 'deck') {
    return (
      <ReviewDeck
        progress={progress}
        onExit={() => setView({ name: 'home' })}
        onFinish={(results) => {
          const next = gradeDeckSession(progress, results);
          setProgress(next);
          if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti();
          const got = results.filter((r) => r.gotIt).length;
          setCelebration(
            results.length === 0
              ? ''
              : `Review deck done: ${got} of ${results.length} recalled. Shaky cards come back tomorrow.`,
          );
          setView({ name: 'home' });
        }}
      />
    );
  }

  if (view.name === 'checkpoint') {
    const unit = units.find((u) => u.id === view.unitId)!;
    return (
      <Checkpoint
        unit={unit}
        attempt={(progress.checkpoints[unit.id]?.attempts ?? 0)}
        onExit={() => setView({ name: 'home' })}
        onFinish={(score, total) => {
          const passed = score / total >= 0.7;
          setProgress((p) => {
            const prev = p.checkpoints[unit.id] ?? { passed: false, best: 0, attempts: 0 };
            return {
              ...p,
              xp: p.xp + (passed && !prev.passed ? 30 : 0),
              checkpoints: {
                ...p.checkpoints,
                [unit.id]: {
                  passed: prev.passed || passed,
                  best: Math.max(prev.best, score),
                  attempts: prev.attempts + 1,
                },
              },
            };
          });
          if (passed) fireConfetti();
          setCelebration(
            passed
              ? `Checkpoint passed: ${score} of ${total}. Level ${unit.level} is genuinely yours.`
              : `Checkpoint: ${score} of ${total}. The misses are in your error log; review them and retry.`,
          );
          setView({ name: 'home' });
        }}
        onWrong={(topic, question, chosen, correct, explanation) =>
          setProgress((p) =>
            recordError(loseHeart(p), {
              topicId: topic.id, topicTitle: topic.title, question, chosen,
              correct, explanation, day: new Date().toISOString().slice(0, 10),
            }),
          )
        }
      />
    );
  }

  if (view.name === 'topic') {
    const topic = topicById.get(view.topicId)!;
    const done = progress.topics[topic.id]?.chunksDone ?? {};
    return (
      <main className="page">
        <Confetti burst={confettiBurst} />
        <button className="link-button" onClick={() => setView({ name: 'home' })}>← Path</button>
        <h2>{topic.title}</h2>
        <p className="tag-row">
          <span className="tag-chip">{topicTags[topic.id]?.ets}</span>
          <span
            className={
              topicTags[topic.id]?.audience === 'interview'
                ? 'tag-chip interview-only'
                : 'tag-chip'
            }
          >
            {audienceLabel(topicTags[topic.id]?.audience ?? 'both')}
          </span>
        </p>
        {celebration && <p className="banner celebration">{celebration}</p>}
        <p className="lesson-text">{topic.why}</p>
        <details className="reference">
          <summary>Recap: story, definition, and example</summary>
          <p className="hint">This material is taught inside the learn chunks below. This is only a recap.</p>
          {topic.story.split(/\n\n+/).map((para, i) => (
            <p key={i} className="lesson-text">{para}</p>
          ))}
          <p className="lesson-text">{topic.definition}</p>
          <p className="lesson-text">{topic.example}</p>
        </details>
        {topicTags[topic.id]?.audience === 'interview' && (
          <p className="hint interview-only-note">
            Interview only: this pattern is interview prep, not MFT material,
            so it stays off the MFT Path.
          </p>
        )}
        {(() => { const nxt = topic.chunks.find((c) => !done[c.id]); return nxt ? (
          <button className="primary" onClick={() => setView({ name: 'chunk', topicId: topic.id, chunkId: nxt.id })}>
            Next chunk: {nxt.title}
          </button>) : null; })()}
        <h3>Chunks</h3>
        <p className="hint">Green means you actually did that chunk. Tap any chunk to play or reread it.</p>
        <div className="chunk-list">
          {topic.chunks.map((chunk) => (
            <button
              key={chunk.id}
              className={done[chunk.id] ? 'chunk-row done' : 'chunk-row'}
              onClick={() => {
                setCelebration('');
                setView({ name: 'chunk', topicId: topic.id, chunkId: chunk.id });
              }}
            >
              <span className="chunk-check">{done[chunk.id] ? '✓' : '○'}</span>
              <span>{chunk.title}</span>
              <span className="chunk-kind">{chunk.kind}</span>
            </button>
          ))}
        </div>
      </main>
    );
  }


  if (view.name === 'mixed') {
    return <MixedRound progress={progress} onExit={() => setView({ name: 'home' })}
      onFinish={(score, total) => { setProgress((p) => recordMixedReview(p)); setCelebration(`Mixed review done: ${score} of ${total} across five topics.`); setView({ name: 'home' }); }}
      onWrong={(topic,q,chosen,correct,explanation)=>setProgress((p)=>recordError(loseHeart(p),{topicId:topic.id,topicTitle:topic.title,question:q,chosen,correct,explanation,day:todayISO()}))} />;
  }
  if (view.name === 'errors') {
    return <ErrorReview progress={progress} onExit={() => setView({ name: 'home' })}
      onRetest={(id, correct) => setProgress((p) => recordErrorRetest(p, id, correct))} />;
  }
  if (view.name === 'coding') {
    return <CodingPatterns progress={progress} onExit={() => setView({ name: 'home' })}
      onDone={(id) => setProgress((p) => recordCoding(p, id))} />;
  }
  if (view.name === 'mock') {
    return <MockInterview progress={progress} onExit={() => setView({ name: 'home' })}
      onFinish={(patternId, rubricDone) => { const next = recordMockInterview(progress, patternId); setProgress(next); if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti(); setCelebration(`Mock interview done. Rubric: ${rubricDone} of 6 honestly checked. That counts as a quest round.`); setView({ name: 'home' }); }} />;
  }
  if (view.name === 'boss') {
    return <BossLevel progress={progress} onExit={() => setView({ name: 'home' })}
      onFinish={(score, total) => { const next = recordBoss(progress, score, total); setProgress(next); if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti(); setCelebration(`Boss level complete: ${score} of ${total}, only from topics you have learned.`); setView({ name: 'home' }); }}
      onWrong={(topic,q,chosen,correct,explanation,patternId)=>setProgress((p)=>recordError(loseHeart(p),{topicId:topic.id,topicTitle:topic.title,question:q,chosen,correct,explanation,patternId,day:todayISO()}))} />;
  }
  if (view.name === 'fake-student') {
    return <FakeStudent progress={progress} onExit={() => setView({ name: 'home' })}
      onFinish={(topicId) => { const next = recordFakeStudent(progress, topicId); setProgress(next); if (roundsToday(progress) < DAILY_ROUND_GOAL && roundsToday(next) >= DAILY_ROUND_GOAL) fireConfetti(); setCelebration('Lesson taught. Explaining it is how it sticks.'); setView({ name: 'home' }); }} />;
  }
  if (view.name === 'glossary') {
    return <Glossary progress={progress} onExit={() => setView({ name: 'home' })} />;
  }
  if (view.name === 'simulation') {
    return <Simulation onExit={() => setView({ name: 'home' })}
      onFinish={(score,total) => { setProgress((p)=>recordSimulation(p)); setCelebration(`Simulation complete: ${score} of ${total}. Category breakdown was shown at the end.`); setView({ name: 'home' }); }}
      onWrong={(topic,q,chosen,correct,explanation)=>setProgress((p)=>recordError(p,{topicId:topic.id,topicTitle:topic.title,question:q,chosen,correct,explanation,day:todayISO()}))} />;
  }

  // Home
  const nextChunk = current?.chunks.find(
    (c) => !progress.topics[current.id]?.chunksDone[c.id],
  );

  const topicNode = (topic: Topic, i: number, color: string) => (
    <button
      key={topic.id}
      ref={current?.id === topic.id ? currentRef : undefined}
      className={current?.id === topic.id ? 'topic-node current' : 'topic-node'}
      style={{ transform: `translateX(calc(${[0, 44, 64, 44, 0, -44, -64][i % 7]}px * var(--travel, 1)))` }}
      onClick={() => {
        setCelebration('');
        setView({ name: 'topic', topicId: topic.id });
      }}
    >
      <SegmentedRing topic={topic} progress={progress} color={color} />
      <span className="topic-label">{topic.short}</span>
      {topicTags[topic.id]?.audience === 'interview' && (
        <span className="interview-only-label">interview only</span>
      )}
      {progress.topics[topic.id]?.bankedOn && <span className="banked">banked</span>}
    </button>
  );

  const checkpointNode = (unit: Unit) => {
    const checkpoint = progress.checkpoints[unit.id];
    // Interview-only topics never gate a checkpoint, so adding them to a
    // level cannot re-lock progress; a passed checkpoint stays passed.
    const unlocked =
      Boolean(checkpoint?.passed) ||
      topicsInUnit(unit.id)
        .filter((t) => topicTags[t.id]?.audience !== 'interview')
        .every((t) => isTopicComplete(progress, t));
    return (
      <button
        className={
          checkpoint?.passed
            ? 'checkpoint-node passed'
            : unlocked
              ? 'checkpoint-node available'
              : 'checkpoint-node locked'
        }
        disabled={!unlocked}
        onClick={() => setView({ name: 'checkpoint', unitId: unit.id })}
      >
        <span className="checkpoint-badge"><TrophyIcon /></span>
        <span>
          {checkpoint?.passed
            ? `Checkpoint passed (${checkpoint.best} best)`
            : unlocked
              ? 'Checkpoint: mixed quiz, this level plus older topics'
              : 'Checkpoint unlocks when every topic in this level is complete'}
        </span>
      </button>
    );
  };

  return (
    <main className="page home-page">
      <Confetti burst={confettiBurst} />
      <header className="app-header">
        <h1>CS Duolingo</h1>
        <div className="path-toggle" role="tablist" aria-label="Learning path">
          {(
            [
              ['all', 'All'],
              ['interview', 'Interview Path'],
              ['mft', 'MFT Path'],
            ] as [PathMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              role="tab"
              aria-selected={pathMode === mode}
              className={pathMode === mode ? 'path-tab active' : 'path-tab'}
              onClick={() => choosePath(mode)}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {celebration && <p className="banner celebration">{celebration}</p>}

      <div className="home-layout">
        <section className="quest-card dashboard">
          <div className="dashboard-top">
            <div className="dashboard-quest">
              <h2>Today&apos;s quest</h2>
              <div className="stats-row">
                <span title="Day streak">🔥 {streak(progress)}</span>
                <span title="Streak freezes held">❄️ {progress.streakFreezes}</span>
                <span title="Hearts">♥ {hearts}</span>
                <span title="Experience points">⭐ {progress.xp} XP</span>
              </div>
            </div>
            <div className="quest-bars" aria-label={`${rounds} of ${DAILY_ROUND_GOAL} rounds done`}>
              {Array.from({ length: DAILY_ROUND_GOAL }, (_, i) => (
                <span key={i} className={i < rounds ? 'quest-bar filled' : 'quest-bar'} />
              ))}
            </div>
            {rounds >= DAILY_ROUND_GOAL && <p className="quest-complete">Quest complete</p>}
          </div>
          <div className="dashboard-actions">
            {current && nextChunk ? (
              <button
                className="primary continue-button"
                onClick={() => setView({ name: 'chunk', topicId: current.id, chunkId: nextChunk.id })}
              >
                <span className="continue-copy">
                  <span className="continue-main">Continue {current.short}</span>
                  <span className="continue-sub">{nextChunk.title}</span>
                </span>
                <span className="continue-arrow" aria-hidden="true">→</span>
              </button>
            ) : (
              <p className="lesson-text">Every topic is complete. Reviews will keep the knowledge alive.</p>
            )}
            <div className="dashboard-secondary-grid">
              {reviews.length > 0 && (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'review', topicId: reviews[0].topic.id })}>
                  <span className="button-main">Review due</span>
                  <span className="button-sub">{reviews[0].topic.short}</span>
                </button>
              )}
              {mixed && (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'mixed' })}>
                  <span className="button-main">Mixed</span>
                  <span className="button-sub">5 topics</span>
                </button>
              )}
              <button
                className="secondary dashboard-chip review-deck-button"
                disabled={banked === 0}
                onClick={() => setView({ name: 'deck' })}
              >
                <span className="button-main">Review deck</span>
                <span className="button-sub">
                  {banked === 0 ? 'Learn first' : 'Flashcards'}
                </span>
              </button>
              <button className="secondary dashboard-chip" onClick={() => setView({ name: 'coding' })}>
                <span className="button-main">Coding</span>
                <span className="button-sub">Pseudocode</span>
              </button>
              <button className="secondary dashboard-chip" onClick={() => setView({ name: 'simulation' })}>
                <span className="button-main">MFT sim</span>
                <span className="button-sub">66 Q · 2 hr</span>
              </button>
              <button className="secondary dashboard-chip" onClick={() => setView({ name: 'mock' })}>
                <span className="button-main">Mock</span>
                <span className="button-sub">Interview</span>
              </button>
              <button
                className="secondary dashboard-chip"
                disabled={bossLockReason(progress, topics) !== null}
                onClick={() => setView({ name: 'boss' })}
              >
                <span className="button-main">Boss</span>
                <span className="button-sub">
                  {bossLockReason(progress, topics)
                    ? `${learnedTopics(progress, topics).length}/4 banked`
                    : '20 Q · learned'}
                </span>
              </button>
              <button className="secondary dashboard-chip" onClick={() => setView({ name: 'fake-student' })}>
                <span className="button-main">Teach</span>
                <span className="button-sub">Fake student</span>
              </button>
              <button className="secondary dashboard-chip" onClick={() => setView({ name: 'glossary' })}>
                <span className="button-main">Glossary</span>
                <span className="button-sub">Terms met</span>
              </button>
              {progress.errors.some((e) => !e.resolved) && (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'errors' })}>
                  <span className="button-main">Errors</span>
                  <span className="button-sub">{progress.errors.filter((e) => !e.resolved).length} to retest</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {(reviews.length > 0 || weak.length > 0) && (
          <section className="review-section">
            <h3>Review</h3>
            <p className="hint">Capped at three at a time, shakiest first. The rest wait calmly for tomorrow.</p>
            <div className="chunk-list">
              {reviews.map(({ topic, shaky }) => (
                <button
                  key={topic.id}
                  className="chunk-row"
                  onClick={() => setView({ name: 'review', topicId: topic.id })}
                >
                  <span>{topic.short}</span>
                  <span className="chunk-kind">{shaky ? 'weak spot · due' : 'due'}</span>
                </button>
              ))}
              {weak
                .filter((t) => !reviews.some((r) => r.topic.id === t.id))
                .map((topic) => (
                  <button
                    key={topic.id}
                    className="chunk-row"
                    onClick={() => setView({ name: 'topic', topicId: topic.id })}
                  >
                    <span>{topic.short}</span>
                    <span className="chunk-kind">weak spot</span>
                  </button>
                ))}
            </div>
          </section>
        )}

        <div className="path-column">
          {pathMode === 'mft'
            ? ETS_ORDER.map(({ category, weight }, categoryIndex) => {
                const categoryTopics = topics.filter(
                  (t) => topicTags[t.id]?.ets === category && topicTags[t.id]?.audience !== 'interview',
                );
                if (categoryTopics.length === 0) return null;
                return (
                  <section key={category} className="unit">
                    <div className="unit-banner" style={{ background: units[categoryIndex % units.length].color }}>
                      <h3>{category}</h3>
                      <p>{weight}</p>
                    </div>
                    <div className="path">
                      {categoryTopics.map((topic, i) =>
                        topicNode(
                          topic,
                          i,
                          units.find((u) => u.id === topic.unit)?.color ?? '#1b3a5c',
                        ),
                      )}
                    </div>
                  </section>
                );
              })
            : units.map((unit) => {
                const unitTopics = topicsInUnit(unit.id).filter((t) =>
                  pathTopics.some((pt) => pt.id === t.id),
                );
                if (unitTopics.length === 0) return null;
                return (
                  <section key={unit.id} className="unit">
                    <div className="unit-banner" style={{ background: unit.color }}>
                      <h3>Level {unit.level}: {unit.title}</h3>
                      <p>{unit.tagline}</p>
                    </div>
                    <div className="path">
                      {unitTopics.map((topic, i) => topicNode(topic, i, unit.color))}
                      {pathMode === 'all' && checkpointNode(unit)}
                    </div>
                  </section>
                );
              })}
        </div>

        <div className="reference-stack">
          <details className="reference">
            <summary>Progress</summary>
            <p className="lesson-text">
              Rank: {rank(progress.xp).title}
              {rank(progress.xp).nextAt ? ` · next rank at ${rank(progress.xp).nextAt} XP` : ''}
            </p>
            <p className="lesson-text">
              {banked} of {topics.length} topics banked (teach-back passed) ·{' '}
              {doneSegments} of {totalSegments} segments green. Green only ever
              means a chunk you actually finished; delayed recall in reviews is
              the stronger claim.
            </p>
            <p className="lesson-text">
              Streak freezes: {progress.streakFreezes} held. Finish your
              quest on 7 days to earn one, up to 2 at a time. A freeze
              automatically covers a missed day, so a rest day does not
              break your streak.
            </p>
            <div className="progress-transfer">
              <button
                className="secondary"
                onClick={() => {
                  const blob = new Blob([exportProgress(progress)], {
                    type: 'application/json',
                  });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'cs-duolingo-progress.json';
                  a.click();
                  URL.revokeObjectURL(url);
                }}
              >
                Export progress
              </button>
              <label className="secondary import-label">
                Import progress
                <input
                  type="file"
                  accept="application/json,.json"
                  className="import-input"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    try {
                      setPendingImport(parseProgressImport(await file.text()));
                      setImportError('');
                    } catch (err) {
                      setPendingImport(null);
                      setImportError(
                        err instanceof Error ? err.message : 'That file could not be read.',
                      );
                    }
                  }}
                />
              </label>
            </div>
            {importError && <p className="hint import-error">{importError}</p>}
            {pendingImport && (
              <div className="reveal import-confirm">
                <p className="lesson-text">
                  Replace your current progress ({progress.xp} XP, {banked}{' '}
                  topics banked) with the imported progress (
                  {pendingImport.xp} XP,{' '}
                  {
                    topics.filter((t) => pendingImport.topics[t.id]?.bankedOn)
                      .length
                  }{' '}
                  topics banked)? Your current progress will be overwritten.
                </p>
                <div className="button-row">
                  <button
                    className="secondary"
                    onClick={() => setPendingImport(null)}
                  >
                    Keep mine
                  </button>
                  <button
                    className="primary"
                    onClick={() => {
                      setProgress(pendingImport);
                      setPendingImport(null);
                      setCelebration('Progress imported. Welcome back.');
                    }}
                  >
                    Replace with import
                  </button>
                </div>
              </div>
            )}
            <TrapsView progress={progress} />
            {progress.errors.filter((e) => !e.resolved).length > 0 && (
              <>
                <h4>Error log</h4>
                {progress.errors
                  .filter((e) => !e.resolved)
                  .map((error) => (
                    <div key={error.id} className="error-entry">
                      <p className="lesson-text">
                        <strong>{error.topicTitle}:</strong> {error.question}
                      </p>
                      <p className="hint">You chose: {error.chosen} · Correct: {error.correct}</p>
                      <p className="lesson-text">{error.explanation}</p>
                      <button className="link-button" onClick={() => setView({ name: 'errors' })}>
                        Retest this in Error review
                      </button>
                    </div>
                  ))}
              </>
            )}
          </details>

          <details className="reference">
            <summary>How this works</summary>
            <p className="lesson-text">
              Each topic is a circle of chunks: short lessons with clear
              definitions before examples, flashcards, a matching game,
              spot-the-mistake, practice questions, a teach-back in your own
              words, and an interview challenge. A segment turns green only for
              a chunk you actually finished.
            </p>
            <p className="lesson-text">
              Passing a teach-back banks the topic and starts spaced review.
              The schedule adapts to you: clean recalls stretch the gap
              further, shaky ones bring the topic back sooner. Reviews are
              capped at three a day so they never pile into debt, and one
              round a day mixes in older topics so recall stays honest.
            </p>
            <p className="lesson-text">
              Progress is saved only in this browser. Nothing is uploaded
              anywhere. Export it from the Progress section above to move it
              to another browser or keep a backup, and import it there.
            </p>
          </details>
        </div>
      </div>

      {current && !currentVisible && (
        <button
          className="jump-pill"
          onClick={() => currentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
        >
          ↓ Jump to {current.short}
        </button>
      )}
    </main>
  );
}


/**
 * Review deck session: up to ten flashcards, only from banked topics,
 * shakiest first. The deck is dealt once when the session opens so
 * answering a card never reshuffles the rest.
 */
function ReviewDeck({
  progress,
  onExit,
  onFinish,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (results: { topicId: string; gotIt: boolean }[]) => void;
}) {
  const [deck] = useState(() => reviewDeck(progress, topics));
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [results, setResults] = useState<{ topicId: string; gotIt: boolean }[]>([]);
  const current = deck[index];

  if (!current) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Review deck</h2>
        <p className="lesson-text">Learn a topic first. Banked topics deal their flashcards here.</p>
      </main>
    );
  }

  const answer = (gotIt: boolean) => {
    const next = [...results, { topicId: current.topic.id, gotIt }];
    if (index + 1 >= deck.length) onFinish(next);
    else {
      setResults(next);
      setIndex(index + 1);
      setFlipped(false);
    }
  };

  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Review deck</h2>
      <p className="hint">
        Card {index + 1} of {deck.length} · {current.topic.short}
      </p>
      <button className="flashcard deck-card" onClick={() => setFlipped(!flipped)}>
        <span className="flashcard-label">{flipped ? 'Meaning' : 'Term · tap to flip'}</span>
        <span className="flashcard-text">{flipped ? current.card.back : current.card.front}</span>
      </button>
      {flipped && (
        <div className="button-row deck-actions">
          <button className="secondary deck-shaky" onClick={() => answer(false)}>
            Still shaky
          </button>
          <button className="primary deck-got" onClick={() => answer(true)}>
            Got it
          </button>
        </div>
      )}
    </main>
  );
}

function Checkpoint({
  unit,
  attempt = 0,
  onExit,
  onFinish,
  onWrong,
}: {
  unit: Unit;
  attempt?: number;
  onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const questions = useMemo(
    () =>
      unit.checkpointTopicIds.flatMap((id) => {
        const topic = topicById.get(id);
        if (!topic || topic.questions.length === 0) return [];
        const q = topic.questions[attempt % topic.questions.length];
        const shuffled = shuffleChoices(q.choices, q.answer, `${unit.id}-${attempt}-${q.q}`);
        return [{ topic, question: { ...q, choices: shuffled.choices, answer: shuffled.answer } }];
      }),
    [unit, attempt],
  );
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const current = questions[index];

  if (!current) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <p className="lesson-text">No checkpoint questions available for this level yet.</p>
      </main>
    );
  }
  const { topic, question } = current;
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Level {unit.level} checkpoint</h2>
      <p className="hint">Question {index + 1} of {questions.length} · {topic.short} · score {score}</p>
      <p className="lesson-text prompt">{question.q}</p>
      <div className="choices">
        {question.choices.map((choice, i) => (
          <button
            key={i}
            disabled={picked !== null}
            className={picked === null ? 'choice' : i === question.answer ? 'choice right' : i === picked ? 'choice wrong' : 'choice'}
            onClick={() => {
              setPicked(i);
              if (i === question.answer) setScore(score + 1);
              else onWrong(topic, question.q, choice, question.choices[question.answer], question.explanation);
            }}
          >
            {choice}
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text">{question.explanation}</p>
          <button
            className="primary"
            onClick={() => {
              if (index + 1 >= questions.length) onFinish(score, questions.length);
              else {
                setIndex(index + 1);
                setPicked(null);
              }
            }}
          >
            {index + 1 >= questions.length ? 'Finish checkpoint' : 'Next question'}
          </button>
        </div>
      )}
    </main>
  );
}


function QuizRunner({ title, items, onExit, onFinish, onWrong, timedMinutes }: {
  title: string;
  items: { topic: Topic; question: { q: string; choices: string[]; answer: number; explanation: string } }[];
  onExit: () => void;
  onFinish: (score: number, total: number, byCategory?: Record<string, { right: number; total: number }>) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
  timedMinutes?: number;
}) {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(timedMinutes ? timedMinutes * 60 : 0);
  const [answers, setAnswers] = useState<{ topic: Topic; correct: boolean }[]>([]);
  useEffect(() => {
    if (!timedMinutes) return;
    const t = setInterval(() => setSecondsLeft((v) => Math.max(0, v - 1)), 1000);
    return () => clearInterval(t);
  }, [timedMinutes]);
  const current = items[index];
  if (!current) return (<main className="page"><button className="link-button" onClick={onExit}>← Home</button><p className="lesson-text">Nothing to ask yet. Bank a topic first.</p></main>);
  const { topic, question } = current;
  const finish = (finalScore: number, finalAnswers: { topic: Topic; correct: boolean }[]) => {
    const byCategory: Record<string, { right: number; total: number }> = {};
    for (const a of finalAnswers) {
      const cat = topicTags[a.topic.id]?.ets ?? 'Other';
      byCategory[cat] = byCategory[cat] ?? { right: 0, total: 0 };
      byCategory[cat].total += 1;
      if (a.correct) byCategory[cat].right += 1;
    }
    onFinish(finalScore, items.length, byCategory);
  };
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>{title}</h2>
      <p className="hint">Question {index + 1} of {items.length} · {topic.short} · score {score}
        {timedMinutes ? ` · ${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')} left` : ''}</p>
      {timedMinutes && secondsLeft === 0 && <p className="banner">Time is up. Finish this question, then see your breakdown.</p>}
      <p className="lesson-text prompt">{question.q}</p>
      <div className="choices">
        {question.choices.map((choice, i) => (
          <button key={i} disabled={picked !== null}
            className={picked === null ? 'choice' : i === question.answer ? 'choice right' : i === picked ? 'choice wrong' : 'choice'}
            onClick={() => {
              setPicked(i);
              const correct = i === question.answer;
              if (correct) setScore(score + 1);
              else onWrong(topic, question.q, choice, question.choices[question.answer], question.explanation);
              setAnswers([...answers, { topic, correct }]);
            }}>{choice}</button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          {!timedMinutes && <p className="lesson-text">{question.explanation}</p>}
          {timedMinutes && <p className="hint">Explanations come after the simulation, like the real test.</p>}
          <button className="primary" onClick={() => {
            if (index + 1 >= items.length || (timedMinutes && secondsLeft === 0)) finish(score, answers);
            else { setIndex(index + 1); setPicked(null); }
          }}>{index + 1 >= items.length ? 'Finish' : 'Next question'}</button>
        </div>
      )}
    </main>
  );
}

function MixedRound({ progress, onExit, onFinish, onWrong }: {
  progress: Progress; onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const items = useMemo(() => mixedReviewTopics(progress, topics).flatMap((topic) => {
    const q = topic.questions[(progress.topics[topic.id]?.timesReviewed ?? 0) % topic.questions.length];
    if (!q) return [];
    const shuffled = shuffleChoices(q.choices, q.answer, `mixed-${todayISO()}-${q.q}`);
    return [{ topic, question: { ...q, choices: shuffled.choices, answer: shuffled.answer } }];
  }), [progress]);
  return <QuizRunner title="Mixed review" items={items} onExit={onExit} onFinish={onFinish} onWrong={onWrong} />;
}

function ErrorReview({ progress, onExit, onRetest }: {
  progress: Progress; onExit: () => void; onRetest: (id: string, correct: boolean) => void;
}) {
  const errors = progress.errors.filter((e) => !e.resolved);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const error = errors[Math.min(index, Math.max(errors.length - 1, 0))];
  if (!error) return (<main className="page"><button className="link-button" onClick={onExit}>← Home</button><h2>Error review</h2><p className="lesson-text">No unresolved mistakes. Clean log.</p></main>);
  const topic = topicById.get(error.topicId);
  const source = topic?.questions.find((q) => q.q === error.question);
  const pool = source ? source.choices : [error.correct, error.chosen];
  const choices = seededShuffle([...new Set(pool)], `error-${error.id}-${todayISO()}`);
  const laterDay = todayISO() > error.day;
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Error review</h2>
      <TrapsView progress={progress} />
      <p className="hint">{index + 1} of {errors.length} · {error.topicTitle} · missed {error.day}. {laterDay ? 'A correct answer today clears it.' : 'Same-day practice only; it clears on a correct re-answer on a later day.'}</p>
      <p className="lesson-text prompt">{error.question}</p>
      <div className="choices">
        {choices.map((choice) => (
          <button key={choice} disabled={picked !== null}
            className={picked === null ? 'choice' : choice === error.correct ? 'choice right' : choice === picked ? 'choice wrong' : 'choice'}
            onClick={() => { setPicked(choice); onRetest(error.id, choice === error.correct); }}>{choice}</button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text">{error.explanation}</p>
          <button className="primary" onClick={() => { setPicked(null); if (index + 1 >= errors.length) onExit(); else setIndex(index + 1); }}>
            {index + 1 >= errors.length ? 'Done' : 'Next mistake'}
          </button>
        </div>
      )}
    </main>
  );
}

function CodingPatterns({ progress, onExit, onDone }: {
  progress: Progress; onExit: () => void; onDone: (id: string) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const pattern = codingPatterns.find((p) => p.id === selected);
  if (!pattern) return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Coding patterns</h2>
      <p className="lesson-text">Write your pseudocode first, then compare against the model. Producing the loop is the interview skill; recognizing it is not enough.</p>
      <div className="chunk-list">
        {codingPatterns.map((p) => (
          <button key={p.id} className={progress.codingDone?.[p.id] ? 'chunk-row done' : 'chunk-row'}
            onClick={() => { setSelected(p.id); setDraft(''); setRevealed(false); }}>
            <span className="chunk-check">{progress.codingDone?.[p.id] ? '✓' : '○'}</span><span>{p.title}</span>
          </button>
        ))}
      </div>
    </main>
  );
  return (
    <main className="page">
      <button className="link-button" onClick={() => setSelected(null)}>← Patterns</button>
      <h2>{pattern.title}</h2>
      <p className="lesson-text prompt">{pattern.prompt}</p>
      <p className="hint">Hint: {pattern.hint}</p>
      <div className="answer-box">
        <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={10}
          placeholder="Write your pseudocode here, out loud in your head as you go…" aria-label="Your pseudocode" />
      </div>
      {!revealed ? (
        <button className="primary" disabled={draft.trim().split(/\s+/).length < 8} onClick={() => setRevealed(true)}>
          Compare with the model
        </button>
      ) : (
        <div className="reveal">
          <h4>Model solution</h4>
          <pre className="code-block">{pattern.model}</pre>
          <p className="lesson-text">{pattern.complexity}</p>
          <p className="hint">Compare honestly: same idea, same edge cases? Marking done is your judgment after a real attempt.</p>
          <button className="primary" onClick={() => { onDone(pattern.id); setSelected(null); }}>I wrote it and compared — done</button>
          <button className="secondary" onClick={() => setRevealed(false)}>Hide model and rewrite</button>
        </div>
      )}
    </main>
  );
}

function Simulation({ onExit, onFinish, onWrong }: {
  onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; byCategory?: Record<string, { right: number; total: number }> } | null>(null);
  const items = useMemo(() => {
    const pool = topics.filter((t) => topicTags[t.id]?.audience !== 'interview')
      .flatMap((topic) => topic.questions.map((q) => ({ topic, q })));
    return seededShuffle(pool, `simulation-${todayISO()}`).slice(0, 66).map(({ topic, q }) => {
      const shuffled = shuffleChoices(q.choices, q.answer, `sim-${q.q}`);
      return { topic, question: { ...q, choices: shuffled.choices, answer: shuffled.answer } };
    });
  }, []);
  if (result) return (
    <main className="page">
      <h2>Simulation result</h2>
      <p className="lesson-text">{result.score} of {result.total} correct. Misses are in your error log for later-day retesting.</p>
      {result.byCategory && Object.entries(result.byCategory).map(([cat, v]) => (
        <p key={cat} className="lesson-text">{cat}: {v.right} of {v.total}</p>
      ))}
      <button className="primary" onClick={() => onFinish(result.score, result.total)}>Back home</button>
    </main>
  );
  if (!started) return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>MFT simulation</h2>
      <p className="lesson-text">Sixty-six mixed questions in two hours, drawn from MFT material only, choices shuffled, explanations held until the end. Pacing is part of the test, so practice it like the test.</p>
      <button className="primary" onClick={() => setStarted(true)}>Start timed simulation</button>
    </main>
  );
  return <QuizRunner title="MFT simulation" items={items} timedMinutes={120} onExit={onExit}
    onFinish={(score, total, byCategory) => setResult({ score, total, byCategory })} onWrong={onWrong} />;
}
