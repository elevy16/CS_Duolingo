/**
 * The topic page leads with one short why-it-matters line so the Next
 * chunk button is on the first screen. The full intro stays available
 * in the collapsed reference section below the chunk list.
 *
 * Most topics' first sentence already works as that line. The four
 * whose first sentence runs long get a hand-shortened version that
 * keeps the same claim in fewer words.
 */
const SHORT_WHY_OVERRIDES: Record<string, string> = {
  'hash-map':
    'Choosing between an array, a hash map, and a hash set is a classic interview and MFT decision.',
  'stacks-queues':
    'Stacks power recursion and undo; queues power scheduling and breadth-first search.',
  'two-pointers-sliding-window':
    'Interview-only patterns that replace brute force with two moving markers.',
  'web-apis':
    'Full-stack interviews assume you can explain what happens between typing a URL and seeing a page.',
};

export function shortWhy(topicId: string, why: string): string {
  const override = SHORT_WHY_OVERRIDES[topicId];
  if (override) return override;
  const firstSentence = why.split(/(?<=[.!?])\s+/)[0]?.trim();
  return firstSentence && firstSentence.length > 0 ? firstSentence : why.trim();
}
