import type { Card, FlaggedQuestion, Progress, StillLearningCard, Topic, TopicProgress } from './types';
import { patternForQuestion } from '../data/patterns';
import { DEFAULT_CHUNKS_PER_DAY, sanitizePlanPhases } from './planPhases';
import type { PlanPhase } from './types';
import { deckOutcome, type CardOutcome } from './flashcardVoice';

export const DAILY_ROUND_GOAL = 3;
export const REVIEW_CAP = 3;
export const HEARTS_PER_DAY = 5;
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];
/** Adaptive review: intervals grow by a per-topic ease factor, Duolingo-style. */
export const INITIAL_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;
export const MAX_REVIEW_INTERVAL = 60;
/**
 * Pre-test horizon: while a learner-chosen MFT date is still ahead,
 * intervals cap at a week so recall is proven repeatedly before the
 * test. With no date chosen there is no horizon to protect, so the
 * normal long cap applies. No date is ever assumed for the learner.
 */
export function maxReviewInterval(today = todayISO(), mftDate?: string | null): number {
  if (!isISODate(mftDate)) return MAX_REVIEW_INTERVAL;
  return today <= mftDate ? 7 : MAX_REVIEW_INTERVAL;
}

/** Strict YYYY-MM-DD check, so a stray import value cannot drive pacing. */
export function isISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

/** Whole days from today until the MFT date; negative once it has passed. */
export function daysUntilMft(mftDate: string, today = todayISO()): number {
  const [y, m, d] = mftDate.split('-').map(Number);
  const [ty, tm, td] = today.split('-').map(Number);
  return Math.round(
    (new Date(y, m - 1, d).getTime() - new Date(ty, tm - 1, td).getTime()) / 86400000,
  );
}

/** Set (or clear, with null) the planned MFT date. Either way the
 * first-run setup counts as answered, so it never nags again. */
export function setMftDate(prev: Progress, date: string | null): Progress {
  const p: Progress = structuredClone(prev);
  p.mftDate = isISODate(date) ? date : null;
  p.mftSetupSeen = true;
  return p;
}

/** "Not sure yet" on first run: remember the skip, ask never again. */
export function setStudyChunks(prev: Progress, chunks: number): Progress {
  const p: Progress = structuredClone(prev);
  p.studyChunksPerDay = [5, 10, 15].includes(chunks) ? chunks : DEFAULT_CHUNKS_PER_DAY;
  delete p.studyHoursPerDay;
  return p;
}

/** Apply AI-proposed phases after the learner confirms them. Phases are
 * re-sanitized here so no caller can store an unvalidated plan. */
export function setPlanPhases(
  prev: Progress,
  phases: PlanPhase[],
  explanation = '',
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  p.planPhases = sanitizePlanPhases(phases, { mftDate: p.mftDate });
  p.planExplanation = explanation.trim().slice(0, 600);
  p.planCreatedOn = today;
  return p;
}

/** Back to the default plan: one daily chunk pace driving the quest. */
export function clearPlanPhases(prev: Progress): Progress {
  const p: Progress = structuredClone(prev);
  p.planPhases = [];
  p.planExplanation = '';
  delete p.planCreatedOn;
  return p;
}

export function setInterviewDate(prev: Progress, date: string | null): Progress {
  const p: Progress = structuredClone(prev);
  p.interviewDate = isISODate(date) ? date : null;
  return p;
}

/** Remember questions a simulation showed, so the next one prefers unseen. */
export function recordSeenQuestions(prev: Progress, ids: string[]): Progress {
  const p: Progress = structuredClone(prev);
  const seen = new Set(p.seenQuestionIds ?? []);
  for (const id of ids) seen.add(id);
  p.seenQuestionIds = [...seen];
  return p;
}

export function skipMftSetup(prev: Progress): Progress {
  const p: Progress = structuredClone(prev);
  p.mftSetupSeen = true;
  return p;
}
/** Streak freezes: earn one per 7 quest-complete days, hold at most 2. */
export const MAX_STREAK_FREEZES = 2;
export const QUEST_DAYS_PER_FREEZE = 7;
/** XP bonus paid once, on the day the quest first completes. */
export const QUEST_XP_BONUS = 20;

export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return todayISO(date);
}

export function emptyProgress(): Progress {
  return {
    version: 2,
    xp: 0,
    topics: {},
    errors: [],
    flaggedQuestions: [],
    stillLearningCards: [],
    activeDays: [],
    roundsByDay: {},
    heartsByDay: {},
    checkpoints: {},
    mixedReviewDays: [],
    reviewDeckDays: [],
    streakFreezes: 0,
    frozenDays: [],
    freezeMilestonesAwarded: 0,
    simulationDays: [],
    codingDone: {},
    codingReviews: {},
    mockInterviewDone: {},
    mockInterviewRecent: [],
    mockInterviewDays: [],
    bossDays: [],
    bossBest: null,
    fakeStudentDone: {},
    connectionsDone: {},
    mftDate: null,
    interviewDate: null,
    seenQuestionIds: [],
    mftSetupSeen: false,
    studyChunksPerDay: DEFAULT_CHUNKS_PER_DAY,
    planPhases: [],
    planExplanation: '',
    questByDay: {},
    questCompleteDays: [],
    questRewardDays: [],
    questCelebratedDays: [],
    questFreezeMilestones: 0,
  };
}

function topicProgress(p: Progress, topicId: string): TopicProgress {
  if (!p.topics[topicId]) {
    p.topics[topicId] = {
      chunksDone: {},
      reviewDue: null,
      reviewIntervalDays: REVIEW_INTERVALS[0],
      timesReviewed: 0,
      shaky: false,
      bankedOn: null,
      ease: INITIAL_EASE,
      reviewStreak: 0,
    };
  }
  return p.topics[topicId];
}

