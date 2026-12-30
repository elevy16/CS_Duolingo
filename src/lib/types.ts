export type ChunkKind =
  | 'learn'
  | 'flashcards'
  | 'matching'
  | 'spot'
  | 'practice'
  | 'teachback'
  | 'interview';

/**
 * Optional assessment metadata. Data files may add these gradually;
 * sampling treats a missing difficulty as medium and a missing
 * subtopic as the whole topic, so untagged content keeps working.
 */
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface Chunk {
  id: string;
  kind: ChunkKind;
  title: string;
  body: string | null;
  /** How to trace (and build) this topic's code, shown under the lesson. */
  workedExample?: string;
  /** Tap-through build task shown inside the worked example. */
  build?: import('../data/buildSteps').Build;
  /** Guessable predict-first prompt shown before the lesson, when present. */
  predict?: string;
  /** Diagram kind rendered inside this chunk, when present. */
  diagram?: string;
  difficulty?: Difficulty;
  subtopic?: string;
}

export interface Card {
  front: string;
  back: string;
  difficulty?: Difficulty;
  subtopic?: string;
}

export interface Question {
  q: string;
  choices: string[];
  answer: number;
  explanation: string;
  difficulty?: Difficulty;
  subtopic?: string;
}

export interface Topic {
  id: string;
  unit: string;
  title: string;
  short: string;
  mftCategory: string;
  definition: string;
  story: string;
  example: string;
  why: string;
  keyPoints: string[];
  teachBackPrompt: string;
  interviewQuestion: string;
  reviewQuestion: string;
  /** Explicit concepts each free-text prompt tests, so reveal matches prompt. */
  promptConcepts?: { teachback: string[]; interview: string[]; review: string[] };
  cards: Card[];
  questions: Question[];
  spot: { options: string[]; correctIndex: number; explanation: string };
  chunks: Chunk[];
}

export interface Unit {
  id: string;
  level: number;
  title: string;
  tagline: string;
  color: string;
  dark: string;
  checkpointTopicIds: string[];
}

export interface ErrorEntry {
  id: string;
  topicId: string;
  topicTitle: string;
  question: string;
  chosen: string;
  correct: string;
  explanation: string;
  day: string;
  resolved: boolean;
  /** Named error pattern (see data/patterns.ts); derived when absent. */
  patternId?: string;
  /** Last retest day; an error clears only on a correct later-day re-answer. */
  lastAttemptDay?: string;
}

/**
 * A question the learner flagged "come back to this": answered right,
 * maybe, but not really understood yet. It returns in review the next
 * day, flagged shaky, and clears only when answered correctly there
 * without being flagged again. Flagging never costs a heart or XP.
 */
export interface FlaggedQuestion {
  /** Stable identity: topicId + question text, so the same question
   * flagged in practice shows flagged in a checkpoint too. */
  id: string;
  topicId: string;
  topicTitle: string;
  question: string;
  choices: string[];
  /** The correct choice text, so choice order can reshuffle in review. */
  correct: string;
  explanation: string;
  /**
   * 'mcq' (default) reviews as multiple choice. 'recall' has no choices:
   * review shows the prompt, she says the answer from memory, reveals the
   * explanation, and grades herself honestly.
   */
  kind?: 'mcq' | 'recall';
  source:
    | 'practice'
    | 'checkpoint'
    | 'spot'
    | 'matching'
    | 'learn'
    | 'teachback'
    | 'interview'
    | 'review'
    | 'mixed'
    | 'boss'
    | 'error'
    | 'coding'
    | 'mock'
    | 'fake-student'
    | 'glossary'
    | 'two-minute';
  /** ISO day first flagged. */
  flaggedOn: string;
  /** ISO day it next comes back in review. */
  due: string;
}

/**
 * A flashcard rated "still learning" (or flagged by hand). It is never
 * dropped: it resurfaces in the review deck from tomorrow until she
 * recalls it, however many times that takes.
 */
export interface StillLearningCard {
  /** Stable identity: topicId + card front. */
  id: string;
  topicId: string;
  topicTitle: string;
  front: string;
  back: string;
  /** ISO day first marked still learning. */
  flaggedOn: string;
  /** ISO day it next resurfaces in the review deck. */
  due: string;
  /** How many times it has been missed or re-flagged. */
  misses: number;
}

export interface TopicProgress {
  /** chunkId -> ISO day it was completed. Green means only this. */
  chunksDone: Record<string, string>;
  /** Spaced-review scheduling, set once the teach-back chunk is passed. */
  reviewDue: string | null;
  reviewIntervalDays: number;
  timesReviewed: number;
  /** True after a failed review or an unresolved practice miss. */
  shaky: boolean;
  bankedOn: string | null;
  /**
   * Adaptive-review memory strength for this topic. Clean recalls raise it
   * (intervals stretch faster); misses lower it (intervals grow slowly).
   */
  ease: number;
  /** Consecutive passed reviews; resets on a miss. */
  reviewStreak: number;
}

export interface CodingReview {
  due: string;
  intervalDays: number;
  ease: number;
  timesReviewed: number;
  shaky: boolean;
  lastDone: string;
}

