/**
 * Worked examples shown under a topic's last lesson: how to trace the
 * kind of code its questions ask about, and, for interview structures,
 * how to build it yourself. Same markdown-lite as lesson bodies.
 * The build tasks are the tap-through walkthroughs in buildSteps.ts.
 */

import { builds, type Build } from './buildSteps';

const fence = (code: string) => '```\n' + code + '\n```';
const table = (head: string[], rows: string[][]) =>
  [head, ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');

interface Example {
  /** New words and symbols the questions use. */
  symbols: [string, string][];
  code: string;
  head: string[];
  rows: string[][];
  tip: string;
  /** A tap-through trace replaces the symbol list and table. */
  live?: boolean;
}

export const examples: Record<string, Example> = {
  'pseudocode': {
    symbols: [['`x ← 5`', 'store 5 in x'], ['`for i ← 1 to 3`', 'repeat with i = 1, 2, 3 (both ends included)'], ['`while (c)`', 'repeat as long as c is true'], ['`A[i]`', 'the item at position i; check if counting starts at 0 or 1'], ['`mod`, `div`', 'remainder, and whole-number division: `7 mod 3` is 1, `7 div 3` is 2'], ['passed by value', 'the function gets a copy'], ['passed by reference', 'the function changes the original']],
    code: 'n ← 0\nfor i ← 1 to 3\n    n ← n + i * 2\nend for\nprint ( n )',
    head: ['`i`', '`n ← n + i * 2`'], rows: [['start', '0'], ['1', '2'], ['2', '6'], ['3', '**12** (printed)']],
    tip: 'Make one column per variable and one row per pass. Never trace in your head.',
  },
  'programming-fundamentals': {
    symbols: [['`%` or `mod`', 'the remainder: `7 % 3` is 1'], ['`//` or `div`', 'division without the fraction: `7 // 3` is 2'], ['`continue`', 'skip to the next pass'], ['`break`', 'leave the loop'], ['`and`', 'if the left side is false, the right side is not run'], ['scope', 'a variable made inside a function is separate from one outside']],
    code: 'total = 0\nfor n in [3, 4, 5]:\n    if n % 2 == 1:\n        total = total + n\nprint(total)',
    head: ['`n`', 'odd?', '`total`'], rows: [['3', 'yes', '3'], ['4', 'no', '3'], ['5', 'yes', '**8**']],
    tip: 'At every `if`, write yes or no before doing anything else.',
  },
  'big-o': {
    symbols: [['`range(n)`', 'the numbers 0 up to n - 1'], ['one loop to n', 'O(n)'], ['loop inside a loop', 'multiply: often O(n^2)'], ['one loop after another', 'add, then keep the biggest'], ['doubling or halving', 'O(log n)']],
    code: 'i = 16\ncount = 0\nwhile i > 1:\n    i = i // 2\n    count = count + 1',
    head: ['Pass', '`i`', '`count`'], rows: [['1', '8', '1'], ['2', '4', '2'], ['3', '2', '3'], ['4', '1', '4']],
    tip: '16 took 4 halvings, and 2 to the power 4 is 16. That is what log n means.',
  },
  'hash-map': {
    live: true,
    symbols: [['`{}`', 'an empty map'], ['`m[key] = v`', 'save v under key, replacing any old value'], ['`m.get(key, 0)`', 'the value, or 0 if the key is missing'], ['`set()`', 'a collection that keeps one copy of each value'], ['`len(x)`', 'how many items']],
    code: 'seen = {}\nfor c in "noon":\n    seen[c] = seen.get(c, 0) + 1',
    head: ['`c`', '`seen`'], rows: [['n', 'n:1'], ['o', 'n:1, o:1'], ['o', 'n:1, o:2'], ['n', 'n:2, o:2']],
    tip: 'Redraw the whole map after each step.',
  },
  'linked-list': {
    symbols: [['`head`', 'points at the first node'], ['`node.value`', 'the data in a node'], ['`node.next`', 'the arrow to the following node'], ['`null`', 'no node: the end of the list'], ['`a = b`', 'make a point at whatever b points at']],
    code: 'cur = head        # 3 -> 8 -> 6\nwhile cur.next is not null:\n    cur = cur.next\nprint(cur.value)',
    head: ['`cur` is at', '`cur.next`'], rows: [['3', '8, so move'], ['8', '6, so move'], ['6', 'null, so stop and print **6**']],
    tip: 'Draw boxes and arrows, and redraw an arrow each time a `.next` changes.',
  },
  'stacks-queues': {
    symbols: [['`push x`', 'put x on top of a stack'], ['`pop`', 'remove and return the top (newest)'], ['`enqueue x`', 'join the back of a queue'], ['`dequeue`', 'leave from the front (oldest)']],
    code: 'push 2\npush 6\nx = pop\npush x + 1',
    head: ['Step', 'Stack (bottom to top)'], rows: [['push 2', '2'], ['push 6', '2 6'], ['x = pop', '2 (x is 6)'], ['push x + 1', '2 7']],
    tip: 'Write the contents after every line, always with the same end as the top.',
  },
  'recursion': {
    symbols: [['base case', 'the input answered directly, with no more calls'], ['recursive case', 'the function calls itself on something smaller'], ['unwinding', 'finished calls hand answers back, newest first']],
    code: 'def f(n):\n    if n == 0:\n        return 1\n    return 2 * f(n - 1)',
    head: ['Call', 'Needs', 'Returns'], rows: [['`f(3)`', '`f(2)`', '**8**'], ['`f(2)`', '`f(1)`', '4'], ['`f(1)`', '`f(0)`', '2'], ['`f(0)`', 'nothing', '1']],
    tip: 'List the calls going down, then fill in the returns from the bottom up. Lines after a recursive call run on the way back.',
  },
  'binary-search': {
    symbols: [['`lo`, `hi`', 'the ends of the range still possible'], ['`mid`', '`(lo + hi) div 2`'], ['`div`', 'division without the fraction']],
    code: 'A = [1, 4, 6, 9, 11]   (positions 0 to 4)\nlooking for 9',
    head: ['`lo`, `hi`', '`mid`', '`A[mid]`', 'Next'], rows: [['0, 4', '2', '6, too small', '`lo` = 3'], ['3, 4', '3', '**9**, found', 'stop']],
    tip: 'Number the positions above the list before you start.',
  },
  'sorting': {
    symbols: [['swap with `t`', 'save one value, overwrite it, put the saved one back'], ['pass', 'one trip through the list'], ['`key`', 'the item insertion sort is placing'], ['`pivot`', 'the value quicksort splits around']],
    code: 'A = [4, 2, 5, 1]\ncompare each neighbor pair once, swap if out of order',
    head: ['Compare', 'List after'], rows: [['4 and 2, swap', '2 4 5 1'], ['4 and 5, keep', '2 4 5 1'], ['5 and 1, swap', '2 4 1 5']],
    tip: 'Rewrite the whole list after each swap.',
  },
  'strings': {
    symbols: [['`s[0]`', 'the first letter: counting starts at 0'], ['`s[1:3]`', 'positions 1 and 2, stopping before 3'], ['`len(s)`, `length(s)`', 'how many letters'], ['immutable', 'a string never changes; edits make a new one'], ['`+`', 'joins strings, in the order written']],
    code: 'out = ""\nfor c in "abc":\n    out = c + out',
    head: ['`c`', '`out`'], rows: [['a', 'a'], ['b', 'ba'], ['c', '**cba**']],
    tip: 'Check which side the new letter is added on.',
  },
  'sql': {
    symbols: [['`JOIN ... ON`', 'pair rows that match; unmatched rows drop'], ['`LEFT JOIN`', 'keep every left row, using NULL when nothing matches'], ['`GROUP BY`', 'one group per value'], ['`HAVING`', 'filter the groups'], ['`UPDATE` with no `WHERE`', 'changes every row']],
    code: 'SELECT city, COUNT(*)\nFROM people\nGROUP BY city\n-- rows: (Ana, Rome), (Ben, Oslo), (Cy, Rome)',
    head: ['`city`', 'Rows in group', '`COUNT(*)`'], rows: [['Rome', 'Ana, Cy', '2'], ['Oslo', 'Ben', '1']],
    tip: 'Work in the order FROM and JOIN, WHERE, GROUP BY, HAVING, then SELECT.',
  },
  'memory': {
    symbols: [['reference', 'an address that points to an object'], ['`b = a`', 'for a list, both names now mean the same list'], ['`.append` or `.push`', 'change that shared list']],
    code: 'a = [5]\nb = a\nc = [5]\nb.append(6)',
    head: ['Name', 'Points to', 'Holds'], rows: [['`a`', 'list 1', '[5, 6]'], ['`b`', 'list 1', '[5, 6]'], ['`c`', 'list 2', '[5]']],
    tip: 'Draw each list once, then draw an arrow from each name.',
  },
  'polymorphism': {
    symbols: [['override', 'a subclass gives its own version of a method'], ['declared type', 'the type written on the variable: decides what you may call'], ['runtime type', 'the actual object: decides which version runs']],
    code: 'Animal a = new Cat()\na.speak()      // Cat overrides speak',
    head: ['Question', 'Answer'], rows: [['May I call `speak`?', 'yes, Animal declares it'], ['Which `speak` runs?', 'the Cat one']],
    tip: 'Ask those two questions in that order.',
  },
  'software-engineering': {
    symbols: [['`assert x`', 'if x is false, stop with an error'], ['unit test', 'a small check of one function'], ['cyclomatic complexity', 'number of decisions (if, loop) plus 1']],
    code: 'def sign(n):\n    if n < 0:\n        return -1\n    if n > 0:\n        return 1\n    return 0',
    head: ['Decision', 'Count'], rows: [['`if n < 0`', '1'], ['`if n > 0`', '1'], ['plus 1', '**3**']],
    tip: 'That 3 is also how many tests you need to take every path here.',
  },
  'programming-languages': {
    symbols: [['lexical scoping', 'a function uses variables from where it was written'], ['dynamic scoping', 'it would use variables from whoever called it'], ['free variable', 'a name the function uses but does not define']],
    code: 'n = 10\ndef show():\n    return n\ndef other():\n    n = 99\n    return show()',
    head: ['Step', 'Value'], rows: [['`other` makes its own `n`', '99, only inside `other`'], ['`show` looks for `n` where it was written', '**10**']],
    tip: 'Look at where the function sits on the page, not at who calls it.',
  },
  'processes-threads': {
    symbols: [['`fork()`', 'copies the process; both continue from the next line'], ['thread', 'a worker sharing memory with other threads'], ['lock', 'only one thread inside at a time']],
    code: 'fork()\nfork()\nprint("hi")',
    head: ['After', 'Processes'], rows: [['start', '1'], ['first `fork`', '2'], ['second `fork` (both run it)', '4, so "hi" prints **4** times']],
    tip: 'Every process that reaches a `fork` doubles.',
  },
  'concurrency-and-scheduling': {
    symbols: [['`Lock()`', 'makes a lock'], ['`with lock:`', 'wait for the lock, run the block, then release it'], ['race condition', 'two threads interleave and an update is lost']],
    code: 'x = x + 1   # two threads, no lock, x starts at 0',
    head: ['Thread A', 'Thread B', '`x`'], rows: [['reads 0', '', '0'], ['', 'reads 0', '0'], ['writes 1', '', '1'], ['', 'writes 1', '**1**, not 2']],
    tip: 'With a lock, B cannot read until A has written.',
  },
  'bit-basics': {
    symbols: [['binary', '13 is 1101: 8 + 4 + 0 + 1'], ['`&` (AND)', '1 only where both bits are 1'], ['`^` (XOR)', '1 where the bits differ'], ['`!=`', 'is not equal to']],
    code: '12 & 10',
    head: ['Number', 'Bits'], rows: [['12', '1100'], ['10', '1010'], ['AND', '1000 = **8**']],
    tip: 'Line the bits up in columns and work one column at a time.',
  },
  'trees': {
    symbols: [['root', 'the top node'], ['`node.left`, `node.right`', 'the two children'], ['leaf', 'a node with no children'], ['binary search tree', 'smaller values left, bigger right']],
    code: 'search for 7 in:\n      8\n     / \\\n    3   10\n     \\\n      7',
    head: ['At', 'Go'], rows: [['8', '7 is smaller: left'], ['3', '7 is bigger: right'], ['7', 'found']],
    tip: 'Each step throws away a whole side.',
  },
  'graphs': {
    symbols: [['node', 'a thing'], ['edge', 'a connection'], ['adjacency list', 'each node with its neighbors'], ['visited', 'a set of nodes already seen']],
    code: 'A: B, C\nB: D\nC: D\nD:',
    head: ['Take from queue', 'Queue after'], rows: [['start', 'A'], ['A', 'B C'], ['B', 'C D'], ['C', 'D (already added)'], ['D', 'empty']],
    tip: 'Mark a node visited when you add it, not when you take it out.',
  },
  'two-pointers-sliding-window': {
    symbols: [['pointer', 'a position in the list'], ['window', 'the stretch between two pointers'], ['sorted', 'needed for the move-inward trick']],
    code: 'sorted list [1, 3, 4, 6, 9], find two that add to 10',
    head: ['Left, right', 'Sum', 'Move'], rows: [['1, 9', '10', '**found**'], ['(if target were 7) 1, 9', '10, too big', 'right moves to 6'], ['1, 6', '7', 'found']],
    tip: 'Too small: move left up. Too big: move right down.',
  },
  'dynamic-programming': {
    symbols: [['subproblem', 'a smaller version of the question'], ['`dp[i]`', 'the saved answer for size i']],
    code: 'ways to climb n stairs, taking 1 or 2 at a time',
    head: ['Stairs', 'Ways'], rows: [['0', '1'], ['1', '1'], ['2', '1 + 1 = 2'], ['3', '2 + 1 = 3'], ['4', '3 + 2 = **5**']],
    tip: 'Say what `dp[i]` means in words before writing any code.',
  },
};

function render(e: Example, build?: Build): string {
  const parts = e.live
    ? ['### Trace it', '[[trace]]']
    : [
        '### Words and symbols',
        table(['You will see', 'It means'], e.symbols),
        '### Trace it',
        fence(e.code),
        table(e.head, e.rows),
        `**Tip:** ${e.tip}`,
      ];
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
  Object.entries(examples).map(([id, e]) => [id, render(e, builds[id])]),
);
