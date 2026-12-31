import type { Question } from '../lib/types';

/**
 * Pseudocode tracing questions in the ETS MFT dialect, keyed by topic id.
 * tracingQuestions.test.ts runs every listing and checks that the marked
 * choice is what it actually prints.
 */
export const tracingQuestions: Record<string, Question[]> = {
  "pseudocode": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint x ← 10\nint y ← 4\nwhile ( x > y )\n    x ← x - 3\n    y ← y + 1\nend while\nprint ( x + y )\n```\n\nWhat is printed?",
      "choices": [
        "9",
        "10",
        "11",
        "12"
      ],
      "answer": 1,
      "explanation": "**What it does:** moves `x` down and `y` up until `x` is no longer bigger.\n| Check | `x` | `y` |\n| start | 10 | 4 |\n| 10 > 4, run | 7 | 5 |\n| 7 > 5, run | 4 | 6 |\n| 4 > 6, stop | 4 + 6 = **10** |  |\n**Watch out:** 12 comes from stopping one pass early."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nvoid swap ( int a, int b )\n    int temp ← a\n    a ← b\n    b ← temp\nend swap\nint m ← 2\nint n ← 8\nswap ( m, n )\nprint ( m * 10 + n )\n```\n\nParameters are passed by value. What is printed?",
      "choices": [
        "82",
        "22",
        "88",
        "28"
      ],
      "answer": 3,
      "explanation": "**What it does:** calls a `swap` that only swaps its own copies.\n| Where | Values |\n| before the call | `m` = 2, `n` = 8 |\n| inside `swap` | `a` = 8, `b` = 2 (copies) |\n| after the call | `m` = 2, `n` = 8 |\n| print | 2 × 10 + 8 = **28** |\n**Watch out:** \"Passed by value\" means the function gets copies."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nvoid bump ( int[] A )\n    A[0] ← A[0] + 5\nend bump\nint[] B ← [1, 2, 3]\nbump ( B )\nbump ( B )\nprint ( B[0] + B[1] )\n```\n\nThe array is passed by reference. What is printed?",
      "choices": [
        "13",
        "3",
        "8",
        "18"
      ],
      "answer": 0,
      "explanation": "**What it does:** calls `bump` twice on the same array.\n| Step | `B` |\n| start | [1, 2, 3] |\n| first `bump` | [6, 2, 3] |\n| second `bump` | [11, 2, 3] |\n| print | 11 + 2 = **13** |\n**Watch out:** \"Passed by reference\" means the function changes the real array."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint total ← 0\nfor i ← 1 to 4\n    for j ← i to 4\n        total ← total + 1\n    end for\nend for\nprint ( total )\n```\n\nBoth loop bounds are inclusive. What is printed?",
      "choices": [
        "16",
        "12",
        "10",
        "6"
      ],
      "answer": 2,
      "explanation": "**What it does:** counts inner-loop runs, where `j` starts at `i`.\n| `i` | `j` goes | Runs | `total` |\n| 1 | 1 to 4 | 4 | 4 |\n| 2 | 2 to 4 | 3 | 7 |\n| 3 | 3 to 4 | 2 | 9 |\n| 4 | 4 | 1 | **10** |\n**Watch out:** 16 assumes the inner loop always starts at 1."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [5, 1, 4, 2]\nint i ← 1\nwhile ( i ≤ 3 )\n    A[i] ← A[i] + A[i - 1]\n    i ← i + 1\nend while\nprint ( A[3] )\n```\n\nArray indexes start at 0. What is printed?",
      "choices": [
        "6",
        "12",
        "10",
        "7"
      ],
      "answer": 1,
      "explanation": "**What it does:** adds each left neighbor into the current spot.\n| `i` | Sum | Array after |\n| start |  | [5, 1, 4, 2] |\n| 1 | 1 + 5 | [5, 6, 4, 2] |\n| 2 | 4 + 6 | [5, 6, 10, 2] |\n| 3 | 2 + 10 | [5, 6, 10, **12**] |\n**Watch out:** Each step uses the neighbor's NEW value."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint n ← 1234\nint r ← 0\nwhile ( n > 0 )\n    r ← r * 10 + n mod 10\n    n ← n div 10\nend while\nprint ( r )\n```\n\n`div` is integer division and `mod` is the remainder. What is printed?",
      "choices": [
        "1234",
        "10",
        "432",
        "4321"
      ],
      "answer": 3,
      "explanation": "**What it does:** reverses the digits of a number. `mod 10` takes the last digit, `div 10` removes it.\n| Pass | Digit taken | `r` | `n` left |\n| 1 | 4 | 4 | 123 |\n| 2 | 3 | 43 | 12 |\n| 3 | 2 | 432 | 1 |\n| 4 | 1 | **4321** | 0 |\n**Watch out:** `r * 10` shifts digits left to make room. It does not add the digits together."
    }
  ],
  "programming-fundamentals": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint x ← 7\nif ( x > 5 )\n    x ← x - 4\nend if\nif ( x > 5 )\n    x ← x + 100\nelse if ( x > 2 )\n    x ← x * 2\nelse\n    x ← 0\nend if\nprint ( x )\n```\n\nWhat is printed?",
      "choices": [
        "6",
        "103",
        "3",
        "0"
      ],
      "answer": 0,
      "explanation": "**What it does:** runs two separate `if` checks, and the first one changes `x`.\n| Check | `x` before | `x` after |\n| `x > 5` (true) | 7 | 3 |\n| `x > 5` (false now) | 3 | 3 |\n| `x > 2` (true) | 3 | **6** |\n**Watch out:** The second check uses the new `x`, not 7."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint x ← 5\nvoid change ( )\n    int x ← 1\n    x ← x + 10\nend change\nchange ( )\nprint ( x )\n```\n\nWhat is printed?",
      "choices": [
        "11",
        "15",
        "5",
        "1"
      ],
      "answer": 2,
      "explanation": "**What it does:** declares a local `x` inside a function with the same name as an outside one.\n| Variable | Value |\n| outside `x` | 5 |\n| local `x` in `change` | 1, then 11 (gone after the call) |\n| `print(x)` | **5** |\n**Watch out:** Writing `int x` inside the function creates a new variable."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [3, 8, 2, 9, 4]\nint best ← A[0]\nint count ← 0\nfor i ← 1 to 4\n    if ( A[i] > best )\n        best ← A[i]\n        count ← count + 1\n    end if\nend for\nprint ( count )\n```\n\nWhat is printed?",
      "choices": [
        "1",
        "2",
        "3",
        "4"
      ],
      "answer": 1,
      "explanation": "**What it does:** counts how many times a new biggest value appears.\n| `i` | `A[i]` | Bigger than `best`? | `best` | `count` |\n| start |  |  | 3 | 0 |\n| 1 | 8 | yes | 8 | 1 |\n| 2 | 2 | no | 8 | 1 |\n| 3 | 9 | yes | 9 | **2** |\n| 4 | 4 | no | 9 | 2 |\n**Watch out:** The first element starts as `best`, so it is not counted."
    }
  ],
  "recursion": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint f ( int n )\n    if ( n ≤ 1 )\n        return 1\n    end if\n    return f ( n - 1 ) + f ( n - 2 )\nend f\nprint ( f ( 5 ) )\n```\n\nWhat is printed?",
      "choices": [
        "5",
        "13",
        "15",
        "8"
      ],
      "answer": 3,
      "explanation": "**What it does:** `f(n)` is 1 when `n` is 0 or 1. Otherwise it adds the two smaller answers. Work from small to big.\n| Ask | Work | Answer |\n| `f(0)` | base case | 1 |\n| `f(1)` | base case | 1 |\n| `f(2)` | `f(1) + f(0)` = 1 + 1 | 2 |\n| `f(3)` | `f(2) + f(1)` = 2 + 1 | 3 |\n| `f(4)` | `f(3) + f(2)` = 3 + 2 | 5 |\n| `f(5)` | `f(4) + f(3)` = 5 + 3 | **8** |\n**Watch out:** Starting small means you never work out the same call twice."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nvoid g ( int n )\n    if ( n > 0 )\n        g ( n - 1 )\n        print ( n )\n        g ( n - 1 )\n    end if\nend g\ng ( 3 )\n```\n\nPrinted values are shown in order. What is the output?",
      "choices": [
        "1 2 1 3 1 2 1",
        "3 2 1 1 2 1 1",
        "3 2 1 2 1 2 3",
        "1 1 2 1 1 2 3"
      ],
      "answer": 0,
      "explanation": "**What it does:** each call does three things in order: run `g(n - 1)`, print `n`, run `g(n - 1)` again. `g(0)` does nothing.\n| Call | Does | So it prints |\n| `g(1)` | nothing, **1**, nothing | 1 |\n| `g(2)` | `g(1)`, **2**, `g(1)` | 1 · 2 · 1 |\n| `g(3)` | `g(2)`, **3**, `g(2)` | **1 2 1 · 3 · 1 2 1** |\nWork from `g(1)` up, reusing each result.\n**Watch out:** 3 is not printed first, because a whole `g(2)` runs before the print."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint h ( int a, int b )\n    if ( b == 0 )\n        return a\n    end if\n    return h ( b, a mod b )\nend h\nprint ( h ( 48, 18 ) )\n```\n\nWhat is printed?",
      "choices": [
        "12",
        "18",
        "6",
        "0"
      ],
      "answer": 2,
      "explanation": "**What it does:** finds the biggest number that divides both (Euclid's method). `a mod b` is the remainder after dividing `a` by `b`.\n| Call | Is `b` 0? | Remainder | Next call |\n| `h(48, 18)` | no | 48 = 2 × 18 + **12** | `h(18, 12)` |\n| `h(18, 12)` | no | 18 = 1 × 12 + **6** | `h(12, 6)` |\n| `h(12, 6)` | no | 12 = 2 × 6 + **0** | `h(6, 0)` |\n| `h(6, 0)` | yes | none | returns **6** |\n**Watch out:** Each new call moves `b` into first place and puts the remainder second."
    }
  ],
  "sorting": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [5, 2, 8, 1, 3]\nfor j ← 0 to 3\n    if ( A[j] > A[j + 1] )\n        int t ← A[j]\n        A[j] ← A[j + 1]\n        A[j + 1] ← t\n    end if\nend for\nprint ( A )\n```\n\nWhat is printed after this single pass?",
      "choices": [
        "1 2 3 5 8",
        "2 5 1 3 8",
        "2 5 8 1 3",
        "1 5 2 8 3"
      ],
      "answer": 1,
      "explanation": "**What it does:** does one pass of bubble sort: swap neighbors that are out of order.\n| `j` | Compare | Array after |\n| start |  | 5 2 8 1 3 |\n| 0 | 5 > 2, swap | 2 5 8 1 3 |\n| 1 | 5 > 8, no | 2 5 8 1 3 |\n| 2 | 8 > 1, swap | 2 5 1 8 3 |\n| 3 | 8 > 3, swap | **2 5 1 3 8** |\n**Watch out:** One pass only guarantees that the largest value reaches the end."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [6, 3, 7, 2, 5]\nint i ← 1\nwhile ( i ≤ 2 )\n    int key ← A[i]\n    int j ← i - 1\n    while ( j ≥ 0 and A[j] > key )\n        A[j + 1] ← A[j]\n        j ← j - 1\n    end while\n    A[j + 1] ← key\n    i ← i + 1\nend while\nprint ( A )\n```\n\nWhat is printed?",
      "choices": [
        "2 3 6 7 5",
        "3 6 2 7 5",
        "2 3 5 6 7",
        "3 6 7 2 5"
      ],
      "answer": 3,
      "explanation": "**What it does:** runs the first two rounds of insertion sort.\n| `i` | `key` | Array after |\n| start |  | 6 3 7 2 5 |\n| 1 | 3 | 3 6 7 2 5 |\n| 2 | 7 | **3 6 7 2 5** (nothing to move) |\n**Watch out:** The loop stops at `i` = 2, so the 2 and 5 are never touched."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [7, 2, 9, 4, 3, 5]\nint pivot ← A[5]\nint s ← 0\nfor k ← 0 to 4\n    if ( A[k] < pivot )\n        int t ← A[s]\n        A[s] ← A[k]\n        A[k] ← t\n        s ← s + 1\n    end if\nend for\nint t ← A[s]\nA[s] ← A[5]\nA[5] ← t\nprint ( A )\n```\n\nWhat is printed?",
      "choices": [
        "2 4 3 5 9 7",
        "2 3 4 5 7 9",
        "2 4 3 7 9 5",
        "5 2 4 3 9 7"
      ],
      "answer": 0,
      "explanation": "**What it does:** partitions around the last value (5): smaller values go to its left.\n| `k` | Value | Array after | `s` |\n| start |  | 7 2 9 4 3 5 | 0 |\n| 1 | 2 is small | 2 7 9 4 3 5 | 1 |\n| 3 | 4 is small | 2 4 9 7 3 5 | 2 |\n| 4 | 3 is small | 2 4 3 7 9 5 | 3 |\n| end | swap in pivot | **2 4 3 5 9 7** |  |\n**Watch out:** Partitioning is not sorting. Each side can still be out of order."
    }
  ],
  "binary-search": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [2, 5, 8, 12, 16, 23, 38]\nint lo ← 0\nint hi ← 6\nint steps ← 0\nwhile ( lo ≤ hi )\n    int mid ← (lo + hi) div 2\n    steps ← steps + 1\n    if ( A[mid] == 23 )\n        lo ← hi + 1\n    else if ( A[mid] < 23 )\n        lo ← mid + 1\n    else\n        hi ← mid - 1\n    end if\nend while\nprint ( steps )\n```\n\nWhat is printed?",
      "choices": [
        "1",
        "3",
        "2",
        "6"
      ],
      "answer": 2,
      "explanation": "**What it does:** is binary search for 23: check the middle, drop half.\n| Step | `lo`, `hi` | `mid` | `A[mid]` |\n| 1 | 0, 6 | 3 | 12, too small |\n| 2 | 4, 6 | 5 | 23, found. **steps = 2** |\n**Watch out:** 6 is what checking one item at a time would take."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint[] A ← [1, 3, 3, 3, 7, 9]\nint lo ← 0\nint hi ← 6\nwhile ( lo < hi )\n    int mid ← (lo + hi) div 2\n    if ( A[mid] < 3 )\n        lo ← mid + 1\n    else\n        hi ← mid\n    end if\nend while\nprint ( lo )\n```\n\nWhat is printed?",
      "choices": [
        "1",
        "2",
        "3",
        "4"
      ],
      "answer": 0,
      "explanation": "**What it does:** finds the FIRST position where the value is at least 3.\n| `lo`, `hi` | `mid` | `A[mid]` | Move |\n| 0, 6 | 3 | 3 | `hi` = 3 |\n| 0, 3 | 1 | 3 | `hi` = 1 |\n| 0, 1 | 0 | 1 | `lo` = 1 |\n| 1, 1 | stop |  | prints **1** |\n**Watch out:** It does not stop at the first 3 it sees. It keeps moving left."
    }
  ],
  "stacks-queues": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nstack S ← new stack\nfor i ← 1 to 5\n    if ( i mod 2 == 1 )\n        S.push ( i )\n    else\n        S.push ( S.pop ( ) * i )\n    end if\nend for\nprint ( S.pop ( ) + S.pop ( ) )\n```\n\nWhat is printed?",
      "choices": [
        "9",
        "17",
        "15",
        "14"
      ],
      "answer": 1,
      "explanation": "**What it does:** pushes odd numbers. For even numbers, it multiplies the top item by that number.\n| `i` | Action | Stack (bottom to top) |\n| 1 | push 1 | 1 |\n| 2 | pop 1, push 1 × 2 | 2 |\n| 3 | push 3 | 2 3 |\n| 4 | pop 3, push 3 × 4 | 2 12 |\n| 5 | push 5 | 2 12 5 |\n| print | 5 + 12 | **17** |\n**Watch out:** The two pops take the top two (5 and 12), not the bottom 2."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nqueue Q ← new queue\nfor i ← 1 to 4\n    Q.enqueue ( i )\nend for\nfor k ← 1 to 3\n    int a ← Q.dequeue ( )\n    int b ← Q.dequeue ( )\n    Q.enqueue ( a + b )\nend for\nprint ( Q.dequeue ( ) )\n```\n\nWhat is printed?",
      "choices": [
        "7",
        "9",
        "6",
        "10"
      ],
      "answer": 3,
      "explanation": "**What it does:** keeps replacing the two front items with their sum.\n| Round | Removes | Queue after |\n| start | nothing | 1 2 3 4 |\n| 1 | 1 and 2 | 3 4 3 |\n| 2 | 3 and 4 | 3 7 |\n| 3 | 3 and 7 | **10** |\n**Watch out:** New sums join the back of the line, not the front."
    }
  ],
  "strings": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nstring s ← \"level\"\nint i ← 0\nint j ← length ( s ) - 1\nint matches ← 0\nwhile ( i < j )\n    if ( s[i] == s[j] )\n        matches ← matches + 1\n    end if\n    i ← i + 1\n    j ← j - 1\nend while\nprint ( matches )\n```\n\nWhat is printed?",
      "choices": [
        "1",
        "3",
        "2",
        "5"
      ],
      "answer": 2,
      "explanation": "**What it does:** compares letters from both ends of \"level\", moving inward.\n| `i`, `j` | Letters | `matches` |\n| 0, 4 | l and l | 1 |\n| 1, 3 | e and e | **2** |\n| 2, 2 | loop stops | 2 |\n**Watch out:** The middle letter is never compared, so the answer is not 3."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nstring s ← \"banana\"\nstring t ← \"\"\nfor i ← 0 to length ( s ) - 1\n    if ( s[i] ≠ \"a\" )\n        t ← t + s[i]\n    else\n        t ← s[i] + t\n    end if\nend for\nprint ( t )\n```\n\nWhat is printed?",
      "choices": [
        "aaabnn",
        "bnnaaa",
        "ananab",
        "aaannb"
      ],
      "answer": 0,
      "explanation": "**What it does:** builds a new word: each \"a\" goes to the front, other letters to the back.\n| Letter | `t` |\n| b | b |\n| a | ab |\n| n | abn |\n| a | aabn |\n| n | aabnn |\n| a | **aaabnn** |\n**Watch out:** `s[i] + t` adds in front. `t + s[i]` adds at the end."
    }
  ],
  "big-o": [
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint n ← 64\nint count ← 0\nint i ← 1\nwhile ( i < n )\n    i ← i * 2\n    count ← count + 1\nend while\nprint ( count )\n```\n\nWhat is printed?",
      "choices": [
        "32",
        "6",
        "7",
        "64"
      ],
      "answer": 1,
      "explanation": "**What it does:** doubles `i` until it reaches `n` = 64, counting passes.\n| Pass | `i` after | `count` |\n| 1 | 2 | 1 |\n| 2 | 4 | 2 |\n| 3 | 8 | 3 |\n| 4 | 16 | 4 |\n| 5 | 32 | 5 |\n| 6 | 64 (loop stops) | **6** |\n**Watch out:** 32 would be the answer if `i` went up by 2 instead of doubling."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint n ← 16\nint count ← 0\nint i ← n\nwhile ( i ≥ 1 )\n    for j ← 1 to i\n        count ← count + 1\n    end for\n    i ← i div 2\nend while\nprint ( count )\n```\n\nWhat is printed?",
      "choices": [
        "64",
        "80",
        "31",
        "256"
      ],
      "answer": 2,
      "explanation": "**What it does:** adds `i` ones to `count`, then halves `i`, until `i` hits 0.\n| `i` | Inner loop adds | `count` |\n| 16 | 16 | 16 |\n| 8 | 8 | 24 |\n| 4 | 4 | 28 |\n| 2 | 2 | 30 |\n| 1 | 1 | **31** |\n**Watch out:** 80 is 16 × 5. The inner loop gets shorter each round."
    },
    {
      "q": "Trace this pseudocode, where the arrow means assignment.\n\n```\nint n ← 8\nint count ← 0\nfor i ← 1 to n\n    int j ← 1\n    while ( j < n )\n        count ← count + 1\n        j ← j * 2\n    end while\nend for\nprint ( count )\n```\n\nWhat is printed?",
      "choices": [
        "64",
        "32",
        "16",
        "24"
      ],
      "answer": 3,
      "explanation": "**What it does:** the outer loop runs 8 times. Each time, `j` starts again at 1 and doubles until it reaches 8.\n| `j` | Is `j` < 8? | `count` adds |\n| 1 | yes | 1 |\n| 2 | yes | 1 |\n| 4 | yes | 1 |\n| 8 | no, stop | 0 |\nThat adds 3 each trip of the outer loop. 8 trips × 3 = **24**.\n**Watch out:** 64 would mean `j` goes up by 1. It doubles."
    }
  ]
};
