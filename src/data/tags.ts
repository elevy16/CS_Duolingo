import type { Topic } from '../lib/types';

/**
 * Every topic is tagged two ways:
 * - ets: which ETS Major Field Test category it belongs to, following the
 *   published ETS outline (Discrete Structures, Programming, Algorithms &
 *   Complexity, Systems, Software Engineering, Information Management,
 *   Other).
 * - audience: where the topic earns its keep. "interview" topics are the
 *   ones new-grad interviews actually ask about, "mft" topics are on the
 *   test but interviews rarely go there, and "both" topics pay off in
 *   either room.
 */
export type EtsCategory =
  | 'Discrete Structures'
  | 'Programming'
  | 'Algorithms & Complexity'
  | 'Systems'
  | 'Software Engineering'
  | 'Information Management'
  | 'Other';

export type Audience = 'interview' | 'mft' | 'both';

export interface TopicTags {
  ets: EtsCategory;
  audience: Audience;
}

/** ETS categories in rough test-weight order, heaviest first. */
export const ETS_ORDER: { category: EtsCategory; weight: string; weightMid: number }[] = [
  { category: 'Programming', weight: '21–27% of the MFT', weightMid: 24 },
  { category: 'Systems', weight: '16–24% of the MFT', weightMid: 20 },
  { category: 'Algorithms & Complexity', weight: '16–22% of the MFT', weightMid: 19 },
  { category: 'Discrete Structures', weight: '15–21% of the MFT', weightMid: 18 },
  { category: 'Software Engineering', weight: '3–9% of the MFT', weightMid: 6 },
  { category: 'Information Management', weight: '3–8% of the MFT', weightMid: 5.5 },
  { category: 'Other', weight: '3–8% of the MFT', weightMid: 5.5 },
];

export const topicTags: Record<string, TopicTags> = {
  // Level 1 — storage structures: the interview core.
  'hash-map': { ets: 'Programming', audience: 'both' },
  'linked-list': { ets: 'Programming', audience: 'both' },
  'stacks-queues': { ets: 'Programming', audience: 'both' },
  trees: { ets: 'Discrete Structures', audience: 'both' },
  'tree-traversals': { ets: 'Algorithms & Complexity', audience: 'both' },
  graphs: { ets: 'Discrete Structures', audience: 'both' },
  'advanced-data-structures': { ets: 'Algorithms & Complexity', audience: 'both' },
  // Level 2 — algorithms.
  'big-o': { ets: 'Algorithms & Complexity', audience: 'both' },
  recursion: { ets: 'Programming', audience: 'both' },
  'binary-search': { ets: 'Algorithms & Complexity', audience: 'both' },
  sorting: { ets: 'Algorithms & Complexity', audience: 'both' },
  'algorithm-strategies': { ets: 'Algorithms & Complexity', audience: 'both' },
  'graph-algorithms': { ets: 'Algorithms & Complexity', audience: 'both' },
  // Interview-only deep dives: patterns interviews ask constantly that the
  // MFT outline does not name. Tagged Algorithms for completeness, but
  // they never appear in the MFT curriculum map.
  'two-pointers-sliding-window': { ets: 'Algorithms & Complexity', audience: 'interview' },
  'dynamic-programming': { ets: 'Algorithms & Complexity', audience: 'interview' },
  // Level 3 — programming and OOP.
  polymorphism: { ets: 'Programming', audience: 'both' },
  'oop-pillars': { ets: 'Programming', audience: 'both' },
  pseudocode: { ets: 'Programming', audience: 'both' },
  memory: { ets: 'Programming', audience: 'both' },
  'programming-fundamentals': { ets: 'Programming', audience: 'both' },
  strings: { ets: 'Programming', audience: 'both' },
  // Level 4 — web, data, systems.
  sql: { ets: 'Information Management', audience: 'both' },
  'web-apis': { ets: 'Other', audience: 'both' },
  'processes-threads': { ets: 'Systems', audience: 'both' },
  // Level 5 — the MFT deep end.
  'logic-sets': { ets: 'Discrete Structures', audience: 'mft' },
  'discrete-math': { ets: 'Discrete Structures', audience: 'mft' },
  'complexity-classes': { ets: 'Algorithms & Complexity', audience: 'mft' },
  automata: { ets: 'Algorithms & Complexity', audience: 'mft' },
  architecture: { ets: 'Systems', audience: 'mft' },
  'operating-systems': { ets: 'Systems', audience: 'both' },
  networking: { ets: 'Systems', audience: 'both' },
  'databases-deep': { ets: 'Information Management', audience: 'both' },
  'software-engineering': { ets: 'Software Engineering', audience: 'both' },
  'programming-languages': { ets: 'Programming', audience: 'mft' },
  'digital-logic': { ets: 'Systems', audience: 'mft' },
  // Level 6 — completing the MFT map.
  'relations-and-proofs': { ets: 'Discrete Structures', audience: 'mft' },
  'probability-and-number-theory': { ets: 'Discrete Structures', audience: 'mft' },
  'data-representation': { ets: 'Systems', audience: 'both' },
  'concurrency-and-scheduling': { ets: 'Systems', audience: 'both' },
  'distributed-systems': { ets: 'Algorithms & Complexity', audience: 'mft' },
  'security-basics': { ets: 'Other', audience: 'both' },
  'intelligent-systems': { ets: 'Other', audience: 'mft' },
  'hci-graphics-ethics': { ets: 'Other', audience: 'mft' },
};

export type PathMode = 'all' | 'interview';

/**
 * Topics visible on a learning path, in dependency (learning) order.
 * There are two real learning orders: All (everything, including MFT-only
 * topics) and Interview Path (interview core only). Test-weight order is
 * not a way to learn, so the MFT view is a progress map, not a path —
 * see mftCurriculum below. Progress is shared across paths.
 */
export function topicsForPath(topics: Topic[], mode: PathMode): Topic[] {
  if (mode === 'interview') {
    return topics.filter((t) => topicTags[t.id]?.audience !== 'mft');
  }
  return topics;
}

export interface MftCategoryGroup {
  category: EtsCategory;
  weight: string;
  weightMid: number;
  topics: Topic[];
}

/**
 * The MFT curriculum as a coverage map: ETS categories in test-weight
 * order, heaviest first, each with its topics. Interview-only topics are
 * not MFT material, so they are excluded. Used by the MFT Curriculum
 * progress view (menu), where categories act as a final-week checklist.
 */
export function mftCurriculum(topics: Topic[]): MftCategoryGroup[] {
  return ETS_ORDER.map(({ category, weight, weightMid }) => ({
    category,
    weight,
    weightMid,
    topics: topics.filter(
      (t) => topicTags[t.id]?.ets === category && topicTags[t.id]?.audience !== 'interview',
    ),
  })).filter((group) => group.topics.length > 0);
}

export function audienceLabel(audience: Audience): string {
  return audience === 'interview'
    ? 'Interview only'
    : audience === 'mft'
      ? 'MFT'
      : 'Interview + MFT';
}
