import type { Topic } from './types';
import { promptConcepts } from './grading';

/**
 * Teach-back in short pieces, not one paragraph to recite.
 *
 * The topic's teach-back prompt already contains two to five natural
 * sub-questions ("Why is a hash map fast...? What is a hash set? ...").
 * This module turns them into at most three short questions asked one at
 * a time in a single answer box, the way an interview actually goes:
 * question, answer, follow-up. Each piece owns a slice of the topic's
 * teach-back concepts, so grading a piece only judges that piece, and a
 * piece whose concepts the learner already covered in an earlier answer
 * is skipped instead of asked again.
 */
export interface TeachBackPiece {
  /** The short question for this piece, ending in a question mark. */
  question: string;
  /** Concepts this piece is responsible for. Never empty. */
  concepts: string[];
}

const QUESTION_START =
  /^(what|why|how|when|where|which|who|can|name|with)\b/i;
const STOP = new Set([
  'the', 'a', 'an', 'of', 'vs', 'versus', 'and', 'or', 'to', 'what', 'why',
  'how', 'when', 'where', 'which', 'who', 'can', 'is', 'are', 'do', 'does',
  'it', 'in', 'on', 'for', 'with', 'you', 'your',
]);

function contentWords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+# ]/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.endsWith('s') && w.length > 3 ? w.slice(0, -1) : w));
}

/** Split a teach-back prompt into its natural sub-question clauses. */
export function teachBackClauses(prompt: string): string[] {
  const body = prompt
    .replace(/^Teach it back[^.]*\.\s*/i, '')
    .trim()
    .replace(/[?.]+$/, '');
  const parts = body
    .split(
      /,\s+(?:and\s+)?(?=(?:what|why|how|when|where|which|who|can|name|with one)\b)|\s+and\s+(?=(?:what|why|how|when|where|which|who|can|name)\b)/i,
    )
    .map((part) => part.trim())
    .filter(Boolean);

  const clauses: string[] = [];
  for (const part of parts) {
    const words = part.split(/\s+/).length;
    // A fragment lead-in ("For the K largest items") belongs with the
    // question after it; a short tail ("what size", "with one example
    // each") belongs with the question before it.
    if (clauses.length === 0 && !QUESTION_START.test(part)) {
      clauses.push(part);
    } else if (
      clauses.length > 0 &&
      (!QUESTION_START.test(part) ||
        words < 3 ||
        /^with one example\b/i.test(part))
    ) {
      clauses[clauses.length - 1] = `${clauses[clauses.length - 1]}, ${part}`;
    } else {
      clauses.push(part);
    }
  }
  if (clauses.length > 1 && !QUESTION_START.test(clauses[0])) {
    clauses[1] = `${clauses[0]}, ${clauses[1]}`;
    clauses.shift();
  }
  return clauses.length > 0 ? clauses : [body];
}

/** Group clauses into at most three pieces, balanced for short asks. */
function groupClauses(clauses: string[]): string[][] {
  if (clauses.length <= 3) return clauses.map((clause) => [clause]);
  const sizes =
    clauses.length === 4 ? [1, 2, 1]
    : clauses.length === 5 ? [1, 2, 2]
    : [Math.ceil(clauses.length / 3), Math.ceil(clauses.length / 3), 0];
  if (sizes[2] === 0) sizes[2] = clauses.length - sizes[0] - sizes[1];
  const groups: string[][] = [];
  let at = 0;
  for (const size of sizes) {
    groups.push(clauses.slice(at, at + size));
    at += size;
  }
  return groups;
}

function asQuestion(clauses: string[]): string {
  const text = clauses
    .map((clause) => clause.replace(/[?.]+$/, '').trim())
    .filter(Boolean)
    .map((clause) => clause.charAt(0).toUpperCase() + clause.slice(1))
    .join('? ');
  return `${text}?`;
}

/**
 * Assign each concept to the piece whose question it belongs to, by word
 * overlap with a gentle positional prior (concepts are listed roughly in
 * topic order). Every concept lands in exactly one piece, and no piece
 * is left concept-less.
 */
