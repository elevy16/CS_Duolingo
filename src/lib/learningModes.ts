import type { ErrorEntry, Progress, Question, Topic, Unit } from './types';
import { codingPatterns, type CodingPattern } from '../data/coding';
import { patternById, patternForQuestion, type ErrorPattern } from '../data/patterns';
import { seededShuffle, shuffleChoices } from './shuffle';
import { todayISO } from './progress';

/** A topic counts as learned once its teach-back is passed (banked). */
export function learnedTopics(p: Progress, topics: Topic[]): Topic[] {
  return topics.filter((t) => p.topics[t.id]?.bankedOn);
}

/* ---------------- Boss level ---------------- */

export const BOSS_QUESTION_COUNT = 20;
export const BOSS_MIN_LEARNED_TOPICS = 4;
export const BOSS_MINUTES = 20;

export interface BossItem {
  topic: Topic;
  question: Question;
  patternId: string;
}

/**
 * Why the boss level is locked, or null when it is ready. The boss only
 * ever asks about learned (banked) topics: recognition under pressure is
 * the skill, guessing at unlearned material is not.
 */
export function bossLockReason(p: Progress, topics: Topic[]): string | null {
  const learned = learnedTopics(p, topics);
  if (learned.length < BOSS_MIN_LEARNED_TOPICS) {
    return `Bank ${BOSS_MIN_LEARNED_TOPICS} topics first (${learned.length} banked). The boss level only asks about topics you have actually learned.`;
  }
  const pool = learned.reduce((sum, t) => sum + t.questions.length, 0);
  if (pool < BOSS_QUESTION_COUNT) {
    return `Bank one more topic first. The boss level needs ${BOSS_QUESTION_COUNT} questions from learned topics and you have ${pool}.`;
  }
  return null;
}

/**
 * Twenty mixed questions drawn round-robin from banked topics only, so no
 * single topic fills the set, shuffled with no topic labels shown. The
 * seed changes per attempt day and completion count, so repeats vary.
 */
export function bossQuestions(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
  count = BOSS_QUESTION_COUNT,
): BossItem[] {
  if (bossLockReason(p, topics)) return [];
  const learned = learnedTopics(p, topics);
  const attempt = (p.bossDays ?? []).length;
  const perTopic = learned.map((topic) =>
    seededShuffle(topic.questions, `boss-${today}-${attempt}-${topic.id}`).map(
      (q) => ({ topic, q }),
    ),
  );
  const picked: { topic: Topic; q: Question }[] = [];
  for (let round = 0; picked.length < count; round += 1) {
    let dealt = false;
    for (const queue of perTopic) {
      if (picked.length >= count) break;
      if (round < queue.length) {
        picked.push(queue[round]);
        dealt = true;
      }
    }
    if (!dealt) break;
  }
  return seededShuffle(picked, `boss-order-${today}-${attempt}`).map(({ topic, q }) => {
    const shuffled = shuffleChoices(q.choices, q.answer, `boss-${today}-${attempt}-${q.q}`);
    return {
      topic,
      question: { ...q, choices: shuffled.choices, answer: shuffled.answer },
      patternId: patternForQuestion(topic.id, q.q),
    };
  });
}

/* ---------------- Mock interview ---------------- */

/**
 * Pick the next mock-interview problem. Problems whose topics are already
 * banked come first, least recently done first, so the rotation prefers
 * learned material and does not repeat yesterday's problem. With nothing
 * banked yet it simply rotates through the whole set.
 */
export function nextMockPattern(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
): CodingPattern {
  const banked = new Set(learnedTopics(p, topics).map((t) => t.id));
  const done = p.mockInterviewDone ?? {};
  const rank = (pattern: CodingPattern) => {
    // Never repeat today's problem when alternatives exist; then prefer
    // learned topics; then least recently done.
    const doneToday = done[pattern.id] === today ? 1 : 0;
    const learned = pattern.topicIds.some((id) => banked.has(id)) ? 0 : 1;
    const lastDone = done[pattern.id] ?? '';
    return [doneToday, learned, lastDone] as const;
  };
  return [...codingPatterns].sort((a, b) => {
    const [ta, la, da] = rank(a);
    const [tb, lb, db] = rank(b);
    return ta - tb || la - lb || da.localeCompare(db) || a.id.localeCompare(b.id);
  })[0];
}