export function chunksDoneCount(p: Progress, topic: Topic): number {
  const done = p.topics[topic.id]?.chunksDone ?? {};
  return topic.chunks.filter((c) => done[c.id]).length;
}

export function isTopicComplete(p: Progress, topic: Topic): boolean {
  return chunksDoneCount(p, topic) === topic.chunks.length;
}

/**
 * Mark a chunk complete. XP and the daily round are awarded only the first
 * time, so reopening a green chunk to reread it can never inflate progress
 * or take anything away.
 */
export function completeChunk(
  prev: Progress,
  topic: Topic,
  chunkId: string,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  const tp = topicProgress(p, topic.id);
  if (tp.chunksDone[chunkId]) return p;
  tp.chunksDone[chunkId] = today;
  p.xp += 10;
  recordRound(p, today);
  const chunk = topic.chunks.find((c) => c.id === chunkId);
  if (chunk?.kind === 'teachback' && !tp.bankedOn) {
    // Banking a topic starts its spaced-review clock.
    tp.bankedOn = today;
    tp.reviewIntervalDays = REVIEW_INTERVALS[0];
    tp.reviewDue = addDays(today, tp.reviewIntervalDays);
  }
  return p;
}

export function recordRound(p: Progress, today = todayISO()): void {
  // Coming back after a missed day: a held freeze covers the gap first,
  // so today's round continues the streak instead of restarting it.
  applyStreakFreezes(p, today);
  p.roundsByDay[today] = (p.roundsByDay[today] ?? 0) + 1;
  if (!p.activeDays.includes(today)) p.activeDays.push(today);

}

/**
 * Cover missed days with held streak freezes, Duolingo-style, so a rest
 * day (a rest day, an exam day, a plain tired day) does not break the chain.
 * A freeze is only spent when it actually bridges back to the existing
 * streak: if the gap is longer than the freezes held, nothing is spent
 * and the streak honestly ends. Mutates the passed progress object,
 * which callers always clone first.
 */
export function applyStreakFreezes(p: Progress, today = todayISO()): void {
  if (p.streakFreezes <= 0 || p.activeDays.length === 0) return;
  const covered = new Set([...p.activeDays, ...p.frozenDays]);
  const anchor = covered.has(today) ? today : addDays(today, -1);
  // Most recent covered day at or before the anchor.
  let cursor = anchor;
  let missed = 0;
  while (!covered.has(cursor)) {
    missed += 1;
    if (missed > p.streakFreezes) return; // gap too long; do not waste freezes
    cursor = addDays(cursor, -1);
  }
  // Spend one freeze per missed day between that day and the anchor.
  for (let i = 1; i <= missed; i += 1) {
    const day = addDays(cursor, i);
    if (!p.frozenDays.includes(day)) p.frozenDays.push(day);
  }
  p.streakFreezes -= missed;
}

export function roundsToday(p: Progress, today = todayISO()): number {
  return p.roundsByDay[today] ?? 0;
}

/**
 * Count one finished Review or Speak quest item. Learn needs no counter:
 * it derives from chunk completion dates, so extra chunks always count.
 */
export function bumpQuestActivity(
  p: Progress,
  part: 'review' | 'speak',
  count = 1,
  today = todayISO(),
): void {
  p.questByDay = p.questByDay ?? {};
  const day = p.questByDay[today] ?? { review: 0, speak: 0 };
  day[part] += count;
  p.questByDay[today] = day;
}

export function recordQuestActivity(
  prev: Progress,
  part: 'review' | 'speak',
  count = 1,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  bumpQuestActivity(p, part, count, today);
  return p;
}

/**
 * Record a completed plan-based quest day and pay out streak freezes:
 * one per 7 quest-complete days, held at most 2. Called by the app when
 * the quest status first reads complete, so the freeze follows the
 * real quest instead of a round count.
 */
export function noteQuestCompleteDay(
  prev: Progress,
  complete: boolean,
  today = todayISO(),
): Progress {
  if (!complete || (prev.questCompleteDays ?? []).includes(today)) return prev;
  const p: Progress = structuredClone(prev);
  p.questCompleteDays = [...(p.questCompleteDays ?? []), today];
  const milestones = Math.floor(p.questCompleteDays.length / QUEST_DAYS_PER_FREEZE);
  const paid = p.questFreezeMilestones ?? 0;
  if (milestones > paid) {
    p.streakFreezes = Math.min(MAX_STREAK_FREEZES, p.streakFreezes + (milestones - paid));
    p.questFreezeMilestones = milestones;
  }
  return p;
}


/**
 * Pay the quest-complete reward exactly once per day: the XP bonus,
 * plus the freeze-milestone bookkeeping in noteQuestCompleteDay.
 * Safe to call on every render where the quest reads complete; days
 * already rewarded return the progress untouched, so the bonus can
 * never be farmed by reloading or doing extra chunks.
 */
export function claimQuestReward(
  prev: Progress,
  complete: boolean,
  today = todayISO(),
): Progress {
  if (!complete) return prev;
  let p = noteQuestCompleteDay(prev, true, today);
  if ((p.questRewardDays ?? []).includes(today)) return p;
  if (p === prev) p = structuredClone(prev);
  p.questRewardDays = [...(p.questRewardDays ?? []), today];
  p.xp += QUEST_XP_BONUS;
  return p;
}

