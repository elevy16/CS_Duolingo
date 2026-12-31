/**
 * The harder rungs after watching a build: guess the next line, fill a
 * missing one, then write the whole thing and run it.
 */
export interface Blank {
  /** The trimmed line that gets hidden (its first appearance). */
  line: string;
  choices: string[];
  why: string;
}

export interface Ladder {
  fname: string;
  starter: string;
  /** [argument as Python, expected result as Python]. */
  tests: [string, string][];
  blanks: Blank[];
}

export const ladders: Record<string, Ladder> = {
  'hash-map': {
    fname: 'first_unique',
    starter: 'def first_unique(word):\n    ',
    tests: [["'aba'", "'b'"], ["'swiss'", "'w'"], ["'aabb'", 'None'], ["'z'", "'z'"], ["''", 'None']],
    blanks: [
      {
        line: 'counts = {}',
        choices: ['counts = []', 'counts = {}', 'counts = 0'],
        why: '{ } is a hash map, so each letter can have its own tally. [ ] is a list and 0 is one number.',
      },
      {
        line: 'counts[c] = counts.get(c, 0) + 1',
        choices: ['counts[c] = 1', 'counts[c] = counts[c] + 1', 'counts[c] = counts.get(c, 0) + 1'],
        why: '.get(c, 0) gives 0 for a new letter. counts[c] + 1 crashes on a new letter, and = 1 never counts past one.',
      },
      {
        line: 'if counts[c] == 1:',
        choices: ['if counts[c] == 1:', 'if counts[c] = 1:', 'if c == 1:'],
        why: '== asks a question, = stores. And we want the letter’s tally, not the letter.',
      },
    ],
  },
};
