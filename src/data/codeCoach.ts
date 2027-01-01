/** Words a code question may use before any lesson has explained them. */
export const terms: { label: string; match: RegExp; what: string }[] = [
  { label: 'trace', match: /\btrace\b/i, what: 'Run the code by hand, one line at a time, and write down the values as they change.' },
  { label: 'tail recursive', match: /\btail[- ]recursi(?:ve|on)\b/i, what: 'The function calls itself as its very last step, so nothing is left to do when that call comes back.' },
  { label: 'accumulator', match: /\baccumulator\b/i, what: 'A running total (or running result) that gets passed along to the next call.' },
  { label: 'recursive call', match: /\brecursive calls?\b/i, what: 'The line where a function runs itself again, usually with a smaller number.' },
  { label: 'base case', match: /\bbase case\b/i, what: 'The input small enough to answer right away. It is what stops the calls.' },
  { label: 'mod', match: /\bmod\b/, what: 'The remainder after dividing. 7 mod 3 is 1.' },
];

/**
 * For each snippet: what the function's name stands for, and the same
 * code on a smaller input as a small picture, so the method can be
 * learned without giving away the answer.
 */
export const twins: Record<string, { name: string; means: string; call: string; picture: string }> = {
  'def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)': {
    name: 'f',
    means: 'Adds every number from n down to 0. n drops by 1 each call and stops at 0.',
    call: 'f(2)',
    picture: 'f(2) = 2 + f(1)\nf(1) = 1 + f(0)\nf(0) = 0      ← stop\nback up: 0 → 1 → 3',
  },
  'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 2)': {
    name: 'f',
    means: 'Multiplies every second number going down from n. Stops at 1 or less.',
    call: 'f(5)',
    picture: 'f(5) = 5 × f(3)\nf(3) = 3 × f(1)\nf(1) = 1      ← stop\nback up: 1 → 3 → 15',
  },
  'def g(n):\n    if n < 2:\n        return n\n    return g(n - 1) + g(n - 2)': {
    name: 'g',
    means: 'Adds the answers from two smaller calls. Below 2 it stops.',
    call: 'g(3)',
    picture: 'g(3)\n├ g(2)\n│ ├ g(1)\n│ └ g(0)\n└ g(1)\ncount the lines: 5 calls',
  },
  'def p(n):\n    if n == 0:\n        return\n    print(n)\n    p(n - 1)\n    print(n)': {
    name: 'p',
    means: 'Prints n, calls itself with one less, then prints n again.',
    call: 'p(1)',
    picture: 'p(1)    prints 1\n  p(0)  stops\np(1)    prints 1 again\noutput: 1 1',
  },
  'def sumTo(n, acc):\n    if n == 0:\n        return acc\n    return sumTo(n - 1, acc + n)': {
    name: 'sumTo',
    means: '“Sum up to n”: like factorial, but adding. n is the next number to add and counts down. acc is the total so far. At n = 0, the total is the answer.',
    call: 'sumTo(2, 0)',
    picture: ' n   total\n───  ─────\n 2     0\n 1     2    added 2\n 0     3    added 1\nn is 0 → answer 3',
  },
  'int f ( int n )\n    if ( n ≤ 1 )\n        return 1\n    end if\n    return f ( n - 1 ) + f ( n - 2 )\nend f\nprint ( f ( 5 ) )': {
    name: 'f',
    means: 'Adds the two answers before it (Fibonacci). For 1 or less it is just 1.',
    call: 'f(3)',
    picture: 'f(0) = 1      ← stop\nf(1) = 1      ← stop\nf(2) = 1 + 1 = 2\nf(3) = 2 + 1 = 3',
  },
  'void g ( int n )\n    if ( n > 0 )\n        g ( n - 1 )\n        print ( n )\n        g ( n - 1 )\n    end if\nend g\ng ( 3 )': {
    name: 'g',
    means: 'Does the whole job for n - 1, prints n, then does that job again.',
    call: 'g(2)',
    picture: 'g(2)\n  g(1)      → 1\n  print 2   → 2\n  g(1)      → 1\noutput: 1 2 1',
  },
  'int h ( int a, int b )\n    if ( b == 0 )\n        return a\n    end if\n    return h ( b, a mod b )\nend h\nprint ( h ( 48, 18 ) )': {
    name: 'h',
    means: 'Finds the biggest number that divides both a and b. a mod b is the remainder.',
    call: 'h(20, 8)',
    picture: ' a    b    a mod b\n20    8       4\n 8    4       0\n 4    0    stop → 4',
  },
};