/** Remember the quest-complete popup was seen, so it shows once a day. */
export function dismissQuestCelebration(
  prev: Progress,
  today = todayISO(),
): Progress {
  if ((prev.questCelebratedDays ?? []).includes(today)) return prev;
  const p: Progress = structuredClone(prev);
  p.questCelebratedDays = [...(p.questCelebratedDays ?? []), today];
  return p;
}

export function heartsToday(p: Progress, today = todayISO()): number {
  return p.heartsByDay[today] ?? HEARTS_PER_DAY;
}

export function loseHeart(prev: Progress, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.heartsByDay[today] = Math.max(0, heartsToday(p, today) - 1);
  return p;
}

/** Consecutive active days ending today, or yesterday if today is not done yet. */
export function streak(p: Progress, today = todayISO()): number {
  const days = new Set([...p.activeDays, ...p.frozenDays]);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export interface ReviewItem {
  topic: Topic;
  shaky: boolean;
  due: string;
}

/**
 * Due reviews, shakiest first, capped so the queue never becomes debt.
 * Anything past the cap simply stays due for tomorrow.
 */
export function dueReviews(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
  cap = REVIEW_CAP,
): ReviewItem[] {
  return topics
    .flatMap((topic) => {
      const tp = p.topics[topic.id];
      if (!tp?.reviewDue || tp.reviewDue > today) return [];
      return [{ topic, shaky: tp.shaky, due: tp.reviewDue }];
    })
    .sort((a, b) => Number(b.shaky) - Number(a.shaky) || a.due.localeCompare(b.due))
    .slice(0, cap);
}

/**
 * Grade a spaced review with a per-topic adaptive interval, modeled on how
 * Duolingo schedules against estimated memory half-life: the interval is
 * multiplied by this topic's ease factor, clean recalls raise the ease so
 * solid topics stretch out fast, and misses shrink the ease and bring the
 * topic back tomorrow. Passing a review that was overdue stretches a
 * little further, because recalling after a longer gap is stronger proof.
 */
export function gradeReview(
  prev: Progress,
  topic: Topic,
  passed: boolean,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  const tp = topicProgress(p, topic.id);
  tp.timesReviewed += 1;
  if (passed) {
    const overdue = tp.reviewDue !== null && tp.reviewDue < today;
    const growth = tp.ease * (overdue ? 1.2 : 1);
    tp.reviewIntervalDays = Math.min(
      maxReviewInterval(today, p.mftDate),
      Math.max(tp.reviewIntervalDays + 1, Math.round(tp.reviewIntervalDays * growth)),
    );
    tp.ease = Math.min(MAX_EASE, tp.ease + 0.15);
    tp.reviewStreak += 1;
    tp.shaky = false;
    p.xp += 15;
    // Gentle hearts: a passed review earns one back. No lockout ever.
    p.heartsByDay[today] = Math.min(HEARTS_PER_DAY, heartsToday(p, today) + 1);
  } else {
    tp.reviewIntervalDays = 1;
    tp.ease = Math.max(MIN_EASE, tp.ease - 0.3);
    tp.reviewStreak = 0;
    tp.shaky = true;
  }
  tp.reviewDue = addDays(today, tp.reviewIntervalDays);
  bumpQuestActivity(p, 'review', 1, today);
  recordRound(p, today);
  return p;
}

/**
 * The mixed daily round: interleaved retrieval from older banked topics,
 * shakiest and longest-waiting first. Returns null for a brand-new learner
 * with nothing banked yet, or once today's mixed round is done.
 */
export function mixedReviewTopic(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
): Topic | null {
  if (p.mixedReviewDays.includes(today)) return null;
  const candidates = topics.filter((t) => {
    const tp = p.topics[t.id];
    return tp?.bankedOn && tp.bankedOn < today;
  });
  if (candidates.length === 0) return null;
  return [...candidates].sort((a, b) => {
    const ta = p.topics[a.id];
    const tb = p.topics[b.id];
    return (
      Number(tb.shaky) - Number(ta.shaky) ||
      (ta.reviewDue ?? '9999').localeCompare(tb.reviewDue ?? '9999') ||
      ta.ease - tb.ease
    );
  })[0];
}

export function mixedReviewTopics(p: Progress, topics: Topic[], today = todayISO(), count = 5): Topic[] {
  if (p.mixedReviewDays.includes(today)) return [];
  const candidates = topics.filter((t) => {
    const tp = p.topics[t.id];
    return tp?.bankedOn && tp.bankedOn < today;
  });
  return [...candidates].sort((a, b) => {
    const ta = p.topics[a.id]; const tb = p.topics[b.id];
    return Number(tb.shaky) - Number(ta.shaky) ||
      (ta.reviewDue ?? '9999').localeCompare(tb.reviewDue ?? '9999') || ta.ease - tb.ease;
  }).slice(0, count);
}

export function recordMixedReview(prev: Progress, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  if (!p.mixedReviewDays.includes(today)) p.mixedReviewDays.push(today);
  return p;
}


export const REVIEW_DECK_CAP = 10;

export interface DeckCard {
  topic: Topic;
  card: Card;
}

/**
 * The review deck: due still-learning cards first (never dropped, even
 * before their topic banks), then flashcards from banked topics
 * (teach-back passed), so review never becomes guessing at unlearned
 * material. Shakiest and longest-waiting topics deal first, interleaved
 * round-robin so one topic cannot fill the whole session. Capped so a
 * session stays one small round.
 */
export function reviewDeck(
  p: Progress,
  topics: Topic[],
  cap = REVIEW_DECK_CAP,
  today = todayISO(),
): DeckCard[] {
  const deck: DeckCard[] = [];
  // Still-learning cards resurface first, due ones only, even when their
  // topic is not banked yet: she met the card and said she does not know
  // it, so it is never dropped waiting for the topic to bank.
  const dealtCards = new Set<string>();
  for (const entry of dueStillLearningCards(p, today)) {
    if (deck.length >= cap) break;
    const topic = topics.find((t) => t.id === entry.topicId);
    if (!topic) continue;
    const card = topic.cards.find((c) => c.front === entry.front) ?? {
      front: entry.front,
      back: entry.back,
    };
    deck.push({ topic, card });
    dealtCards.add(stillLearningCardId(entry.topicId, entry.front));
  }
  const banked = topics
    .filter((t) => p.topics[t.id]?.bankedOn && t.cards.length > 0)
    .sort((a, b) => {
      const ta = p.topics[a.id];
      const tb = p.topics[b.id];
      return (
        Number(tb.shaky) - Number(ta.shaky) ||
        (ta.reviewDue ?? '9999').localeCompare(tb.reviewDue ?? '9999') ||
        ta.ease - tb.ease
      );
    });
  for (let round = 0; deck.length < cap; round += 1) {
    let dealt = false;
    for (const topic of banked) {
      if (deck.length >= cap) break;
      // Rotate the starting card per topic so repeat sessions vary.
      const card = topic.cards[(round + p.topics[topic.id].timesReviewed) % topic.cards.length];
      if (round >= topic.cards.length) continue;
      if (dealtCards.has(stillLearningCardId(topic.id, card.front))) continue;
      deck.push({ topic, card });
      dealt = true;
    }
    if (!dealt) break;
  }
  return deck;
}

export interface DeckResult {
  topicId: string;
  topicTitle?: string;
  /** Card front/back, so still-learning settles per card, not per topic. */
  front?: string;
  back?: string;
  gotIt: boolean;
  /** Voice verdict when she said it out loud; absent = self-graded. */
  outcome?: CardOutcome;
}

/**
 * Grade one finished review-deck session. Per topic: all cards recalled
 * stretches the adaptive interval (more gently than a full teach-back
 * review, because flashcards are lighter proof); a voice yellow (partly)
 * brings it back in two days without flagging it shaky; any red or
 * "still shaky" card flags the topic and brings its review back tomorrow. The session
 * counts as exactly one quest round, and only the first session each day
 * moves scheduling or XP, so the deck cannot be farmed.
 */
export function gradeDeckSession(
  prev: Progress,
  results: DeckResult[],
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  if (results.length === 0) return p;
  // Still-learning settles per card on every session, even a repeat one
  // that no longer moves scheduling or XP: a missed card is never
  // dropped just because the deck was already counted today.
  for (const r of results) {
    if (!r.front) continue;
    const outcome = r.outcome ?? (r.gotIt ? 'self-got' : 'self-shaky');
    if (outcome === 'correct' || outcome === 'self-got') {
      const id = stillLearningCardId(r.topicId, r.front);
      p.stillLearningCards = (p.stillLearningCards ?? []).filter((c) => c.id !== id);
    } else {
      upsertStillLearning(
        p,
        {
          topicId: r.topicId,
          topicTitle: r.topicTitle ?? r.topicId,
          front: r.front,
          back: r.back ?? '',
        },
        today,
      );
    }
  }
  if (p.reviewDeckDays.includes(today)) return p;
  const byTopic = new Map<string, CardOutcome[]>();
  for (const r of results) {
    const outcome = r.outcome ?? (r.gotIt ? 'self-got' : 'self-shaky');
    byTopic.set(r.topicId, [...(byTopic.get(r.topicId) ?? []), outcome]);
  }
  for (const [topicId, outcomes] of byTopic) {
    const scheduling = deckOutcome(outcomes);
    const tp = topicProgress(p, topicId);
    if (!tp.bankedOn) continue;
    tp.timesReviewed += 1;
    if (scheduling === 'stretch') {
      tp.reviewIntervalDays = Math.min(
        maxReviewInterval(today, p.mftDate),
        Math.max(tp.reviewIntervalDays + 1, Math.round(tp.reviewIntervalDays * 1.5)),
      );
      tp.ease = Math.min(MAX_EASE, tp.ease + 0.1);
      tp.shaky = false;
      tp.reviewDue = addDays(today, tp.reviewIntervalDays);
    } else if (scheduling === 'sooner') {
      // Yellow: partly there. Back in two days, ease dips a little,
      // but not flagged shaky — she had most of it.
      tp.ease = Math.max(MIN_EASE, tp.ease - 0.05);
      tp.shaky = false;
      tp.reviewIntervalDays = 2;
      tp.reviewDue = addDays(today, 2);
    } else {
      tp.ease = Math.max(MIN_EASE, tp.ease - 0.2);
      tp.shaky = true;
      tp.reviewIntervalDays = 1;
      tp.reviewDue = addDays(today, 1);
    }
  }
  const bankedReviewed = [...byTopic.keys()].filter((id) => p.topics[id]?.bankedOn).length;
  bumpQuestActivity(p, 'review', Math.max(1, bankedReviewed), today);
  if (results.some((r) => r.outcome && r.outcome !== 'self-got' && r.outcome !== 'self-shaky')) {
    bumpQuestActivity(p, 'speak', 1, today);
  }
  p.xp += 10;
  p.reviewDeckDays.push(today);
  recordRound(p, today);
  return p;
}

export function weakSpots(p: Progress, topics: Topic[]): Topic[] {
  const unresolved = new Set(
    p.errors.filter((e) => !e.resolved).map((e) => e.topicId),
  );
  const flagged = new Set((p.flaggedQuestions ?? []).map((f) => f.topicId));
  const stillLearning = new Set((p.stillLearningCards ?? []).map((c) => c.topicId));
  return topics.filter(
    (t) =>
      p.topics[t.id]?.shaky ||
      unresolved.has(t.id) ||
      flagged.has(t.id) ||
      stillLearning.has(t.id),
  );
}

export function recordError(
  prev: Progress,
  entry: Omit<Progress['errors'][number], 'id' | 'resolved'>,
): Progress {
  const p: Progress = structuredClone(prev);
  p.errors.unshift({
    ...entry,
    patternId: entry.patternId ?? patternForQuestion(entry.topicId, entry.question),
    id: `${entry.topicId}-${entry.day}-${p.errors.length}`,
    resolved: false,
  });
  const tp = topicProgress(p, entry.topicId);
  tp.shaky = true;
  return p;
}

/** Legacy resolver kept for import compatibility; UI no longer uses it. */
export function resolveError(prev: Progress, errorId: string): Progress {
  const p: Progress = structuredClone(prev);
  const entry = p.errors.find((e) => e.id === errorId);
  if (entry) entry.resolved = true;
  return p;
}

/**
 * Error-log integrity: a mistake clears only after a correct re-answer
 * on a later day. Same-day correct is practice, not proof.
 */
export function recordErrorRetest(
  prev: Progress, errorId: string, correct: boolean, today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  const entry = p.errors.find((e) => e.id === errorId);
  if (!entry) return p;
  if (entry.lastAttemptDay !== today) bumpQuestActivity(p, 'review', 1, today);
  entry.lastAttemptDay = today;
  if (correct && today > entry.day) {
    entry.resolved = true;
    const tp = p.topics[entry.topicId];
    if (tp && !p.errors.some((e) => e.topicId === entry.topicId && !e.resolved)) tp.shaky = false;
  }
  return p;
}

/** Stable identity for a flagged question across practice and checkpoints. */
export function flaggedQuestionId(topicId: string, question: string): string {
  return `${topicId}::${question}`;
}

export function isFlagged(p: Progress, topicId: string, question: string): boolean {
  const id = flaggedQuestionId(topicId, question);
  return (p.flaggedQuestions ?? []).some((f) => f.id === id);
}

/** Clear a topic's shaky flag once nothing shaky remains attached to it. */
function refreshShaky(p: Progress, topicId: string): void {
  const tp = p.topics[topicId];
  if (!tp) return;
  const stillShaky =
    p.errors.some((e) => e.topicId === topicId && !e.resolved) ||
    (p.flaggedQuestions ?? []).some((f) => f.topicId === topicId) ||
    (p.stillLearningCards ?? []).some((c) => c.topicId === topicId);
  if (!stillShaky) tp.shaky = false;
}

/**
 * Toggle a "come back to this" flag. One tap, no penalty: no heart, no
 * XP change, no round recorded. Flagging sends the question into review
 * tomorrow and marks its topic shaky (a banked topic's review is pulled
 * to tomorrow too, unless one is already due sooner). Tapping again
 * unflags it completely, because the learner is the judge of whether
 * she actually understands it now.
 */
export function toggleFlaggedQuestion(
  prev: Progress,
  snapshot: Omit<FlaggedQuestion, 'id' | 'flaggedOn' | 'due'>,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  p.flaggedQuestions = p.flaggedQuestions ?? [];
  const id = flaggedQuestionId(snapshot.topicId, snapshot.question);
  const existing = p.flaggedQuestions.findIndex((f) => f.id === id);
  if (existing >= 0) {
    p.flaggedQuestions.splice(existing, 1);
    refreshShaky(p, snapshot.topicId);
    return p;
  }
  const tomorrow = addDays(today, 1);
  p.flaggedQuestions.push({ ...snapshot, id, flaggedOn: today, due: tomorrow });
  const tp = topicProgress(p, snapshot.topicId);
  tp.shaky = true;
  if (tp.bankedOn && (!tp.reviewDue || tp.reviewDue > tomorrow)) {
    tp.reviewDue = tomorrow;
    tp.reviewIntervalDays = 1;
  }
  return p;
}

/** Flagged questions due in review today, oldest first. */
export function dueFlaggedQuestions(p: Progress, today = todayISO()): FlaggedQuestion[] {
  return (p.flaggedQuestions ?? [])
    .filter((f) => f.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.flaggedOn.localeCompare(b.flaggedOn));
}

/**
 * Answer a flagged question in review. It clears only on a correct
 * answer given without flagging it again: right-but-still-shaky and
 * wrong both send it back tomorrow, still flagged. No heart is lost
 * either way; honesty here is free.
 */
export function answerFlaggedQuestion(
  prev: Progress,
  id: string,
  correct: boolean,
  stillFlagged: boolean,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  p.flaggedQuestions = p.flaggedQuestions ?? [];
  const entry = p.flaggedQuestions.find((f) => f.id === id);
  if (!entry) return p;
  bumpQuestActivity(p, 'review', 1, today);
  if (correct && !stillFlagged) {
    p.flaggedQuestions = p.flaggedQuestions.filter((f) => f.id !== id);
    refreshShaky(p, entry.topicId);
  } else {
    entry.due = addDays(today, 1);
    const tp = topicProgress(p, entry.topicId);
    tp.shaky = true;
  }
  return p;
}

/* ---------------- Still-learning flashcards ---------------- */

/** Stable identity for a flashcard across chunk, deck, and glossary. */
export function stillLearningCardId(topicId: string, front: string): string {
  return `${topicId}::${front}`;
}

export function isStillLearning(p: Progress, topicId: string, front: string): boolean {
  const id = stillLearningCardId(topicId, front);
  return (p.stillLearningCards ?? []).some((c) => c.id === id);
}

/** Cards due to resurface today, oldest first. */
export function dueStillLearningCards(p: Progress, today = todayISO()): StillLearningCard[] {
  return (p.stillLearningCards ?? [])
    .filter((c) => c.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due) || a.flaggedOn.localeCompare(b.flaggedOn));
}

