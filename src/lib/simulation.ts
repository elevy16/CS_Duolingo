import { ETS_ORDER, topicTags, type EtsCategory } from '../data/tags';
import type { Progress, Question, Topic } from './types';
import { seededShuffle } from './shuffle';
import { orderEasyToHard, sampledQuestionId } from './sampling';

/**
 * The MFT simulation, shaped like the test: 66 questions weighted by
 * ETS category (Programming heaviest, then Systems, Algorithms,
 * Discrete, then the three light categories), drawn only from MFT
 * material, and preferring questions the learner has not seen. Seen
 * means that exact question was shown before: recorded in
 * progress.seenQuestionIds, missed before, or flagged come-back.
 * Finishing a practice chunk does not mark the topic bank seen,
 * because practice deals only a few of its questions. Repeats only
 * fill a category when its unseen pool runs dry, so a simulation
 * score never quietly inflates readiness.
 */

export const SIMULATION_QUESTIONS = 66;

export function questionId(topicId: string, question: string): string {
  return sampledQuestionId(topicId, question);
}

/** Per-category question counts for a 66-question test, largest remainder. */
export function simulationQuotas(total = SIMULATION_QUESTIONS): Record<EtsCategory, number> {
  const weightSum = ETS_ORDER.reduce((n, e) => n + e.weightMid, 0);
  const exact = ETS_ORDER.map((e) => ({
    category: e.category,
    exact: (e.weightMid / weightSum) * total,
  }));
  const quotas = Object.fromEntries(
    exact.map(({ category, exact: value }) => [category, Math.floor(value)]),
  ) as Record<EtsCategory, number>;
  let remaining = total - Object.values(quotas).reduce((n, v) => n + v, 0);
  const byRemainder = [...exact].sort(
    (a, b) => b.exact - Math.floor(b.exact) - (a.exact - Math.floor(a.exact)),
  );
  for (const { category } of byRemainder) {
    if (remaining <= 0) break;
    quotas[category] += 1;
    remaining -= 1;
  }
  return quotas;
}

export interface SimulationItem {
  topic: Topic;
  question: Question;
  category: EtsCategory;
  seenBefore: boolean;
}

/**
 * Exact questions already shown. The topics argument is kept for
 * call-site compatibility; topic-level completion no longer implies
 * every question in the topic was seen.
 */
export function seenQuestionIds(progress: Progress, _topics?: Topic[]): Set<string> {
  const seen = new Set(progress.seenQuestionIds ?? []);
  for (const id of Object.keys(progress.questionSeenCounts ?? {})) seen.add(id);
  for (const error of progress.errors) seen.add(questionId(error.topicId, error.question));
  for (const flagged of progress.flaggedQuestions ?? []) {
    seen.add(questionId(flagged.topicId, flagged.question));
  }
  return seen;
}

export function buildSimulation(
  topics: Topic[],
  progress: Progress,
  seed: string,
  total = SIMULATION_QUESTIONS,
): SimulationItem[] {
  const seen = seenQuestionIds(progress, topics);
  const pool = topics
    .filter((t) => topicTags[t.id]?.audience !== 'interview')
    .flatMap((topic) =>
      topic.questions.map((question) => ({
        topic,
        question,
        category: topicTags[topic.id].ets,
        seenBefore: seen.has(questionId(topic.id, question.q)),
      })),
    );
  const quotas = simulationQuotas(total);
  const picked: SimulationItem[] = [];
  const leftovers: SimulationItem[] = [];
  for (const { category } of ETS_ORDER) {
    const inCategory = pool.filter((item) => item.category === category);
    const unseen = seededShuffle(
      inCategory.filter((item) => !item.seenBefore),
      `${seed}-${category}-unseen`,
    );
    const seenItems = seededShuffle(
      inCategory.filter((item) => item.seenBefore),
      `${seed}-${category}-seen`,
    );
    const ordered = [...unseen, ...seenItems];
    picked.push(...ordered.slice(0, quotas[category]));
    leftovers.push(...ordered.slice(quotas[category]));
  }
  // A category with too few questions borrows from the rest, unseen first.
  if (picked.length < total) {
    const fill = seededShuffle(leftovers, `${seed}-fill`).sort(
      (a, b) => Number(a.seenBefore) - Number(b.seenBefore),
    );
    picked.push(...fill.slice(0, total - picked.length));
  }
  return orderEasyToHard(seededShuffle(picked.slice(0, total), `${seed}-order`));
}