function assignConcepts(questions: string[], concepts: string[]): string[][] {
  const assigned: string[][] = questions.map(() => []);
  concepts.forEach((concept, conceptIndex) => {
    const conceptWords = new Set(contentWords(concept));
    let best = 0;
    let bestScore = -Infinity;
    questions.forEach((question, pieceIndex) => {
      const overlap = contentWords(question).filter((w) =>
        conceptWords.has(w),
      ).length;
      const center = (pieceIndex + 0.5) / questions.length;
      const position = (conceptIndex + 0.5) / Math.max(1, concepts.length);
      const score = overlap * 2 + Math.max(0, 1 - Math.abs(center - position) * 2);
      if (score > bestScore) {
        bestScore = score;
        best = pieceIndex;
      }
    });
    assigned[best].push(concept);
  });
  // No empty pieces: borrow the last concept from the fullest piece.
  assigned.forEach((pieceConcepts, pieceIndex) => {
    if (pieceConcepts.length > 0) return;
    const donor = assigned.reduce(
      (fullest, candidate, index) =>
        candidate.length > assigned[fullest].length ? index : fullest,
      0,
    );
    const moved = assigned[donor].pop();
    if (moved) assigned[pieceIndex].push(moved);
  });
  return assigned;
}

/**
 * Curated piece concepts, from auditing every topic's pieces against the
 * visible question wording. The topic-wide concept list includes ideas
 * other chunks teach (trie prefixes, topological sort, best/worst case);
 * forcing every concept into some piece made grading demand things the
 * question never asked. Here each piece owns only the core concepts its
 * visible question actually asks about, and unasked concepts are simply
 * not graded in teach-back. A few authored core phrases stand in where
 * the topic list has no concept for what the question asks.
 */
