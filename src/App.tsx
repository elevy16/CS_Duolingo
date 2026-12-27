import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { topics, topicById, units } from './data/curriculum';
import { audienceLabel, mftCurriculum, PATH_STAGES, topicTags, topicsForPath, type PathMode, type PathStage } from './data/tags';
import type { Card, Chunk, FlaggedQuestion, PlanFocus, PlanPhase, Progress, Topic } from './lib/types';
import {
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
  dueCodingReviews,
  gradeCodingReview,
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
  toggleFlaggedQuestion,
  toggleStillLearningCard,
  isStillLearning,
  dueStillLearningCards,
  recordStillLearningCards,
  clearStillLearningCards,
  dueFlaggedQuestions,
  answerFlaggedQuestion,
  isFlagged,
  claimQuestReward,
  dismissQuestCelebration,
  QUEST_DAYS_PER_FREEZE,
  QUEST_XP_BONUS,
  recordQuestActivity,
  saveProgress,
  streak,
  weakSpots,
  setMftDate,
  setInterviewDate,
  recordSeenQuestions,
  skipMftSetup,
  setStudyChunks,
  setPlanPhases,
  clearPlanPhases,
} from './lib/progress';
import { bufferLabel, countdownLabel, formatMftDate, interviewCountdownLabel, mftOnlyRemaining, planAnalytics, shouldShowMftSetup } from './lib/plan';
import { buildSimulation, questionId, simulationQuotas } from './lib/simulation';
import { diffDaysISO, fixAppliedPlan, planProposalMath, sanitizePlanPhases, type PlanProposal } from './lib/planPhases';
import { buildPlanTrail, buildSagaLayout, trailLinkPath } from './lib/planTrail';
import { questCompletionSummary, questJustCompleted, questStatus } from './lib/quest';
import { personalizePlan } from './lib/tutor';
import { VoiceFlashcard } from './components/VoiceFlashcard';
import { outcomeKnown, type CardOutcome } from './lib/flashcardVoice';
import type { DeckResult } from './lib/progress';
import { mftGapAdvice, type BehindHole } from './lib/mftGap';
import { AnswerBox } from './components/AnswerBox';
import { InlineCodeText, QuestionText } from './components/QuestionText';
import { promptConcepts, keyPointsForConcepts } from './lib/grading';
import { shuffleChoices, seededShuffle } from './lib/shuffle';
import { codingPatterns } from './data/coding';
import { twoMinuteVersions } from './data/twoMinute';
import { topicConnections } from './data/connections';
import { ChunkPlayer, FreeTextCheck, recallFlag, type FlagHandlers } from './components/ChunkPlayer';
import { StudyTools } from './components/StudyTools';
import { formatBuildStamp, requestUpdateCheck } from './lib/pwaUpdate';
import { ComeBackFlag } from './components/ComeBackFlag';
import { BossLevel, FakeStudent, Glossary, MockInterview, TrapsView } from './components/LearningModes';
import { bossLockReason, learnedTopics } from './lib/learningModes';
import { shortWhy } from './lib/topicPage';
import { jumpArrow, jumpDirection, type JumpDirection } from './lib/jumpPill';
import {
  CONFETTI_FRAMES,
  CONFETTI_PIECES,
  isConfettiMilestone,
  rankJustUp,
  type ConfettiSignals,
} from './lib/confetti';

