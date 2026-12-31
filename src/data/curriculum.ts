import raw from './curriculum.json';
import { extraQuestions } from './extraQuestions';
import { tracingQuestions } from './tracingQuestions';
import { workedExamples } from './workedExamples';
import { builds } from './buildSteps';
import { mftExamples } from './mftExamples';
import type { Chunk, Topic, Unit } from '../lib/types';

/**
 * Recognition before recall: the matching game always comes before the
 * flashcards chunk in a topic, whatever order the data file lists.
 * Chunk ids never change, so saved progress (keyed by chunk id) carries
 * over untouched.
 */
export function orderChunks(chunks: Chunk[]): Chunk[] {
  const matching = chunks.filter((c) => c.kind === 'matching');
  const flashcards = chunks.filter((c) => c.kind === 'flashcards');
  if (!matching.length || !flashcards.length) return chunks;
  const rest = chunks.filter((c) => c.kind !== 'matching' && c.kind !== 'flashcards');
  const firstActivity = Math.min(
    chunks.findIndex((c) => c.kind === 'matching'),
    chunks.findIndex((c) => c.kind === 'flashcards'),
  );
  const before = rest.filter((c) => chunks.indexOf(c) < firstActivity);
  const after = rest.filter((c) => chunks.indexOf(c) > firstActivity);
  return [...before, ...matching, ...flashcards, ...after];
}

/** The last lesson of a topic carries its worked example, if it has one. */
function withExample(topicId: string, chunks: Chunk[]): Chunk[] {
  const example = [workedExamples[topicId], mftExamples[topicId]].filter(Boolean).join('\n\n');
  if (!example) return chunks;
  const last = chunks.map((c) => c.kind).lastIndexOf('learn');
  return chunks.map((c, i) => (i === last ? { ...c, workedExample: example, build: builds[topicId] } : c));
}

export const units = raw.units as Unit[];
export const topics = (raw.topics as Topic[]).map((topic) => ({
  ...topic,
  chunks: withExample(topic.id, orderChunks(topic.chunks)),
  // The expanded ETS-style bank rides along everywhere topic.questions
  // is read: practice (dealt five at a time), checkpoints, mixed,
  // boss, and the weighted simulation preferring unseen questions.
  questions: [
    ...topic.questions,
    ...(extraQuestions[topic.id] ?? []),
    ...(tracingQuestions[topic.id] ?? []),
  ],
}));
export const topicById = new Map(topics.map((t) => [t.id, t]));
export const topicsInUnit = (unitId: string) => topics.filter((t) => t.unit === unitId);
