import type { Difficulty, Progress, Question, Topic } from './types';
import { seededShuffle, shuffleChoices } from './shuffle';
import { twins } from '../data/codeCoach';

/**
 * Shared question sampling for checkpoints, mixed review, boss levels,
 * and practice deals.
 *
 * Two rules keep coverage honest over repeated attempts:
 *
 * 1. Topics rotate. When a set cannot include every topic, attempts
 *    take consecutive windows over one stable shuffled order, so the
 *    union of the first few attempts covers every topic. No topic is
 *    permanently skipped just because it sits late in a stage.
 * 2. Questions rotate inside a topic. The bank order is shuffled once
 *    per topic (so extra questions appended after the base bank are as
 *    reachable as base questions), unseen questions come first, and
 *    attempts take consecutive windows. Recording exposure in
 *    progress.questionSeenCounts makes the rotation stick even when
 *    attempt counts restart.
 *
 * When difficulty metadata exists, a dealt set is ordered easy to
 * hard. Missing metadata counts as medium, so untagged banks keep
 * their shuffled order.
 */

export function sampledQuestionId(topicId: string, question: string): string {
  return `${topicId}::${question}`;
}

export function difficultyRank(difficulty: Difficulty | undefined): number {
  if (difficulty === 'easy') return 0;
  if (difficulty === 'hard') return 2;
  return 1;
}

/** Times this exact question was shown; 0 when never recorded. */
export function questionSeenCount(
  progress: Progress | undefined,
  topicId: string,
  question: string,
): number {
  if (!progress) return 0;
  const id = sampledQuestionId(topicId, question);
  const count = progress.questionSeenCounts?.[id];
  if (typeof count === 'number' && Number.isFinite(count)) return Math.max(0, count);
  // Progress saved before counts existed: the seen set is the record.
  return (progress.seenQuestionIds ?? []).includes(id) ? 1 : 0;
}

function positiveInt(value: number, fallback: number): number {
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
}

function attemptIndex(attempt: number): number {
  return Number.isFinite(attempt) && attempt > 0 ? Math.floor(attempt) : 0;
}

/**
 * A window of `count` items that moves by `count` each attempt over a
 * stable shuffled order. Over ceil(n / count) attempts every item is
 * included at least once. With no seed the given order is used as is.
 */
export function rotatingWindow<T>(
  items: readonly T[],
  count: number,
  attempt: number,
  seed?: string,
): T[] {
  const take = Math.min(positiveInt(count, 1), items.length);
  if (take <= 0) return [];
  if (take >= items.length) return [...items];
  const order = seed ? seededShuffle(items, seed) : [...items];
  const start = (attemptIndex(attempt) * take) % items.length;
  return Array.from({ length: take }, (_, i) => order[(start + i) % items.length]);
}

/**
 * Interleave by subtopic when metadata exists, so one subtopic does
 * not fill a deal while another never appears. Order inside each
 * subtopic is preserved.
 */
