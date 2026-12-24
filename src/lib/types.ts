export type ChunkKind =
  | 'learn'
  | 'flashcards'
  | 'matching'
  | 'spot'
  | 'practice'
  | 'teachback'
  | 'interview';

export interface Chunk {
  id: string;
  kind: ChunkKind;
  title: string;
  body: string | null;
}

export interface Card {
  front: string;
  back: string;
}

export interface Question {
  q: string;
  choices: string[];
  answer: number;
  explanation: string;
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
  bannerText?: string;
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

export interface Progress {
  version: 2;
  xp: number;
  topics: Record<string, TopicProgress>;
  errors: ErrorEntry[];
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
}
