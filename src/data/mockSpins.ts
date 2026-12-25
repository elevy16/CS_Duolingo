/**
 * Curated mock-interview spins, one per coding pattern.
 *
 * A mock interview never repeats the chunk version of a problem. Each
 * spin keeps the pattern's core idea but asks it from a different angle,
 * the way a real interviewer would, and carries its own verified model
 * solution and rubric concepts, so correctness never depends on an AI
 * inventing a problem or an answer key. Each spin also has exactly one
 * interviewer twist: a small plausible follow-up that may not have been
 * in the chunks. Meeting it is learning, not failure, and `twistTeach`
 * explains it in the feedback either way.
 */
export interface MockSpin {
  /** The problem as the interviewer asks it, different angle from chunks. */
  prompt: string;
  hint: string;
  /** Verified model pseudocode for this spin, not the base pattern. */
  model: string;
  complexity: string;
  /** Rubric concepts this spin tests, drawn from the curriculum. */
  concepts: string[];
  /** The one small interviewer twist, asked as a follow-up question. */
  twist: string;
  /** Plain-words teaching of the twist, shown in feedback. */
  twistTeach: string;
  /** Short name of the twist idea, for the feedback card. */
  twistConcept: string;
}

export const mockSpins: Record<string, MockSpin> = {
  'two-sum': {
    prompt:
      'You have a list of package weights in kilograms and a target total. Return the indices of two different packages that add up to exactly the target, or an empty list if no pair works.',
    hint: 'For each package, ask what partner weight you need, and whether you have already seen it.',
    model:
      'seen = {}\nfor i, x in enumerate(weights):\n  need = target - x\n  if need in seen: return [seen[need], i]\n  seen[x] = i\nreturn []',
    complexity: 'O(n) time, O(n) space.',
    concepts: ['hash map of seen values', 'complement target minus x', 'check before storing', 'O(n) time'],
    twist:
      'What if the same weight appears twice, like two 30 kilogram packages and a target of 60, and how does your approach avoid using one package twice while still allowing that pair?',
    twistTeach:
      'Checking the map before storing the current value is what makes duplicates work. The first 30 gets stored, and when the second 30 arrives its partner is already in the map, so the pair uses two different packages. If you stored first and checked second, a single 30 could match itself, which is the classic trap in this problem.',
    twistConcept: 'check before storing, so duplicates pair but nothing matches itself',
  },
  'valid-anagram': {
    prompt:
      'Decide whether two phrases use exactly the same letters, ignoring spaces and capital letters. For example, "Dormitory" and "dirty room" should count as a match.',
    hint: 'Clean both phrases the same way, then count letters in one and spend them with the other.',
    model:
      'a = letters of s, lowercased, spaces removed\nb = letters of t, lowercased, spaces removed\nif len(a) != len(b): return False\ncounts = {}\nfor c in a: counts[c] = counts.get(c, 0) + 1\nfor c in b:\n  counts[c] = counts.get(c, 0) - 1\n  if counts[c] < 0: return False\nreturn True',
    complexity: 'O(n) time, O(1) space for a fixed alphabet.',
    concepts: ['letter counts in a hash map', 'normalize case and spaces first', 'length check', 'counts never go negative'],
    twist:
      'What if the phrases could contain letters from any alphabet, not just English, and does that change what you would store the counts in?',
    twistTeach:
      'A fixed array of 26 counters only works when you know the alphabet in advance. A hash map keyed by the character itself works for any alphabet, including accented letters and other scripts, because it only stores characters that actually appear. Interviewers ask this to see whether you notice hidden assumptions in your own solution.',
    twistConcept: 'a hash map generalizes to any alphabet, a fixed array does not',
  },
  'reverse-list': {
    prompt:
      'A playlist is stored as a singly linked list. Reverse the playing order in place, without creating any new nodes, and return the new head.',
    hint: 'Walk with prev, current, and next, saving next before you rewire each pointer.',
    model:
      'prev = None\ncur = head\nwhile cur:\n  nxt = cur.next\n  cur.next = prev\n  prev = cur\n  cur = nxt\nreturn prev',
    complexity: 'O(n) time, O(1) space.',
    concepts: ['prev current next pointers', 'save next before rewiring', 'in place, no new nodes', 'return prev as new head'],
    twist:
      'What would happen to your loop if the list accidentally contained a cycle, and how could you detect that before reversing?',
    twistTeach:
      'With a cycle, current never reaches None, so the loop runs forever. The standard detection is two pointers moving at different speeds, one step and two steps at a time: on a normal list the fast one reaches the end, but on a cycle it eventually laps the slow one and they meet. That meeting is proof of a cycle, and it costs no extra memory.',
    twistConcept: 'fast and slow pointers detect a cycle',
  },
  'valid-parentheses': {
    prompt:
      'Given a string that mixes brackets with ordinary letters, like "a(b[c]d)e", decide whether the brackets open and close in the correct order, ignoring the letters.',
    hint: 'Push openers on a stack, skip letters, and make every closer match the top.',
    model:
      'stack = []\npairs = {")": "(", "]": "[", "}": "{"}\nfor c in s:\n  if c in pairs:\n    if not stack or stack.pop() != pairs[c]: return False\n  elif c in "([{":\n    stack.append(c)\nreturn not stack',
    complexity: 'O(n) time and space.',
    concepts: ['stack of openers', 'closer must match the top', 'ignore non-bracket characters', 'empty stack at the end'],
    twist:
      'If there were only one kind of bracket, say just parentheses, could you solve it with a single counter instead of a stack, and why does that stop working with three kinds?',
    twistTeach:
      'With one bracket kind, a counter is enough: add one for an opener, subtract one for a closer, and fail if it ever goes negative or ends above zero. With three kinds, the counter forgets which opener came last, so "([)]" would look balanced by count even though the order is wrong. The stack exists precisely to remember that order.',
    twistConcept: 'a counter works for one bracket kind, order needs a stack',
  },
  'binary-search': {
    prompt:
      'A sorted array can contain duplicates. Return the index of the first occurrence of the target, or -1 if it is not there.',
    hint: 'When you find the target, do not stop. Record it and keep searching the left half for an earlier one.',
    model:
      'lo, hi = 0, len(a) - 1\nanswer = -1\nwhile lo <= hi:\n  mid = lo + (hi - lo) // 2\n  if a[mid] == target:\n    answer = mid\n    hi = mid - 1\n  elif a[mid] < target:\n    lo = mid + 1\n  else:\n    hi = mid - 1\nreturn answer',
    complexity: 'O(log n) time, O(1) space.',
    concepts: ['halve the search range', 'record match and keep going left', 'first occurrence with duplicates', 'O(log n) time'],
    twist:
      'In a language with fixed-size integers, what can go wrong with computing the midpoint as (lo + hi) / 2 on a huge array, and how do you avoid it?',
    twistTeach:
      'Adding lo and hi can overflow the largest value a fixed-size integer can hold, wrapping around to a negative number even though both values are valid indices. Writing the midpoint as lo + (hi - lo) / 2 gives the same answer without ever forming that huge sum. It is a famous real bug that lived in library binary searches for years.',
    twistConcept: 'midpoint overflow, and lo + (hi - lo) / 2',
  },
  'two-pointers-palindrome': {
    prompt:
      'Decide whether a string can become a palindrome by deleting at most one character. The string is lowercase letters only.',
    hint: 'Walk two pointers inward. At the first mismatch, try skipping the left character, then try skipping the right one.',
    model:
      'def is_pal(s, i, j):\n  while i < j:\n    if s[i] != s[j]: return False\n    i += 1; j -= 1\n  return True\n\ni, j = 0, len(s) - 1\nwhile i < j:\n  if s[i] != s[j]:\n    return is_pal(s, i + 1, j) or is_pal(s, i, j - 1)\n  i += 1; j -= 1\nreturn True',
    complexity: 'O(n) time, O(1) space.',
    concepts: ['two pointers walking inward', 'at a mismatch try both skips', 'helper checks the rest', 'O(n) time'],
    twist:
      'What changes if you may delete up to k characters instead of one, and why does the try-both-sides trick stop being cheap?',
    twistTeach:
      'With one deletion there are only two things to try at the first mismatch, so the check stays linear. With k deletions, every mismatch branches into two choices and the branches multiply, which is why the general version becomes a dynamic programming problem: you track the best answer for each pair of positions instead of re-trying the same work.',
    twistConcept: 'one deletion branches twice, k deletions need dynamic programming',
  },
  'sliding-window': {
    prompt:
      'Given a string and a number k, find the length of the longest substring that contains at most k different characters.',
    hint: 'Grow the window on the right, keep character counts, and shrink from the left while too many different characters are inside.',
    model:
      'counts = {}\nleft = 0; best = 0\nfor right, c in enumerate(s):\n  counts[c] = counts.get(c, 0) + 1\n  while len(counts) > k:\n    counts[s[left]] -= 1\n    if counts[s[left]] == 0: del counts[s[left]]\n    left += 1\n  best = max(best, right - left + 1)\nreturn best',
    complexity: 'O(n) time, O(k) space.',
    concepts: ['sliding window with counts', 'shrink while more than k distinct', 'delete zero counts', 'each index enters and leaves once'],
    twist:
      'Why is the total work still O(n) even though there is a while loop inside the for loop, and what would make a version of this accidentally quadratic?',
    twistTeach:
      'The left pointer only ever moves forward, so across the whole run it moves at most n times, and the same is true of the right pointer. Nested loops are only quadratic when the inner work restarts; here it continues from where it left off. Restarting the window from scratch at each position is the version that quietly becomes O(n squared).',
    twistConcept: 'amortized analysis, pointers only move forward',
  },
  bfs: {
    prompt:
      'Standing on the right side of a binary tree, you see one node per level: the rightmost one. Return those values from top to bottom.',
    hint: 'Visit level by level with a queue, snapshot the level size, and keep the last node of each level.',
    model:
      'if root is None: return []\nqueue = [root]; out = []\nwhile queue:\n  level_size = len(queue)\n  for i in range(level_size):\n    node = queue.pop(0)\n    if i == level_size - 1: out.append(node.val)\n    if node.left: queue.append(node.left)\n    if node.right: queue.append(node.right)\nreturn out',
    complexity: 'O(n) time and space.',
    concepts: ['queue holds the frontier', 'snapshot level size', 'last node per level', 'breadth-first order'],
    twist:
      'If the tree were extremely wide, where does the memory go in your approach, and is there a way to answer with memory tied to the height instead?',
    twistTeach:
      'The queue holds a whole level at once, so on a wide tree the memory grows with the widest level, which can be about half the nodes. A depth-first walk that visits right children first and records the first node seen at each depth answers the same question with memory tied to the height of the tree instead, because it only holds one path at a time.',
    twistConcept: 'queue memory is the widest level, DFS memory is the height',
  },
  'dfs-inorder': {
    prompt:
      'Given a binary search tree and a number k, return the kth smallest value in the tree. You may stop as soon as you find it.',
    hint: 'An inorder walk visits BST values in sorted order, so count visits and stop at k.',
    model:
      'count = 0; answer = None\ndef inorder(node):\n  nonlocal count, answer\n  if node is None or answer is not None: return\n  inorder(node.left)\n  count += 1\n  if count == k:\n    answer = node.val\n    return\n  inorder(node.right)\ninorder(root)\nreturn answer',
    complexity: 'O(h + k) time, O(h) stack space.',
    concepts: ['inorder visits BST in sorted order', 'count visits and stop at k', 'base case null node', 'early exit'],
    twist:
      'If an interviewer said this kth-smallest question would be asked thousands of times on the same tree, what extra information could each node store to answer faster?',
    twistTeach:
      'Each node can store the size of its left subtree, meaning how many values are smaller than it. Then answering kth smallest becomes a walk down one path: compare k with that size to decide whether the answer is in the left subtree, is this node, or is in the right subtree. That turns each query into O(height) instead of visiting k nodes every time.',
    twistConcept: 'subtree sizes turn kth smallest into one root-to-leaf walk',
  },
  'max-depth': {
    prompt:
      'Decide whether a binary tree is height-balanced, meaning at every node the heights of the two subtrees differ by at most one.',
    hint: 'Compute height bottom-up, and let a special value like -1 mean already unbalanced, so one pass does both jobs.',
    model:
      'def height(node):\n  if node is None: return 0\n  left = height(node.left)\n  if left == -1: return -1\n  right = height(node.right)\n  if right == -1: return -1\n  if abs(left - right) > 1: return -1\n  return 1 + max(left, right)\nreturn height(root) != -1',
    complexity: 'O(n) time, O(h) stack space.',
    concepts: ['recursion returns height', 'base case null is height 0', 'sentinel for unbalanced', 'one bottom-up pass'],
    twist:
      'What is wrong with the obvious approach of checking balance at each node by computing both subtree heights from scratch, and how bad does it get on a skewed tree?',
    twistTeach:
      'Computing heights from scratch at every node repeats the same work over and over, because a node deep in the tree gets measured once for every ancestor. On a skewed tree that adds up to O(n squared). Returning the height upward while checking, as in the model, measures each node exactly once, which is the whole trick.',
    twistConcept: 'recomputing heights is O(n squared), returning them is O(n)',
  },
  'merge-intervals': {
    prompt:
      'Given a list of meetings with start and end times, decide whether one person can attend every meeting. Meetings that touch, one ending exactly when the next starts, are fine.',
    hint: 'Sort by start time, then each meeting only has to be checked against the one before it.',
    model:
      'meetings.sort()\nfor i in range(1, len(meetings)):\n  if meetings[i][0] < meetings[i - 1][1]:\n    return False\nreturn True',
    complexity: 'O(n log n) time for the sort, O(1) extra space.',
    concepts: ['sort by start time', 'compare neighbors only', 'touching meetings are allowed', 'sorting dominates the cost'],
    twist:
      'What if the question became how many rooms are needed so every meeting can happen, and what structure tracks when rooms free up?',
    twistTeach:
      'For counting rooms, sort by start time and keep a min-heap of the end times of meetings currently in rooms. If the earliest end time is at or before the next start, that room is free and gets reused; otherwise you open a new room. The heap size at its largest is the number of rooms needed, and the heap is what makes finding the earliest ending meeting fast.',
    twistConcept: 'minimum rooms uses a min-heap of end times',
  },
  'climb-stairs': {
    prompt:
      'Each stair has a cost to step on it, and there are at least two stairs. You may start on stair 0 or stair 1, climb one or two stairs at a time, and the top is one step past the last stair. Return the cheapest total cost to reach the top.',
    hint: 'The cheapest way to stand on a stair is its cost plus the cheaper of the two stairs before it. Keep only two running values.',
    model:
      'a, b = cost[0], cost[1]\nfor i in range(2, len(cost)):\n  c = cost[i] + min(a, b)\n  a, b = b, c\nreturn min(a, b)',
    complexity: 'O(n) time, O(1) space.',
    concepts: ['recurrence cost plus cheaper of previous two', 'keep two running values', 'start on stair 0 or 1', 'answer is min of last two'],
    twist:
      'How does your recurrence change if you may climb one, two, or three stairs at a time, and what does that do to the memory you need?',
    twistTeach:
      'The recurrence becomes the cost of the stair plus the cheapest of the three stairs before it, so you keep three running values instead of two. In general, climbing up to k stairs at a time means remembering the last k values, which is still small fixed memory when k is fixed. The shape of the solution does not change, only how much history it carries.',
    twistConcept: 'k step sizes means remembering the last k values',
  },
  'coin-change': {
    prompt:
      'Given coin denominations and an amount, count how many different combinations of coins add up to the amount. Order does not matter, so 1+2 and 2+1 are the same combination, and each coin can be used unlimited times.',
    hint: 'Build up amounts in a table. Loop over coins on the outside so each combination is counted once.',
    model:
      'dp = [0] * (amount + 1)\ndp[0] = 1\nfor coin in coins:\n  for x in range(coin, amount + 1):\n    dp[x] += dp[x - coin]\nreturn dp[amount]',
    complexity: 'O(amount times number of coins) time, O(amount) space.',
    concepts: ['dp table over amounts', 'dp[0] is 1, one way to make nothing', 'coins in the outer loop', 'combinations not permutations'],
    twist:
      'What would you be counting instead if the loops were swapped, amounts on the outside and coins on the inside, and why?',
    twistTeach:
      'Swapping the loops counts permutations, where 1+2 and 2+1 are different. With amounts outside, every way of reaching an amount can end with any coin, so different orders get counted separately. With coins outside, you decide how many of one coin to use before moving to the next coin, so each combination is built in exactly one order. Loop order is a meaning choice, not a style choice.',
    twistConcept: 'loop order decides combinations versus permutations',
  },
  'kth-largest': {
    prompt:
      'Given a list of exam scores and a number k, return the k highest scores in descending order, without sorting the whole list.',
    hint: 'Keep a min-heap of the best k so far. Its smallest member is the one to beat.',
    model:
      'heap = []\nfor x in scores:\n  push(heap, x)\n  if len(heap) > k: pop_min(heap)\nreturn sorted(heap, reverse=True)',
    complexity: 'O(n log k) time, O(k) space.',
    concepts: ['min-heap of size k', 'heap top is the threshold', 'evict smallest beyond k', 'O(n log k) time'],
    twist:
      'When k is close to n, say the top half of a million scores, is the heap still the right tool, and what would you compare it against?',
    twistTeach:
      'When k is close to n, the heap holds almost everything and each operation costs about log n, so you have paid sorting-level cost with more complicated code. Plain sorting, or a selection algorithm like quickselect that finds the kth value in average linear time, becomes competitive. Naming the point where your own approach stops winning is exactly what interviewers listen for.',
    twistConcept: 'when k nears n, sorting or quickselect competes with the heap',
  },
  'group-anagrams': {
    prompt:
      'Given a list of words, find the size of the largest group of words that are anagrams of each other. Return 1 if no two words match, and 0 for an empty list.',
    hint: 'Words that are anagrams share the same sorted letters, so use that as a hash map key and count group sizes.',
    model:
      'groups = {}\nfor w in words:\n  key = "".join(sorted(w))\n  groups[key] = groups.get(key, 0) + 1\nreturn max(groups.values(), default=0)',
    complexity: 'O(n times m log m) time for n words of length m.',
    concepts: ['sorted letters as a shared key', 'hash map counts group sizes', 'largest group from the counts', 'empty list edge case'],
    twist:
      'For very long words, sorting each one is the expensive part. What key could you build in time proportional to the word length instead?',
    twistTeach:
      'A letter-count signature, the count of each of the 26 letters written out as a tuple, identifies anagrams just as well as sorted letters. Building it takes one pass over the word, so it costs O(m) instead of O(m log m) for sorting. The trade-off is a bigger key, which is why sorting is still fine for short words.',
    twistConcept: 'a count signature beats sorting for long words',
  },
};