function interleaveSubtopics(questions: Question[]): Question[] {
  if (!questions.some((q) => q.subtopic)) return questions;
  const groups = new Map<string, Question[]>();
  for (const q of questions) {
    const key = q.subtopic ?? '';
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  const queues = [...groups.values()];
  const out: Question[] = [];
  for (let round = 0; out.length < questions.length; round += 1) {
    let dealt = false;
    for (const queue of queues) {
      if (round < queue.length) {
        out.push(queue[round]);
        dealt = true;
      }
    }
    if (!dealt) break;
  }
  return out;
}

/** How much code a question asks you to hold at once; 0 for no code. */
export function codeLevel(question: Question): number {
  const code = /```\w*\n([\s\S]*?)```/.exec(question.q)?.[1].trimEnd();
  return (code && twins[code]?.level) || 0;
}

/** The code questions trade places among themselves, easiest first. */
function easiestCodeFirst(questions: Question[]): Question[] {
  const codes = questions.filter((q) => codeLevel(q)).sort((a, b) => codeLevel(a) - codeLevel(b));
  let next = 0;
  return questions.map((q) => (codeLevel(q) ? codes[next++] : q));
}

/**
 * A topic's questions in sampling order: stable shuffle first (base
 * and extra questions equally reachable), subtopics interleaved, then
 * least-seen first. Difficulty does not bias which questions are
 * picked; dealt sets are ordered easy to hard afterwards.
 */
export function orderedTopicQuestions(
  topic: Topic,
  progress?: Progress,
): Question[] {
  const shuffled = seededShuffle(topic.questions, `question-order-${topic.id}`);
  return easiestCodeFirst(interleaveSubtopics(shuffled))
    .map((question, index) => ({ question, index }))
    .sort(
      (a, b) =>
        questionSeenCount(progress, topic.id, a.question.q) -
          questionSeenCount(progress, topic.id, b.question.q) ||
        a.index - b.index,
    )
    .map(({ question }) => question);
}

/**
 * Deal `count` questions from one topic for this attempt. Unseen
 * questions are dealt before repeats; within the unseen pool (or the
 * whole bank once everything has been seen) attempts take rotating
 * windows, so every question is reachable over attempts even if
 * exposure recording is missed for a session.
 */
export function takeTopicQuestions(
  topic: Topic,
  count: number,
  attempt = 0,
  progress?: Progress,
): Question[] {
  const take = Math.min(positiveInt(count, 1), topic.questions.length);
  if (take <= 0) return [];
  const ordered = orderedTopicQuestions(topic, progress);
  const unseen = ordered.filter(
    (q) => questionSeenCount(progress, topic.id, q.q) === 0,
  );
  if (unseen.length >= take) return rotatingWindow(unseen, take, attempt);
  if (unseen.length === 0) return rotatingWindow(ordered, take, attempt);
  const seen = ordered.filter(
    (q) => questionSeenCount(progress, topic.id, q.q) > 0,
  );
  return [...unseen, ...rotatingWindow(seen, take - unseen.length, attempt)];
}

export interface SampledItem {
  topic: Topic;
  /** Question with choices shuffled for display. */
  question: Question;
  /** Stable id to record as seen once the question is shown. */
  questionId: string;
}

function toSampledItem(topic: Topic, question: Question, seed: string): SampledItem {
  const shuffled = shuffleChoices(
    question.choices,
    question.answer,
    `${seed}-${question.q}`,
  );
  return {
    topic,
    question: { ...question, choices: shuffled.choices, answer: shuffled.answer },
    questionId: sampledQuestionId(topic.id, question.q),
  };
}

/** Order a dealt set easy to hard where metadata exists. */
export function orderEasyToHard<T extends { question: Question }>(items: T[]): T[] {
  return items
    .map((item, index) => ({ item, index }))
    .sort(
      (a, b) =>
        difficultyRank(a.item.question.difficulty) -
          difficultyRank(b.item.question.difficulty) ||
        a.index - b.index,
    )
    .map(({ item }) => item);
}

export const CHECKPOINT_QUESTION_COUNT = 10;

/**
 * Topic ids for one checkpoint attempt. Stages larger than the set
 * size rotate: attempt windows move through a stable shuffled stage
 * order, then the chosen topics are presented in stage order. Every
 * stage topic appears within the first ceil(topics / count) attempts.
 */
export function checkpointTopicIds(
  stageTopicIds: readonly string[],
  attempt = 0,
  count = CHECKPOINT_QUESTION_COUNT,
): string[] {
  const chosen = new Set(
    rotatingWindow(stageTopicIds, count, attempt, `checkpoint-topics-${stageTopicIds.join(',')}`),
  );
  return stageTopicIds.filter((id) => chosen.has(id));
}

/**
 * One checkpoint set: rotating topics, one rotating question each,
 * unseen first, easy to hard where tagged. Record the returned
 * questionIds as seen when the set finishes (recordCheckpoint does).
 */
export function checkpointQuestions(
  stageTopicIds: readonly string[],
  topics: Topic[],
  attempt = 0,
  progress?: Progress,
  count = CHECKPOINT_QUESTION_COUNT,
): SampledItem[] {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const items = checkpointTopicIds(stageTopicIds, attempt, count).flatMap((id) => {
    const topic = byId.get(id);
    if (!topic || topic.questions.length === 0) return [];
    const [question] = takeTopicQuestions(topic, 1, attempt, progress);
    return question ? [toSampledItem(topic, question, `checkpoint-${attempt}`)] : [];
  });
  return orderEasyToHard(items);
}

/**
 * The questions a practice chunk deals. Unseen first, so revisits meet
 * new questions from the whole bank; record the returned ids as seen
 * for the questions actually shown, never the whole topic bank.
 */
export function practiceQuestions(
  topic: Topic,
  progress?: Progress,
  attempt = 0,
  count = 5,
): SampledItem[] {
  return orderEasyToHard(
    takeTopicQuestions(topic, count, attempt, progress).map((question) =>
      toSampledItem(topic, question, `practice-${topic.id}-${attempt}`),
    ),
  );
}
