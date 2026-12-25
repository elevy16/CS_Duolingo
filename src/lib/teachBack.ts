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
      (!QUESTION_START.test(part) || words < 5)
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
  const assigned = assignConcepts(questions, concepts);
  return questions.map((question, index) => ({
    question,
    concepts: assigned[index],
  }));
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