interface PieceOverride {
  concepts: string[][];
  questions?: (string | null)[];
}
const PIECE_OVERRIDES: Record<string, PieceOverride> = {
  'hash-map': { concepts: [
    ['hash function turns the key into a location', 'about constant time'],
    ['hash set stores no values'],
    ['collision', 'array keeps order and indexes'],
  ] },
  'linked-list': { concepts: [
    ['node holds a value and a pointer', 'walk from the head'],
    ['ArrayList doubles when full', 'amortized'],
    ['no direct jump to an index'],
  ] },
  'tree-traversals': { concepts: [
    ['depth-first goes deep', 'queue', 'stack or recursion'],
    ['breadth-first goes level by level'],
  ] },
  graphs: { concepts: [
    ['nodes and edges'],
    ['cycles allowed', 'directed or undirected'],
  ] },
  'advanced-data-structures': { concepts: [
    ['heap extreme on top', 'priority queue'],
    ['balanced tree rotations', 'degenerate tree'],
  ] },
  'big-o': { concepts: [
    ['growth rate', 'input size n'],
    ['constant time'],
  ] },
  'binary-search': { concepts: [
    ['check the middle', 'discard half', 'O(log n)'],
    ['sorted data'],
  ] },
  sorting: { concepts: [
    ['bubble sort swaps neighbors'],
    ['merge sort splits and merges', 'quick sort pivot', 'O(n log n)'],
  ] },
  'algorithm-strategies': {
    concepts: [
      ['greedy local best', 'divide and conquer independent pieces'],
      ['overlapping subproblems'],
    ],
    questions: [null, 'What makes a problem fit dynamic programming?'],
  },
  'graph-algorithms': { concepts: [
    ['Dijkstra cheapest route'],
    ['minimum spanning tree'],
  ] },
  'dynamic-programming': { concepts: [
    ['overlapping subproblems', 'recurrence', 'base case'],
    ['memoization top-down', 'tabulation bottom-up'],
  ] },
  'programming-fundamentals': { concepts: [['pass by value'], ['scope']] },
  strings: { concepts: [
    ['sequence of characters'],
    ['immutable'],
    ['copies the string each time'],
  ] },
  pseudocode: { concepts: [
    ['plain words, no single language'],
    ['trace step by step', 'loop boundary'],
  ] },
  memory: { concepts: [
    ['stack holds call frames'],
    ['heap holds objects'],
    ['reference is an address'],
  ] },
  sql: { concepts: [
    ['primary key identifies a row', 'foreign key references another table',
      'JOIN matches keys', 'index speeds lookups'],
    ['GROUP BY with COUNT'],
  ] },
  'web-apis': { concepts: [
    ['client sends requests', 'server returns responses', 'status codes'],
    ['API is a menu of requests'],
  ] },
  'digital-logic': { concepts: [
    ['AND OR NOT gates'],
    ['combinational versus sequential', 'circuits that remember'],
  ] },
  architecture: { concepts: [
    ['bits and bytes'],
    ['fetch decode execute'],
    ['cache', 'memory hierarchy', 'locality'],
  ] },
  'discrete-math': { concepts: [
    ['induction base case and step'],
    ['smaller case builds to the next'],
  ] },
  'complexity-classes': { concepts: [
    ['P solvable in polynomial time', 'NP verifiable in polynomial time'],
    ['NP-complete hardest in NP'],
  ] },
  'operating-systems': { concepts: [
    ['manages processes memory files devices'],
    ['scheduling time slices', 'virtual memory paging', 'deadlock circle'],
  ] },
  networking: { concepts: [
    ['TCP reliable and ordered', 'UDP fast no guarantees'],
    ['DNS translates names', 'IP address'],
  ] },
  'databases-deep': { concepts: [
    ['normalization each fact once'],
    ['transaction all or nothing', 'atomicity', 'isolation'],
  ] },
  'software-engineering': {
    concepts: [
      ['requirements first', 'unit test', 'design pattern'],
      ['validation versus verification'],
    ],
    questions: [null, 'How do validation and verification differ?'],
  },
  'programming-languages': { concepts: [
    ['compiled versus interpreted'],
    ['garbage collection'],
  ] },
  'probability-and-number-theory': { concepts: [
    ['permutation order matters', 'combination order does not'],
    ['modulo remainder'],
  ] },
  'data-representation': { concepts: [
    ['binary'],
    ['floating point rounding'],
  ] },
  'concurrency-and-scheduling': { concepts: [
    ['race condition'],
    ['mutual exclusion', 'deadlock four conditions'],
  ] },
  'distributed-systems': { concepts: [
    ['partial failure', 'replication'],
    ['CAP theorem', 'consistency versus availability'],
  ] },
  'security-basics': { concepts: [
    ['symmetric encryption same key', 'public key pair',
      'hashing is one-way fingerprint'],
    ['passwords cannot be reversed'],
  ] },
  'intelligent-systems': { concepts: [
    ['heuristic guides search', 'A star'],
    ['overfitting memorizes'],
  ] },
  'hci-graphics-ethics': { concepts: [['affordance'], ['should it ship']] },
  'binary-search-patterns': { concepts: [
    ['monotonic check flips once', 'answer space with feasibility check'],
    ['rotated half is sorted', 'discard half'],
  ] },
  intervals: {
    concepts: [
      ['sort by start', 'compare with last kept'],
      ['overlap test', 'maximum overlap is rooms'],
    ],
    questions: [
      null,
      'How do you tell whether two intervals overlap, and what does maximum overlap tell you?',
    ],
  },
  'heap-top-k': { concepts: [
    ['extreme on top', 'min-heap of size K'],
    ['evict weakest', 'log K per item'],
  ] },
  'graph-traversal-patterns': { concepts: [
    ['BFS rings with queue', 'DFS dives with stack'],
    ['visited set'],
  ] },
  'logic-estimation': { concepts: [
    ['decompose into factors', 'assumptions out loud', 'sanity check'],
    ['invariant never changes'],
  ] },
  'ets-test-craft': { concepts: [
    ['arrow assignment', 'end if end while', 'pass by value versus reference'],
    ['never blank'],
  ] },
};

/**
 * Follow-ups that lean on the question before them ("one", "it", "that").
 * A piece can be skipped, so each one has to make sense on its own.
 */
