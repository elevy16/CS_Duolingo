import { planAnalytics, formatMftDate } from './plan';
import { addDaysISO, planBank } from './planPhases';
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
  const planned = questChunks(progress, yesterday).chunks;
  const difference = doneDates.filter((d) => d === yesterday).length - planned;
  if (difference === 0) return null;

  const chunks = (n: number) => `${n} ${n === 1 ? 'chunk' : 'chunks'}`;
  const title = difference > 0
    ? `Yesterday you did ${chunks(difference)} extra`
    : `Yesterday was ${chunks(-difference)} short of plan`;

  const parts: string[] = [];
  if (plan.personalized) {
    const { bankBeforeToday: bank } = planBank({
      phases: plan.phases,
      defaultChunksPerDay: plan.effort,
      planCreatedOn: progress.planCreatedOn,
      doneDates,
      today,
    });
    parts.push(bank === 0 ? 'You are right on your plan.' : `Overall you are ${chunks(Math.abs(bank))} ${bank > 0 ? 'ahead' : 'behind'}.`);
  }
  if (plan.pace) {
    parts.push(`Finishing by ${formatMftDate(plan.pace.finishBy)} now takes about ${plan.pace.requiredPerDay} a day.`);
  }
  const goal = plan.todayTarget.questLearnTarget;
  parts.push(plan.pace && plan.pace.requiredPerDay > goal
    ? `Today’s goal is set to ${goal}, below that pace.`
    : `Today’s goal: ${goal}.`);
  return { title, detail: parts.join(' ') };
}
