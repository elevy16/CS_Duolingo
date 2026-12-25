/**
 * Named error patterns. A miss is more useful when it has a name: instead
 * of "I got a sorting question wrong," the log can say "order matters"
 * again, which is a trap she can deliberately check for next time.
 * Every question in the bank is tagged by patternForQuestion; the rules
 * below are ordered from most specific to most general, with a per-topic
 * fallback so nothing is ever untagged.
 */
export interface ErrorPattern {
  id: string;
  label: string;
  /** Plain-words description of the trap. */
  trap: string;
  /** What to check next time this shape appears. */
  check: string;
}

export const errorPatterns: ErrorPattern[] = [
  {
    id: 'off-by-one',
    label: 'Off-by-one and boundaries',
    trap: 'The answer was one step, one edge, or one level away from the truth: n versus n minus 1, leaves versus internal nodes, first versus last.',
    check: 'Test the smallest case by hand: zero items, one item, the first index, the last index.',
  },
  {
    id: 'order-matters',
    label: 'Order matters',
    trap: 'Who leaves first, which order values are visited, or whether equal items keep their original order decided the answer.',
    check: 'Say the order out loud before answering: first in or last in, left node or right node, stable or not.',
  },
  {
    id: 'growth-rate',
    label: 'Growth rate, average versus worst case',
    trap: 'The question was really about how cost grows, or which case (average, worst, amortized) the number describes.',
    check: 'Ask: growth in what, and is this the average case, the worst case, or an amortized average over many operations?',
  },
  {
    id: 'pointer-reference',
    label: 'Pointers and references',
    trap: 'What a variable actually holds, an address rather than the object itself, decided the answer. Copying a reference is not copying the thing.',
    check: 'Draw the boxes and arrows. Ask whether you copied the arrow or the object it points to.',
  },
  {
    id: 'trace-it',
    label: 'Trace it step by step',
    trap: 'The answer came from running the code, and a step got skipped or a variable was updated in the wrong order.',
    check: 'Write each variable after each line. Never trace two lines in your head at once.',
  },
  {
    id: 'precondition',
    label: 'Missing precondition',
    trap: 'The method only works when something is true first: sorted data, non-negative weights, a reachable base case.',
    check: 'Before picking a tool, name what must already be true for it to work, then check the question for it.',
  },
  {
    id: 'structure-choice',
    label: 'Choosing the structure',
    trap: 'Several structures could store the data, but only one matches the access pattern the question describes.',
    check: 'Name the operation you will do most: look up by key, jump by index, take the smallest, walk in order.',
  },
  {
    id: 'paired-terms',
    label: 'Paired terms swapped',
    trap: 'Two related ideas were swapped: stack versus queue, validation versus verification, TCP versus UDP, authentication versus authorization.',
    check: 'Define both terms in one sentence each before choosing. The swap only works if you skip the definitions.',
  },
  {
    id: 'state-and-timing',
    label: 'State and timing',
    trap: 'What happens depends on when things run or what state they are in: races, deadlock, blocked processes, promises, partitions.',
    check: 'Ask what else could run in between, and what state each piece is waiting in.',
  },
  {
    id: 'counting',
    label: 'Counting and probability',
    trap: 'The count depended on whether order matters, whether choices multiply or add, or which outcomes are equally likely.',
    check: 'Decide first: does order matter, and are you multiplying choices or adding cases?',
  },
  {
    id: 'representation',
    label: 'Representation and conversion',
    trap: 'The same value in another form: binary, hex, modulo, floating point, bytes versus bits.',
    check: 'Convert slowly, one digit or one place value at a time, and sanity-check the size of the result.',
  },
  {
    id: 'definition',
    label: 'Definition check',
    trap: 'The question tested what a term means, and a near-miss meaning sounded right.',
    check: 'Say the definition in plain words before reading the choices, so the choices cannot talk you out of it.',
  },
];

export const patternById = new Map(errorPatterns.map((p) => [p.id, p]));

interface Rule {
  pattern: string;
  topics?: string[];
  match: RegExp;
}