export const MOCK_RUBRIC: { id: string; label: string; detail: string }[] = [
  { id: 'clarify', label: 'Clarified the problem', detail: 'Restated inputs, outputs, and constraints before solving.' },
  { id: 'brute-force', label: 'Named a brute force first', detail: 'Said the obvious slow approach out loud before optimizing.' },
  { id: 'optimize', label: 'Optimized with a reason', detail: 'Chose the structure or pattern and said why it helps.' },
  { id: 'complexity', label: 'Stated time and space complexity', detail: 'Big O for both, without being asked.' },
  { id: 'edge-cases', label: 'Checked edge cases', detail: 'Empty input, one element, duplicates, or the boundary case.' },
  { id: 'communication', label: 'Kept talking', detail: 'Narrated the approach so an interviewer could follow, including when stuck.' },
];

/* ---------------- Error patterns ---------------- */

export interface PatternGroup {
  pattern: ErrorPattern;
  unresolved: ErrorEntry[];
  resolvedCount: number;
}

/** The pattern id for an error entry, deriving it for older saved errors. */
export function errorPatternId(entry: ErrorEntry): string {
  return entry.patternId ?? patternForQuestion(entry.topicId, entry.question);
}

/**
 * Group the error log by named pattern, most unresolved first. A pattern
 * is only cleared when every miss in it has been re-answered correctly
 * on a later day, which is the existing error-log rule applied per group.
 */
export function groupErrorPatterns(errors: ErrorEntry[]): PatternGroup[] {
  const groups = new Map<string, PatternGroup>();
  for (const entry of errors) {
    const id = errorPatternId(entry);
    const pattern = patternById.get(id);
    if (!pattern) continue;
    const group = groups.get(id) ?? { pattern, unresolved: [], resolvedCount: 0 };
    if (entry.resolved) group.resolvedCount += 1;
    else group.unresolved.push(entry);
    groups.set(id, group);
  }
  return [...groups.values()].sort(
    (a, b) =>
      b.unresolved.length - a.unresolved.length ||
      b.resolvedCount - a.resolvedCount ||
      a.pattern.label.localeCompare(b.pattern.label),
  );
}

/* ---------------- Growing glossary ---------------- */

export interface GlossaryEntry {
  term: string;
  definition: string;
  topicId: string;
  topicTitle: string;
  unitId: string;
  level: number;
  levelTitle: string;
}

/**
 * The glossary builds itself: a term appears only after she has met it.
 * Meeting a topic's flashcards chunk unlocks all of its terms; before
 * that, a term appears once a completed chunk actually used it. Nothing
 * from unlearned topics is shown, so the list never overwhelms.
 */
export function glossaryEntries(
  p: Progress,
  topics: Topic[],
  units: Unit[],
): GlossaryEntry[] {
  const entries: GlossaryEntry[] = [];
  const seen = new Set<string>();
  for (const topic of topics) {
    const done = p.topics[topic.id]?.chunksDone ?? {};
    const doneChunks = topic.chunks.filter((c) => done[c.id]);
    if (doneChunks.length === 0) continue;
    const metFlashcards = doneChunks.some((c) => c.kind === 'flashcards');
    const metText = doneChunks
      .map((c) => `${c.title} ${c.body ?? ''}`)
      .join('\n')
      .toLowerCase();
    const unit = units.find((u) => u.id === topic.unit);
    for (const card of topic.cards) {
      const term = card.front.trim();
      if (!term || seen.has(term.toLowerCase())) continue;
      if (!metFlashcards && !metText.includes(term.toLowerCase())) continue;
      seen.add(term.toLowerCase());
      entries.push({
        term,
        definition: card.back,
        topicId: topic.id,
        topicTitle: topic.short,
        unitId: topic.unit,
        level: unit?.level ?? 0,
        levelTitle: unit?.title ?? '',
      });
    }
  }
  return entries.sort(
    (a, b) =>
      a.level - b.level ||
      a.topicTitle.localeCompare(b.topicTitle) ||
      a.term.localeCompare(b.term),
  );
}

export function searchGlossary(entries: GlossaryEntry[], query: string): GlossaryEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter(
    (e) =>
      e.term.toLowerCase().includes(q) ||
      e.definition.toLowerCase().includes(q) ||
      e.topicTitle.toLowerCase().includes(q),
  );
}
