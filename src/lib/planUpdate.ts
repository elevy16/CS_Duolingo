import { planAnalytics, formatMftDate } from './plan';
import { addDaysISO, planBank, questLearnTarget } from './planPhases';
import { questChunks } from './quest';
import type { Progress, Topic } from './types';

/**
 * A short morning note on where the plan stands after yesterday, shown
 * only when yesterday differed from the plan. Null means say nothing.
 */
export function planUpdate(progress: Progress, topics: Topic[], today: string): { title: string; detail: string } | null {
  if (progress.planNoticeSeenOn === today) return null;
  const yesterday = addDaysISO(today, -1);
  if (progress.planCreatedOn && progress.planCreatedOn > yesterday) return null;
  const doneDates = topics.flatMap((t) => Object.values(progress.topics[t.id]?.chunksDone ?? {}));
  // Nothing to compare until there is a day of study before today.
  if (!doneDates.some((d) => d < today)) return null;
  const plan = planAnalytics(progress, topics, today);
  if (plan.remainingChunks === 0) return null;
  // Yesterday's goal was fitted to what was left when yesterday began.
  const planned = questChunks(progress, yesterday).chunks <= 0 ? 0 : questLearnTarget({
    remainingChunks: plan.remainingChunks + doneDates.filter((d) => d >= yesterday).length,
    phases: !progress.planCreatedOn || yesterday >= progress.planCreatedOn ? progress.planPhases : [],
    defaultChunksPerDay: progress.studyChunksPerDay ?? 5,
    today: yesterday,
    mftDate: progress.mftDate,
  }).target;
  const difference = doneDates.filter((d) => d === yesterday).length - planned;
  if (difference === 0) return null;

  const chunks = (n: number) => `${n} ${n === 1 ? 'chunk' : 'chunks'}`;
  const title = difference > 0
    ? `Yesterday you did ${chunks(difference)} extra`
    : `Yesterday was ${chunks(-difference)} short of plan`;

  const parts: string[] = [];
  let behind = difference < 0;
  if (plan.personalized) {
    const { bankBeforeToday: bank } = planBank({
      phases: plan.phases,
      defaultChunksPerDay: plan.effort,
      planCreatedOn: progress.planCreatedOn,
      doneDates,
      today,
    });
    behind = bank < 0;
    parts.push(bank === 0 ? 'You are right on your plan.' : `Overall you are ${chunks(Math.abs(bank))} ${bank > 0 ? 'ahead' : 'behind'}.`);
  }
  const goal = plan.todayTarget.questLearnTarget;
  const written = questChunks(progress, today).chunks;
  parts.push(goal > written ? `Today’s goal goes up to ${goal}.`
    : goal < written ? `Today’s goal drops to ${goal}.`
    : behind && plan.mftDate ? `Your goal stays at ${goal} because your plan still has spare room.`
    : `Today’s goal: ${goal}.`);
  if (plan.pace) parts.push(`That keeps you on track for ${formatMftDate(plan.pace.finishBy)}.`);
  return { title, detail: parts.join(' ') };
}