function upsertStillLearning(
  p: Progress,
  card: { topicId: string; topicTitle: string; front: string; back: string },
  today: string,
): void {
  p.stillLearningCards = p.stillLearningCards ?? [];
  const id = stillLearningCardId(card.topicId, card.front);
  const existing = p.stillLearningCards.find((c) => c.id === id);
  if (existing) {
    existing.misses += 1;
    existing.back = card.back;
    existing.due = addDays(today, 1);
  } else {
    p.stillLearningCards.push({
      ...card,
      id,
      flaggedOn: today,
      due: addDays(today, 1),
      misses: 1,
    });
  }
  const tp = topicProgress(p, card.topicId);
  tp.shaky = true;
  const tomorrow = addDays(today, 1);
  if (tp.bankedOn && (!tp.reviewDue || tp.reviewDue > tomorrow)) {
    tp.reviewDue = tomorrow;
    tp.reviewIntervalDays = 1;
  }
}

/**
 * Record cards rated "still learning" at the end of a flashcard chunk.
 * They are never dropped, however many passes they miss: each one
 * resurfaces in the review deck from tomorrow until recalled.
 */
export function recordStillLearningCards(
  prev: Progress,
  cards: { topicId: string; topicTitle: string; front: string; back: string }[],
  today = todayISO(),
): Progress {
  if (cards.length === 0) return prev;
  const p: Progress = structuredClone(prev);
  for (const card of cards) upsertStillLearning(p, card, today);
  return p;
}

