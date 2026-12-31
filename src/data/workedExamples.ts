/**
 * Worked examples shown under a topic's last lesson: how to trace the
 * kind of code its questions ask about, and, for interview structures,
 * how to build it yourself. Same markdown-lite as lesson bodies.
 * The build tasks are the tap-through walkthroughs in buildSteps.ts.
 */

import { builds, type Build } from './buildSteps';

/** The snippet each topic traces; its steps are in traces.ts. */
export const examples: Record<string, { code: string }> = {
  'pseudocode': { code: 'n ← 0\nfor i ← 1 to 3\n    n ← n + i * 2\nend for\nprint ( n )' },
  'programming-fundamentals': { code: 'total = 0\nfor n in [3, 4, 5]:\n    if n % 2 == 1:\n        total = total + n\nprint(total)' },
  'big-o': { code: 'i = 16\ncount = 0\nwhile i > 1:\n    i = i // 2\n    count = count + 1' },
  'hash-map': { code: 'seen = {}\nfor c in "noon":\n    seen[c] = seen.get(c, 0) + 1' },
  'linked-list': { code: 'cur = head        # 3 -> 8 -> 6\nwhile cur.next is not null:\n    cur = cur.next\nprint(cur.value)' },
  'stacks-queues': { code: 'push 2\npush 6\nx = pop\npush x + 1' },
  'recursion': { code: 'def f(n):\n    if n == 0:\n        return 1\n    return 2 * f(n - 1)' },
  'binary-search': { code: 'A = [1, 4, 6, 9, 11]   (positions 0 to 4)\nlooking for 9' },
  'sorting': { code: 'A = [4, 2, 5, 1]\ncompare each neighbor pair once, swap if out of order' },
  'strings': { code: 'out = ""\nfor c in "abc":\n    out = c + out' },
  'sql': { code: 'SELECT city, COUNT(*)\nFROM people\nGROUP BY city\n-- rows: (Ana, Rome), (Ben, Oslo), (Cy, Rome)' },
  'memory': { code: 'a = [5]\nb = a\nc = [5]\nb.append(6)' },
  'polymorphism': { code: 'Animal a = new Cat()\na.speak()      // Cat overrides speak' },
  'software-engineering': { code: 'def sign(n):\n    if n < 0:\n        return -1\n    if n > 0:\n        return 1\n    return 0' },
  'programming-languages': { code: 'n = 10\ndef show():\n    return n\ndef other():\n    n = 99\n    return show()' },
  'processes-threads': { code: 'fork()\nfork()\nprint("hi")' },
  'concurrency-and-scheduling': { code: 'x = x + 1   # two threads, no lock, x starts at 0' },
  'bit-basics': { code: '12 & 10' },
  'trees': { code: 'search for 7 in:\n      8\n     / \\\n    3   10\n     \\\n      7' },
  'graphs': { code: 'A: B, C\nB: D\nC: D\nD:' },
  'two-pointers-sliding-window': { code: 'sorted list [1, 3, 4, 6, 9], find two that add to 10' },
  'dynamic-programming': { code: 'ways to climb n stairs, taking 1 or 2 at a time' },
};

function render(build?: Build): string {
  const parts = ['### Trace it', '[[trace]]'];
  if (build) {
    parts.push(
      '### Build it (interviews)',
      `**Task:** ${build.task}`,
      'New to these words? Tap any line of the code and it explains itself. Then tap **Next** and watch the boxes.',
      '[[diagram]]',
      `**Common mistake:** ${build.mistake}`,
    );
  }
  return parts.join('\n\n');
}

export const workedExamples: Record<string, string> = Object.fromEntries(
  Object.keys(examples).map((id) => [id, render(builds[id])]),
);
