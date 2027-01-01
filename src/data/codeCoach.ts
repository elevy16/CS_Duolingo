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
 * The same code run on a different, smaller input, one step at a time,
 * so the method can be learned without giving away the answer.
 */
export const twins: Record<string, { call: string; steps: string[] }> = {
  'def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)': {
    call: 'f(2)',
    steps: ['f(2): is n 0? No. It needs 2 + f(1), so it waits.', 'f(1): is n 0? No. It needs 1 + f(0), so it waits.', 'f(0): n is 0, so it returns 0.', 'f(1) wakes up: 1 + 0 = 1.', 'f(2) wakes up: 2 + 1 = 3.'],
  },
  'def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 2)': {
    call: 'f(5)',
    steps: ['f(5): is n 1 or less? No. It needs 5 * f(3).', 'f(3): is n 1 or less? No. It needs 3 * f(1).', 'f(1): n is 1, so it returns 1.', 'f(3) wakes up: 3 * 1 = 3.', 'f(5) wakes up: 5 * 3 = 15.'],
  },
  'def g(n):\n    if n < 2:\n        return n\n    return g(n - 1) + g(n - 2)': {
    call: 'g(3)',
    steps: ['g(3) runs. That is call 1. It needs g(2) and g(1).', 'g(2) runs. Call 2. It needs g(1) and g(0).', 'g(1) runs (call 3), then g(0) runs (call 4). Both stop right away.', 'Back in g(3): now g(1) runs. Call 5.', 'So g(3) makes 5 calls in total.'],
  },
  'def p(n):\n    if n == 0:\n        return\n    print(n)\n    p(n - 1)\n    print(n)': {
    call: 'p(1)',
    steps: ['p(1): n is not 0, so print 1.', 'p(1) calls p(0) and pauses.', 'p(0): n is 0, so it goes straight back.', 'p(1) carries on with its last line: print 1.', 'Printed: 1, 1.'],
  },
  'def sumTo(n, acc):\n    if n == 0:\n        return acc\n    return sumTo(n - 1, acc + n)': {
    call: 'sumTo(2, 0)',
    steps: ['The name means "sum up to n". n is 2, and the total so far (acc) is 0.', 'n is not 0, so call again: n - 1 is 1, acc + n is 0 + 2. That is sumTo(1, 2).', 'n is not 0, so call again: n - 1 is 0, acc + n is 2 + 1. That is sumTo(0, 3).', 'n is 0, so return acc: 3.'],
  },
  'int f ( int n )\n    if ( n ≤ 1 )\n        return 1\n    end if\n    return f ( n - 1 ) + f ( n - 2 )\nend f\nprint ( f ( 5 ) )': {
    call: 'f(3)',
    steps: ['f(3) needs f(2) + f(1).', 'f(2) needs f(1) + f(0).', 'f(1) and f(0) are 1 or less, so each is 1.', 'f(2) = 1 + 1 = 2.', 'f(3) = f(2) + f(1) = 2 + 1 = 3.'],
  },
  'void g ( int n )\n    if ( n > 0 )\n        g ( n - 1 )\n        print ( n )\n        g ( n - 1 )\n    end if\nend g\ng ( 3 )': {
    call: 'g(2)',
    steps: ['g(2) first runs the whole of g(1).', 'Inside g(1): g(0) does nothing, print 1, g(0) does nothing.', 'Back in g(2): print 2.', 'g(2) runs the whole of g(1) again: print 1.', 'Printed: 1 2 1.'],
  },
  'int h ( int a, int b )\n    if ( b == 0 )\n        return a\n    end if\n    return h ( b, a mod b )\nend h\nprint ( h ( 48, 18 ) )': {
    call: 'h(20, 8)',
    steps: ['b is 8, not 0. 20 mod 8 is 4, so call h(8, 4).', 'b is 4, not 0. 8 mod 4 is 0, so call h(4, 0).', 'b is 0, so return a: 4.'],
  },
};