/** A card recalled cleanly leaves the still-learning list. */
export function clearStillLearningCards(
  prev: Progress,
  cards: { topicId: string; front: string }[],
): Progress {
  if (cards.length === 0 || !(prev.stillLearningCards ?? []).length) return prev;
  const p: Progress = structuredClone(prev);
  const ids = new Set(cards.map((c) => stillLearningCardId(c.topicId, c.front)));
  const topicsTouched = new Set(
    (p.stillLearningCards ?? []).filter((c) => ids.has(c.id)).map((c) => c.topicId),
  );
  p.stillLearningCards = (p.stillLearningCards ?? []).filter((c) => !ids.has(c.id));
  topicsTouched.forEach((topicId) => refreshShaky(p, topicId));
  return p;
}

/**
 * Hand-flag a card "come back to this" (or unflag it). Flagging is the
 * same still-learning list, due tomorrow, no penalty.
 */
export function toggleStillLearningCard(
  prev: Progress,
  card: { topicId: string; topicTitle: string; front: string; back: string },
  today = todayISO(),
): Progress {
  if (isStillLearning(prev, card.topicId, card.front)) {
    return clearStillLearningCards(prev, [card]);
  }
  return recordStillLearningCards(prev, [card], today);
}

export function recordSimulation(prev: Progress, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.simulationDays = p.simulationDays ?? [];
  if (!p.simulationDays.includes(today)) p.simulationDays.push(today);
  recordRound(p, today);
  return p;
}

