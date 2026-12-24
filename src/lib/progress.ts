import type { Progress, Topic, TopicProgress } from './types';

export const DAILY_ROUND_GOAL = 3;
export const REVIEW_CAP = 3;
export const HEARTS_PER_DAY = 5;
export const REVIEW_INTERVALS = [1, 3, 7, 14, 30, 60];

export function todayISO(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d + days);
  return todayISO(date);
}

export function emptyProgress(): Progress {
  return {
    version: 1,
    xp: 0,
    topics: {},
    errors: [],
    activeDays: [],
    roundsByDay: {},
    heartsByDay: {},
    checkpoints: {},
  };
}

function topicProgress(p: Progress, topicId: string): TopicProgress {
  if (!p.topics[topicId]) {
    p.topics[topicId] = {
      chunksDone: {},
      reviewDue: null,
      reviewIntervalDays: REVIEW_INTERVALS[0],
      timesReviewed: 0,
      shaky: false,
      bankedOn: null,
    };
  }
  return p.topics[topicId];
}

export function chunksDoneCount(p: Progress, topic: Topic): number {
  const done = p.topics[topic.id]?.chunksDone ?? {};
  return topic.chunks.filter((c) => done[c.id]).length;
}

export function isTopicComplete(p: Progress, topic: Topic): boolean {
  return chunksDoneCount(p, topic) === topic.chunks.length;
}

/**
 * Mark a chunk complete. XP and the daily round are awarded only the first
 * time, so reopening a green chunk to reread it can never inflate progress
 * or take anything away.
 */
export function completeChunk(
  prev: Progress,
  topic: Topic,
  chunkId: string,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  const tp = topicProgress(p, topic.id);
  if (tp.chunksDone[chunkId]) return p;
  tp.chunksDone[chunkId] = today;
  p.xp += 10;
  recordRound(p, today);
  const chunk = topic.chunks.find((c) => c.id === chunkId);
  if (chunk?.kind === 'teachback' && !tp.bankedOn) {
    // Banking a topic starts its spaced-review clock.
    tp.bankedOn = today;
    tp.reviewIntervalDays = REVIEW_INTERVALS[0];
    tp.reviewDue = addDays(today, tp.reviewIntervalDays);
  }
  return p;
}

export function recordRound(p: Progress, today = todayISO()): void {
  p.roundsByDay[today] = (p.roundsByDay[today] ?? 0) + 1;
  if (!p.activeDays.includes(today)) p.activeDays.push(today);
}

export function roundsToday(p: Progress, today = todayISO()): number {
  return p.roundsByDay[today] ?? 0;
}

export function heartsToday(p: Progress, today = todayISO()): number {
  return p.heartsByDay[today] ?? HEARTS_PER_DAY;
}

export function loseHeart(prev: Progress, today = todayISO()): Progress {
  const p: Progress = structuredClone(prev);
  p.heartsByDay[today] = Math.max(0, heartsToday(p, today) - 1);
  return p;
}

/** Consecutive active days ending today, or yesterday if today is not done yet. */
export function streak(p: Progress, today = todayISO()): number {
  const days = new Set(p.activeDays);
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export interface ReviewItem {
  topic: Topic;
  shaky: boolean;
  due: string;
}

/**
 * Due reviews, shakiest first, capped so the queue never becomes debt.
 * Anything past the cap simply stays due for tomorrow.
 */
export function dueReviews(
  p: Progress,
  topics: Topic[],
  today = todayISO(),
  cap = REVIEW_CAP,
): ReviewItem[] {
  return topics
    .flatMap((topic) => {
      const tp = p.topics[topic.id];
      if (!tp?.reviewDue || tp.reviewDue > today) return [];
      return [{ topic, shaky: tp.shaky, due: tp.reviewDue }];
    })
    .sort((a, b) => Number(b.shaky) - Number(a.shaky) || a.due.localeCompare(b.due))
    .slice(0, cap);
}

export function gradeReview(
  prev: Progress,
  topic: Topic,
  passed: boolean,
  today = todayISO(),
): Progress {
  const p: Progress = structuredClone(prev);
  const tp = topicProgress(p, topic.id);
  tp.timesReviewed += 1;
  if (passed) {
    const idx = REVIEW_INTERVALS.indexOf(tp.reviewIntervalDays);
    tp.reviewIntervalDays =
      REVIEW_INTERVALS[Math.min(idx + 1, REVIEW_INTERVALS.length - 1)];
    tp.shaky = false;
    p.xp += 15;
  } else {
    tp.reviewIntervalDays = REVIEW_INTERVALS[0];
    tp.shaky = true;
  }
  tp.reviewDue = addDays(today, tp.reviewIntervalDays);
  recordRound(p, today);
  return p;
}

export function weakSpots(p: Progress, topics: Topic[]): Topic[] {
  const unresolved = new Set(
    p.errors.filter((e) => !e.resolved).map((e) => e.topicId),
  );
  return topics.filter(
    (t) => p.topics[t.id]?.shaky || unresolved.has(t.id),
  );
}

export function recordError(
  prev: Progress,
  entry: Omit<Progress['errors'][number], 'id' | 'resolved'>,
): Progress {
  const p: Progress = structuredClone(prev);
  p.errors.unshift({
    ...entry,
    id: `${entry.topicId}-${entry.day}-${p.errors.length}`,
    resolved: false,
  });
  const tp = topicProgress(p, entry.topicId);
  tp.shaky = true;
  return p;
}

export function resolveError(prev: Progress, errorId: string): Progress {
  const p: Progress = structuredClone(prev);
  const entry = p.errors.find((e) => e.id === errorId);
  if (entry) entry.resolved = true;
  return p;
}

/** First topic on the path with an unfinished chunk: where "continue" goes. */
export function currentTopic(p: Progress, topics: Topic[]): Topic | null {
  return topics.find((t) => !isTopicComplete(p, t)) ?? null;
}

const RANK_THRESHOLDS: [number, string][] = [
  [0, 'Warming Up'],
  [100, 'Finding the Rhythm'],
  [300, 'Chunk by Chunk'],
  [600, 'Interview Ready-ish'],
  [1000, 'MFT Seasoned'],
  [1600, 'Legendary Learner'],
];

export function rank(xp: number): { title: string; nextAt: number | null } {
  let title = RANK_THRESHOLDS[0][1];
  let nextAt: number | null = null;
  for (const [at, name] of RANK_THRESHOLDS) {
    if (xp >= at) title = name;
    else {
      nextAt = at;
      break;
    }
  }
  return { title, nextAt };
}

const STORAGE_KEY = 'cs-duolingo-progress-v1';

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyProgress();
    const parsed = JSON.parse(raw) as Progress;
    return parsed.version === 1 ? { ...emptyProgress(), ...parsed } : emptyProgress();
  } catch {
    return emptyProgress();
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // Storage full or unavailable (private mode): the session still works.
  }
}
