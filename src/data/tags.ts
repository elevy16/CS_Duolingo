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
  'binary-search-patterns': { ets: 'Algorithms & Complexity', audience: 'interview' },
  'prefix-sums': { ets: 'Algorithms & Complexity', audience: 'interview' },
  intervals: { ets: 'Algorithms & Complexity', audience: 'interview' },
  'heap-top-k': { ets: 'Algorithms & Complexity', audience: 'interview' },
  'graph-traversal-patterns': { ets: 'Algorithms & Complexity', audience: 'interview' },
  'bit-basics': { ets: 'Programming', audience: 'interview' },
  'logic-estimation': { ets: 'Discrete Structures', audience: 'interview' },
  'system-design-basics': { ets: 'Software Engineering', audience: 'interview' },
  'ets-test-craft': { ets: 'Programming', audience: 'mft' },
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

export type PathMode = 'interview' | 'mft';

export interface PathStage {
  id: string;
  title: string;
  tagline: string;
  color: string;
  topicIds: string[];
  /** Pre-paths checkpoint key whose pass still counts for this stage. */
  legacyCheckpointId?: string;
}

const PALETTE = ['#7c3aed', '#c2187a', '#d92b4f', '#12805c', '#1273b8', '#4263eb'];
const stage = (
  id: string,
  title: string,
  tagline: string,
  colorIndex: number,
  topicIds: string[],
  legacyCheckpointId?: string,
): PathStage => ({ id, title, tagline, color: PALETTE[colorIndex % PALETTE.length], topicIds, legacyCheckpointId });

/**
 * Two named paths over one shared progress store. The same topic green
 * on one path is green on the other, because progress is keyed by
 * topic and chunk id, never by path. What differs is order and
 * emphasis: Interview puts the core structures and patterns first and
 * adds interview-only pattern topics; MFT orders by ETS weight while
 * keeping prerequisites sensible and includes ETS test craft. Every
 * topic is notated Interview only, MFT only, or Both wherever it
 * appears.
 *
 * Order respects the hard prerequisite edges in connections.ts
 * wherever that does not fight the point of the path: trees and
 * graphs come before traversals and graph algorithms, logic and sets
 * before digital logic, and sorting before binary search. The known
 * deliberate exceptions are soft edges: Interview still opens with
 * the hash map before programming fundamentals and Big O, because
 * that is the first thing interviews reach for, and MFT keeps its
 * ETS-category stages even where a topic borrows from a later stage.
 * pathOrder.test.ts pins the hard edges and the overall edge count.
 */
export const PATH_STAGES: Record<PathMode, PathStage[]> = {
  interview: [
    stage('interview-core', 'Core Structures', 'The structures every interview reaches for first, and how to talk about their costs.', 0, [
      'hash-map', 'big-o', 'linked-list', 'stacks-queues', 'recursion', 'trees', 'tree-traversals', 'graphs', 'advanced-data-structures',
    ], 'storage'),
    stage('interview-algorithms', 'Algorithms That Come Up', 'Sort first, then search, and the one-pass patterns that replace brute force.', 1, [
      'sorting', 'binary-search', 'binary-search-patterns', 'two-pointers-sliding-window', 'prefix-sums', 'intervals',
    ], 'algorithms'),
    stage('interview-patterns', 'Patterns in Practice', 'Recognizing the costume: grids, top-K, bits, and strategies.', 2, [
      'graph-traversal-patterns', 'heap-top-k', 'bit-basics', 'algorithm-strategies', 'graph-algorithms', 'dynamic-programming',
    ]),
    stage('interview-talking', 'Talking Like an Engineer', 'Language, objects, memory, and thinking out loud with structure.', 3, [
      'pseudocode', 'programming-fundamentals', 'data-representation', 'strings', 'oop-pillars', 'polymorphism', 'memory', 'logic-estimation',
    ], 'programming'),
    stage('interview-systems', 'Systems You Will Be Asked About', 'Operating systems, data, APIs, and a first design sketch.', 4, [
      'processes-threads', 'operating-systems', 'networking', 'sql', 'databases-deep', 'web-apis',
      'concurrency-and-scheduling', 'security-basics', 'system-design-basics', 'software-engineering',
    ], 'systems-web'),
  ],
  mft: [
    stage('mft-programming', 'Programming', 'The heaviest ETS category first: pseudocode, fundamentals, structures, objects, and test craft.', 0, [
      'pseudocode', 'programming-fundamentals', 'ets-test-craft', 'strings', 'hash-map', 'linked-list',
      'stacks-queues', 'recursion', 'oop-pillars', 'polymorphism', 'programming-languages', 'memory',
    ], 'programming'),
    stage('mft-discrete', 'Discrete Structures', 'Logic, counting, proofs, trees, and graphs: the mathematical backbone the later stages build on.', 3, [
      'logic-sets', 'discrete-math', 'relations-and-proofs', 'probability-and-number-theory', 'trees', 'graphs',
    ], 'storage'),
    stage('mft-systems', 'Systems', 'Bits, architecture, operating systems, and networks, built on the logic from the stage before.', 1, [
      'data-representation', 'digital-logic', 'architecture', 'processes-threads', 'operating-systems',
      'concurrency-and-scheduling', 'networking', 'distributed-systems',
    ], 'systems-web'),
    stage('mft-algorithms', 'Algorithms and Complexity', 'Costs, sorting, search, traversals, strategies, and the theory behind them.', 2, [
      'big-o', 'sorting', 'binary-search', 'tree-traversals', 'advanced-data-structures',
      'graph-algorithms', 'algorithm-strategies', 'automata', 'complexity-classes',
    ], 'algorithms'),
    stage('mft-rest', 'Software Engineering, Data, and Other', 'The lighter categories, finished properly: data, process, security, and society.', 4, [
      'sql', 'databases-deep', 'web-apis', 'software-engineering', 'security-basics', 'intelligent-systems', 'hci-graphics-ethics',
    ], 'mft-coverage'),
  ],
};

export const PATH_ORDER: Record<PathMode, string[]> = {
  interview: PATH_STAGES.interview.flatMap((s) => s.topicIds),
  mft: PATH_STAGES.mft.flatMap((s) => s.topicIds),
};

/** Topics on a path, in that path's learning order. Progress is shared. */
export function topicsForPath(topics: Topic[], mode: PathMode): Topic[] {
  const byId = new Map(topics.map((t) => [t.id, t]));
  return PATH_ORDER[mode].flatMap((id) => {
    const topic = byId.get(id);
    return topic ? [topic] : [];
  });
}

export function stageForTopic(mode: PathMode, topicId: string): PathStage | undefined {
  return PATH_STAGES[mode].find((s) => s.topicIds.includes(topicId));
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
      ? 'MFT only'
      : 'Both';
}