export function recordCoding(prev: Progress, patternId: string, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.codingDone = p.codingDone ?? {};
  p.codingReviews = p.codingReviews ?? {};
  if (!p.codingDone[patternId]) {
    p.codingDone[patternId] = today;
    p.xp += 15;
    recordRound(p, today);
    // First completion starts the spaced-review clock, like banking a
    // topic: writing two-sum once does not mean you can write it cold later.
    p.codingReviews[patternId] = {
      due: addDays(today, 1),
      intervalDays: 1,
      ease: INITIAL_EASE,
      timesReviewed: 0,
      shaky: false,
      lastDone: today,
    };
  }
  return p;
}

/** Coding patterns due for spaced review, shakiest and oldest first. */
export function dueCodingReviews(
  p: Progress,
  today = todayISO(),
  cap = REVIEW_CAP,
): { patternId: string; shaky: boolean; due: string }[] {
  return Object.entries(p.codingReviews ?? {})
    .filter(([, r]) => r.due <= today)
    .map(([patternId, r]) => ({ patternId, shaky: r.shaky, due: r.due }))
    .sort((a, b) => Number(b.shaky) - Number(a.shaky) || a.due.localeCompare(b.due))
    .slice(0, cap);
}

/**
 * Grade a coding-pattern review after re-writing the pseudocode and
 * comparing with the model. Same adaptive logic as topic reviews: clean
 * recall stretches by ease (capped weekly before the MFT), a shaky rewrite
 * returns tomorrow. XP and the quest round land once per pattern per day,
 * so reviews cannot be farmed.
 */
export function gradeCodingReview(
  prev: Progress,
  patternId: string,
  passed: boolean,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  p.codingReviews = p.codingReviews ?? {};
  const existing = p.codingReviews[patternId];
  if (!existing) return recordCoding(p, patternId, today);
  const firstToday = existing.lastDone !== today;
  existing.timesReviewed += 1;
  existing.lastDone = today;
  if (passed) {
    const overdue = existing.due < today;
    const growth = existing.ease * (overdue ? 1.2 : 1);
    existing.intervalDays = Math.min(
      maxReviewInterval(today, p.mftDate),
      Math.max(existing.intervalDays + 1, Math.round(existing.intervalDays * growth)),
    );
    existing.ease = Math.min(MAX_EASE, existing.ease + 0.15);
    existing.shaky = false;
    if (firstToday) p.xp += 10;
  } else {
    existing.intervalDays = 1;
    existing.ease = Math.max(MIN_EASE, existing.ease - 0.3);
    existing.shaky = true;
  }
  existing.due = addDays(today, existing.intervalDays);
  if (firstToday) {
    bumpQuestActivity(p, 'review', 1, today);
    recordRound(p, today);
  }
  return p;
}