const STANDALONE: Record<string, Record<number, string>> = {
  'linked-list': { 2: 'When would you pick a linked list, and when an ArrayList?' },
  'stacks-queues': { 1: 'Where does software use a stack, and where a queue? Give one example of each, such as a feature in an app?' },
  trees: { 1: 'Why does a binary search tree make searching fast?' },
  'tree-traversals': { 1: 'Which would you use to find the closest exit, BFS or DFS?' },
  graphs: { 1: 'How is a graph different from a tree?' },
  recursion: { 2: 'What happens to a recursive function that has no base case?' },
  sorting: { 1: 'How do merge sort and quick sort work differently from bubble sort?' },
  polymorphism: { 1: 'How do a dog and a cat show polymorphism?' },
  'discrete-math': { 1: 'How is induction like recursion?' },
  'complexity-classes': { 1: 'Why does anyone care whether P equals NP?' },
  automata: { 1: 'What can a finite state machine not do?' },
  'heap-top-k': { 1: 'When a heap is keeping the K largest items, what gets thrown out?' },
  'prefix-sums': { 1: 'How does a hash map help running totals count subarrays?' },
};

/** The two or three short questions for a topic's teach-back. */
export function teachBackPieces(topic: Topic): TeachBackPiece[] {
  const concepts = promptConcepts(topic, 'teachback');
  let questions = groupClauses(teachBackClauses(topic.teachBackPrompt)).map(
    asQuestion,
  );
  if (questions.length === 1) {
    // One clause still gets a follow-up, so the learner explains the
    // idea and then its catch, instead of one long answer.
    questions = [
      questions[0],
      'What is the catch here, or when would this not work?',
    ];
  }
  const override = PIECE_OVERRIDES[topic.id];
  const fits = override && override.concepts.length === questions.length;
  const assigned = fits ? override.concepts : assignConcepts(questions, concepts);
  return questions.map((question, index) => ({
    question: STANDALONE[topic.id]?.[index] ?? (fits ? override.questions?.[index] : undefined) ?? question,
    concepts: assigned[index],
  }));
}

/**
 * Feedback must talk about the visible question, never about the
 * machinery behind it. A grade whose only complaint is phrased as
 * unasked material ("the prompt also asks...", "the case being
 * described") is a correct core answer being downgraded for something
 * the learner was never asked, so it becomes correct with no fix.
 * Meta sentences are stripped from the other fields either way.
 */
const META_FEEDBACK =
  /\b(the prompt|prompt also|also asks|case being described|as described|described in the prompt|other piece|this piece)\b/i;

function stripMetaSentences(text: string): string {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  const kept = sentences.filter((s) => !META_FEEDBACK.test(s));
  return kept.join(' ').trim();
}

export function cleanTeachBackGrade<
  T extends { verdict: string; gotRight: string; fix: string; modelAnswer: string },
>(grade: T): T {
  const metaFix = META_FEEDBACK.test(grade.fix);
  return {
    ...grade,
    verdict: grade.verdict === 'partly' && metaFix ? 'correct' : grade.verdict,
    gotRight: stripMetaSentences(grade.gotRight) || grade.gotRight,
    fix: metaFix ? '' : stripMetaSentences(grade.fix),
    modelAnswer: stripMetaSentences(grade.modelAnswer) || grade.modelAnswer,
  };
}

/** True when every concept of a piece is already covered. */
export function pieceCovered(
  piece: TeachBackPiece,
  covered: ReadonlySet<string>,
): boolean {
  return piece.concepts.length > 0 && piece.concepts.every((c) => covered.has(c));
}

/**
 * Index of the next piece still worth asking at or after `from`, or -1
 * when everything left was already covered in earlier answers.
 */
export function nextUncoveredPiece(
  pieces: TeachBackPiece[],
  covered: ReadonlySet<string>,
  from: number,
): number {
  for (let index = from; index < pieces.length; index += 1) {
    if (!pieceCovered(pieces[index], covered)) return index;
  }
  return -1;
}

/** First sentence of a feedback field, so per-piece feedback stays brief. */
export function briefSentence(text: string): string {
  const trimmed = text.trim().replace(/\s+/g, ' ');
  const match = trimmed.match(/^.*?[.!?](?=\s|$)/);
  return match ? match[0] : trimmed;
}
