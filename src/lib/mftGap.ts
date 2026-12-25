/**
 * Stage-aware MFT gap advice.
 *
 * She learns in path order, so early on the least-covered category is
 * almost always just a later topic she has not reached yet. Calling that
 * a "biggest gap" is meaningless and slightly discouraging. Gap advice
 * therefore only surfaces when it can actually guide a decision:
 *
 *   (a) most of the path is done, so remaining holes are real choices;
 *   (b) there are skipped or shaky topics BEHIND her current path
 *       position, which she can go back and close;
 *   (c) the MFT is within 7 days, when final-week triage by test weight
 *       is exactly the right lens.
 *
 * Otherwise the map shows a neutral coverage summary: where she is on
 * the path and which heavy categories are ahead.
 */

export interface MftGroupCoverage {
  category: string;
  weight: string;
  weightMid: number;
  chunksDone: number;
  chunksTotal: number;
  pct: number;
}

export interface BehindHole {
  topicTitle: string;
  category: string;
  /** 'skipped' = passed on the path with chunks unfinished; 'shaky' = flagged. */
  kind: 'skipped' | 'shaky';
}

export type MftGapAdvice =
  | { kind: 'neutral'; message: string }
  | { kind: 'behind-holes'; message: string; holes: BehindHole[] }
  | { kind: 'gap'; message: string; category: string; triage: boolean };

export interface MftGapInput {
  groups: MftGroupCoverage[];
  /** Overall MFT chunk coverage, 0 to 1. */
  overallPct: number;
  bankedTopics: number;
  totalTopics: number;
  /** Days until the MFT; null when no date is set. */
  daysLeft: number | null;
  /** Skipped/shaky topics behind the current path position. */
  behindHoles: BehindHole[];
  /** Title of the topic she is currently on, for the neutral summary. */
  currentTopicTitle: string | null;
}

/** Most of the path done: remaining holes are choices, not just "later". */
export const MOST_PATH_DONE_PCT = 0.75;
export const TRIAGE_DAYS = 7;

function biggestGap(groups: MftGroupCoverage[], overallPct: number): MftGroupCoverage | null {
  // Among heavily tested categories, the one lagging overall coverage by
  // the most test-weight points. A category at the overall pace is not a
  // gap, however unfinished it is in absolute terms.
  const heavy = groups.filter((g) => g.weightMid >= 15 && g.pct < 1);
  const scored = heavy
    .map((g) => ({ group: g, score: g.weightMid * Math.max(0, overallPct - g.pct) }))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.group.weightMid - a.group.weightMid);
  return scored[0]?.group ?? null;
}

export function mftGapAdvice(input: MftGapInput): MftGapAdvice {
  const { groups, overallPct, bankedTopics, totalTopics, daysLeft, behindHoles } = input;
  const triage = daysLeft !== null && daysLeft >= 0 && daysLeft <= TRIAGE_DAYS;
  const mostDone = overallPct >= MOST_PATH_DONE_PCT;

  if (behindHoles.length > 0 && !triage) {
    const names = behindHoles.slice(0, 3).map((h) => h.topicTitle).join(', ');
    const more = behindHoles.length > 3 ? ` and ${behindHoles.length - 3} more` : '';
    return {
      kind: 'behind-holes',
      holes: behindHoles,
      message:
        `Worth a revisit behind you on the path: ${names}${more}. ` +
        'These are topics you have already passed with chunks unfinished or flagged shaky, so closing them is quick coverage.',
    };
  }

  if (triage || mostDone) {
    const gap = biggestGap(groups, overallPct);
    if (gap) {
      return {
        kind: 'gap',
        category: gap.category,
        triage,
        message: triage
          ? `Final-week triage: ${gap.category} (${gap.weight}) is your least covered heavy category, at ${gap.chunksDone} of ${gap.chunksTotal} chunks. Time there earns the most points now.`
          : `Biggest gap worth closing: ${gap.category} (${gap.weight}), at ${gap.chunksDone} of ${gap.chunksTotal} chunks. With most of the path done, this heavy category lags your overall coverage the most.`,
      };
    }
    return {
      kind: 'neutral',
      message:
        'Coverage across the heavy categories is fairly even for where you are. Reviews, boss levels, and a timed simulation are the best use of the remaining time.',
    };
  }

  const heavyAhead = groups
    .filter((g) => g.weightMid >= 15)
    .map((g) => `${g.category} (${g.weight})`)
    .join(', ');
  const where = input.currentTopicTitle
    ? `You are on ${input.currentTopicTitle} on the path, with ${bankedTopics} of ${totalTopics} MFT topics banked. `
    : `${bankedTopics} of ${totalTopics} MFT topics banked. `;
  return {
    kind: 'neutral',
    message:
      `${where}Keep learning in path order; the heaviest categories ahead are ${heavyAhead}. ` +
      'This map becomes a gap checklist in the final week, when triage by test weight actually helps.',
  };
}