export type PlanFocus = 'interview' | 'mft' | 'balanced' | 'light';

/** One dated stretch of a personalized study plan. Dates are inclusive. */
export interface PlanPhase {
  label: string;
  /** Inclusive ISO start day, YYYY-MM-DD. */
  start: string;
  /** Inclusive ISO end day, YYYY-MM-DD. */
  end: string;
  /** Planned new chunks per day in this phase, 0 to 60. */
  chunksPerDay: number;
  focus: PlanFocus;
}

export interface QuestActivity {
  /** Review items finished that day (topic, flagged, deck, error, coding). */
  review: number;
  /** Voice-flashcard sets finished that day; teach-backs derive from chunks. */
  speak: number;
}

export interface Progress {
  version: 2;
  xp: number;
  topics: Record<string, TopicProgress>;
  errors: ErrorEntry[];
  /** Questions flagged "come back to this", awaiting review. */
  flaggedQuestions?: FlaggedQuestion[];
  /** Flashcards still being learned; they resurface until recalled. */
  stillLearningCards?: StillLearningCard[];
  /** ISO days with at least one completed round, for the streak. */
  activeDays: string[];
  /** Rounds completed per ISO day; the daily finish line is 3. */
  roundsByDay: Record<string, number>;
  heartsByDay: Record<string, number>;
  checkpoints: Record<string, { passed: boolean; best: number; attempts: number }>;
  /** ISO days on which the mixed-review round was completed. */
  mixedReviewDays: string[];
  /** ISO days on which a review-deck session counted as a quest round. */
  reviewDeckDays: string[];
  /** Streak freeze tokens currently held (max 2). */
  streakFreezes: number;
  /** ISO days a freeze covered, so the streak survived a missed day. */
  frozenDays: string[];
  /** How many 7-quest-day freeze milestones have already been processed. */
  freezeMilestonesAwarded: number;
  /** Everyone starts with one freeze; set once granted so spending it
   *  never re-grants on migration. Absent only in pre-grant saves. */
  startingFreezeGranted?: boolean;
  /** ISO days a timed MFT simulation was completed. */
  simulationDays?: string[];
  /** Coding-pattern ids completed via write-then-compare. */
  codingDone?: Record<string, string>;
  /** Spaced-review schedule per coding pattern, set on first completion. */
  codingReviews?: Record<string, CodingReview>;
  /** Mock-interview pattern id -> last ISO day completed, for rotation. */
  mockInterviewDone?: Record<string, string>;
  /**
   * Recent mock pattern ids, oldest first, most recent last (capped).
   * Orders mocks within a day, which the day stamp cannot, so the same
   * problem never repeats consecutively when the pool has alternatives.
   */
  mockInterviewRecent?: string[];
  /** ISO days a mock interview counted as a quest round. */
  mockInterviewDays?: string[];
  /** ISO days a boss level was completed. */
  bossDays?: string[];
  /** Boss attempts including same-day repeats; drives topic rotation. */
  bossAttempts?: number;
  /** Best boss-level score so far. */
  bossBest?: { score: number; total: number; day: string } | null;
  /** Topic id -> ISO day the fake-student teach-back was completed. */
  fakeStudentDone?: Record<string, string>;
  /** Connection-chunk id -> ISO day completed (two topics, one question). */
  connectionsDone?: Record<string, string>;
  /** Planned MFT date (ISO day), chosen by the learner; null when unset. */
  mftDate?: string | null;
  /** Planned interview date (ISO day), chosen by the learner; null when unset. */
  interviewDate?: string | null;
  /** Question ids (topicId::question) already seen, so simulations prefer unseen. */
  seenQuestionIds?: string[];
  /**
   * How many times each question id was actually shown. Sampling uses
   * this to rotate through a topic bank instead of repeating the first
   * questions; older progress derives a count of 1 from seenQuestionIds.
   */
  questionSeenCounts?: Record<string, number>;
  /** True once the first-run MFT-date setup was answered or skipped. */
  mftSetupSeen?: boolean;
  /** Chosen default pace in new chunks per day, for plan projections. */
  studyChunksPerDay?: number;
  /** Legacy daily effort in hours; migrated to chunks and then removed. */
  studyHoursPerDay?: number;
  /** Optional AI-personalized study phases; absent means the default plan. */
  planPhases?: PlanPhase[];
  /** Short explanation that came with the personalized phases. */
  planExplanation?: string;
  /** ISO day the personalized plan was applied. */
  planCreatedOn?: string;
  /** Day the morning plan note was last closed. */
  planNoticeSeenOn?: string;
  /** Per-day Review quest counter not derivable from chunks. */
  questByDay?: Record<string, QuestActivity>;
  /** ISO days the plan-based quest was completed. */
  questCompleteDays?: string[];
  /** ISO days the quest XP bonus was already paid, once per day. */
  questRewardDays?: string[];
  /** ISO days the quest-complete popup was already dismissed. */
  questCelebratedDays?: string[];
  /** Freeze milestones already paid out for questCompleteDays. */
  questFreezeMilestones?: number;
}