/**
 * A finished mock interview counts as one quest round. XP and the round
 * land once per day so it cannot be farmed; the rotation record updates
 * every time so tomorrow's problem differs.
 */
export function recordMockInterview(prev: Progress, patternId: string, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.mockInterviewDone = p.mockInterviewDone ?? {};
  p.mockInterviewRecent = p.mockInterviewRecent ?? [];
  p.mockInterviewDays = p.mockInterviewDays ?? [];
  p.mockInterviewDone[patternId] = today;
  p.mockInterviewRecent = [...p.mockInterviewRecent, patternId].slice(-10);
  if (!p.mockInterviewDays.includes(today)) {
    p.mockInterviewDays.push(today);
    p.xp += 20;
    recordRound(p, today);
  }
  return p;
}

/** Boss level: one quest round and XP for the first completion each day. */
export function recordBoss(prev: Progress, score: number, total: number, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.bossDays = p.bossDays ?? [];
  if (!p.bossBest || score > p.bossBest.score) p.bossBest = { score, total, day: today };
  if (!p.bossDays.includes(today)) {
    p.bossDays.push(today);
    p.xp += 20;
    recordRound(p, today);
  }
  return p;
}

/** Fake-student teach-back: XP and a round the first time per topic per day. */
export function recordFakeStudent(prev: Progress, topicId: string, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.fakeStudentDone = p.fakeStudentDone ?? {};
  if (p.fakeStudentDone[topicId] !== today) {
    p.fakeStudentDone[topicId] = today;
    p.xp += 15;
    recordRound(p, today);
  }
  return p;
}

/**
 * A connection chunk finished: two topics combined in one answer.
 * XP only the first time; redoing it is practice, not farming.
 */
export function recordConnectionChunk(
  prev: Progress,
  connectionId: string,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  p.connectionsDone = p.connectionsDone ?? {};
  if (!p.connectionsDone[connectionId]) {
    p.connectionsDone[connectionId] = today;
    p.xp += 20;
    recordRound(p, today);
  }
  return p;
}

/** First topic on the path with an unfinished chunk: where "continue" goes. */
export function currentTopic(p: Progress, topics: Topic[]): Topic | null {
  return topics.find((t) => !isTopicComplete(p, t)) ?? null;
}

const RANK_THRESHOLDS: [number, string][] = [
  [0, 'Warming Up'],
  [100, 'Finding the Rhythm'],
  [300, 'Chunk by Chunk'],
  [600, 'Interview Ready-ish'],
  [1000, 'MFT Seasoned'],
  [1600, 'Legendary Learner'],
];

export function rank(xp: number): { title: string; nextAt: number | null } {
  let title = RANK_THRESHOLDS[0][1];
  let nextAt: number | null = null;
  for (const [at, name] of RANK_THRESHOLDS) {
    if (xp >= at) title = name;
    else {
      nextAt = at;
      break;
    }
  }
  return { title, nextAt };
}

const STORAGE_KEY = 'cs-duolingo-progress-v1';

/**
 * Migrate a parsed progress object of any known version to the current
 * shape. Version 1 progress (fixed review ladder) gains adaptive
 * ease/streak fields; later additions (mixed review, review deck, streak
 * freezes) default in. Nothing already earned is ever discarded.
 * Throws on anything that is not recognizably progress.
 */
