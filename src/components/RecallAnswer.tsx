import { topics } from '../data/curriculum';
import { interviewAnswers } from '../data/interviewAnswers';
import { Explanation } from './Explanation';

/**
 * The answer to a flagged recall question, one idea per line. An
 * interview question gets an answer to that question; otherwise the
 * topic's key points that were saved with the flag are listed apart.
 */
export function RecallAnswer({ entry }: { entry: { topicId: string; question: string; explanation: string } }) {
  const topic = topics.find((t) => t.id === entry.topicId);
  const points = topic?.interviewQuestion === entry.question && interviewAnswers[entry.topicId]
    ? interviewAnswers[entry.topicId]
    : (topic?.keyPoints ?? []).filter((point) => entry.explanation.includes(point));
  if (points.length === 0) return <Explanation text={entry.explanation} />;
  return (
    <ul className="recall-points">
      {points.map((point) => (
        <li key={point}>{/[.?!]$/.test(point) ? point : `${point}.`}</li>
      ))}
    </ul>
  );
}