type View =
  | { name: 'home' }
  | { name: 'topic'; topicId: string }
  | { name: 'chunk'; topicId: string; chunkId: string }
  | { name: 'review'; topicId: string; mixed?: boolean }
  | { name: 'checkpoint'; mode: PathMode; stageId: string }
  | { name: 'deck' }
  | { name: 'mixed' }
  | { name: 'errors' }
  | { name: 'flagged' }
  | { name: 'coding' }
  | { name: 'simulation' }
  | { name: 'mock' }
  | { name: 'boss' }
  | { name: 'fake-student' }
  | { name: 'glossary' }
  | { name: 'mft-curriculum' }
  | { name: 'traps' }
  | { name: 'plan' }
  | { name: 'two-minute' };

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
 * Lightweight canvas confetti, fired only for real milestones: a topic
 * banked, a checkpoint passed, the daily quest finished, a rank up, or a
 * mock interview completed. Never for an ordinary chunk — that gets a
 * subtle check/XP pop on its row. Skipped entirely when the user prefers
 * reduced motion.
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
    const pieces = Array.from({ length: CONFETTI_PIECES }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * canvas.height * 0.3,
      w: 4 + Math.random() * 4,
      h: 6 + Math.random() * 5,
      vy: 1.6 + Math.random() * 2.2,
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
      if (frame < CONFETTI_FRAMES) raf = requestAnimationFrame(tick);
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

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="menu-lock-icon" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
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
      // The old All path became the MFT Path, same MFT material in
      // ETS-weight order. Progress is shared across both paths.
      return saved === 'interview' || saved === 'mft' ? saved : 'mft';
    } catch {
      return 'mft';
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
  const [justFinishedChunkId, setJustFinishedChunkId] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingImport, setPendingImport] = useState<Progress | null>(null);
  const [importError, setImportError] = useState('');
  const fireConfetti = () => setConfettiBurst((b) => b + 1);
  const currentRef = useRef<HTMLButtonElement | null>(null);
  const [currentVisible, setCurrentVisible] = useState(true);
  const [currentDirection, setCurrentDirection] = useState<JumpDirection>('down');

  useEffect(() => saveProgress(progress), [progress]);
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const goFromMenu = (next: View) => {
    setMenuOpen(false);
    setCelebration('');
    setView(next);
  };

  const exportProgressFile = () => {
    const blob = new Blob([exportProgress(progress)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cs-duolingo-progress.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      setPendingImport(parseProgressImport(await file.text()));
      setImportError('');
    } catch (err) {
      setPendingImport(null);
      setImportError(err instanceof Error ? err.message : 'That file could not be read.');
    }
  };
  useEffect(() => window.scrollTo({ top: 0 }), [view]);

  const reviews = useMemo(() => dueReviews(progress, topics), [progress]);
  const weak = useMemo(() => weakSpots(progress, topics), [progress]);
  const pathTopics = useMemo(() => topicsForPath(topics, pathMode), [pathMode]);
  const current = useMemo(
    () => currentTopic(progress, pathTopics),
    [progress, pathTopics],
  );
  const mixed = useMemo(() => mixedReviewTopic(progress, topics), [progress]);
  const quest = useMemo(() => questStatus(progress, topics), [progress]);
  // Single gate for every celebration: confetti only when a real
  // milestone happened (see lib/confetti). Quest-finish and rank-up are
  // derived from the before/after progress so no call site can forget
  // them or fire for an ordinary chunk.
  const maybeConfetti = (prev: Progress, next: Progress, signals: ConfettiSignals = {}) => {
    if (
      isConfettiMilestone({
        ...signals,
        questFinished: questJustCompleted(prev, next, topics),
        rankUp: rankJustUp(rank(prev.xp).title, rank(next.xp).title),
      })
    ) {
      fireConfetti();
    }
  };
  // Quest complete pays its XP bonus and freeze progress once a day.
  useEffect(() => {
    if (quest.complete) {
      setProgress((p) => claimQuestReward(p, questStatus(p, topics).complete));
    }
  }, [quest.complete]);
  // The completion popup shows once a day, until dismissed.
  const questSummary = useMemo(
    () => (quest.complete ? questCompletionSummary(progress, topics) : null),
    [progress, quest.complete],
  );
  const showQuestPopup =
    quest.complete &&
    questSummary !== null &&
    !(progress.questCelebratedDays ?? []).includes(todayISO());
  const freezeProgress =
    (progress.questCompleteDays ?? []).length % QUEST_DAYS_PER_FREEZE;
  const questPopup = showQuestPopup && questSummary ? (
    <div className="quest-popup-backdrop" role="presentation">
      <div className="quest-popup" role="dialog" aria-modal="true" aria-label="Quest complete">
        <p className="quest-popup-title">🎉 Quest complete</p>
        <p className="quest-popup-reward">
          +{QUEST_XP_BONUS} XP bonus · ❄️ freeze progress{' '}
          {freezeProgress === 0 ? QUEST_DAYS_PER_FREEZE : freezeProgress}/
          {QUEST_DAYS_PER_FREEZE} quest days ({progress.streakFreezes} held)
        </p>
        <p className="quest-popup-line">
          {questSummary.chunksToday} chunks today
          {questSummary.extraChunks > 0
            ? `, ${questSummary.extraChunks} extra`
            : ''}
          {' · '}{questSummary.overallGreen} / {questSummary.totalChunks} green overall
          {progress.interviewDate && progress.interviewDate >= todayISO()
            ? ', more covered before your interview'
            : ''}
          .
        </p>
        <p className="quest-popup-line">{questSummary.recalcLine}</p>
        <button
          className="primary quest-popup-button"
          autoFocus
          onClick={() => setProgress((p) => dismissQuestCelebration(p))}
        >
          Keep going
        </button>
      </div>
    </div>
  ) : null;
  const hearts = heartsToday(progress);
  const totalSegments = topics.reduce((sum, t) => sum + t.chunks.length, 0);
  const doneSegments = topics.reduce((sum, t) => sum + chunksDoneCount(progress, t), 0);
  const banked = topics.filter((t) => progress.topics[t.id]?.bankedOn).length;

  useEffect(() => {
    const el = currentRef.current;
    if (!el || view.name !== 'home') return;
    // The pill hides while the current topic is on screen, and its
    // arrow points toward the topic: up when her place is above the
    // current scroll position, down when it is below. Recomputed on
    // scroll/resize (not just intersection crossings) so the arrow
    // flips the moment she scrolls past her place in either direction.
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const direction = jumpDirection(rect.top, rect.bottom, window.innerHeight);
      setCurrentVisible(direction === null);
      if (direction) setCurrentDirection(direction);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    // Start hidden until measured, so the pill never flashes over a
    // current topic that is already on screen.
    setCurrentVisible(true);
    update();
    const observer = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(schedule, { threshold: 0 })
      : null;
    observer?.observe(el);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [view, current, pathMode]);

  function finishChunk(topic: Topic, chunk: Chunk) {
    const wasDone = Boolean(progress.topics[topic.id]?.chunksDone[chunk.id]);
    const next = completeChunk(progress, topic, chunk.id);
    const topicComplete =
      !topic.chunks.every((c) => progress.topics[topic.id]?.chunksDone[c.id]) &&
      topic.chunks.every((c) => next.topics[topic.id]?.chunksDone[c.id]);
    setProgress(next);
    // Ordinary chunk: no confetti, just a subtle check/XP pop on its row.
    // Teach-back banks the topic for review but usually leaves the
    // interview chunk, so confetti waits until every chunk is green,
    // or the quest finished, or a new rank was crossed.
    setJustFinishedChunkId(wasDone ? null : chunk.id);
    if (!wasDone) {
      maybeConfetti(progress, next, {
        topicComplete,
        ordinaryChunk: true,
      });
    }
    // No banner for an ordinary chunk: the green row and count already say it.
    setCelebration(
      !wasDone && chunk.kind === 'teachback'
        ? `Topic banked. ${topic.short} joins your spaced-review queue tomorrow.`
        : '',
    );
    setView({ name: 'topic', topicId: topic.id });
  }

  const outcomeFor = (topic: Topic, chunk: Chunk) => ({
    onComplete: () => finishChunk(topic, chunk),
    onRightAnswer: () => { if (!progress.topics[topic.id]?.chunksDone[chunk.id]) setProgress((p) => ({ ...p, xp: p.xp + 5 })); },
    onFlashcardsSettled: (known: Card[], stillLearning: Card[]) => {
      setProgress((p) =>
        recordStillLearningCards(
          clearStillLearningCards(
            p,
            known.map((c) => ({ topicId: topic.id, front: c.front })),
          ),
          stillLearning.map((c) => ({
            topicId: topic.id,
            topicTitle: topic.title,
            front: c.front,
            back: c.back,
          })),
        ),
      );
    },
    onVoiceCards: () => {
      const next = recordQuestActivity(progress, 'speak');
      setProgress(next);
      maybeConfetti(progress, next);
    },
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

  const flagHandlers: FlagHandlers = {
    isFlagged: (topicId, question) => isFlagged(progress, topicId, question),
    onToggle: (snapshot) => setProgress((p) => toggleFlaggedQuestion(p, snapshot)),
    isCardFlagged: (topicId, front) => isStillLearning(progress, topicId, front),
    onToggleCard: (topic, card) =>
      setProgress((p) =>
        toggleStillLearningCard(p, {
          topicId: topic.id,
          topicTitle: topic.title,
          front: card.front,
          back: card.back,
        }),
      ),
  };
  const stillLearningCount = (progress.stillLearningCards ?? []).length;
  const dueStillLearning = dueStillLearningCards(progress);
  const dueFlagged = dueFlaggedQuestions(progress);
  const flaggedCount = (progress.flaggedQuestions ?? []).length;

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
          flags={flagHandlers}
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
          flags={flagHandlers}
          flagSource="review"
          onPass={() => {
            const graded = gradeReview(progress, topic, true);
            const next = view.mixed ? recordMixedReview(graded) : graded;
            setProgress(next);
            maybeConfetti(progress, next);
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
            maybeConfetti(progress, next);
            setCelebration(`${topic.short} is flagged as a weak spot and returns tomorrow. That is the system working.`);
            setView({ name: 'home' });
          }}
        >
          Bring it back tomorrow
        </button>
      </main>
    );
  }


  if (view.name === 'deck') {
    return (
      <ReviewDeck
        progress={progress}
        flags={flagHandlers}
        onExit={() => setView({ name: 'home' })}
        onFinish={(results) => {
          const next = gradeDeckSession(progress, results);
          setProgress(next);
          maybeConfetti(progress, next);
          const got = results.filter((r) => r.gotIt).length;
          setCelebration(
            results.length === 0
              ? ''
              : `Review deck done: ${got} of ${results.length} recalled. Cards still learning return tomorrow and keep returning until they stick.`,
          );
          setView({ name: 'home' });
        }}
      />
    );
  }

  if (view.name === 'checkpoint') {
    const stage = PATH_STAGES[view.mode].find((st) => st.id === view.stageId)!;
    const stageIndex = PATH_STAGES[view.mode].indexOf(stage);
    return (
      <Checkpoint
        flags={flagHandlers}
        stage={stage}
        stageIndex={stageIndex}
        attempt={(progress.checkpoints[stage.id]?.attempts ?? 0)}
        onExit={() => setView({ name: 'home' })}
        onFinish={(score, total) => {
          const passed = score / total >= 0.7;
          const prevCheckpoint = progress.checkpoints[stage.id] ?? { passed: false, best: 0, attempts: 0 };
          const next: Progress = {
            ...progress,
            xp: progress.xp + (passed && !prevCheckpoint.passed ? 30 : 0),
            checkpoints: {
              ...progress.checkpoints,
              [stage.id]: {
                passed: prevCheckpoint.passed || passed,
                best: Math.max(prevCheckpoint.best, score),
                attempts: prevCheckpoint.attempts + 1,
              },
            },
          };
          setProgress(next);
          // First pass only: re-passing a checkpoint is not a milestone.
          maybeConfetti(progress, next, {
            checkpointPassed: passed && !prevCheckpoint.passed,
          });
          setCelebration(
            passed
              ? `Checkpoint passed: ${score} of ${total}. ${stage.title} is genuinely yours.`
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
        {questPopup}
        <button className="link-button" onClick={() => setView({ name: 'home' })}>← Path</button>
        <h2 className="topic-title">{topic.title}</h2>
        <p className="tag-row">
          <span className="tag-chip">{topicTags[topic.id]?.ets}</span>
          <span className={`tag-chip audience-${topicTags[topic.id]?.audience ?? 'both'}`}>
            {audienceLabel(topicTags[topic.id]?.audience ?? 'both')}
          </span>
        </p>
        {celebration && <p className="banner celebration">{celebration}</p>}
        <p className="topic-why">{shortWhy(topic.id, topic.why)}</p>
        {(() => { const nxt = topic.chunks.find((c) => !done[c.id]); return nxt ? (
          <button className="primary topic-next" onClick={() => setView({ name: 'chunk', topicId: topic.id, chunkId: nxt.id })}>
            Next chunk: {nxt.title}
          </button>) : (
          <p className="banner celebration">Every chunk done. Reread any of them below, or let reviews bring them back.</p>
        ); })()}
        {topicTags[topic.id]?.audience === 'interview' && (
          <p className="hint interview-only-note">
            Interview only: this pattern is interview prep, not MFT material,
            so it stays off the MFT Path and its curriculum map.
          </p>
        )}
        {topicTags[topic.id]?.audience === 'mft' && (
          <p className="hint mft-only-note">
            MFT only: test material interviews rarely ask about, so it
            lives on the MFT Path.
          </p>
        )}
        {topicTags[topic.id]?.audience === 'both' && (
          <p className="hint">
            Both: this topic pays off in interviews and on the MFT, and
            progress here counts on both paths.
          </p>
        )}
        <div className="topic-chunks-head">
          <h3>Chunks</h3>
          <span className="hint">{topic.chunks.filter((c) => done[c.id]).length} of {topic.chunks.length} done</span>
        </div>
        <p className="hint">Tap any chunk to play or reread it.</p>
        <div className="chunk-list">
          {topic.chunks.map((chunk) => (
            <button
              key={chunk.id}
              className={
                done[chunk.id]
                  ? `chunk-row done${chunk.id === justFinishedChunkId ? ' just-done' : ''}`
                  : 'chunk-row'
              }
              onClick={() => {
                setCelebration('');
                setJustFinishedChunkId(null);
                setView({ name: 'chunk', topicId: topic.id, chunkId: chunk.id });
              }}
            >
              <span className="chunk-check">{done[chunk.id] ? '✓' : '○'}</span>
              <span>{chunk.title}</span>
              {chunk.id === justFinishedChunkId && (
                <span className="xp-pop" aria-label="10 XP earned">+10 XP</span>
              )}
              <span className={`tag-chip audience-${topicTags[topic.id]?.audience ?? 'both'} chunk-audience`}>
                {audienceLabel(topicTags[topic.id]?.audience ?? 'both')}
              </span>
              <span className="chunk-kind">{chunk.kind}</span>
            </button>
          ))}
        </div>
        <section className="topic-reference" aria-label="Topic reference">
          <details className="reference two-minute">
            <summary>The two-minute version</summary>
            <p className="hint">The elevator explanation: what you would say to an interviewer, or read the morning of the MFT.</p>
            <p className="lesson-text">{twoMinuteVersions[topic.id]}</p>
          </details>
          <details className="reference">
            <summary>Why this topic matters</summary>
            <p className="lesson-text">{topic.why}</p>
          </details>
          <details className="reference">
            <summary>Recap: story, definition, and example</summary>
            <p className="hint">This material is taught inside the learn chunks above. This is only a recap.</p>
            {topic.story.split(/\n\n+/).map((para, i) => (
              <p key={i} className="lesson-text">{para}</p>
            ))}
            <p className="lesson-text">{topic.definition}</p>
            <p className="lesson-text">{topic.example}</p>
          </details>
          <details className="reference">
            <summary>How this connects</summary>
            <TopicConnections topic={topic} progress={progress} onTopic={(topicId) => { setCelebration(''); setView({ name: 'topic', topicId }); }} />
          </details>
        </section>
      </main>
    );
  }


  if (view.name === 'mixed') {
    return <MixedRound progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onFinish={(score, total) => { const next = recordQuestActivity(recordMixedReview(progress), 'review'); setProgress(next); maybeConfetti(progress, next); setCelebration(`Mixed review done: ${score} of ${total} across five topics.`); setView({ name: 'home' }); }}
      onWrong={(topic,q,chosen,correct,explanation)=>setProgress((p)=>recordError(loseHeart(p),{topicId:topic.id,topicTitle:topic.title,question:q,chosen,correct,explanation,day:todayISO()}))} />;
  }
  if (view.name === 'flagged') {
    return <FlaggedReview progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onAnswer={(id, correct, stillFlagged) => { const next = answerFlaggedQuestion(progress, id, correct, stillFlagged); setProgress(next); maybeConfetti(progress, next); }}
      onFinish={(cleared, total) => {
        setCelebration(total === 0 ? '' : cleared === total
          ? 'Flagged questions cleared. Right and understood this time.'
          : `Flagged review done: ${cleared} of ${total} cleared. The rest come back tomorrow, no penalty.`);
        setView({ name: 'home' });
      }} />;
  }
  if (view.name === 'errors') {
    return <ErrorReview progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onRetest={(id, correct) => setProgress((p) => recordErrorRetest(p, id, correct))} />;
  }
  if (view.name === 'coding') {
    return <CodingPatterns progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onDone={(id) => setProgress((p) => recordCoding(p, id))}
      onGrade={(id, passed) => { const next = gradeCodingReview(progress, id, passed); setProgress(next); maybeConfetti(progress, next); }} />;
  }
  if (view.name === 'mock') {
    return <MockInterview progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onFinish={(patternId, rubricDone) => { const next = recordMockInterview(progress, patternId); setProgress(next); maybeConfetti(progress, next, { mockComplete: true }); setCelebration(`Mock interview done. Rubric: ${rubricDone} of 6 honestly checked. `); setView({ name: 'home' }); }} />;
  }
  if (view.name === 'boss') {
    return <BossLevel progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onFinish={(score, total) => { const next = recordBoss(progress, score, total); setProgress(next); maybeConfetti(progress, next); setCelebration(`Boss level complete: ${score} of ${total}, only from topics you have learned.`); setView({ name: 'home' }); }}
      onWrong={(topic,q,chosen,correct,explanation,patternId)=>setProgress((p)=>recordError(loseHeart(p),{topicId:topic.id,topicTitle:topic.title,question:q,chosen,correct,explanation,patternId,day:todayISO()}))} />;
  }
  if (view.name === 'fake-student') {
    return <FakeStudent progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onFinish={(topicId) => { const next = recordFakeStudent(progress, topicId); setProgress(next); maybeConfetti(progress, next); setCelebration('Lesson taught. Explaining it is how it sticks.'); setView({ name: 'home' }); }} />;
  }
  if (view.name === 'glossary') {
    return <Glossary progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })} />;
  }
  if (view.name === 'mft-curriculum') {
    return (
      <MftCurriculum
        progress={progress}
        onExit={() => setView({ name: 'home' })}
        onTopic={(topicId) => { setCelebration(''); setView({ name: 'topic', topicId }); }}
      />
    );
  }
  if (view.name === 'traps') {
    return (
      <main className="page">
        <button className="link-button" onClick={() => setView({ name: 'home' })}>← Home</button>
        <h2>Error patterns</h2>
        <p className="lesson-text">
          Your misses, grouped into named traps. A pattern clears only when
          you re-answer its questions correctly on a later day.
        </p>
        <TrapsView progress={progress} />
        {progress.errors.some((e) => !e.resolved) && (
          <button className="primary" onClick={() => setView({ name: 'errors' })}>
            Retest open errors
          </button>
        )}
      </main>
    );
  }
  if (view.name === 'plan') {
    return (
      <YourPlan
        progress={progress}
        onExit={() => setView({ name: 'home' })}
        onSetDate={(date) => { setProgress((p) => setMftDate(p, date)); setCelebration(date ? `MFT date saved. ${countdownLabel(setMftDate(progress, date)) ?? ''}` : 'MFT date cleared. No clock running.'); }}
        onSetInterviewDate={(date) => { setProgress((p) => setInterviewDate(p, date)); setCelebration(date ? `Interview date saved. ${interviewCountdownLabel(setInterviewDate(progress, date)) ?? ''}` : 'Interview date cleared. No clock running.'); }}
        onSetEffort={(chunks) => setProgress((p) => setStudyChunks(p, chunks))}
        onApplyPlan={(phases, explanation) => {
          setProgress((p) => setPlanPhases(p, phases, explanation));
          setCelebration('Personalized plan applied. Today\'s quest now follows your phases.');
        }}
        onClearPlan={() => {
          setProgress((p) => clearPlanPhases(p));
          setCelebration('Back to the default plan.');
        }}
      />
    );
  }
  if (view.name === 'two-minute') {
    return <TwoMinuteSheet progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onTopic={(topicId) => { setCelebration(''); setView({ name: 'topic', topicId }); }} />;
  }
  if (view.name === 'simulation') {
    return <Simulation progress={progress} flags={flagHandlers} onExit={() => setView({ name: 'home' })}
      onFinish={(score,total,seenIds) => { setProgress((p)=>recordSeenQuestions(recordSimulation(p), seenIds)); setCelebration(`Simulation complete: ${score} of ${total}. Category breakdown was shown at the end.`); setView({ name: 'home' }); }}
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
      <span className={`tag-chip audience-${topicTags[topic.id]?.audience ?? 'both'} topic-audience`}>
        {audienceLabel(topicTags[topic.id]?.audience ?? 'both')}
      </span>
      {progress.topics[topic.id]?.bankedOn && <span className="banked">banked</span>}
    </button>
  );

  const checkpointNode = (stage: PathStage) => {
    const checkpoint = progress.checkpoints[stage.id];
    const legacy = stage.legacyCheckpointId
      ? progress.checkpoints[stage.legacyCheckpointId]
      : undefined;
    const passed = Boolean(checkpoint?.passed || legacy?.passed);
    const best = Math.max(checkpoint?.best ?? 0, legacy?.best ?? 0);
    const stageTopics = stage.topicIds
      .map((id) => topicById.get(id))
      .filter((t): t is Topic => Boolean(t));
    // A passed checkpoint stays passed, including passes earned under
    // the old level keys before paths existed.
    const unlocked =
      passed || stageTopics.every((t) => isTopicComplete(progress, t));
    return (
      <button
        className={
          passed
            ? 'checkpoint-node passed'
            : unlocked
              ? 'checkpoint-node available'
              : 'checkpoint-node locked'
        }
        disabled={!unlocked}
        onClick={() => setView({ name: 'checkpoint', mode: pathMode, stageId: stage.id })}
      >
        <span className="checkpoint-badge"><TrophyIcon /></span>
        <span>
          {passed
            ? `Checkpoint passed (${best} best)`
            : unlocked
              ? 'Checkpoint: mixed quiz across this stage'
              : 'Checkpoint unlocks when every topic in this stage is complete'}
        </span>
      </button>
    );
  };

  return (
    <main className="page home-page">
      <Confetti burst={confettiBurst} />
      {questPopup}
      <header className="app-header">
        <div className="menu-wrap">
          <button
            className="menu-button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span aria-hidden="true">☰</span>
          </button>
          {menuOpen && (
            <>
              <button
                className="menu-backdrop"
                aria-label="Close menu"
                onClick={() => setMenuOpen(false)}
              />
              <nav className="menu-panel" role="menu" aria-label="App menu">
                <p className="menu-group-label menu-group-study">Study</p>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'plan' })}>
                  <span className="menu-item-main">Your plan</span>
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'mft-curriculum' })}>
                  <span className="menu-item-main">MFT Curriculum</span>
                </button>
                <button
                  role="menuitem"
                  className={banked === 0 && stillLearningCount === 0 ? 'menu-item menu-item-locked' : 'menu-item'}
                  disabled={banked === 0 && stillLearningCount === 0}
                  onClick={() => goFromMenu({ name: 'deck' })}
                >
                  <span className="menu-item-title">
                    {banked === 0 && stillLearningCount === 0 && <LockIcon />}
                    <span className="menu-item-main">Review deck</span>
                  </span>
                  {banked === 0 && stillLearningCount === 0 ? (
                    <span className="menu-item-sub">Bank a topic to unlock</span>
                  ) : stillLearningCount > 0 ? (
                    <span className="menu-item-sub">
                      {stillLearningCount} still learning
                      {dueStillLearning.length > 0 ? ` · ${dueStillLearning.length} due` : ' · back tomorrow'}
                    </span>
                  ) : null}
                </button>
                {flaggedCount > 0 && (
                  <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'flagged' })}>
                    <span className="menu-item-main">Come back to this</span>
                    <span className="menu-item-sub">{dueFlagged.length > 0 ? `${dueFlagged.length} due` : `${flaggedCount} flagged`}</span>
                  </button>
                )}
                <p className="menu-group-label menu-group-practice">Practice</p>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'mock' })}>
                  <span className="menu-item-main">Mock interview</span>
                </button>
                <button
                  role="menuitem"
                  className={bossLockReason(progress, topics) !== null ? 'menu-item menu-item-locked' : 'menu-item'}
                  disabled={bossLockReason(progress, topics) !== null}
                  onClick={() => goFromMenu({ name: 'boss' })}
                >
                  <span className="menu-item-title">
                    {bossLockReason(progress, topics) && <LockIcon />}
                    <span className="menu-item-main">Boss level</span>
                  </span>
                  {bossLockReason(progress, topics) && (
                    <span className="menu-item-sub">Bank 4 topics to unlock · {learnedTopics(progress, topics).length}/4</span>
                  )}
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'fake-student' })}>
                  <span className="menu-item-main">Teach a fake student</span>
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'coding' })}>
                  <span className="menu-item-main">Coding patterns</span>
                  {dueCodingReviews(progress).length > 0 && (
                    <span className="menu-item-sub">{dueCodingReviews(progress).length} due</span>
                  )}
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'simulation' })}>
                  <span className="menu-item-main">MFT simulation</span>
                  <span className="menu-item-sub">66 questions · 2 hours</span>
                </button>
                <p className="menu-group-label menu-group-reference">Reference</p>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'two-minute' })}>
                  <span className="menu-item-main">Two-minute versions</span>
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'glossary' })}>
                  <span className="menu-item-main">Glossary</span>
                </button>
                <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'traps' })}>
                  <span className="menu-item-main">Error patterns</span>
                </button>
                {progress.errors.some((e) => !e.resolved) && (
                  <button role="menuitem" className="menu-item" onClick={() => goFromMenu({ name: 'errors' })}>
                    <span className="menu-item-main">Error review</span>
                    <span className="menu-item-sub">{progress.errors.filter((e) => !e.resolved).length} to retest</span>
                  </button>
                )}
                <p className="menu-group-label menu-group-settings">Settings</p>
                <div className="menu-settings-row">
                  <button
                    role="menuitem"
                    className="menu-item menu-item-small"
                    onClick={() => { setMenuOpen(false); exportProgressFile(); }}
                  >
                    Export progress
                  </button>
                  <label role="menuitem" className="menu-item menu-item-small menu-import">
                    Import progress
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="import-input"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        setMenuOpen(false);
                        await handleImportFile(file);
                      }}
                    />
                  </label>
                </div>
                <div className="menu-settings-row">
                  <button
                    role="menuitem"
                    className="menu-item menu-item-small"
                    onClick={() => { setMenuOpen(false); requestUpdateCheck(); }}
                  >
                    Check for updates
                  </button>
                </div>
                <p className="menu-version">Version {formatBuildStamp(__BUILD_ID__)}</p>
              </nav>
            </>
          )}
        </div>
        <h1>CS Duolingo</h1>
        <div className="header-controls">
          <div className="path-toggle" role="tablist" aria-label="Learning path">
            {(
              [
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
        </div>
      </header>

      {celebration && <p className="banner celebration">{celebration}</p>}

      {shouldShowMftSetup(progress, topics) && (
        <MftSetupCard
          onSave={(date) => { setProgress((p) => setMftDate(p, date)); setCelebration(`MFT date saved. ${countdownLabel(setMftDate(progress, date)) ?? ''}`); }}
          onSkip={() => setProgress((p) => skipMftSetup(p))}
        />
      )}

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
            <p className="quest-progress-line">
              <strong>{quest.chunksToday} chunk{quest.chunksToday === 1 ? '' : 's'} today</strong>
              {' · '}{quest.overallGreen} / {quest.totalChunks} green overall
            </p>
            <div className="quest-parts">
              {quest.parts.map((part) => (
                <div className="quest-part" key={part.id}>
                  <div className="quest-part-head">
                    <span className="quest-part-label">
                      {part.complete && part.target > 0 ? '✓ ' : ''}{part.label}
                    </span>
                    <span className="quest-part-count">
                      {part.target === 0 ? part.detail : `${part.done} / ${part.target} ${part.detail}`}
                    </span>
                  </div>
                  <div
                    className="quest-part-bar"
                    role="progressbar"
                    aria-label={`${part.label}: ${part.done} of ${part.target}`}
                    aria-valuenow={Math.min(part.done, part.target)}
                    aria-valuemax={part.target}
                  >
                    <span
                      className={part.complete ? 'quest-part-fill filled' : 'quest-part-fill'}
                      style={{ width: `${part.target === 0 ? 100 : Math.min(100, (part.done / part.target) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {quest.complete && <p className="quest-complete">Quest complete ✓</p>}
            {quest.restDay && <p className="quest-phase">Rest day. Nothing owed.</p>}
            <PlanTrailView progress={progress} compact onOpenPlan={() => setView({ name: 'plan' })} />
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
              {reviews.length > 0 ? (
                <button className="secondary dashboard-chip" aria-label={`Review due: ${reviews[0].topic.short}`} onClick={() => setView({ name: 'review', topicId: reviews[0].topic.id })}>
                  <span className="button-main">Review</span>
                  <span className="button-sub">{reviews[0].topic.short}</span>
                </button>
              ) : dueStillLearning.length > 0 ? (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'deck' })}>
                  <span className="button-main">Review</span>
                  <span className="button-sub">Still learning · {dueStillLearning.length} due</span>
                </button>
              ) : dueFlagged.length > 0 ? (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'flagged' })}>
                  <span className="button-main">Review</span>
                  <span className="button-sub">Come back · {dueFlagged.length} due</span>
                </button>
              ) : dueCodingReviews(progress).length > 0 ? (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'coding' })}>
                  <span className="button-main">Review</span>
                  <span className="button-sub">{codingPatterns.find((cp) => cp.id === dueCodingReviews(progress)[0].patternId)?.title ?? 'Pattern due'}</span>
                </button>
              ) : (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'deck' })}>
                  <span className="button-main">Review</span>
                  <span className="button-sub">Flashcards</span>
                </button>
              )}
              {mixed ? (
                <button className="secondary dashboard-chip" onClick={() => setView({ name: 'mixed' })}>
                  <span className="button-main">Mixed</span>
                  <span className="button-sub">5 topics</span>
                </button>
              ) : (
                <button className="secondary dashboard-chip" disabled>
                  <span className="button-main">Mixed</span>
                  <span className="button-sub">Bank a topic first</span>
                </button>
              )}
              <button className="secondary dashboard-chip" aria-label="Mock interview" onClick={() => setView({ name: 'mock' })}>
                <span className="button-main">Mock</span>
                <span className="button-sub">Say it out loud</span>
              </button>
            </div>
          </div>
        </section>

        {(reviews.length > 0 || weak.length > 0 || flaggedCount > 0 || stillLearningCount > 0) && (
          <section className="review-section">
            <h3>Review</h3>
            <p className="hint">Shakiest first, up to three.</p>
            <div className="chunk-list">
              {flaggedCount > 0 && (
                <button className="chunk-row" onClick={() => setView({ name: 'flagged' })}>
                  <span>Come back to this</span>
                  <span className="chunk-kind">{dueFlagged.length > 0 ? `${dueFlagged.length} flagged · due` : `${flaggedCount} flagged · tomorrow`}</span>
                </button>
              )}
              {stillLearningCount > 0 && (
                <button className="chunk-row" onClick={() => setView({ name: 'deck' })}>
                  <span>Still learning cards</span>
                  <span className="chunk-kind">
                    {dueStillLearning.length > 0
                      ? `${dueStillLearning.length} of ${stillLearningCount} due today`
                      : `${stillLearningCount} back tomorrow`}
                  </span>
                </button>
              )}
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
          <p className="path-intro-line">
            {pathMode === 'interview'
              ? 'Learn the topics interviews actually ask about, and practice saying them out loud.'
              : 'Cover the whole ETS test, in the order and weight it is tested.'}
          </p>
          {PATH_STAGES[pathMode].map((stage, stageIndex) => {
            const stageTopics = stage.topicIds
              .map((id) => topicById.get(id))
              .filter((t): t is Topic => Boolean(t));
            return (
              <section key={stage.id} className="unit">
                <div className="unit-banner" style={{ background: stage.color }}>
                  <h3>Stage {stageIndex + 1}: {stage.title}</h3>
                  <p>{stage.tagline}</p>
                </div>
                <div className="path">
                  {stageTopics.map((topic, i) => topicNode(topic, i, stage.color))}
                  {checkpointNode(stage)}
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
              <button className="secondary" onClick={exportProgressFile}>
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
                    await handleImportFile(file);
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
                        <strong>{error.topicTitle}:</strong>
                      </p>
                      <QuestionText text={error.question} />
                      <p className="hint">You chose: <InlineCodeText text={error.chosen} /> · Correct: <InlineCodeText text={error.correct} /></p>
                      <p className="lesson-text"><InlineCodeText text={error.explanation} /></p>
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
              definitions before examples, a matching game, flashcards,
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
          {jumpArrow(currentDirection)} Jump to {current.short}
        </button>
      )}
    </main>
  );
}


/**
 * MFT Curriculum: a coverage map, not a learning path. ETS categories in
 * test-weight order with banked/chunk progress per category, so the final
 * week can be walked like a checklist. Interview-only topics are excluded.
 * Tapping a topic opens its normal topic page; progress is the same store
 * the paths use, so green here is green everywhere.
 */
function MftCurriculum({
  progress,
  onExit,
  onTopic,
}: {
  progress: Progress;
  onExit: () => void;
  onTopic: (topicId: string) => void;
}) {
  const groups = mftCurriculum(topics).map((group) => {
    const bankedCount = group.topics.filter((t) => progress.topics[t.id]?.bankedOn).length;
    const chunksTotal = group.topics.reduce((n, t) => n + t.chunks.length, 0);
    const chunksDone = group.topics.reduce((n, t) => n + chunksDoneCount(progress, t), 0);
    return { ...group, bankedCount, chunksTotal, chunksDone, pct: chunksTotal ? chunksDone / chunksTotal : 0 };
  });
  const totalTopics = groups.reduce((n, g) => n + g.topics.length, 0);
  const totalBanked = groups.reduce((n, g) => n + g.bankedCount, 0);
  const totalChunks = groups.reduce((n, g) => n + g.chunksTotal, 0);
  const doneChunks = groups.reduce((n, g) => n + g.chunksDone, 0);
  // Path position: she learns in path order, so a least-covered category
  // early on is just later material. Only holes BEHIND her position, a
  // mostly-done path, or final-week triage earn gap advice.
  const mftTopics = topicsForPath(topics, 'mft');
  const current = currentTopic(progress, mftTopics);
  const currentIndex = current ? mftTopics.findIndex((t) => t.id === current.id) : mftTopics.length;
  const behindHoles: BehindHole[] = mftTopics
    .slice(0, currentIndex)
    .flatMap((t): BehindHole[] => {
      const tp = progress.topics[t.id];
      if (tp?.shaky) return [{ topicTitle: t.short, category: topicTags[t.id].ets, kind: 'shaky' }];
      if (!isTopicComplete(progress, t)) {
        return [{ topicTitle: t.short, category: topicTags[t.id].ets, kind: 'skipped' }];
      }
      return [];
    });
  const advice = mftGapAdvice({
    groups,
    overallPct: totalChunks ? doneChunks / totalChunks : 0,
    bankedTopics: totalBanked,
    totalTopics,
    daysLeft: progress.mftDate ? Math.round((new Date(progress.mftDate).getTime() - new Date(todayISO()).getTime()) / 86400000) : null,
    behindHoles,
    currentTopicTitle: current?.short ?? null,
  });
  const openCategory = advice.kind === 'gap' ? advice.category : groups[0]?.category;
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>MFT Curriculum</h2>
      <p className="lesson-text">
        Coverage map, heaviest category first. Learn on the MFT Path; use
        this as a checklist near the test. Interview-only topics are not
        MFT material and never appear here. {totalBanked} of {totalTopics} topics banked.
      </p>
      <p className="banner weakest-category">{advice.message}</p>
      <div className="mft-curriculum">
        {groups.map((group) => (
          <details key={group.category} className="mft-category" open={openCategory === group.category}>
            <summary className="mft-category-summary">
              <span className="mft-category-head">
                <span className="mft-category-name">{group.category}</span>
                <span className="mft-category-weight">{group.weight}</span>
              </span>
              <span className="mft-category-counts">
                {group.bankedCount}/{group.topics.length} topics banked · {group.chunksDone}/{group.chunksTotal} chunks
              </span>
              <span
                className="mft-progress"
                role="progressbar"
                aria-label={`${group.category} progress`}
                aria-valuenow={Math.round(group.pct * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span className="mft-progress-fill" style={{ width: `${Math.round(group.pct * 100)}%` }} />
              </span>
            </summary>
            <div className="chunk-list mft-topic-list">
              {group.topics.map((topic) => {
                const done = chunksDoneCount(progress, topic);
                const bankedTopic = Boolean(progress.topics[topic.id]?.bankedOn);
                return (
                  <button key={topic.id} className={bankedTopic ? 'chunk-row done' : 'chunk-row'} onClick={() => onTopic(topic.id)}>
                    <span className="chunk-check">{bankedTopic ? '✓' : done > 0 ? '◐' : '○'}</span>
                    <span>{topic.title}</span>
                    <span className={`tag-chip audience-${topicTags[topic.id]?.audience ?? 'both'} chunk-audience`}>
                      {audienceLabel(topicTags[topic.id]?.audience ?? 'both')}
                    </span>
                    <span className="chunk-kind">{done}/{topic.chunks.length} chunks</span>
                  </button>
                );
              })}
            </div>
          </details>
        ))}
      </div>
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
  flags,
}: {
  progress: Progress;
  onExit: () => void;
  onFinish: (results: DeckResult[]) => void;
  flags?: FlagHandlers;
}) {
  const [deck] = useState(() => reviewDeck(progress, topics));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<DeckResult[]>([]);
  const current = deck[index];

  const stillTotal = (progress.stillLearningCards ?? []).length;
  const stillDue = dueStillLearningCards(progress).length;
  if (!current) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Review deck</h2>
        <p className="lesson-text">
          {stillTotal > 0
            ? `${stillTotal} card${stillTotal === 1 ? '' : 's'} still learning, back tomorrow. Nothing is dropped.`
            : 'Learn a topic first. Banked topics deal their flashcards here.'}
        </p>
      </main>
    );
  }

  const answer = (outcome: CardOutcome) => {
    const next = [
      ...results,
      {
        topicId: current.topic.id,
        topicTitle: current.topic.title,
        front: current.card.front,
        back: current.card.back,
        gotIt: outcomeKnown(outcome),
        outcome,
      },
    ];
    if (index + 1 >= deck.length) onFinish(next);
    else {
      setResults(next);
      setIndex(index + 1);
    }
  };

  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Review deck</h2>
      <p className="hint">
        Card {index + 1} of {deck.length} · {current.topic.short}
        {stillTotal > 0
          ? ` · ${stillTotal} still learning (${stillDue} due today), they keep returning until recalled`
          : ''}
      </p>
      <VoiceFlashcard
        key={index}
        topicTitle={current.topic.title}
        card={current.card}
        gotLabel="Got it"
        shakyLabel="Still shaky"
        shakyFirst
        onOutcome={answer}
      />
      <StudyTools
        topicTitle={current.topic.title}
        chunkTitle="Review deck"
        prompt={`What does "${current.card.front}" mean?`}
        context={`Term: ${current.card.front}. Meaning: ${current.card.back}`}
        placeholder="Ask about this card…"
        flag={
          flags
            ? {
                flagged: flags.isCardFlagged(current.topic.id, current.card.front),
                flaggedLabel: 'Still learning · back tomorrow',
                onToggle: () => flags.onToggleCard(current.topic, current.card),
              }
            : undefined
        }
      />
    </main>
  );
}

function Checkpoint({
  stage,
  stageIndex,
  attempt = 0,
  onExit,
  onFinish,
  onWrong,
  flags,
}: {
  stage: PathStage;
  stageIndex: number;
  attempt?: number;
  flags?: FlagHandlers;
  onExit: () => void;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const questions = useMemo(
    () =>
      stage.topicIds
        .filter((_, i) => stage.topicIds.length <= 10 || i % Math.ceil(stage.topicIds.length / 10) === 0)
        .slice(0, 10)
        .flatMap((id) => {
          const topic = topicById.get(id);
          if (!topic || topic.questions.length === 0) return [];
          const q = topic.questions[attempt % topic.questions.length];
          const shuffled = shuffleChoices(q.choices, q.answer, `${stage.id}-${attempt}-${q.q}`);
          return [{ topic, question: { ...q, choices: shuffled.choices, answer: shuffled.answer } }];
        }),
    [stage, attempt],
  );
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const current = questions[index];

  if (!current) {
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <p className="lesson-text">No checkpoint questions available for this stage yet.</p>
      </main>
    );
  }
  const { topic, question } = current;
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Stage {stageIndex + 1} checkpoint: {stage.title}</h2>
      <p className="hint">Question {index + 1} of {questions.length} · {topic.short} · score {score}</p>
      {flags && (
        <ComeBackFlag
          flagged={flags.isFlagged(topic.id, question.q)}
          onToggle={() =>
            flags.onToggle({
              topicId: topic.id,
              topicTitle: topic.title,
              question: question.q,
              choices: question.choices,
              correct: question.choices[question.answer],
              explanation: question.explanation,
              source: 'checkpoint',
            })
          }
        />
      )}
      <QuestionText text={question.q} />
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
            <InlineCodeText text={choice} />
          </button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text"><InlineCodeText text={question.explanation} /></p>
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
      <StudyTools
        topicTitle={topic.title}
        chunkTitle="Checkpoint"
        prompt={question.q}
        context={
          picked !== null
            ? `Question: ${question.q} Correct answer: ${question.choices[question.answer]}. ${question.explanation}`
            : `Question: ${question.q} Choices: ${question.choices.join(' | ')}. Do not reveal the answer unless asked directly; help her think it through.`
        }
        placeholder="Ask about this question…"
      />
    </main>
  );
}


function QuizRunner({ title, items, onExit, onFinish, onWrong, timedMinutes, flags, flagSource = 'mixed' }: {
  title: string;
  items: { topic: Topic; question: { q: string; choices: string[]; answer: number; explanation: string } }[];
  onExit: () => void;
  onFinish: (score: number, total: number, byCategory?: Record<string, { right: number; total: number }>) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
  timedMinutes?: number;
  flags?: FlagHandlers;
  flagSource?: FlaggedQuestion['source'];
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
      <StudyTools
        topicTitle={topic.title}
        chunkTitle={title}
        prompt={question.q}
        context={
          picked !== null && !timedMinutes
            ? `Question: ${question.q} Correct answer: ${question.choices[question.answer]}. ${question.explanation}`
            : `Question: ${question.q} Choices: ${question.choices.join(' | ')}. Do not reveal the answer unless asked directly; help her think it through.`
        }
        placeholder="Ask about this question…"
        ask={!timedMinutes}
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
                    source: flagSource,
                  }),
              }
            : undefined
        }
      />
      <QuestionText text={question.q} />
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
            }}><InlineCodeText text={choice} /></button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          {!timedMinutes && <p className="lesson-text"><InlineCodeText text={question.explanation} /></p>}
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

function MixedRound({ progress, onExit, onFinish, onWrong, flags }: {
  progress: Progress; onExit: () => void; flags?: FlagHandlers;
  onFinish: (score: number, total: number) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const items = useMemo(() => mixedReviewTopics(progress, topics).flatMap((topic) => {
    const q = topic.questions[(progress.topics[topic.id]?.timesReviewed ?? 0) % topic.questions.length];
    if (!q) return [];
    const shuffled = shuffleChoices(q.choices, q.answer, `mixed-${todayISO()}-${q.q}`);
    return [{ topic, question: { ...q, choices: shuffled.choices, answer: shuffled.answer } }];
  }), [progress]);
  return <QuizRunner title="Mixed review" items={items} onExit={onExit} onFinish={onFinish} onWrong={onWrong} flags={flags} flagSource="mixed" />;
}

function ErrorReview({ progress, onExit, onRetest, flags }: {
  progress: Progress; onExit: () => void; onRetest: (id: string, correct: boolean) => void;
  flags?: FlagHandlers;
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
      <StudyTools
        topicTitle={error.topicTitle}
        chunkTitle="Error review"
        prompt={error.question}
        context={
          picked !== null
            ? `Question: ${error.question} Correct answer: ${error.correct}. ${error.explanation}`
            : `Question: ${error.question} Choices: ${choices.join(' | ')}. Do not reveal the answer unless asked directly; help her think it through.`
        }
        placeholder="Ask about this question…"
        flag={
          flags && topic
            ? {
                flagged: flags.isFlagged(error.topicId, error.question),
                onToggle: () =>
                  flags.onToggle({
                    topicId: error.topicId,
                    topicTitle: error.topicTitle,
                    question: error.question,
                    choices: pool,
                    correct: error.correct,
                    explanation: error.explanation,
                    source: 'error',
                  }),
              }
            : undefined
        }
      />
      <QuestionText text={error.question} />
      <div className="choices">
        {choices.map((choice) => (
          <button key={choice} disabled={picked !== null}
            className={picked === null ? 'choice' : choice === error.correct ? 'choice right' : choice === picked ? 'choice wrong' : 'choice'}
            onClick={() => { setPicked(choice); onRetest(error.id, choice === error.correct); }}><InlineCodeText text={choice} /></button>
        ))}
      </div>
      {picked !== null && (
        <div className="reveal">
          <p className="lesson-text"><InlineCodeText text={error.explanation} /></p>
          <button className="primary" onClick={() => { setPicked(null); if (index + 1 >= errors.length) onExit(); else setIndex(index + 1); }}>
            {index + 1 >= errors.length ? 'Done' : 'Next mistake'}
          </button>
        </div>
      )}
    </main>
  );
}

/**
 * Review for questions flagged "come back to this". The queue is a
 * snapshot taken on entry, so clearing one never shifts the next.
 * A question clears only when answered correctly with the bookmark
 * off; right-but-still-flagged and wrong both return tomorrow.
 * No hearts are lost here, ever.
 */
function FlaggedReview({ progress, onExit, onAnswer, onFinish, flags }: {
  progress: Progress;
  onExit: () => void;
  flags?: FlagHandlers;
  onAnswer: (id: string, correct: boolean, stillFlagged: boolean) => void;
  onFinish: (cleared: number, total: number) => void;
}) {
  const [queue] = useState<FlaggedQuestion[]>(() => dueFlaggedQuestions(progress));
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [keepFlagged, setKeepFlagged] = useState(true);
  const [cleared, setCleared] = useState(0);
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [recallCorrect, setRecallCorrect] = useState<boolean | null>(null);
  const entry = queue[index];
  if (!entry) {
    const waiting = (progress.flaggedQuestions ?? []).length;
    return (
      <main className="page">
        <button className="link-button" onClick={onExit}>← Home</button>
        <h2>Come back to this</h2>
        <p className="lesson-text">
          {waiting > 0
            ? `Nothing due today. ${waiting} flagged question${waiting === 1 ? '' : 's'} come${waiting === 1 ? 's' : ''} back tomorrow.`
            : 'No flagged questions. When an answer is right but the understanding feels shaky, tap the bookmark on the question and it will return here tomorrow.'}
        </p>
      </main>
    );
  }
  const choices = seededShuffle([...new Set(entry.choices)], `flagged-${entry.id}-${todayISO()}`);
  const isRecall = entry.kind === 'recall' || entry.choices.length === 0;
  const correct = isRecall ? recallCorrect === true : picked === entry.correct;
  const answered = isRecall ? recallCorrect !== null : picked !== null;
  const willClear = correct && !keepFlagged;
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Come back to this</h2>
      <p className="hint">
        {index + 1} of {queue.length} · {entry.topicTitle} · flagged {entry.flaggedOn}.
        Answer it, and leave the bookmark on if it still feels shaky. It clears
        only when you get it right with the bookmark off. No hearts lost here.
      </p>
      <ComeBackFlag
        flagged={keepFlagged}
        flaggedLabel="Still shaky, keep it coming back"
        onToggle={() => setKeepFlagged((v) => !v)}
      />
      <QuestionText text={entry.question} />
      {isRecall ? (
        recallCorrect === null ? (
          !recallRevealed ? (
            <>
              <p className="hint">Say the answer out loud from memory, then reveal and grade yourself honestly.</p>
              <button className="primary" onClick={() => setRecallRevealed(true)}>
                Reveal the answer
              </button>
            </>
          ) : (
            <div className="reveal">
              <p className="lesson-text"><InlineCodeText text={entry.explanation} /></p>
              <div className="button-row">
                <button className="primary" onClick={() => setRecallCorrect(true)}>I had it</button>
                <button className="secondary" onClick={() => setRecallCorrect(false)}>Still shaky</button>
              </div>
            </div>
          )
        ) : null
      ) : (
        <div className="choices">
          {choices.map((choice) => (
            <button
              key={choice}
              disabled={picked !== null}
              className={picked === null ? 'choice' : choice === entry.correct ? 'choice right' : choice === picked ? 'choice wrong' : 'choice'}
              onClick={() => setPicked(choice)}
            >
              <InlineCodeText text={choice} />
            </button>
          ))}
        </div>
      )}
      {answered && (
        <div className="reveal">
          <p className="lesson-text">
            {willClear
              ? 'Right, and understood this time. This one clears.'
              : correct
                ? 'Right, but still flagged, so it comes back tomorrow. That honesty is the whole point.'
                : 'Not quite, so it stays flagged and comes back tomorrow. No heart lost.'}
          </p>
          {!isRecall && (
            <p className="lesson-text"><InlineCodeText text={entry.explanation} /></p>
          )}
          <button
            className="primary"
            onClick={() => {
              // Recorded on Continue, so the bookmark can be toggled
              // before or after answering and still count.
              onAnswer(entry.id, correct, keepFlagged);
              const nextCleared = cleared + (willClear ? 1 : 0);
              if (index + 1 >= queue.length) onFinish(nextCleared, queue.length);
              else {
                setCleared(nextCleared);
                setIndex(index + 1);
                setPicked(null);
                setKeepFlagged(true);
                setRecallRevealed(false);
                setRecallCorrect(null);
              }
            }}
          >
            {index + 1 >= queue.length ? 'Done' : 'Next flagged question'}
          </button>
        </div>
      )}
      <StudyTools
        topicTitle={entry.topicTitle}
        chunkTitle="Come back to this"
        prompt={entry.question}
        context={
          answered || recallRevealed
            ? `Question: ${entry.question} ${entry.correct ? `Correct answer: ${entry.correct}. ` : ''}${entry.explanation}`
            : `Question: ${entry.question}. Do not reveal the answer unless asked directly; help her think it through.`
        }
        placeholder="Ask about this question…"
      />
    </main>
  );
}

function CodingPatterns({ progress, onExit, onDone, onGrade, flags }: {
  progress: Progress; onExit: () => void; onDone: (id: string) => void;
  onGrade: (id: string, passed: boolean) => void;
  flags?: FlagHandlers;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [revealed, setRevealed] = useState(false);
  const pattern = codingPatterns.find((p) => p.id === selected);
  const due = dueCodingReviews(progress, todayISO(), codingPatterns.length);
  const dueIds = new Set(due.map((d) => d.patternId));
  if (!pattern) return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Coding patterns</h2>
      <p className="lesson-text">Write your pseudocode first, then compare against the model. Producing the loop is the interview skill; recognizing it is not enough. Once you have written a pattern, it enters spaced review and resurfaces here and on your dashboard, because writing two-sum once does not mean you can write it cold, under pressure, weeks later.</p>
      {due.length > 0 && (
        <>
          <h3>Due for review</h3>
          <div className="chunk-list">
            {due.map(({ patternId, shaky }) => {
              const cp = codingPatterns.find((x) => x.id === patternId);
              if (!cp) return null;
              return (
                <button key={patternId} className="chunk-row coding-due"
                  onClick={() => { setSelected(patternId); setDraft(''); setRevealed(false); }}>
                  <span className="chunk-check">↻</span><span>{cp.title}</span>
                  <span className="chunk-kind">{shaky ? 'shaky · due' : 'due'}</span>
                </button>
              );
            })}
          </div>
        </>
      )}
      <h3>All patterns</h3>
      <div className="chunk-list">
        {codingPatterns.map((cp) => {
          const review = progress.codingReviews?.[cp.id];
          return (
            <button key={cp.id} className={progress.codingDone?.[cp.id] ? 'chunk-row done' : 'chunk-row'}
              onClick={() => { setSelected(cp.id); setDraft(''); setRevealed(false); }}>
              <span className="chunk-check">{progress.codingDone?.[cp.id] ? '✓' : '○'}</span><span>{cp.title}</span>
              <span className="chunk-kind">
                {dueIds.has(cp.id) ? 'review due' : review ? `review ${review.due}` : ''}
              </span>
            </button>
          );
        })}
      </div>
    </main>
  );
  const isReview = Boolean(progress.codingDone?.[pattern.id]);
  return (
    <main className="page">
      <button className="link-button" onClick={() => setSelected(null)}>← Patterns</button>
      <h2>{pattern.title}</h2>
      {isReview && <p className="hint">Spaced review: rewrite it from memory before you look. Clean recall stretches the next review further out; shaky brings it back tomorrow.</p>}
      <QuestionText text={pattern.prompt} />
      <p className="hint">Hint: <InlineCodeText text={pattern.hint} /></p>
      <StudyTools
        topicTitle={pattern.title}
        chunkTitle="Coding patterns"
        prompt={pattern.prompt}
        context={
          revealed
            ? `Pattern: ${pattern.title}. Prompt: ${pattern.prompt} Model: ${pattern.model} ${pattern.walkthrough} ${pattern.complexity}`
            : `Pattern: ${pattern.title}. Prompt: ${pattern.prompt} Hint: ${pattern.hint}. Do not give the full solution unless asked directly; help her think it through.`
        }
        placeholder="Ask about this pattern…"
        flag={
          flags
            ? {
                flagged: flags.isFlagged(`coding-${pattern.id}`, pattern.prompt),
                onToggle: () =>
                  flags.onToggle({
                    topicId: `coding-${pattern.id}`,
                    topicTitle: pattern.title,
                    question: pattern.prompt,
                    choices: [],
                    correct: '',
                    explanation: `${pattern.walkthrough} ${pattern.complexity}`,
                    kind: 'recall',
                    source: 'coding',
                  }),
              }
            : undefined
        }
      />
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
          <p className="lesson-text"><InlineCodeText text={pattern.walkthrough} /></p>
          <p className="lesson-text"><InlineCodeText text={pattern.complexity} /></p>
          <p className="hint">Compare honestly: same idea, same edge cases? Your judgment after a real attempt sets the next review date.</p>
          {isReview ? (
            <div className="button-row">
              <button className="primary" onClick={() => { onGrade(pattern.id, true); setSelected(null); }}>I had it</button>
              <button className="secondary" onClick={() => { onGrade(pattern.id, false); setSelected(null); }}>Still shaky</button>
            </div>
          ) : (
            <button className="primary" onClick={() => { onDone(pattern.id); setSelected(null); }}>Done</button>
          )}
          <button className="secondary" onClick={() => setRevealed(false)}>Hide model and rewrite</button>
        </div>
      )}
    </main>
  );
}

/**
 * Topic connections: fluency is seeing how the pieces relate. Builds-on
 * links name the prerequisites this topic rests on; leads-to links name
 * what it unlocks. Tappable, with banked state, so the map is honest.
 */
function TopicConnections({ topic, progress, onTopic }: {
  topic: Topic; progress: Progress; onTopic: (topicId: string) => void;
}) {
  const conn = topicConnections[topic.id];
  if (!conn || (conn.buildsOn.length === 0 && conn.leadsTo.length === 0)) return null;
  const row = (label: string, ids: string[]) => ids.length === 0 ? null : (
    <div className="connections-row">
      <span className="connections-label">{label}</span>
      <span className="connections-links">
        {ids.map((id) => {
          const linked = topicById.get(id);
          if (!linked) return null;
          const bankedTopic = Boolean(progress.topics[id]?.bankedOn);
          return (
            <button key={id} className={bankedTopic ? 'connection-chip banked' : 'connection-chip'}
              onClick={() => onTopic(id)}>
              {bankedTopic ? '✓ ' : ''}{linked.short}
            </button>
          );
        })}
      </span>
    </div>
  );
  return (
    <section className="connections" aria-label="How this topic connects">
      {row('Builds on', conn.buildsOn)}
      {row('Leads to', conn.leadsTo)}
    </section>
  );
}

/**
 * The morning-of review sheet: every topic's two-minute version in path
 * order, banked topics first-class and unbanked ones honestly marked, so
 * the final skim shows both what you own and what is still ahead.
 */
function TwoMinuteSheet({ progress, onExit, onTopic, flags }: {
  progress: Progress; onExit: () => void; onTopic: (topicId: string) => void;
  flags?: FlagHandlers;
}) {
  const [onlyBanked, setOnlyBanked] = useState(false);
  const shown = topics.filter((t) => !onlyBanked || progress.topics[t.id]?.bankedOn);
  return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Two-minute versions</h2>
      <p className="lesson-text">
        Every topic as the explanation you would give an interviewer, in path
        order. Read the banked ones the morning of an interview or the MFT;
        anything not banked yet is honestly marked, because a skim is not
        the same as knowing it.
      </p>
      <div className="button-row">
        <button className={onlyBanked ? 'secondary' : 'primary'} onClick={() => setOnlyBanked(false)}>All topics</button>
        <button className={onlyBanked ? 'primary' : 'secondary'} onClick={() => setOnlyBanked(true)}>Banked only</button>
      </div>
      {units.map((unit) => {
        const unitTopics = shown.filter((t) => t.unit === unit.id);
        if (unitTopics.length === 0) return null;
        return (
          <section key={unit.id}>
            <h3>Level {unit.level}: {unit.title}</h3>
            {unitTopics.map((topic) => {
              const bankedTopic = Boolean(progress.topics[topic.id]?.bankedOn);
              return (
                <article key={topic.id} className="two-minute-entry">
                  <button className="link-button two-minute-title" onClick={() => onTopic(topic.id)}>
                    {bankedTopic ? '✓ ' : '○ '}{topic.title}
                  </button>
                  <span className="chunk-kind">{bankedTopic ? 'banked' : 'not banked yet'}</span>
                  <p className="lesson-text">{twoMinuteVersions[topic.id]}</p>
                  <StudyTools
                    topicTitle={topic.title}
                    chunkTitle="Two-minute version"
                    prompt={`Explain ${topic.short} in about two minutes.`}
                    context={twoMinuteVersions[topic.id]}
                    placeholder="Ask about this topic…"
                    flag={
                      flags
                        ? {
                            flagged: flags.isFlagged(topic.id, `Explain ${topic.short} in about two minutes.`),
                            onToggle: () =>
                              flags.onToggle(
                                recallFlag(
                                  topic,
                                  `Explain ${topic.short} in about two minutes.`,
                                  twoMinuteVersions[topic.id],
                                  'two-minute',
                                ),
                              ),
                          }
                        : undefined
                    }
                  />
                </article>
              );
            })}
          </section>
        );
      })}
      {shown.length === 0 && <p className="lesson-text">Nothing banked yet. Pass a teach-back and its two-minute version joins this sheet.</p>}
    </main>
  );
}

function Simulation({ progress, onExit, onFinish, onWrong, flags }: {
  progress: Progress;
  onExit: () => void;
  flags?: FlagHandlers;
  onFinish: (score: number, total: number, seenIds: string[]) => void;
  onWrong: (topic: Topic, q: string, chosen: string, correct: string, explanation: string) => void;
}) {
  const [started, setStarted] = useState(false);
  const [result, setResult] = useState<{ score: number; total: number; byCategory?: Record<string, { right: number; total: number }> } | null>(null);
  const items = useMemo(() => {
    const seed = `simulation-${todayISO()}-${(progress.seenQuestionIds ?? []).length}`;
    return buildSimulation(topics, progress, seed).map(({ topic, question }) => {
      const shuffled = shuffleChoices(question.choices, question.answer, `sim-${question.q}`);
      return { topic, question: { ...question, choices: shuffled.choices, answer: shuffled.answer } };
    });
    // Dealt once on entry; progress changes during the run must not redeal.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const quotas = simulationQuotas();
  if (result) return (
    <main className="page">
      <h2>Simulation result</h2>
      <p className="lesson-text">{result.score} of {result.total} correct. Misses are in your error log for later-day retesting.</p>
      {result.byCategory && Object.entries(result.byCategory).map(([cat, v]) => (
        <p key={cat} className="lesson-text">{cat}: {v.right} of {v.total}</p>
      ))}
      <button className="primary" onClick={() => onFinish(result.score, result.total, items.map((i) => questionId(i.topic.id, i.question.q)))}>Back home</button>
    </main>
  );
  if (!started) return (
    <main className="page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>MFT simulation</h2>
      <p className="lesson-text">
        Sixty-six questions in two hours, weighted like the real test
        (Programming {quotas.Programming}, Systems {quotas.Systems},
        Algorithms {quotas['Algorithms & Complexity']}, Discrete{' '}
        {quotas['Discrete Structures']}, and the three light categories),
        drawn from MFT material only and preferring questions you have
        not seen. Choices are shuffled and explanations wait until the
        end. Only correct answers score, so never leave a blank.
      </p>
      <button className="primary" onClick={() => setStarted(true)}>Start timed simulation</button>
    </main>
  );
  return <QuizRunner title="MFT simulation" items={items} timedMinutes={120} onExit={onExit} flags={flags} flagSource="mixed"
    onFinish={(score, total, byCategory) => setResult({ score, total, byCategory })} onWrong={onWrong} />;
}

/**
 * First-run welcome: ask for the planned MFT date once, friendly and
 * skippable. The date powers the calm countdown and the gentle pacing
 * math in Your plan; skipping is remembered so it never nags.
 */
function MftSetupCard({
  onSave,
  onSkip,
}: {
  onSave: (date: string) => void;
  onSkip: () => void;
}) {
  const [date, setDate] = useState('');
  return (
    <section className="mft-setup" aria-label="Set your MFT date">
      <h2>Welcome. When is your MFT?</h2>
      <p className="lesson-text">
        Add the date you are planning to take the Major Field Test and the
        app will keep a calm countdown at the top and turn the remaining
        chunks into an honest daily chunk pace. No alarms, no
        guilt math, just clear math you can trust. You can change it anytime in the menu under Your plan.
      </p>
      <div className="mft-setup-row">
        <label className="mft-date-label">
          Planned MFT date
          <input
            type="date"
            className="mft-date-input"
            value={date}
            min={todayISO()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <button className="primary mft-setup-save" disabled={!date} onClick={() => onSave(date)}>
          Save date
        </button>
        <button className="secondary mft-setup-skip" onClick={onSkip}>
          Not sure yet
        </button>
      </div>
    </section>
  );
}

/**
 * The plan as a vertical saga map: history days behind today with
 * green checks and actual counts, then one winding node per planned
 * day sized by that day's chunks with the count inside, slim phase
 * labels heading each stretch, briefcase, flag, and trophy
 * landmarks, today pulsing under a pin, and cracked gap nodes when
 * the plan schedules fewer chunks than remain. One pace line; the
 * paragraphs live collapsed under How the math works.
 */
type LandmarkKind =
  | 'sprout' | 'flag' | 'briefcase' | 'finish-flag' | 'trophy'
  | 'pin' | 'coffee' | 'moon';

/** Small cute SVG landmarks along the plan trail. Decorative only. */
function LandmarkIcon({ kind }: { kind: LandmarkKind }) {
  const paths: Record<LandmarkKind, ReactNode> = {
    sprout: (
      <>
        <path d="M12 21v-8" stroke="#16a34a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        <path d="M12 13c0-3.5-2.8-5.5-6.5-5.5 0 3.8 2.4 6 6.5 5.5Z" fill="#4ade80" />
        <path d="M12 11c0-3.8 2.6-6 6.5-6 0 4-2.4 6.4-6.5 6Z" fill="#22c55e" />
      </>
    ),
    flag: (
      <>
        <path d="M6 21V4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M6 4.5 18 8l-12 3.5Z" fill="#f472b6" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="8" width="18" height="12" rx="2.5" fill="#f59e0b" />
        <path d="M9 8V6.5A2.5 2.5 0 0 1 11.5 4h1A2.5 2.5 0 0 1 15 6.5V8" stroke="#b45309" strokeWidth="2" fill="none" />
        <path d="M3 13h18" stroke="#b45309" strokeWidth="2" />
        <rect x="10.2" y="11.6" width="3.6" height="3" rx="0.8" fill="#fff7ed" />
      </>
    ),
    'finish-flag': (
      <>
        <path d="M6 21V4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M6 4.5h12v7H6Z" fill="#fff" stroke="#9ca3af" />
        <path d="M6 4.5h4v3.5H6Zm8 0h4v3.5h-4ZM10 8h4v3.5h-4Z" fill="#374151" />
      </>
    ),
    trophy: (
      <>
        <path d="M7 4h10v5a5 5 0 0 1-10 0Z" fill="#facc15" />
        <path d="M7 5.5H4.5a3 3 0 0 0 3 3.4M17 5.5h2.5a3 3 0 0 1-3 3.4" stroke="#eab308" strokeWidth="2" fill="none" />
        <path d="M12 14v3M8.5 20.5h7M10 17h4l.7 3.5H9.3Z" fill="#eab308" />
      </>
    ),
    pin: (
      <>
        <path
          d="M12 21.5S5 15.8 5 9.8a7 7 0 1 1 14 0c0 6-7 11.7-7 11.7Z"
          fill="#c2187a"
        />
        <circle cx="12" cy="9.8" r="2.8" fill="#fff" />
      </>
    ),
    coffee: (
      <>
        <path d="M5 10h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5Z" fill="#fff" stroke="#9a6a4f" strokeWidth="1.8" />
        <path d="M16 11.5h1.6a2.9 2.9 0 0 1 0 5.8H16" fill="none" stroke="#9a6a4f" strokeWidth="1.8" />
        <path d="M8.5 3.5c-.8 1.2.8 1.8 0 3M12.5 3.5c-.8 1.2.8 1.8 0 3" fill="none" stroke="#b08968" strokeWidth="1.7" strokeLinecap="round" />
      </>
    ),
    moon: (
      <path
        d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z"
        fill="#facc15"
        stroke="#eab308"
        strokeWidth="1.4"
      />
    ),
  };
  return (
    <svg
      className={`plan-landmark-icon landmark-${kind}`}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      {paths[kind]}
    </svg>
  );
}

/**
 * Home journey strip: one slim line instead of the mini path.
 * Pin today, dotted road, briefcase with days to interview,
 * dotted road, trophy with days to the MFT. The whole strip opens
 * Your plan; a gap warning is its own tappable fix entry.
 */
function JourneyStrip({
  progress,
  onOpenPlan,
}: {
  progress: Progress;
  onOpenPlan?: () => void;
}) {
  const plan = planAnalytics(progress, topics);
  const today = todayISO();
  const interviewDays = progress.interviewDate
    ? Math.max(0, diffDaysISO(today, progress.interviewDate))
    : null;
  const mftDays = plan.mftDate
    ? Math.max(0, diffDaysISO(today, plan.mftDate))
    : null;
  const gapChunks = plan.pace && !plan.pace.onPace
    ? plan.remainingChunks - plan.pace.plannedChunks
    : 0;
  const firstLeg = Math.max(1, interviewDays ?? mftDays ?? 1);
  const secondLeg = Math.max(
    1,
    interviewDays !== null && mftDays !== null
      ? mftDays - interviewDays
      : (mftDays ?? 1),
  );
  const label = [
    'Your plan journey.',
    interviewDays !== null
      ? `${interviewDays} days to interview.`
      : 'Interview date not set.',
    mftDays !== null ? `${mftDays} days to MFT.` : 'MFT date not set.',
    gapChunks > 0 ? `Plan is ${gapChunks} chunks short.` : '',
    'Tap to open your plan.',
  ].filter(Boolean).join(' ');
  return (
    <div className="journey-strip-wrap">
      <button
        type="button"
        className="journey-strip"
        onClick={onOpenPlan}
        aria-label={label}
        title={label}
      >
        <span className="journey-stop journey-today">
          <LandmarkIcon kind="pin" />
          <small>Today</small>
        </span>
        <span className="journey-dots" style={{ flexGrow: firstLeg }} aria-hidden="true" />
        <span className="journey-stop journey-interview">
          <LandmarkIcon kind="briefcase" />
          <small>{interviewDays !== null ? `${interviewDays}d` : 'Set'}</small>
        </span>
        <span className="journey-dots" style={{ flexGrow: secondLeg }} aria-hidden="true" />
        <span className="journey-stop journey-mft">
          <LandmarkIcon kind="trophy" />
          <small>{mftDays !== null ? `${mftDays}d` : 'Set'}</small>
        </span>
      </button>
      {gapChunks > 0 && (
        <button type="button" className="journey-gap" onClick={onOpenPlan}>
          ⚠ Gap: {gapChunks} chunks short · Tap to fix
        </button>
      )}
    </div>
  );
}

function PlanTrailView({
  progress,
  compact = false,
  onOpenPlan,
}: {
  progress: Progress;
  compact?: boolean;
  onOpenPlan?: () => void;
}) {
  if (compact) return <JourneyStrip progress={progress} onOpenPlan={onOpenPlan} />;
  const plan = planAnalytics(progress, topics);
  const today = todayISO();
  // Actual chunks per day from completion stamps, so the map can
  // show yesterday (and a few days before) as green checks with the
  // real count instead of pretending the journey starts today.
  const history: Record<string, number> = {};
  for (const topic of topics) {
    for (const date of Object.values(progress.topics[topic.id]?.chunksDone ?? {})) {
      history[date] = (history[date] ?? 0) + 1;
    }
  }
  const trail = buildPlanTrail({
    today,
    phases: plan.phases,
    defaultChunksPerDay: plan.effort,
    projectionFinish: plan.projection.finishDate,
    mftDate: plan.mftDate,
    interviewDate: progress.interviewDate ?? null,
    finishBy: plan.pace?.finishBy ?? null,
    doneChunks: plan.doneChunks,
    totalChunks: plan.totalChunks,
    remainingChunks: plan.remainingChunks,
    plannedChunks: plan.pace?.plannedChunks ?? null,
    history,
  });
  const paceLine = plan.pace
    ? plan.pace.onPace
      ? `On pace · ${plan.pace.plannedChunks}/${plan.remainingChunks} chunks planned`
      : plan.pace.heavyRequiredPerDay !== null
          && plan.pace.heavyRequiredPerDay > plan.pace.requiredPerDay
        ? `Gap: ${plan.remainingChunks - plan.pace.plannedChunks} chunks short · ~${plan.pace.requiredPerDay}/day if every day were equal; keeping light days light, heavy days need ~${plan.pace.heavyRequiredPerDay}/day`
        : `Gap: ${plan.remainingChunks - plan.pace.plannedChunks} chunks short · needs ~${plan.pace.requiredPerDay}/day on average`
    : `${plan.doneChunks}/${plan.totalChunks} chunks done`;
  const milestoneKind: Record<string, LandmarkKind> = {
    start: 'sprout',
    interview: 'briefcase',
    'finish-by': 'finish-flag',
    mft: 'trophy',
  };
  const milestoneName: Record<string, string> = {
    start: 'Start',
    interview: 'Interview',
    'finish-by': 'Finish by',
    mft: 'MFT',
  };
  const shortDate = (iso: string) => formatMftDate(iso).replace(/, \d{4}$/, '');
  // Level projection in study order: Interview Path levels first,
  // then the MFT-only topics that finish the map. Remaining chunks
  // per level are actual undone work, so the side notations say
  // where the plan really gets to, by the interview and at the flag.
  const remainingInTopics = (list: Topic[]) => list.reduce(
    (n, t) => n + (t.chunks.length - chunksDoneCount(progress, t)),
    0,
  );
  const interviewTopicIds = new Set(PATH_STAGES.interview.flatMap((stage) => stage.topicIds));
  const levelGroups = [
    ...PATH_STAGES.interview.map((stage, i) => ({
      label: `Level ${i + 1}`,
      title: stage.title,
      remainingChunks: remainingInTopics(
        stage.topicIds
          .map((id) => topicById.get(id))
          .filter((t): t is Topic => Boolean(t)),
      ),
    })),
    {
      label: 'MFT-only',
      title: 'the rest of the ETS map',
      remainingChunks: remainingInTopics(
        topics.filter((t) => !interviewTopicIds.has(t.id)),
      ),
    },
  ];
  const doneToday = topics.reduce(
    (n, t) => n + Object.values(progress.topics[t.id]?.chunksDone ?? {})
      .filter((d) => d === today).length,
    0,
  );
  const saga = buildSagaLayout(trail, today, levelGroups, doneToday);
  const levelMarkerNodeIds = new Set(saga.levelMarkers.map((m) => m.nodeId));
  const points = saga.nodes.map((node) => ({ xPct: node.xPct, y: node.y }));
  const effortClass = (chunks: number | null) =>
    chunks === null ? 'none' : chunks <= 7 ? 'light' : chunks <= 18 ? 'balanced' : 'heavy';
  return (
    <div className="plan-trail-wrap">
      <div
        className="saga-map"
        role="img"
        style={{ height: saga.height }}
        aria-label={`Plan map from ${formatMftDate(trail.start)} to ${formatMftDate(trail.end)}. One node per day, bigger nodes mean more chunks that day. ${trail.milestones.map((m) => `${m.label} ${formatMftDate(m.date)}`).join(', ')}. ${saga.levelMarkers.map((m) => m.text).join('. ')}. ${paceLine}`}
      >
        <svg
          className="saga-connector"
          viewBox={`0 0 100 ${saga.height}`}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {saga.nodes.slice(1).map((node, i) => {
            const prev = saga.nodes[i];
            const broken = node.kind === 'gap' || prev.kind === 'gap';
            return (
              <path
                key={`link-${node.id}`}
                d={trailLinkPath(points, i)}
                fill="none"
                className={`saga-link${broken ? ' broken' : ''}${node.state === 'past' || node.state === 'today' ? ' done' : ''}`}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {saga.banners.map((banner) => (
          <div
            key={banner.key}
            className={`saga-banner banner-${banner.kind} banner-focus-${banner.focus}`}
            style={{ top: banner.y }}
            aria-hidden="true"
          >
            <strong>
              {banner.start === banner.end
                ? shortDate(banner.start)
                : `${shortDate(banner.start)}–${shortDate(banner.end)}`}
            </strong>
            <span>
              {banner.label}
              {banner.chunksPerDay !== null
                ? ` · ${banner.chunksPerDay} a day`
                : banner.kind === 'buffer'
                  ? ' · rest and review'
                  : ''}
            </span>
          </div>
        ))}
        {saga.levelMarkers.map((marker) => (
          <span
            key={marker.key}
            className={`saga-level-marker marker-${marker.kind} marker-side-${marker.side}`}
            style={{ top: marker.y }}
            aria-hidden="true"
          >
            {marker.kind === 'level' && <LandmarkIcon kind="flag" />}
            {marker.text}
          </span>
        ))}
        {saga.nodes.map((node) => {
          const landmarks = node.milestones.filter((key) => key !== 'start');
          const title = node.kind === 'gap'
            ? node.segmentLabel
            : node.state === 'past'
              ? `${formatMftDate(node.date)} · ${node.done ? `${node.actualChunks} chunks done` : 'rest day'}`
              : `${formatMftDate(node.date)}${node.chunksPerDay !== null ? ` · ${node.chunksPerDay} chunks` : node.kind === 'buffer' ? ' · buffer' : ''}${landmarks.length ? ` · ${landmarks.map((key) => milestoneName[key]).join(' and ')}` : ''}`;
          return (
            <span key={node.id}>
              {node.decoration && !levelMarkerNodeIds.has(node.id) && (
                <span
                  className={`saga-decoration decoration-${node.decoration}`}
                  style={{ left: `${node.decorationXPct}%`, top: node.y }}
                  aria-hidden="true"
                >
                  <LandmarkIcon kind={node.decoration} />
                </span>
              )}
              <span
                className={`saga-node node-${node.state} node-kind-${node.kind} effort-${effortClass(node.chunksPerDay)}${landmarks.length ? ' node-landmark' : ''}${node.state === 'past' && !node.done ? ' node-rest' : ''}`}
                style={{
                  left: `${node.xPct}%`,
                  top: node.y,
                  width: node.sizePx,
                  height: node.sizePx,
                }}
                title={title}
              >
                {node.state === 'today' && (
                  <>
                    <span className="saga-today-bubble" aria-hidden="true">Today</span>
                    <span className="saga-pin" aria-hidden="true">
                      <LandmarkIcon kind="pin" />
                    </span>
                  </>
                )}
                {node.milestones.includes('start') && node.state !== 'today' && (
                  <span className="saga-start-sprout" aria-hidden="true">
                    <LandmarkIcon kind="sprout" />
                  </span>
                )}
                {node.state === 'past' && landmarks.length > 0 && (
                  <span className="saga-past-landmark" aria-hidden="true">
                    {landmarks.map((key) => (
                      <LandmarkIcon key={key} kind={milestoneKind[key]} />
                    ))}
                  </span>
                )}
                {node.kind === 'gap' && <span className="saga-crack" aria-hidden="true" />}
                {node.state === 'past' && node.done ? (
                  <span className="saga-check" aria-hidden="true">✓</span>
                ) : node.state === 'past' ? (
                  <span className="saga-buffer-icon" aria-hidden="true">
                    <LandmarkIcon kind="moon" />
                  </span>
                ) : landmarks.length > 0 ? (
                  <span className="saga-landmark-icons" aria-hidden="true">
                    {landmarks.map((key) => (
                      <LandmarkIcon key={key} kind={milestoneKind[key]} />
                    ))}
                  </span>
                ) : node.kind === 'gap' ? (
                  <span className="saga-node-count" aria-hidden="true">!</span>
                ) : node.kind === 'buffer' ? (
                  <span className="saga-buffer-icon" aria-hidden="true">
                    <LandmarkIcon kind="moon" />
                  </span>
                ) : (
                  <span className="saga-node-count" aria-hidden="true">
                    {node.chunksPerDay}
                  </span>
                )}
                {node.state === 'past' && node.done && (
                  <span className="saga-count-badge" aria-hidden="true">
                    {node.actualChunks}
                  </span>
                )}
                {landmarks.length > 0
                  && node.state !== 'past'
                  && node.chunksPerDay !== null && (
                    <span className="saga-count-badge" aria-hidden="true">
                      {node.chunksPerDay}
                    </span>
                  )}
                {landmarks.length > 0 && (
                  <small className="saga-date-pill" aria-hidden="true">
                    {shortDate(node.date)}
                  </small>
                )}
              </span>
            </span>
          );
        })}
      </div>
      <p className="saga-key">
        Bigger node, more chunks that day; warm is heavy, cool is
        light. Green check is a day you did. Side flags show which
        level you reach.
        {!progress.interviewDate && ' Interview date: set it below.'}
      </p>
      <p className="plan-pace-line">{paceLine}</p>
    </div>
  );
}

/**
 * Your plan: neat summary first, honest math one tap down, and an
 * optional AI-personalized phase plan. The AI only proposes; nothing
 * applies until she confirms the phases, and resetting to the default
 * plan is always one tap. Applied phases drive today's quest target,
 * chunks-per-day, and the finish projection.
 */
function YourPlan({
  progress,
  onExit,
  onSetDate,
  onSetInterviewDate,
  onSetEffort,
  onApplyPlan,
  onClearPlan,
}: {
  progress: Progress;
  onExit: () => void;
  onSetDate: (date: string | null) => void;
  onSetInterviewDate: (date: string | null) => void;
  onSetEffort: (chunks: number) => void;
  onApplyPlan: (phases: PlanPhase[], explanation: string) => void;
  onClearPlan: () => void;
}) {
  const plan = planAnalytics(progress, topics);
  const [date, setDate] = useState(progress.mftDate ?? '');
  const [interviewDate, setInterviewDateInput] = useState(progress.interviewDate ?? '');
  const [note, setNote] = useState('');
  const [proposal, setProposal] = useState<PlanProposal | null>(null);
  const [asking, setAsking] = useState(false);
  const [planError, setPlanError] = useState('');
  const [editing, setEditing] = useState(false);
  const [proposalEditing, setProposalEditing] = useState(false);

  const interviewTopics = topicsForPath(topics, 'interview');
  const interviewDone = interviewTopics.reduce(
    (n, t) => n + chunksDoneCount(progress, t),
    0,
  );
  const interviewTotal = interviewTopics.reduce((n, t) => n + t.chunks.length, 0);
  const mftTopics = topicsForPath(topics, 'mft');
  const mftDone = mftTopics.reduce((n, t) => n + chunksDoneCount(progress, t), 0);
  const mftTotal = mftTopics.reduce((n, t) => n + t.chunks.length, 0);
  const groups = mftCurriculum(topics).map((group) => {
    const chunksTotal = group.topics.reduce((n, t) => n + t.chunks.length, 0);
    const chunksDone = group.topics.reduce(
      (n, t) => n + chunksDoneCount(progress, t),
      0,
    );
    return { ...group, chunksTotal, chunksDone, pct: chunksTotal ? chunksDone / chunksTotal : 0 };
  });

  const askAi = async () => {
    setAsking(true);
    setPlanError('');
    const res = await personalizePlan(note, {
      today: todayISO(),
      mftDate: plan.mftDate,
      remainingChunks: plan.remainingChunks,
      defaultChunksPerDay: plan.effort,
      interviewDate: progress.interviewDate ?? null,
      finishBy: plan.pace?.finishBy ?? null,
      bufferDays: plan.pace?.bufferDays ?? 3,
    });
    setAsking(false);
    if (res.proposal) {
      setProposal(res.proposal);
      setEditing(false);
    } else {
      setPlanError(res.error ?? 'The AI tutor could not propose a plan just now.');
    }
  };

  const planFallsShort = plan.personalized && plan.remainingChunks > 0
    && plan.pace !== null && !plan.pace.onPace;
  const fixMyPlan = () => {
    const fixed = fixAppliedPlan(plan.phases, {
      today: todayISO(),
      mftDate: plan.mftDate,
      remainingChunks: plan.remainingChunks,
      defaultChunksPerDay: plan.effort,
      interviewDate: progress.interviewDate ?? null,
      bufferDays: plan.pace?.bufferDays ?? 3,
    });
    setProposal(fixed);
    setProposalEditing(false);
    setEditing(false);
    setPlanError('');
    requestAnimationFrame(() => {
      document.getElementById('personalize-plan')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const updateProposalPhase = (index: number, patch: Partial<PlanPhase>) => {
    setProposal((prev) =>
      prev
        ? { ...prev, phases: prev.phases.map((p, i) => (i === index ? { ...p, ...patch } : p)) }
        : prev,
    );
  };

  const applyProposal = () => {
    if (!proposal) return;
    const phases = sanitizePlanPhases(proposal.phases, {
      today: todayISO(),
      mftDate: plan.mftDate,
    });
    if (phases.length === 0) {
      setPlanError('Those phases do not form a usable plan. Check the dates and chunk counts.');
      return;
    }
    onApplyPlan(phases, proposal.explanation);
    setProposal(null);
    setNote('');
    setEditing(false);
  };

  const proposalMath = proposal
    ? planProposalMath(proposal.phases, {
        today: todayISO(),
        mftDate: plan.mftDate,
        remainingChunks: plan.remainingChunks,
        defaultChunksPerDay: plan.effort,
        interviewDate: progress.interviewDate ?? null,
        finishAll: proposal.math?.finishAll ?? true,
        bufferDays: plan.pace?.bufferDays ?? 3,
      })
    : null;
  const proposalMathLine = proposalMath ? (
    <p className="hint plan-math-total">
      <strong>
        Total by {formatMftDate(proposalMath.finishBy)}: {proposalMath.totalChunks} chunks.
      </strong>{' '}
      {proposalMath.remainingChunks} remaining, so this plan{' '}
      {proposalMath.coversRemaining
        ? `covers every chunk${proposalMath.surplusChunks > 0 ? ` with ${proposalMath.surplusChunks} to spare` : ''}, keeping ${proposalMath.bufferDays} buffer days before the test.`
        : `is ${proposalMath.shortfallChunks} chunks short of finishing every chunk by then.`}
    </p>
  ) : null;

  const phaseRow = (phase: PlanPhase, today: boolean) => (
    <li key={`${phase.start}-${phase.label}`} className={today ? 'phase-row today' : 'phase-row'}>
      <div className="phase-main">
        <span className="phase-label">{phase.label}</span>
        {today && <span className="phase-today-chip">today</span>}
        <span className={`phase-focus focus-${phase.focus}`}>{phase.focus}</span>
      </div>
      <div className="phase-meta">
        {formatMftDate(phase.start)} – {formatMftDate(phase.end)} · {phase.chunksPerDay} chunks/day
      </div>
    </li>
  );

  const exampleChips = [
    'Light until [your busy stretch ends], then heavier until my test.',
    'Light on weekdays, heavier on weekends.',
    'Almost nothing until [date], then 20 chunks a day until my test.',
    'Steady until my interview, then switch focus to the test.',
  ];

  return (
    <main className="page plan-page">
      <button className="link-button" onClick={onExit}>← Home</button>
      <h2>Your plan</h2>
      <p className="plan-headline">{plan.headline}</p>

      <section className="plan-card" aria-label="Plan summary">
        <PlanTrailView progress={progress} />
        {planFallsShort && !proposal && (
          <>
            <button className="primary plan-fix-button" onClick={fixMyPlan}>
              Fix my plan to finish everything
            </button>
            <p className="hint">
              Same shape, light and interview days stay light. You will see
              the recalculated math before anything applies.
            </p>
          </>
        )}
        <details className="plan-details">
          <summary>How the math works</summary>
        <ul className="plan-summary-lines">
          <li>
            <strong>Where you stand:</strong> {plan.doneChunks} of {plan.totalChunks} chunks
            done, {plan.bankedTopics} of {plan.totalTopics} topics banked.
          </li>
          <li>
            <strong>Today:</strong> {plan.todayTarget.label}, {plan.todayTarget.chunksPerDay}{' '}
            chunks a day. Learn {plan.todayTarget.questLearnTarget} new chunks and review what is
            due.
          </li>
          <li>
            <strong>The pace:</strong>{' '}
            {plan.pace
              ? `finish every chunk by ${formatMftDate(plan.pace.finishBy)}, keeping ${plan.pace.bufferDays} days spare before your MFT. That averages about ${plan.pace.requiredPerDay} new chunks a day.`
              : 'set your MFT date below and the pace to finish every chunk, with buffer days spare, appears here.'}
          </li>
          <li>
            <strong>Tomorrow:</strong> {questCompletionSummary(progress, topics).planLine}
          </li>
          {plan.pace && !plan.pace.onPace && (
            <li>
              <strong>Honest check:</strong> your plan schedules{' '}
              {plan.pace.plannedChunks} of the {plan.remainingChunks} chunks left by then, so
              finishing with buffer averages about {plan.pace.requiredPerDay} chunks a day
              if every day were equal
              {plan.pace.heavyRequiredPerDay !== null
                && plan.pace.heavyRequiredPerDay > plan.pace.requiredPerDay
                ? `; keeping light and interview days light, heavy days need about ${plan.pace.heavyRequiredPerDay} chunks a day`
                : ''}
              . More chunks in a heavy phase closes it.
            </li>
          )}
        </ul>
          <p className="lesson-text">{plan.framing}</p>
          <p className="hint">
            The plan counts chunks, not estimated study time. Reviews ride
            along separately, capped at three a day. Projected finish at
            the current daily chunk counts:{' '}
            {formatMftDate(plan.projection.finishDate)}
            {plan.projection.bufferDays !== null
              ? `, ${bufferLabel(plan.projection.bufferDays).toLowerCase()}`
              : ''}
            . {plan.remainingChunks} chunks remain.
          </p>
          {!plan.personalized && (
            <>
              <h4>Daily chunks</h4>
              <div className="effort-row" role="group" aria-label="Daily chunk pace">
                {plan.projections.map((proj) => (
                  <button
                    key={proj.chunksPerDay}
                    className={proj.chunksPerDay === plan.effort ? 'effort-option active' : 'effort-option'}
                    aria-pressed={proj.chunksPerDay === plan.effort}
                    onClick={() => onSetEffort(proj.chunksPerDay)}
                  >
                    <span className="effort-main">{proj.chunksPerDay} chunks/day</span>
                    <span className="effort-sub">
                      done by {formatMftDate(proj.finishDate)}
                      {proj.bufferDays !== null ? ` · ${bufferLabel(proj.bufferDays)}` : ''}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}
        </details>
      </section>

      <section className="plan-card" aria-label="Dates">
        <h3>Dates</h3>
        <div className="plan-date-row">
          <div className="plan-date-copy">
            <strong>🏆 MFT</strong>
            <p className="hint">
              {plan.mftDate
                ? `${formatMftDate(plan.mftDate)}${plan.daysLeft !== null && plan.daysLeft > 0 ? ` · ${plan.daysLeft} days left` : plan.daysLeft === 0 ? ' · today' : ' · date passed'}`
                : 'No date set'}
            </p>
          </div>
          <div className="plan-date-controls">
            <input
              type="date"
              className="mft-date-input"
              aria-label="Planned MFT date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <button
              className="primary mft-setup-save"
              disabled={!date || date === progress.mftDate}
              onClick={() => onSetDate(date)}
            >
              Save
            </button>
            {progress.mftDate && (
              <button
                className="link-button plan-clear-date"
                onClick={() => { setDate(''); onSetDate(null); }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="plan-date-row plan-date-row-second">
          <div className="plan-date-copy">
            <strong>💼 Interview</strong>
            <p className="hint">
              {progress.interviewDate
                ? `${formatMftDate(progress.interviewDate)} · ${Math.max(0, diffDaysISO(todayISO(), progress.interviewDate))} days left`
                : 'No date set'}
            </p>
          </div>
          <div className="plan-date-controls">
            <input
              type="date"
              className="mft-date-input"
              aria-label="Planned interview date"
              value={interviewDate}
              onChange={(e) => setInterviewDateInput(e.target.value)}
            />
            <button
              className="primary mft-setup-save"
              disabled={!interviewDate || interviewDate === progress.interviewDate}
              onClick={() => onSetInterviewDate(interviewDate)}
            >
              Save
            </button>
            {progress.interviewDate && (
              <button
                className="link-button plan-clear-date"
                onClick={() => { setInterviewDateInput(''); onSetInterviewDate(null); }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="plan-card" id="personalize-plan" aria-label="Personalize with AI">
        <h3>Personalize with AI <span className="plan-optional">optional</span></h3>
        {plan.personalized && !proposal && !editing ? (
          <>
            {progress.planExplanation && (
              <p className="lesson-text">{progress.planExplanation}</p>
            )}
            <ul className="phase-list">
              {plan.phases.map((phase) =>
                phaseRow(phase, plan.currentPhase?.start === phase.start),
              )}
            </ul>
            <p className="hint">
              Daily targets stay as planned. Extra chunks bank slack and
              pull the finish earlier; shortfalls spread over heavy days,
              not tomorrow.
            </p>
            {plan.pace && (
              <p className="hint">
                {plan.pace.onPace
                  ? `Confidence check: this plan finishes every chunk by ${formatMftDate(plan.pace.finishBy)}, keeping ${plan.pace.bufferDays} days spare before your test.`
                  : `Confidence check: finishing every chunk by ${formatMftDate(plan.pace.finishBy)} averages about ${plan.pace.requiredPerDay} chunks a day if every day were equal${plan.pace.heavyRequiredPerDay !== null && plan.pace.heavyRequiredPerDay > plan.pace.requiredPerDay ? `; keeping light and interview days light, heavy days need about ${plan.pace.heavyRequiredPerDay} chunks a day` : ''}. Fix it in one tap, or add chunks to a phase below.`}
              </p>
            )}
            {planFallsShort && (
              <button className="primary plan-fix-button" onClick={fixMyPlan}>
                Fix my plan to finish everything
              </button>
            )}
            <div className="button-row">
              <button
                className="secondary"
                onClick={() => {
                  setProposal({
                    phases: plan.phases,
                    explanation: progress.planExplanation ?? '',
                  });
                  setProposalEditing(true);
                  setPlanError('');
                }}
              >
                Edit phases
              </button>
              <button className="secondary" onClick={() => setEditing(true)}>
                Edit with AI
              </button>
              <button className="secondary" onClick={onClearPlan}>
                Reset to default plan
              </button>
            </div>
          </>
        ) : proposal ? (
          <>
            <p className="lesson-text">
              {proposal.explanation || 'Here is the proposed plan. Check it before applying.'}
            </p>
            {!proposalEditing && (
              <>
              <ul className="plan-summary-lines">
                {proposal.phases.map((phase, i) => {
                  const item = proposalMath?.phaseTotals[i];
                  return (
                    <li key={`${phase.start}-${i}`}>
                      <strong>{phase.label}:</strong> {formatMftDate(phase.start)} –{' '}
                      {formatMftDate(phase.end)}, {item?.days ?? 0} days ×{' '}
                      {phase.chunksPerDay} chunks/day = {item?.totalChunks ?? 0} chunks,{' '}
                      {phase.focus} focus.
                    </li>
                  );
                })}
              </ul>
              {proposalMathLine}
              </>
            )}
            {proposalEditing && (
            <ul className="phase-list">
              {proposal.phases.map((phase, i) => (
                <li key={`${phase.start}-${i}`} className="phase-row phase-edit-row">
                  <input
                    className="phase-edit-label"
                    aria-label={`Phase ${i + 1} label`}
                    value={phase.label}
                    maxLength={60}
                    onChange={(e) => updateProposalPhase(i, { label: e.target.value })}
                  />
                  <div className="phase-edit-grid">
                    <label>
                      From
                      <input
                        type="date"
                        value={phase.start}
                        onChange={(e) => updateProposalPhase(i, { start: e.target.value })}
                      />
                    </label>
                    <label>
                      To
                      <input
                        type="date"
                        value={phase.end}
                        onChange={(e) => updateProposalPhase(i, { end: e.target.value })}
                      />
                    </label>
                    <label>
                      Chunks/day
                      <input
                        type="number"
                        min={0}
                        max={60}
                        step={1}
                        value={phase.chunksPerDay}
                        onChange={(e) =>
                          updateProposalPhase(i, { chunksPerDay: Number(e.target.value) })
                        }
                      />
                    </label>
                    <label>
                      Focus
                      <select
                        value={phase.focus}
                        onChange={(e) =>
                          updateProposalPhase(i, { focus: e.target.value as PlanFocus })
                        }
                      >
                        <option value="light">light</option>
                        <option value="balanced">balanced</option>
                        <option value="interview">interview</option>
                        <option value="mft">mft</option>
                      </select>
                    </label>
                  </div>
                  {proposal.phases.length > 1 && (
                    <button
                      className="link-button"
                      onClick={() =>
                        setProposal((prev) =>
                          prev
                            ? { ...prev, phases: prev.phases.filter((_, j) => j !== i) }
                            : prev,
                        )
                      }
                    >
                      Remove phase
                    </button>
                  )}
                </li>
              ))}
            </ul>
            )}
            {proposalEditing && proposal.phases.length < 8 && (
              <button
                className="secondary"
                onClick={() =>
                  setProposal((prev) => {
                    if (!prev) return prev;
                    const last = prev.phases[prev.phases.length - 1];
                    const start = last ? last.end : todayISO();
                    return {
                      ...prev,
                      phases: [
                        ...prev.phases,
                        {
                          label: 'New phase',
                          start,
                          end: start,
                          chunksPerDay: 5,
                          focus: 'balanced' as PlanFocus,
                        },
                      ],
                    };
                  })
                }
              >
                Add a phase
              </button>
            )}
            {proposalEditing && proposalMathLine}
            {planError && <p className="hint plan-error">{planError}</p>}
            <div className="button-row">
              <button className="primary" onClick={applyProposal}>Apply this plan</button>
              <button
                className="secondary"
                onClick={() => setProposalEditing((v) => !v)}
              >
                {proposalEditing ? 'Done editing' : 'Edit'}
              </button>
              <button
                className="secondary"
                onClick={() => { setProposal(null); setProposalEditing(false); setEditing(true); }}
              >
                Edit description
              </button>
              <button
                className="secondary"
                onClick={() => { setProposal(null); setProposalEditing(false); setEditing(false); setPlanError(''); }}
              >
                Discard
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="lesson-text">
              Describe your real schedule and the AI will propose dated phases,
              light stretches and heavy stretches, for you to confirm. Nothing
              changes until you apply it.
            </p>
            <div className="plan-chips">
              {exampleChips.map((chip) => (
                <button key={chip} className="plan-chip" onClick={() => setNote(chip)}>
                  {chip}
                </button>
              ))}
            </div>
            <AnswerBox
              value={note}
              onChange={setNote}
              placeholder="Describe your stretch in your own words: light until [date or event], heavier after, any dates that matter…"
              micLabel="🎤 Describe it out loud"
              hint="Type or talk. Dates and events help."
            />
            {planError && <p className="hint plan-error">{planError}</p>}
            <div className="button-row">
              <button
                className="primary"
                disabled={!note.trim() || asking}
                onClick={askAi}
              >
                {asking ? 'Asking the AI…' : 'Propose phases with AI'}
              </button>
              {plan.personalized && (
                <button className="secondary" onClick={() => setEditing(false)}>
                  Keep current plan
                </button>
              )}
            </div>
          </>
        )}
      </section>

      <section className="plan-card" aria-label="Progress by path">
        <h3>Where you stand</h3>
        <div className="plan-standing">
          <div className="plan-standing-row">
            <span>Interview Path</span>
            <strong>{interviewDone}/{interviewTotal} chunks</strong>
          </div>
          <div className="plan-standing-row">
            <span>MFT Path</span>
            <strong>{mftDone}/{mftTotal} chunks</strong>
          </div>
          <div className="plan-standing-row">
            <span>MFT-only ahead</span>
            <strong>{mftOnlyRemaining(progress, topics)} chunks</strong>
          </div>
          <div className="plan-standing-row">
            <span>Overall green</span>
            <strong>{plan.doneChunks}/{plan.totalChunks}</strong>
          </div>
          <div className="plan-standing-row">
            <span>Streak</span>
            <strong>🔥 {plan.streakDays} days</strong>
          </div>
          <div className="plan-standing-row">
            <span>Boss level</span>
            <strong>
              {plan.bossBest
                ? `best ${plan.bossBest.score}/${plan.bossBest.total}`
                : 'unlocks at 4 banked topics'}
            </strong>
          </div>
          {plan.simulationsDone > 0 && (
            <div className="plan-standing-row">
              <span>Timed simulations</span>
              <strong>{plan.simulationsDone} done</strong>
            </div>
          )}
        </div>
        <div className="mft-curriculum">
          {groups.map((group) => (
            <div key={group.category} className="mft-category plan-category">
              <div className="mft-category-head">
                <span className="mft-category-name">{group.category}</span>
                <span className="mft-category-weight">{group.weight}</span>
              </div>
              <span className="mft-category-counts">
                {group.chunksDone}/{group.chunksTotal} chunks
              </span>
              <span
                className="mft-progress"
                role="progressbar"
                aria-label={`${group.category} progress`}
                aria-valuenow={Math.round(group.pct * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span className="mft-progress-fill" style={{ width: `${Math.round(group.pct * 100)}%` }} />
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
