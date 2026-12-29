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
      "explanation": "In plain English, line by line: `x` starts at 10 and `y` at 4. The loop runs only while `x` is larger than `y`. The first pass makes them 7 and 5, and the second makes them 4 and 6. The test `4 > 6` then fails, so the loop stops and the sum is printed. This is the converging-variables idiom: check the condition after every pass, not just at the start. The answer is 10. Stopping one pass early gives 12, which is the most tempting slip."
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
      "explanation": "In plain English, line by line: `swap` receives two values and exchanges its own local copies using `temp`. The caller sets `m` to 2 and `n` to 8, calls `swap`, and then prints `m` times 10 plus `n`. This is the pass-by-value idiom: the function changes copies, so `m` and `n` keep their original values and 28 is printed. The answer 82 would be right only if the parameters were passed by reference."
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
      "explanation": "In plain English, line by line: `bump` adds 5 to the first element of whatever array it is given. `B` starts as 1, 2, 3. It is bumped twice, and then its first two elements are added and printed. This is the shared-array idiom: a reference lets the function change the caller's data, so `B[0]` goes from 1 to 6 to 11 and the sum is 13. Choosing 3 assumes the function only changed a copy."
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
      "explanation": "In plain English, line by line: `total` starts at 0. The outer loop takes `i` from 1 through 4, and for each one the inner loop takes `j` from `i` through 4, adding 1 every time. This is the triangular nested-loop idiom: the inner loop runs 4, 3, 2, and then 1 times, for a total of 10. Choosing 16 treats the inner loop as if it always started at 1."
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
      "explanation": "In plain English, line by line: The array holds 5, 1, 4, 2 and `i` starts at 1. Each pass adds the element to the left into the current element, then moves one step right, until `i` passes 3. This is the running-total (prefix sum) idiom: each step uses the already updated neighbour, giving 6, then 10, then 12. Choosing 6 adds only the original neighbour 4 to the last element 2."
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
      "explanation": "In plain English, line by line: `n` starts at 1234 and `r` at 0. Each pass takes the last digit of `n` with `mod 10`, appends it to the end of `r`, and then removes that digit from `n` with `div 10`. This is the digit-reversal idiom: `r` becomes 4, 43, 432, and finally 4321. Choosing 10 confuses it with the digit-sum idiom, which would add the digits instead of shifting `r` left."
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
      "explanation": "In plain English, line by line: `x` starts at 7. The first `if` is true, so 4 is subtracted and `x` becomes 3. The second chain tests `x > 5`, which is now false, then `x > 2`, which is true, so `x` is doubled. This is the sequential-conditions idiom: a later test sees the updated value, so the result is 6. Choosing 103 evaluates the second test with the original 7."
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
      "explanation": "In plain English, line by line: A variable `x` outside the function is set to 5. Inside `change`, a new local `x` is declared as 1 and increased by 10. After the call, the outer `x` is printed. This is the shadowing idiom: the local declaration hides the outer name, so the outer value stays 5. Choosing 11 reports the local variable, which no longer exists after the call ends."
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
      "explanation": "In plain English, line by line: `best` begins as the first element, 3, and `count` as 0. The loop visits indexes 1 through 4, and whenever an element beats `best`, it replaces `best` and adds 1 to `count`. This is the running-maximum idiom: only 8 and then 9 set new records, so the count is 2. Choosing 3 also counts the first element, which was used to initialise `best` and never compared."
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
      "explanation": "In plain English, line by line: `f` returns 1 when `n` is 1 or less. Otherwise it adds the results for `n - 1` and `n - 2`. The program prints the result for 5. This is the Fibonacci-style recursion idiom: build up from the base cases, giving f(0)=1, f(1)=1, f(2)=2, f(3)=3, f(4)=5, and f(5)=8. Choosing 5 stops one step early at f(4)."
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
      "explanation": "In plain English, line by line: `g` does nothing for 0. Otherwise it first calls itself on `n - 1`, then prints `n`, then calls itself on `n - 1` again. The starting call is `g(3)`. This is the in-order recursion idiom: the print sits between two recursive calls, so `g(1)` prints 1, `g(2)` prints 1 2 1, and `g(3)` wraps 3 between two copies of that. A list starting with 3 would require printing before recursing."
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
      "explanation": "In plain English, line by line: `h` returns `a` when `b` is zero. Otherwise it calls itself with `b` and the remainder of `a` divided by `b`. The starting call uses 48 and 18. This is Euclid's greatest-common-divisor idiom: the calls are (48, 18), (18, 12), (12, 6), and (6, 0), so the result is 6. Choosing 12 stops at an intermediate remainder before reaching the base case."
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
      "explanation": "In plain English, line by line: The array starts as 5, 2, 8, 1, 3. For each neighbouring pair from left to right, the two are swapped when the left one is larger, using `t` as a temporary holder. This is one pass of bubble sort: the largest value, 8, is carried to the end, but the rest is only partly ordered, giving 2 5 1 3 8. A fully sorted result would need more passes."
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
      "explanation": "In plain English, line by line: The outer loop handles only indexes 1 and 2. Each time it saves the element as `key`, shifts larger elements on its left one place right, and drops `key` into the gap. This is insertion sort stopped early: after two insertions the first three elements are sorted and the rest are untouched, giving 3 6 7 2 5. The fully sorted list would require the loop to reach index 4."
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
      "explanation": "In plain English, line by line: The last element, 5, is the pivot and `s` marks where the next small value goes. Every value below the pivot is swapped to position `s`. Finally the pivot is swapped into position `s`. This is the Lomuto partition used by quicksort: 2, 4, and 3 move left, then 5 lands after them, giving 2 4 3 5 9 7. Partitioning does not sort either side."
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
      "explanation": "In plain English, line by line: The search keeps a window from `lo` to `hi`, looks at the middle element, and counts the look. On a match it forces the loop to end; otherwise it discards the half that cannot hold 23. This is the binary search idiom: it checks 12 first, then 23, so 2 steps. Choosing 6 counts a left-to-right linear search instead of halving the window."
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
      "explanation": "In plain English, line by line: The window starts at 0 up to 6. While it is not empty, the middle is examined: values below 3 push `lo` past them, and all other values pull `hi` down to the middle. This is the lower-bound idiom: it finds the first position holding a value of at least 3, which is index 1. Index 3 is where an ordinary search might stop on a match, but this loop keeps moving left."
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
      "explanation": "In plain English, line by line: An empty stack is created. For each `i` from 1 to 5, odd numbers are pushed. For even numbers the top value is popped, multiplied by `i`, and pushed back. The top two values are then added. This is the stack-evaluation idiom: the stack becomes 2, then 2 3, then 2 12, then 2 12 5, so the sum is 5 + 12 = 17. Choosing 14 adds the bottom value instead of the second from the top."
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
      "explanation": "In plain English, line by line: The numbers 1 to 4 join the queue. Three times, the two oldest values are removed, added together, and the sum joins the back of the line. The single remaining value is printed. This is the first-in, first-out combining idiom: the queue goes 3 4 3, then 3 7, then 10. Choosing 7 stops after the second round, before the last two values are combined."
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
      "explanation": "In plain English, line by line: One index starts at the front of the word and another at the back. While the front is still before the back, matching letters are counted and both indexes move inward. This is the two-ended palindrome idiom: the pairs are l with l and e with e, so 2 matches. The middle letter v is never compared, which is why 3 is wrong."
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
      "explanation": "In plain English, line by line: `t` starts empty. Each letter of the word is read in order. A letter other than a is added to the end of `t`, while each a is placed at the front. This is the build-from-both-ends idiom: the letters a move ahead and the others keep their original order, giving aaabnn. Choosing bnnaaa reverses which side the letter a goes to."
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
      "explanation": "In plain English, line by line: `i` starts at 1 and is doubled on every pass until it is no longer less than 64, while `count` records the number of passes. This is the doubling-loop idiom: `i` takes 2, 4, 8, 16, 32, and 64, so there are 6 passes, which grows as log base 2 of n. Choosing 32 treats doubling like adding 2."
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
      "explanation": "In plain English, line by line: `i` starts at 16 and is halved each round. In each round the inner loop adds 1 to `count` exactly `i` times, until `i` drops below 1. This is the halving-series idiom: 16 + 8 + 4 + 2 + 1 equals 31, so the total is linear in n even though the loops are nested. Choosing 80 multiplies n by the number of rounds."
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
      "explanation": "In plain English, line by line: The outer loop runs 8 times. Each time, `j` restarts at 1 and doubles until it reaches 8, adding 1 to `count` on every pass of the inner loop. This is the n log n idiom: the inner loop runs for j equal to 1, 2, and 4, which is 3 passes, times 8 gives 24. Choosing 64 assumes the inner loop steps by one."
    }
  ]
};
