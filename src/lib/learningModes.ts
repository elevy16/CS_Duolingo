import type { ErrorEntry, Progress, Question, Topic, Unit } from './types';
import { codingPatterns, type CodingPattern } from '../data/coding';
import { mockSpins, type MockSpin } from '../data/mockSpins';
import { patternById, patternForQuestion, type ErrorPattern } from '../data/patterns';
import { seededShuffle, shuffleChoices } from './shuffle';
import {
  orderEasyToHard,
  rotatingWindow,
  sampledQuestionId,
  takeTopicQuestions,
} from './sampling';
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
  /** Stable id to record as seen once shown (recordBoss accepts ids). */
  questionId: string;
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
 * Twenty mixed questions from banked topics only, so no single topic
 * fills the set. When more topics are banked than the set holds,
 * attempts rotate through them, so every banked topic appears over
 * successive attempts instead of the first twenty every time. Inside
 * a topic, questions rotate through the whole bank, unseen first.
 * Record the returned questionIds as seen on finish (recordBoss
 * accepts them); the attempt count rotates the set either way.
 */
export function bossQuestions(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
  count = BOSS_QUESTION_COUNT,
): BossItem[] {
  if (bossLockReason(p, topics)) return [];
  const learned = learnedTopics(p, topics).filter((t) => t.questions.length > 0);
  const attempt = p.bossAttempts ?? (p.bossDays ?? []).length;
  const selected =
    learned.length > count
      ? rotatingWindow(learned, count, attempt, 'boss-topic-order')
      : learned;
  // Spread the set across selected topics round-robin, starting at a
  // rotating topic so the extra question does not always land on the
  // same one, and respecting each topic's bank size.
  const start = selected.length > 0 ? attempt % selected.length : 0;
  const rotated = [...selected.slice(start), ...selected.slice(0, start)];
  const quotas = new Map<string, number>(selected.map((t) => [t.id, 0]));
  let dealt = 0;
  while (dealt < count) {
    let progressed = false;
    for (const topic of rotated) {
      if (dealt >= count) break;
      if ((quotas.get(topic.id) ?? 0) < topic.questions.length) {
        quotas.set(topic.id, (quotas.get(topic.id) ?? 0) + 1);
        dealt += 1;
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  const picked = selected.flatMap((topic) =>
    takeTopicQuestions(topic, quotas.get(topic.id) ?? 0, attempt, p).map((q) => ({
      topic,
      q,
    })),
  );
  const items = seededShuffle(picked, `boss-order-${today}-${attempt}`).map(
    ({ topic, q }) => {
      const shuffled = shuffleChoices(
        q.choices,
        q.answer,
        `boss-${today}-${attempt}-${q.q}`,
      );
      return {
        topic,
        question: { ...q, choices: shuffled.choices, answer: shuffled.answer },
        patternId: patternForQuestion(topic.id, q.q),
        questionId: sampledQuestionId(topic.id, q.q),
      };
    },
  );
  return orderEasyToHard(items);
}

/* ---------------- Mock interview ---------------- */

/**
 * A topic is mock-eligible once it is banked, or at least this fraction
 * of its chunks are done. Interviewing on material she has not reached
 * teaches panic, not interviewing, so unreached topics never enter the
 * pool. The spin and the one interviewer twist are where new learning
 * is allowed to happen.
 */
export const MOCK_ELIGIBLE_FRACTION = 0.6;

export function topicChunkFraction(p: Progress, topic: Topic): number {
  if (topic.chunks.length === 0) return 0;
  const done = p.topics[topic.id]?.chunksDone ?? {};
  const count = topic.chunks.filter((c) => done[c.id]).length;
  return count / topic.chunks.length;
}

export function mockEligibleTopics(p: Progress, topics: Topic[]): Topic[] {
  return topics.filter(
    (t) =>
      Boolean(p.topics[t.id]?.bankedOn) ||
      topicChunkFraction(p, t) >= MOCK_ELIGIBLE_FRACTION,
  );
}

export interface MockPool {
  /** Patterns whose every topic is eligible. Empty triggers the fallback. */
  patterns: CodingPattern[];
  eligibleTopicIds: string[];
  /**
   * When no pattern is fully eligible, the earliest topic she has
   * actually started (path order), or the first path topic when nothing
   * is started. The mock then draws on that topic only, honestly noted.
   */
  fallbackTopic: Topic | null;
  /** Plain-words note for the ready screen, or null for a normal pool. */
  note: string | null;
}

export function mockPool(p: Progress, topics: Topic[]): MockPool {
  const eligible = mockEligibleTopics(p, topics);
  const eligibleIds = new Set(eligible.map((t) => t.id));
  const patterns = codingPatterns.filter((pattern) =>
    pattern.topicIds.every((id) => eligibleIds.has(id)),
  );
  if (patterns.length > 0) {
    return {
      patterns,
      eligibleTopicIds: [...eligibleIds],
      fallbackTopic: null,
      note: null,
    };
  }
  const started = topics.find((t) => topicChunkFraction(p, t) > 0);
  const fallbackTopic = started ?? topics[0] ?? null;
  const note = fallbackTopic
    ? started
      ? `Nothing is banked yet, so this one draws on ${fallbackTopic.short}, the topic you are partway through. It puts a spin on it, the way an interviewer would.`
      : `You have not started a topic yet, so this is a preview from ${fallbackTopic.short}, the first topic on the path. Doing a few of its chunks first will make it land better.`
    : null;
  return { patterns: [], eligibleTopicIds: [...eligibleIds], fallbackTopic, note };
}

/**
 * Fallback candidates for a topic with no fully eligible pattern: patterns
 * that draw on it, fewest unreached companion topics first, then fewest
 * topics overall, so the mock stays as close to learned material as the
 * pattern set allows.
 */
function fallbackPatterns(pool: MockPool): CodingPattern[] {
  if (!pool.fallbackTopic) return codingPatterns;
  const eligibleIds = new Set(pool.eligibleTopicIds);
  const unreached = (pattern: CodingPattern) =>
    pattern.topicIds.filter(
      (id) => id !== pool.fallbackTopic!.id && !eligibleIds.has(id),
    ).length;
  return codingPatterns
    .filter((pattern) => pattern.topicIds.includes(pool.fallbackTopic!.id))
    .sort(
      (a, b) =>
        unreached(a) - unreached(b) ||
        a.topicIds.length - b.topicIds.length ||
        a.id.localeCompare(b.id),
    );
}

export interface MockProblem {
  pattern: CodingPattern;
  /** Curated spin actually asked, with verified model and twist. */
  spin: MockSpin;
  pool: MockPool;
}

/**
 * Pick the next mock problem: only from banked or substantially done
 * topics, never repeating the most recent mock when the pool has an
 * alternative, least recently done first after that. The asked problem
 * is the pattern's curated spin, a different angle from the chunks.
 */
export function nextMockProblem(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
): MockProblem {
  const pool = mockPool(p, topics);
  const candidates = pool.patterns.length > 0 ? pool.patterns : fallbackPatterns(pool);
  const done = p.mockInterviewDone ?? {};
  const recent = p.mockInterviewRecent ?? [];
  const lastId = recent[recent.length - 1];
  const rank = (pattern: CodingPattern) => {
    // Never repeat the last mock consecutively when alternatives exist;
    // then least recently done (recent list order beats the day stamp,
    // which cannot order two mocks on the same day).
    const repeat = candidates.length > 1 && pattern.id === lastId ? 1 : 0;
    const recentIndex = recent.lastIndexOf(pattern.id);
    const doneDay = done[pattern.id] ?? '';
    return [repeat, recentIndex, doneDay] as const;
  };
  // Candidate order is the final tiebreak: in the fallback it encodes
  // fewest unreached companion topics, which alphabetical order would undo.
  const pattern = candidates
    .map((candidate, index) => ({ candidate, index }))
    .sort((a, b) => {
      const [ra, ia, da] = rank(a.candidate);
      const [rb, ib, db] = rank(b.candidate);
      return ra - rb || ia - ib || da.localeCompare(db) || a.index - b.index;
    })[0]?.candidate ?? codingPatterns[0];
  return { pattern, spin: mockSpins[pattern.id], pool };
}

/** Back-compatible pattern-only view of nextMockProblem. */
export function nextMockPattern(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
): CodingPattern {
  return nextMockProblem(p, topics, today).pattern;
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