/** Ordered rules: the first match wins, so specific shapes come first. */
const RULES: Rule[] = [
  { pattern: 'off-by-one', match: /how many edges|internal nodes|levels of splitting|load factor|index 2|degree of|how many entries|how many rows|returns how many|how many different values|how many checks|roughly how many/i },
  { pattern: 'trace-it', match: /trace|what is on top|what prints|at the end\?|after one full pass|what is the list now|which nodes do you visit|inorder traversal\?|total at the end|what are x and y/i },
  { pattern: 'precondition', match: /must be true|requires which precondition|requires edge weights|fails when|never reaches|same input every time/i },
  { pattern: 'order-matters', match: /leaves first|sorted order|level by level|stable|order they originally|order they arrived|most recent|smaller than a node|where do values smaller|bubbles up|where does 1 end up|smallest element guaranteed/i },
  { pattern: 'growth-rate', match: /big o|grows slowest|time complexity|amortized|running time|how long on|which operation is slow|exponential|recomputes the same subproblems/i },
  { pattern: 'pointer-reference', match: /reference|pointer|immutable|brand-new string|parameters by value|what does each node .* store|address where|local variables|waiting calls live|garbage collector/i },
  { pattern: 'counting', match: /how many ways|how many outfits|probability|committee|modulo|arranged in a line/i },
  { pattern: 'representation', match: /binary|hexadecimal|floating point|one byte|0\.1 \+ 0\.2/i },
  { pattern: 'state-and-timing', match: /race condition|deadlock|blocked|promise|asynchronous|async|event-driven|exception|unhandled rejection|page fault|virtual memory|partial failure|network partition|cap theorem|scheduling|round robin|share\?|same counter/i },
  { pattern: 'structure-choice', match: /which structure fits|which structure is built|which data structure does|which real feature|which pattern fixes|which problem shape|clearest signal|which approach checks|why add an index/i },
  { pattern: 'paired-terms', match: /versus| vs |difference between|differ mainly|which pairing|validation|idempotent|which http method|which protocol|what does dns|status code|atomicity|normalization|unit test|integration test|design pattern|encapsulation|inheritance|polymorphism|class and an object|statically typed|static typing|equivalence relation|contrapositive|np-complete|belongs to which class|in np\.|accept an input|regular expression|sequential circuit|combinational|or gate|and gate|intersection|induction|affordance|depth buffer|heuristic|overfitting|cache memory|program counter|fastest but smallest|foreign key|group by|having|one-to-many|public key|salted hashes/i },
];

/** Fallback pattern per topic, so every question is tagged. */
const TOPIC_FALLBACK: Record<string, string> = {
  'hash-map': 'structure-choice',
  'linked-list': 'pointer-reference',
  'stacks-queues': 'order-matters',
  trees: 'order-matters',
  'tree-traversals': 'order-matters',
  graphs: 'definition',
  'advanced-data-structures': 'structure-choice',
  'big-o': 'growth-rate',
  recursion: 'precondition',
  'binary-search': 'precondition',
  'two-pointers-sliding-window': 'trace-it',
  sorting: 'growth-rate',
  'algorithm-strategies': 'structure-choice',
  'graph-algorithms': 'precondition',
  'dynamic-programming': 'growth-rate',
  'programming-fundamentals': 'state-and-timing',
  strings: 'pointer-reference',
  pseudocode: 'trace-it',
  'oop-pillars': 'paired-terms',
  polymorphism: 'paired-terms',
  memory: 'pointer-reference',
  sql: 'paired-terms',
  'web-apis': 'paired-terms',
  'processes-threads': 'state-and-timing',
  'digital-logic': 'paired-terms',
  architecture: 'definition',
  'logic-sets': 'counting',
  'discrete-math': 'counting',
  'complexity-classes': 'paired-terms',
  automata: 'definition',
  'operating-systems': 'state-and-timing',
  networking: 'paired-terms',
  'databases-deep': 'paired-terms',
  'software-engineering': 'paired-terms',
  'programming-languages': 'paired-terms',
  'relations-and-proofs': 'paired-terms',
  'probability-and-number-theory': 'counting',
  'data-representation': 'representation',
  'concurrency-and-scheduling': 'state-and-timing',
  'distributed-systems': 'state-and-timing',
  'security-basics': 'paired-terms',
  'intelligent-systems': 'definition',
  'hci-graphics-ethics': 'definition',
};

/**
 * Tag a question with its error pattern. Deterministic and derived from
 * the question text plus its topic, so existing error-log entries (saved
 * before patterns existed) group correctly too.
 */
export function patternForQuestion(topicId: string, question: string): string {
  for (const rule of RULES) {
    if (rule.topics && !rule.topics.includes(topicId)) continue;
    if (rule.match.test(question)) return rule.pattern;
  }
  return TOPIC_FALLBACK[topicId] ?? 'definition';
}
