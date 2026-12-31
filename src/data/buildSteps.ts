/**
 * Tap-through versions of each "Build it" task. A step says in plain
 * words what happens, shows the boxes at that moment, and lights the
 * one code line doing it (`at` is that line, or a piece only it has).
 * Code lines stay short so they never wrap on a phone.
 */
export interface BuildStep {
  say: string;
  at: string;
  /** Rows of boxes: a label and its items, separated by spaces. [x] is highlighted. */
  rows: [string, string][];
  /** Written-out working, one line each. A leading > marks the new one. */
  work?: string[];
}

export interface Build {
  task: string;
  code: string;
  /** How something outside would use it, so the order of calls is clear. */
  use: string;
  steps: BuildStep[];
  mistake: string;
  /** Plain words to read before the first step. */
  intro?: string;
  /** The simpler way to do the same task, shown first. */
  easy?: { say: string; code: string; notes: string[]; then: string };
}

/** The line a step points at: an exact line wins over a partial match. */
export function litLines(code: string, at: string): number[] {
  const lines = code.split('\n').map((line) => line.trim());
  const exact = lines.flatMap((line, i) => (line === at ? [i] : []));
  return exact.length ? exact : lines.flatMap((line, i) => (line.includes(at) ? [i] : []));
}

const s = (say: string, at: string, ...rows: [string, string][]): BuildStep => ({ say, at, rows });

const w = (say: string, at: string, ...work: string[]): BuildStep => ({ say, at, rows: [], work });

