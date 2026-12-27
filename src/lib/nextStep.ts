import { isTopicComplete } from './progress';
import type { Progress, Topic } from './types';

/**
 * The one next thing on the path, so there is no thinking about when.
 * Walk the path in order: the first incomplete topic is next, unless
 * finishing the topic before it unlocked a connection or the stage
 * checkpoint, which then come first. A connection sits right after
 * the later of its two topics; the checkpoint closes its stage.
 */

export interface NextStepStage {
  id: string;
  topicIds: string[];
  legacyCheckpointId?: string;
}

export interface NextStepConnection {
  id: string;
  title: string;
  topicIds: [string, string] | string[];
}

export type NextStep =
  | { kind: 'topic'; topicId: string; label: string }
  | { kind: 'connection'; connectionId: string; label: string }
  | { kind: 'checkpoint'; stageId: string; label: string };

/** Connections whose later topic (in path order) is `topicId`. */
export function connectionsAfterTopic<T extends NextStepConnection>(
  topicId: string,
  pathTopicIds: string[],
  connections: T[],
): T[] {
  const order = new Map(pathTopicIds.map((id, i) => [id, i]));
  return connections.filter((connection) => {
    if (connection.topicIds.length !== 2) return false;
    const [a, b] = connection.topicIds;
    if (!order.has(a) || !order.has(b)) return false;
    const later = (order.get(a) ?? 0) > (order.get(b) ?? 0) ? a : b;
    return later === topicId;
  });
}

export function nextStep(
  progress: Progress,
  stages: NextStepStage[],
  topics: Topic[],
  connections: NextStepConnection[],
): NextStep | null {
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const pathTopicIds = stages.flatMap((stage) => stage.topicIds);

  for (const stage of stages) {
    const stageTopics = stage.topicIds
      .map((id) => topicById.get(id))
      .filter((t): t is Topic => Boolean(t));
    for (const topic of stageTopics) {
      if (!isTopicComplete(progress, topic)) {
        return { kind: 'topic', topicId: topic.id, label: topic.short };
      }
      for (const connection of connectionsAfterTopic(topic.id, pathTopicIds, connections)) {
        const pair = connection.topicIds
          .map((id) => topicById.get(id))
          .filter((t): t is Topic => Boolean(t));
        const unlocked = pair.length === 2 && pair.every((t) => isTopicComplete(progress, t));
        if (unlocked && !progress.connectionsDone?.[connection.id]) {
          return { kind: 'connection', connectionId: connection.id, label: connection.title };
        }
      }
    }
    const passed = Boolean(
      progress.checkpoints[stage.id]?.passed ||
        (stage.legacyCheckpointId && progress.checkpoints[stage.legacyCheckpointId]?.passed),
    );
    if (!passed && stageTopics.length > 0 && stageTopics.every((t) => isTopicComplete(progress, t))) {
      return { kind: 'checkpoint', stageId: stage.id, label: 'Checkpoint' };
    }
  }
  return null;
}