export function migrateProgress(parsed: unknown): Progress {
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('That file does not contain CS Duolingo progress.');
  }
  const raw = parsed as Partial<Omit<Progress, 'version'>> & { version?: number };
  if (raw.version !== 1 && raw.version !== 2) {
    throw new Error('That progress file is from an unknown version.');
  }
  if (
    typeof raw.xp !== 'number' ||
    !raw.topics ||
    typeof raw.topics !== 'object' ||
    Array.isArray(raw.topics) ||
    !Array.isArray(raw.activeDays)
  ) {
    throw new Error('That file does not contain CS Duolingo progress.');
  }
  const migrated: Progress = { ...emptyProgress(), ...raw, version: 2 };
  migrated.errors = Array.isArray(raw.errors) ? raw.errors : [];
  migrated.flaggedQuestions = Array.isArray(raw.flaggedQuestions)
    ? raw.flaggedQuestions.filter(
        (f): f is FlaggedQuestion =>
          Boolean(f) &&
          typeof f.id === 'string' &&
          typeof f.topicId === 'string' &&
          typeof f.question === 'string' &&
          Array.isArray(f.choices) &&
          typeof f.correct === 'string' &&
          isISODate(f.due),
      )
    : [];
  migrated.stillLearningCards = Array.isArray(raw.stillLearningCards)
    ? raw.stillLearningCards.filter(
        (c): c is StillLearningCard =>
          Boolean(c) &&
          typeof c.id === 'string' &&
          typeof c.topicId === 'string' &&
          typeof c.front === 'string' &&
          typeof c.back === 'string' &&
          isISODate(c.due),
      )
    : [];
  migrated.roundsByDay = raw.roundsByDay ?? {};
  migrated.heartsByDay = raw.heartsByDay ?? {};
  migrated.checkpoints = raw.checkpoints ?? {};
  migrated.mixedReviewDays = raw.mixedReviewDays ?? [];
  migrated.reviewDeckDays = raw.reviewDeckDays ?? [];
  migrated.streakFreezes = Math.min(
    MAX_STREAK_FREEZES,
    Math.max(0, raw.streakFreezes ?? 0),
  );
  migrated.frozenDays = raw.frozenDays ?? [];
  migrated.freezeMilestonesAwarded = raw.freezeMilestonesAwarded ?? 0;
  migrated.simulationDays = raw.simulationDays ?? [];
  migrated.codingDone = raw.codingDone ?? {};
  migrated.codingReviews = raw.codingReviews ?? {};
  // Legacy progress: patterns done before spaced coding review existed
  // enter the schedule due the day after they were first written, which
  // for old completions honestly means due now.
  for (const [patternId, doneDay] of Object.entries(migrated.codingDone)) {
    if (!migrated.codingReviews[patternId] && isISODate(doneDay)) {
      migrated.codingReviews[patternId] = {
        due: addDays(doneDay, 1),
        intervalDays: 1,
        ease: INITIAL_EASE,
        timesReviewed: 0,
        shaky: false,
        lastDone: doneDay,
      };
    }
  }
  migrated.mockInterviewDone = raw.mockInterviewDone ?? {};
  migrated.mockInterviewRecent = Array.isArray(raw.mockInterviewRecent)
    ? raw.mockInterviewRecent.filter((id) => typeof id === 'string').slice(-10)
    : [];
  migrated.mockInterviewDays = raw.mockInterviewDays ?? [];
  migrated.bossDays = raw.bossDays ?? [];
  migrated.bossBest = raw.bossBest ?? null;
  migrated.fakeStudentDone = raw.fakeStudentDone ?? {};
  migrated.connectionsDone = raw.connectionsDone ?? {};
  migrated.mftDate = isISODate(raw.mftDate) ? raw.mftDate : null;
  migrated.interviewDate = isISODate(raw.interviewDate) ? raw.interviewDate : null;
  migrated.seenQuestionIds = Array.isArray(raw.seenQuestionIds)
    ? raw.seenQuestionIds.filter((id) => typeof id === 'string')
    : [];
  migrated.mftSetupSeen = raw.mftSetupSeen ?? Boolean(migrated.mftDate);
  // The old hours field was default-filled for everyone, so it does
  // not reliably represent a chosen pace. Explicit phases migrate
  // below; the default pace simply becomes five chunks a day.
  migrated.studyChunksPerDay = [5, 10, 15].includes(raw.studyChunksPerDay ?? 0)
    ? raw.studyChunksPerDay
    : DEFAULT_CHUNKS_PER_DAY;
  delete migrated.studyHoursPerDay;
  migrated.planPhases = sanitizePlanPhases(raw.planPhases, {
    mftDate: migrated.mftDate,
  });
  migrated.planExplanation =
    typeof raw.planExplanation === 'string' ? raw.planExplanation.slice(0, 600) : '';
  migrated.planCreatedOn = isISODate(raw.planCreatedOn) ? raw.planCreatedOn : undefined;
  migrated.questByDay = {};
  if (raw.questByDay && typeof raw.questByDay === 'object') {
    for (const [day, value] of Object.entries(raw.questByDay)) {
      if (!isISODate(day) || !value || typeof value !== 'object') continue;
      const clean = (n: unknown) =>
        typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
      migrated.questByDay[day] = { review: clean(value.review), speak: clean(value.speak) };
    }
  }
  migrated.questCompleteDays = Array.isArray(raw.questCompleteDays)
    ? [...new Set(raw.questCompleteDays.filter(isISODate))]
    : [];
  migrated.questRewardDays = Array.isArray(raw.questRewardDays)
    ? [...new Set(raw.questRewardDays.filter(isISODate))]
    : [];
  migrated.questCelebratedDays = Array.isArray(raw.questCelebratedDays)
    ? [...new Set(raw.questCelebratedDays.filter(isISODate))]
    : [];
  migrated.questFreezeMilestones =
    typeof raw.questFreezeMilestones === 'number' && Number.isFinite(raw.questFreezeMilestones)
      ? Math.max(0, Math.floor(raw.questFreezeMilestones))
      : 0;
  for (const tp of Object.values(migrated.topics)) {
    tp.ease = tp.ease ?? INITIAL_EASE;
    tp.reviewStreak = tp.reviewStreak ?? 0;
  }
  return migrated;
}

export function loadProgress(today = todayISO()): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const p = migrateProgress(JSON.parse(raw));
    // Opening the app after a missed day spends a freeze if one bridges
    // the gap, so the streak shown is the forgiving one.
    applyStreakFreezes(p, today);
    return p;
  } catch {
    return emptyProgress();
  }
}

/** Serialize progress for download, wrapped so imports can recognize it. */
export function exportProgress(p: Progress): string {
  return JSON.stringify(
    {
      app: 'cs-duolingo',
      kind: 'progress-export',
      exportedAt: new Date().toISOString(),
      progress: p,
    },
    null,
    2,
  );
}

/**
 * Parse an exported progress file. Accepts the wrapped export format or a
 * bare progress object, validates and migrates it, and throws a plain
 * error for anything else. Never touches current progress: the caller
 * confirms with the user before replacing anything.
 */
export function parseProgressImport(text: string): Progress {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('That file is not valid JSON, so it cannot be progress.');
  }
  const inner =
    parsed && typeof parsed === 'object' && 'progress' in parsed
      ? (parsed as { progress: unknown }).progress
      : parsed;
  return migrateProgress(inner);
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or unavailable (private mode): the session still works.
  }
}