export const builds: Record<string, Build> = {
  'stacks-queues': {
    intro: 'A **stack** is a pile: you take the newest. A **queue** is a line: the oldest leaves first. We only have piles, so we use two: `inbox` for arrivals and `outbox` for leaving. We made up those names.',
    task: 'Make a queue (a line: oldest leaves first) using only two stacks (piles: newest leaves first).',
    code: `class Queue:
    def __init__(self):
        self.inbox = []
        self.outbox = []

    def enqueue(self, x):
        self.inbox.append(x)

    def dequeue(self):
        if not self.outbox:
            while self.inbox:
                x = self.inbox.pop()
                self.outbox.append(x)
        return self.outbox.pop()`,
    use: 'Other code calls `enqueue("A")` to add and `dequeue()` to serve. Each call runs once, then waits for the next one. Boxes are stacks with the top on the right.',
    steps: [
      s('Start with two empty piles.', 'self.inbox = []', ['in', ''], ['out', '']),
      s('Call enqueue("A"): put A on "in".', 'self.inbox.append(x)', ['in', 'A'], ['out', '']),
      s('Call enqueue("B"): B goes on top.', 'self.inbox.append(x)', ['in', 'A B'], ['out', '']),
      s('Call dequeue(). "out" is empty, so we must move things over.', 'if not self.outbox:', ['in', 'A B'], ['out', '']),
      s('Take B off the top of "in" and put it on "out".', 'self.outbox.append(x)', ['in', 'A'], ['out', 'B']),
      s('Then A. Now A is on top: the order flipped.', 'self.outbox.append(x)', ['in', ''], ['out', 'B A']),
      s('Take the top of "out". You get A, who came first.', 'return self.outbox.pop()', ['in', ''], ['out', 'B'], ['given back', 'A']),
      s('Call enqueue("C"): new items still go on "in".', 'self.inbox.append(x)', ['in', 'C'], ['out', 'B'], ['given back', 'A']),
      s('Call dequeue(). "out" is not empty, so skip the moving.', 'if not self.outbox:', ['in', 'C'], ['out', 'B'], ['given back', 'A']),
      s('Take the top of "out": B. First in, first out.', 'return self.outbox.pop()', ['in', 'C'], ['out', ''], ['given back', 'A B']),
    ],
    mistake: 'Moving items while "out" still has some. That buries older items under newer ones.',
  },
  'hash-map': {
    task: 'Find the first letter that appears only once.',
    code: `def first_unique(word):
    counts = {}
    for c in word:
        counts[c] = counts.get(c, 0) + 1
    for c in word:
        if counts[c] == 1:
            return c
    return None`,
    use: 'You call `first_unique("aba")` once and it gives back one letter.',
    steps: [
      s('{} makes an empty map: our blank tally sheet. A map stores pairs, like a letter and its count.', 'counts = {}', ['word', 'a b a'], ['counts', '']),
      s('First pass. Read a: tally it.', 'counts.get', ['word', '[a] b a'], ['counts', 'a:1']),
      s('Read b: tally it.', 'counts.get', ['word', 'a [b] a'], ['counts', 'a:1 b:1']),
      s('Read a again: its tally goes up.', 'counts.get', ['word', 'a b [a]'], ['counts', 'a:2 b:1']),
      s('Second loop, letter a. Is its count 1? No, it is 2, so go back up for the next letter.', 'if counts[c] == 1:', ['word', '[a] b a'], ['counts', 'a:2 b:1']),
      s('Same line again, now with b. Is its count 1? Yes.', 'if counts[c] == 1:', ['word', 'a [b] a'], ['counts', 'a:2 b:1']),
      s('So hand b back. The function stops here, and return None never runs.', 'return c', ['word', 'a [b] a'], ['answer', 'b']),
    ],
    mistake: 'Reading `counts[c]` before the letter is there. `.get(c, 0)` gives 0 instead of crashing.',
  },
  'linked-list': {
    task: 'Delete the first node holding a given value.',
    code: `def delete(head, target):
    if head is None:
        return None
    if head.value == target:
        return head.next
    cur = head
    while cur.next is not None:
        if cur.next.value == target:
            cur.next = cur.next.next
            break
        cur = cur.next
    return head`,
    use: 'You call `delete(head, 9)` and get back the start of the fixed list.',
    steps: [
      s('Goal: remove 9. Is the list empty? No.', 'if head is None:', ['list', '5 7 9 2']),
      s('Is the first node the 9? No, it is 5.', 'if head.value == target:', ['list', '[5] 7 9 2']),
      s('Put a finger (cur) on the first node.', 'cur = head', ['list', '[5] 7 9 2']),
      s('Look one ahead: 7. Not it.', 'if cur.next.value == target:', ['list', '[5] 7 9 2']),
      s('Move the finger to 7.', 'cur = cur.next', ['list', '5 [7] 9 2']),
      s('Look one ahead: 9. Found it.', 'if cur.next.value == target:', ['list', '5 [7] 9 2']),
      s('Point 7 past the 9, straight to 2.', 'cur.next = cur.next.next', ['list', '5 [7] 2']),
      s('Give back the start of the list.', 'return head', ['list', '5 7 2']),
    ],
    mistake: 'Standing ON the node to delete. Stop one before it, so you can re-point its arrow.',
  },
  'recursion': {
    task: 'Add up a list using recursion (a function that calls itself).',
    easy: {
      say: 'The easy way first. For a list of numbers, a loop is all you need:',
      code: `def total(nums):
    answer = 0
    for n in nums:
        answer = answer + n
    return answer`,
      notes: ['Define a function called total that takes a list.', 'Start the answer at 0.', 'Look at each number in turn.', 'Add it to the answer.', 'Hand back the answer.'],
      then: 'Now the same job with recursion, only to practice it on something easy. Picture friends: you hold the 4 and ask a friend what the others add up to. That friend holds the 2 and asks another. Here a “friend” is another run of total. total is not built into Python: it is the function we are writing, and it is allowed to use itself.',
    },
    intro: '`nums[0]` is the first number. `nums[1:]` means the list from position 1 on, so everything after the first. For [4, 2, 3] those are 4, and [2, 3].',
    code: `def total(nums):
    if not nums:
        return 0
    rest = total(nums[1:])
    return nums[0] + rest`,
    use: 'The idea: a total is the first number plus the total of the rest.',
    steps: [
      w('Total of [4,2,3] is 4 plus the total of [2,3]. We do not know that yet, so write ? and wait.', 'rest = total',
        '>total([4,2,3]) = 4 + ?'),
      w('To find that ?, ask the same question about [2,3].', 'rest = total',
        'total([4,2,3]) = 4 + ?', '>total([2,3])   = 2 + ?'),
      w('And again for [3]. The rest after 3 is an empty list.', 'rest = total',
        'total([4,2,3]) = 4 + ?', 'total([2,3])   = 2 + ?', '>total([3])     = 3 + ?'),
      w('An empty list adds up to 0. No more asking: this is the first real answer.', 'return 0',
        'total([4,2,3]) = 4 + ?', 'total([2,3])   = 2 + ?', 'total([3])     = 3 + ?', '>total([])      = 0'),
      w('Now go back up. That 0 fills the ? for [3].', 'return nums[0]',
        'total([4,2,3]) = 4 + ?', 'total([2,3])   = 2 + ?', '>total([3])     = 3 + 0 = 3'),
      w('That 3 fills the ? for [2,3].', 'return nums[0]',
        'total([4,2,3]) = 4 + ?', '>total([2,3])   = 2 + 3 = 5'),
      w('That 5 fills the first ?. Done: the answer is 9.', 'return nums[0]',
        '>total([4,2,3]) = 4 + 5 = 9'),
    ],
    mistake: 'Forgetting the empty-list case. Then the calls never stop.',
  },
  'binary-search': {
    task: 'Find a value in a sorted list, or return -1.',
    code: `def search(a, target):
    lo = 0
    hi = len(a) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if a[mid] == target:
            return mid
        if a[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1`,
    use: 'You call `search([1,4,6,9,11], 9)` and get back a position.',
    steps: [
      s('Looking for 9. The whole list is possible.', 'hi = len(a) - 1', ['possible', '1 4 6 9 11']),
      s('Check the middle: 6.', 'mid = (lo + hi)', ['possible', '1 4 [6] 9 11']),
      s('6 is too small, so throw away it and everything left of it.', 'lo = mid + 1', ['possible', '9 11']),
      s('Check the new middle: 9.', 'mid = (lo + hi)', ['possible', '[9] 11']),
      s('Found. Its position in the full list is 3 (counting from 0).', 'return mid', ['answer', '3']),
    ],
    mistake: 'Writing `lo = mid` without the +1. It can check the same spot forever.',
  },
  'sorting': {
    task: 'Insertion sort: sort the way you sort cards in your hand.',
    code: `def insertion_sort(a):
    for i in range(1, len(a)):
        key = a[i]
        j = i - 1
        while j >= 0 and a[j] > key:
            a[j + 1] = a[j]
            j -= 1
        a[j + 1] = key
    return a`,
    use: 'You call `insertion_sort([5,2,4])` and get the list back sorted.',
    steps: [
      s('Pick up the second card, 2.', 'key = a[i]', ['cards', '5 [2] 4'], ['holding', '2']),
      s('5 is bigger, so slide it right.', 'a[j + 1] = a[j]', ['cards', '_ 5 4'], ['holding', '2']),
      s('Drop 2 into the gap.', 'a[j + 1] = key', ['cards', '2 5 4'], ['holding', '']),
      s('Pick up 4.', 'key = a[i]', ['cards', '2 5 [4]'], ['holding', '4']),
      s('5 is bigger: slide it right.', 'a[j + 1] = a[j]', ['cards', '2 _ 5'], ['holding', '4']),
      s('2 is not bigger, so stop and drop 4 in.', 'a[j + 1] = key', ['cards', '2 4 5'], ['holding', '']),
    ],
    mistake: 'Dropping the card at `a[j]` instead of `a[j + 1]`, one place too far left.',
  },
  'strings': {
    task: 'Check whether a word reads the same both ways.',
    code: `def is_palindrome(s):
    i = 0
    j = len(s) - 1
    while i < j:
        if s[i] != s[j]:
            return False
        i += 1
        j -= 1
    return True`,
    use: 'You call `is_palindrome("level")` and get True or False.',
    steps: [
      s('One finger on each end.', 'j = len(s) - 1', ['word', '[l] e v e [l]']),
      s('l and l match, so keep going.', 'if s[i] != s[j]:', ['word', '[l] e v e [l]']),
      s('Both fingers step inward.', 'i += 1', ['word', 'l [e] v [e] l']),
      s('e and e match.', 'if s[i] != s[j]:', ['word', 'l [e] v [e] l']),
      s('Step inward: the fingers meet.', 'j -= 1', ['word', 'l e [v] e l']),
      s('No mismatch was found, so it is a palindrome.', 'return True', ['answer', 'True']),
    ],
    mistake: 'Moving only one finger. Move both, or the loop checks the wrong pairs.',
  },
  'trees': {
    task: 'Insert a value into a binary search tree (smaller goes left, bigger goes right).',
    code: `def insert(n, v):
    if n is None:
        return Node(v)
    if v < n.val:
        n.left = insert(n.left, v)
    else:
        n.right = insert(n.right, v)
    return n`,
    use: 'You call `root = insert(root, 7)`. The tree has 8 on top, with 3 and 10 below it.',
    steps: [
      s('Adding 7. Start at the top, 8.', 'def insert', ['at', '8'], ['adding', '7']),
      s('7 is smaller than 8, so go left.', 'n.left = insert', ['at', '3'], ['adding', '7']),
      s('7 is bigger than 3, so go right. Nothing is there.', 'n.right = insert', ['at', ''], ['adding', '7']),
      s('n is None means the spot is empty, so make the 7 node here.', 'return Node(v)', ['new node', '7']),
      s('Go back up: 3 takes 7 as its right child, then 8 keeps 3 as its left child. Done.', 'return n', ['path', '8 3 7']),
    ],
    mistake: 'Calling `insert` but not saving the result into `left` or `right`, so the new node is lost.',
  },
  'graphs': {
    task: 'Visit every node, nearest first (breadth-first search).',
    code: `def bfs(graph, start):
    order = []
    queue = [start]
    visited = {start}
    while queue:
        node = queue.pop(0)
        order.append(node)
        for nb in graph[node]:
            if nb not in visited:
                visited.add(nb)
                queue.append(nb)
    return order`,
    use: 'You call `bfs(graph, "A")`. A links to B and C. B and C both link to D.',
    steps: [
      s('Start: A waits in line and is marked as seen.', 'visited = {start}', ['queue', 'A'], ['seen', 'A'], ['order', '']),
      s('Serve A.', 'node = queue.pop(0)', ['queue', ''], ['seen', 'A'], ['order', 'A']),
      s('A has neighbors B and C. Both are new: add them.', 'queue.append(nb)', ['queue', 'B C'], ['seen', 'A B C'], ['order', 'A']),
      s('Serve B.', 'node = queue.pop(0)', ['queue', 'C'], ['seen', 'A B C'], ['order', 'A B']),
      s('B links to D, which is new: add it.', 'queue.append(nb)', ['queue', 'C D'], ['seen', 'A B C D'], ['order', 'A B']),
      s('Serve C. It links to D, already seen, so skip.', 'if nb not in visited:', ['queue', 'D'], ['seen', 'A B C D'], ['order', 'A B C']),
      s('Serve D. The line is empty: done.', 'return order', ['queue', ''], ['order', 'A B C D']),
    ],
    mistake: 'No "seen" set. With a loop in the graph, it would go round forever.',
  },
  'two-pointers-sliding-window': {
    task: 'Find two numbers in a sorted list that add to a target.',
    code: `def pair_sum(a, target):
    i = 0
    j = len(a) - 1
    while i < j:
        s = a[i] + a[j]
        if s == target:
            return (a[i], a[j])
        if s < target:
            i += 1
        else:
            j -= 1
    return None`,
    use: 'You call `pair_sum([1,3,4,6,9], 7)` and get the two numbers.',
    steps: [
      s('Target 7. One finger on each end.', 'j = len(a) - 1', ['list', '[1] 3 4 6 [9]']),
      s('1 + 9 = 10.', 's = a[i] + a[j]', ['list', '[1] 3 4 6 [9]'], ['sum', '10']),
      s('Too big, so move the right finger down.', 'j -= 1', ['list', '[1] 3 4 [6] 9']),
      s('1 + 6 = 7.', 's = a[i] + a[j]', ['list', '[1] 3 4 [6] 9'], ['sum', '7']),
      s('That is the target. Give both back.', 'return (a[i], a[j])', ['answer', '1 6']),
    ],
    mistake: 'Using this on an unsorted list. Moving a finger only makes sense when the list is in order.',
  },
  'dynamic-programming': {
    task: 'Count the ways to climb n stairs, taking 1 or 2 at a time.',
    code: `def climb(n):
    dp = [1] * (n + 1)
    for i in range(2, n + 1):
        one_below = dp[i - 1]
        two_below = dp[i - 2]
        dp[i] = one_below + two_below
    return dp[n]`,
    use: 'You call `climb(4)` and get a number of ways.',
    steps: [
      s('dp[i] means "ways to reach stair i". Stairs 0 and 1 have 1 way.', 'dp = [1]', ['ways', '1 1 ? ? ?']),
      s('Stair 2: come from stair 1 or stair 0, so 1 + 1.', 'dp[i] = one_below', ['ways', '1 1 [2] ? ?']),
      s('Stair 3: 2 + 1.', 'dp[i] = one_below', ['ways', '1 1 2 [3] ?']),
      s('Stair 4: 3 + 2.', 'dp[i] = one_below', ['ways', '1 1 2 3 [5]']),
      s('The last box is the answer.', 'return dp[n]', ['answer', '5']),
    ],
    mistake: 'Making the list one slot too short. Stairs 0 to n need n + 1 boxes.',
  },
};
