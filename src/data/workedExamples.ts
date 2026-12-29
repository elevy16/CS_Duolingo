/**
 * Worked examples shown under a topic's last lesson: how to trace the
 * kind of code its questions ask about, and, for interview structures,
 * how to build it yourself. Same markdown-lite as lesson bodies.
 * workedExamples.test.ts runs the traced listings' Python builds.
 */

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
  build?: { idea: string; steps: string[]; code: string; mistakes: string };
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
    symbols: [['`{}`', 'an empty map'], ['`m[key] = v`', 'save v under key, replacing any old value'], ['`m.get(key, 0)`', 'the value, or 0 if the key is missing'], ['`set()`', 'a collection that keeps one copy of each value'], ['`len(x)`', 'how many items']],
    code: 'seen = {}\nfor c in "noon":\n    seen[c] = seen.get(c, 0) + 1',
    head: ['`c`', '`seen`'], rows: [['n', 'n:1'], ['o', 'n:1, o:1'], ['o', 'n:1, o:2'], ['n', 'n:2, o:2']],
    tip: 'Redraw the whole map after each step.',
    build: {
      idea: 'Find the first letter that appears only once.',
      steps: ['Count every letter in a map.', 'Walk the word again.', 'Return the first letter whose count is 1.'],
      code: 'def first_unique(word):\n    counts = {}\n    for c in word:\n        counts[c] = counts.get(c, 0) + 1\n    for c in word:\n        if counts[c] == 1:\n            return c\n    return None',
      mistakes: 'Reading `counts[c]` before the letter exists. Use `.get(c, 0)`.',
    },
  },
  'linked-list': {
    symbols: [['`head`', 'points at the first node'], ['`node.value`', 'the data in a node'], ['`node.next`', 'the arrow to the following node'], ['`null`', 'no node: the end of the list'], ['`a = b`', 'make a point at whatever b points at']],
    code: 'cur = head        # 3 -> 8 -> 6\nwhile cur.next is not null:\n    cur = cur.next\nprint(cur.value)',
    head: ['`cur` is at', '`cur.next`'], rows: [['3', '8, so move'], ['8', '6, so move'], ['6', 'null, so stop and print **6**']],
    tip: 'Draw boxes and arrows, and redraw an arrow each time a `.next` changes.',
    build: {
      idea: 'Delete the first node holding a given value.',
      steps: ['If the head holds it, the next node becomes the head.', 'Otherwise walk until the NEXT node holds it.', 'Point around that node.'],
      code: 'def delete(head, target):\n    if head is None:\n        return None\n    if head.value == target:\n        return head.next\n    cur = head\n    while cur.next is not None:\n        if cur.next.value == target:\n            cur.next = cur.next.next\n            break\n        cur = cur.next\n    return head',
      mistakes: 'Forgetting the empty list or the head case, and losing the rest of the list by moving a pointer too early.',
    },
  },
  'stacks-queues': {
    symbols: [['`push x`', 'put x on top of a stack'], ['`pop`', 'remove and return the top (newest)'], ['`enqueue x`', 'join the back of a queue'], ['`dequeue`', 'leave from the front (oldest)']],
    code: 'push 2\npush 6\nx = pop\npush x + 1',
    head: ['Step', 'Stack (bottom to top)'], rows: [['push 2', '2'], ['push 6', '2 6'], ['x = pop', '2 (x is 6)'], ['push x + 1', '2 7']],
    tip: 'Write the contents after every line, always with the same end as the top.',
    build: {
      idea: 'Make a queue out of two stacks.',
      steps: ['New items go on the "in" stack.', 'To remove, use the "out" stack.', 'If "out" is empty, pour everything from "in" into it, which reverses the order.'],
      code: 'class Queue:\n    def __init__(self):\n        self.inbox, self.outbox = [], []\n    def enqueue(self, x):\n        self.inbox.append(x)\n    def dequeue(self):\n        if not self.outbox:\n            while self.inbox:\n                self.outbox.append(self.inbox.pop())\n        return self.outbox.pop()',
      mistakes: 'Pouring when "out" still has items, which scrambles the order.',
    },
  },
  'recursion': {
    symbols: [['base case', 'the input answered directly, with no more calls'], ['recursive case', 'the function calls itself on something smaller'], ['unwinding', 'finished calls hand answers back, newest first']],
    code: 'def f(n):\n    if n == 0:\n        return 1\n    return 2 * f(n - 1)',
    head: ['Call', 'Needs', 'Returns'], rows: [['`f(3)`', '`f(2)`', '**8**'], ['`f(2)`', '`f(1)`', '4'], ['`f(1)`', '`f(0)`', '2'], ['`f(0)`', 'nothing', '1']],
    tip: 'List the calls going down, then fill in the returns from the bottom up. Lines after a recursive call run on the way back.',
    build: {
      idea: 'Add up a list using recursion.',
      steps: ['Base case: an empty list sums to 0.', 'Otherwise: the first item plus the sum of the rest.'],
      code: 'def total(nums):\n    if not nums:\n        return 0\n    return nums[0] + total(nums[1:])',
      mistakes: 'No base case, or a call that does not get smaller. Both never stop.',
    },
  },
  'binary-search': {
    symbols: [['`lo`, `hi`', 'the ends of the range still possible'], ['`mid`', '`(lo + hi) div 2`'], ['`div`', 'division without the fraction']],
    code: 'A = [1, 4, 6, 9, 11]   (positions 0 to 4)\nlooking for 9',
    head: ['`lo`, `hi`', '`mid`', '`A[mid]`', 'Next'], rows: [['0, 4', '2', '6, too small', '`lo` = 3'], ['3, 4', '3', '**9**, found', 'stop']],
    tip: 'Number the positions above the list before you start.',
    build: {
      idea: 'Find a value in a sorted list, or return -1.',
      steps: ['Start with the whole list.', 'Check the middle.', 'Keep the half that could hold the value.'],
      code: 'def search(a, target):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == target:\n            return mid\n        if a[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1',
      mistakes: 'Using `<` for `<=`, or `lo = mid` without the +1, which can loop forever.',
    },
  },
  'sorting': {
    symbols: [['swap with `t`', 'save one value, overwrite it, put the saved one back'], ['pass', 'one trip through the list'], ['`key`', 'the item insertion sort is placing'], ['`pivot`', 'the value quicksort splits around']],
    code: 'A = [4, 2, 5, 1]\ncompare each neighbor pair once, swap if out of order',
    head: ['Compare', 'List after'], rows: [['4 and 2, swap', '2 4 5 1'], ['4 and 5, keep', '2 4 5 1'], ['5 and 1, swap', '2 4 1 5']],
    tip: 'Rewrite the whole list after each swap.',
    build: {
      idea: 'Insertion sort, the way you sort cards in your hand.',
      steps: ['Take the next item as `key`.', 'Shift bigger items on its left one place right.', 'Drop `key` into the gap.'],
      code: 'def insertion_sort(a):\n    for i in range(1, len(a)):\n        key, j = a[i], i - 1\n        while j >= 0 and a[j] > key:\n            a[j + 1] = a[j]\n            j -= 1\n        a[j + 1] = key\n    return a',
      mistakes: 'Forgetting `j >= 0`, or writing `key` to `a[j]` instead of `a[j + 1]`.',
    },
  },
  'strings': {
    symbols: [['`s[0]`', 'the first letter: counting starts at 0'], ['`s[1:3]`', 'positions 1 and 2, stopping before 3'], ['`len(s)`, `length(s)`', 'how many letters'], ['immutable', 'a string never changes; edits make a new one'], ['`+`', 'joins strings, in the order written']],
    code: 'out = ""\nfor c in "abc":\n    out = c + out',
    head: ['`c`', '`out`'], rows: [['a', 'a'], ['b', 'ba'], ['c', '**cba**']],
    tip: 'Check which side the new letter is added on.',
    build: {
      idea: 'Check whether a word reads the same both ways.',
      steps: ['Put one finger on each end.', 'Compare, then move both inward.', 'Any mismatch means no.'],
      code: 'def is_palindrome(s):\n    i, j = 0, len(s) - 1\n    while i < j:\n        if s[i] != s[j]:\n            return False\n        i, j = i + 1, j - 1\n    return True',
      mistakes: 'Forgetting to move both pointers, which loops forever.',
    },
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
    build: {
      idea: 'Insert a value into a binary search tree.',
      steps: ['An empty spot: put a new node there.', 'Smaller: insert into the left side.', 'Otherwise: insert into the right side.'],
      code: 'class Node:\n    def __init__(self, val):\n        self.val, self.left, self.right = val, None, None\n\ndef insert(node, val):\n    if node is None:\n        return Node(val)\n    if val < node.val:\n        node.left = insert(node.left, val)\n    else:\n        node.right = insert(node.right, val)\n    return node',
      mistakes: 'Forgetting to store what `insert` returns back into `left` or `right`.',
    },
  },
  'graphs': {
    symbols: [['node', 'a thing'], ['edge', 'a connection'], ['adjacency list', 'each node with its neighbors'], ['visited', 'a set of nodes already seen']],
    code: 'A: B, C\nB: D\nC: D\nD:',
    head: ['Take from queue', 'Queue after'], rows: [['start', 'A'], ['A', 'B C'], ['B', 'C D'], ['C', 'D (already added)'], ['D', 'empty']],
    tip: 'Mark a node visited when you add it, not when you take it out.',
    build: {
      idea: 'Breadth-first search: visit everything, nearest first.',
      steps: ['Queue the start and mark it visited.', 'Take the oldest node.', 'Queue its unvisited neighbors.'],
      code: 'from collections import deque\n\ndef bfs(graph, start):\n    order, queue, visited = [], deque([start]), {start}\n    while queue:\n        node = queue.popleft()\n        order.append(node)\n        for nb in graph[node]:\n            if nb not in visited:\n                visited.add(nb)\n                queue.append(nb)\n    return order',
      mistakes: 'No visited set, so a cycle loops forever.',
    },
  },
  'two-pointers-sliding-window': {
    symbols: [['pointer', 'a position in the list'], ['window', 'the stretch between two pointers'], ['sorted', 'needed for the move-inward trick']],
    code: 'sorted list [1, 3, 4, 6, 9], find two that add to 10',
    head: ['Left, right', 'Sum', 'Move'], rows: [['1, 9', '10', '**found**'], ['(if target were 7) 1, 9', '10, too big', 'right moves to 6'], ['1, 6', '7', 'found']],
    tip: 'Too small: move left up. Too big: move right down.',
    build: {
      idea: 'Find two numbers in a sorted list that add to a target.',
      steps: ['Start at both ends.', 'Compare the sum with the target.', 'Move one pointer inward.'],
      code: 'def pair_sum(a, target):\n    i, j = 0, len(a) - 1\n    while i < j:\n        s = a[i] + a[j]\n        if s == target:\n            return (a[i], a[j])\n        if s < target:\n            i += 1\n        else:\n            j -= 1\n    return None',
      mistakes: 'Using it on an unsorted list.',
    },
  },
  'dynamic-programming': {
    symbols: [['subproblem', 'a smaller version of the question'], ['`dp[i]`', 'the saved answer for size i']],
    code: 'ways to climb n stairs, taking 1 or 2 at a time',
    head: ['Stairs', 'Ways'], rows: [['0', '1'], ['1', '1'], ['2', '1 + 1 = 2'], ['3', '2 + 1 = 3'], ['4', '3 + 2 = **5**']],
    tip: 'Say what `dp[i]` means in words before writing any code.',
    build: {
      idea: 'Count the ways to climb n stairs.',
      steps: ['Define: `dp[i]` is the ways to reach stair i.', 'You arrive from i - 1 or i - 2, so add them.', 'Fill from small to big.'],
      code: 'def climb(n):\n    dp = [1] * (n + 1)\n    for i in range(2, n + 1):\n        dp[i] = dp[i - 1] + dp[i - 2]\n    return dp[n]',
      mistakes: 'Wrong starting values, or a list one slot too short.',
    },
  },
};

function render(e: Example): string {
  const parts = [
    '### Words and symbols',
    table(['You will see', 'It means'], e.symbols),
    '### Trace it',
    fence(e.code),
    table(e.head, e.rows),
    `**Tip:** ${e.tip}`,
  ];
  if (e.build) {
    parts.push(
      '### Build it (interviews)',
      `**Task:** ${e.build.idea}`,
      ...e.build.steps.map((step, i) => `**${i + 1}.** ${step}`),
      fence(e.build.code),
      `**Common mistake:** ${e.build.mistakes}`,
    );
  }
  return parts.join('\n\n');
}

export const workedExamples: Record<string, string> = Object.fromEntries(
  Object.entries(examples).map(([id, e]) => [id, render(e)]),
);
