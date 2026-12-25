/**
 * Teach-back to a fake student. Explaining to someone who asks the dumb
 * follow-up question is stronger than flashcards, because it forces the
 * why, not just the what. Each core topic has scripted follow-ups with
 * the concepts a good answer covers and a model answer revealed only
 * after a genuine attempt.
 */
export interface FakeStudentQuestion {
  question: string;
  concepts: string[];
  model: string;
}

export const fakeStudentScripts: Record<string, FakeStudentQuestion[]> = {
  'hash-map': [
    {
      question: 'But why not just use an array and search through it? It holds the same students.',
      concepts: ['hash map', 'key', 'average', 'search'],
      model: 'An array search checks students one by one, so finding a grade costs more as the class grows. A hash map turns the name, the key, into a location directly, so the average lookup stays about constant no matter how many students there are. You pay extra memory to buy that speed.',
    },
    {
      question: 'Wait, if two names land in the same bucket, does one student just disappear?',
      concepts: ['collision', 'bucket', 'chaining'],
      model: 'No, that event is called a collision, and the usual fix is chaining: both entries live in the same bucket as a small list, and lookup checks that short list. Nobody disappears; the bucket just holds two entries instead of one.',
    },
    {
      question: 'So when would I use a hash set instead of a hash map? They sound the same.',
      concepts: ['hash set', 'key value', 'only'],
      model: 'A hash map stores key-value pairs, meaning each key has a value attached to it, such as a name paired with a grade. A hash set stores only the keys themselves with no value attached, so it fits when the only question is whether an item is already present, such as rejecting a duplicate sign-up email.',
    },
  ],
  'linked-list': [
    {
      question: 'Why not just use an array for everything? Arrays seem simpler.',
      concepts: ['insert', 'shift', 'pointer'],
      model: 'Inserting into the middle of an array shifts every later item one spot, which is slow for a big array. A linked list inserts by rewiring two pointers, so it is fast once you are standing at the right node. The trade is that jumping straight to index 50 is fast in an array and slow in a list, because the list must walk node by node.',
    },
    {
      question: 'When I reverse a list, why do I need to save the next node before I flip the pointer?',
      concepts: ['next', 'pointer', 'lose'],
      model: 'The next pointer is the only road to the rest of the list. If you flip the current node to point backward before saving where next was, you lose the rest of the list forever, because nothing else remembers where it was.',
    },
  ],
  'stacks-queues': [
    {
      question: 'A stack and a queue both hold a line of things. What actually makes them different?',
      concepts: ['stack', 'queue', 'first'],
      model: 'The difference is removal order. A queue is first in, first out, so the earliest arrival is removed first. A stack is last in, first out, so the most recently added item is removed first.',
    },
    {
      question: 'Why does the undo button need a stack and not a queue?',
      concepts: ['undo', 'most recent', 'stack'],
      model: 'Undo has to reverse your most recent action first, not your oldest one. A stack hands back the last thing pushed, which is exactly the most recent action, so each undo peels one layer off the top.',
    },
  ],
  trees: [
    {
      question: 'Why does a binary search tree care which side smaller values go on?',
      concepts: ['left subtree', 'search', 'smaller'],
      model: 'The rule that smaller values live in the left subtree and larger values in the right is what makes search fast. At each node you compare once and throw away half the tree, instead of checking every value.',
    },
    {
      question: 'If the tree gets lopsided, like a long chain, is it still fast?',
      concepts: ['balanced', 'height', 'logarithmic'],
      model: 'No. A lopsided tree is basically a linked list, and search walks the whole chain. Balanced trees rotate to keep the height logarithmic, which is what keeps search, insert, and delete fast.',
    },
  ],
  'tree-traversals': [
    {
      question: 'BFS and DFS both visit every node. Why would anyone care which one they use?',
      concepts: ['queue', 'level', 'stack'],
      model: 'Breadth-first search uses a queue and visits level by level, which finds the closest match first. Depth-first search dives down one path using a stack or recursion, which uses less memory on wide trees and fits problems about paths. Same nodes, different order, different guarantees.',
    },
    {
      question: 'Why does in-order traversal of a search tree come out sorted? That feels like magic.',
      concepts: ['in-order', 'left', 'sorted'],
      model: 'In-order means left subtree, then the node, then the right subtree. Since everything in the left subtree is smaller than the node and everything in the right is larger, visiting in that order naturally produces sorted order. It is the search tree rule read out loud.',
    },
  ],
  graphs: [
    {
      question: 'Is a tree just a graph with rules? What breaks if I allow cycles?',
      concepts: ['cycle', 'tree', 'graph'],
      model: 'Yes, a tree is a graph with no cycles and exactly one path between nodes. Allowing cycles means a walk can loop forever, so graph algorithms must remember visited nodes, and questions like shortest path only exist because there can be several routes.',
    },
    {
      question: 'Adjacency list or adjacency matrix, how do I choose?',
      concepts: ['adjacency', 'edges', 'vertices'],
      model: 'An adjacency matrix spends a slot for every pair of vertices, which is a million entries for a thousand vertices, but answers is-there-an-edge instantly. An adjacency list only stores edges that exist, so it wins when the graph is sparse, which most real graphs are.',
    },
  ],
  'big-o': [
    {
      question: 'If Big O ignores constants, is O(n) with a huge constant actually fine?',
      concepts: ['growth', 'constant', 'large'],
      model: 'Big O describes the growth rate as n gets large, and constants are dropped because growth eventually dominates them. For small inputs the constant can absolutely matter in real life, which is why Big O compares shapes, not stopwatch times.',
    },
    {
      question: 'Does Big O always mean the worst case? People say it like it does.',
      concepts: ['worst case', 'growth', 'average'],
      model: 'No, and this is a classic interview trap. Big O describes how cost grows and can describe any case; people often quote it for the worst case, but average case and amortized costs are also written in Big O. Always ask which case a number describes.',
    },
  ],
  recursion: [
    {
      question: 'Why not just use a loop? Recursion feels like showing off.',
      concepts: ['base case', 'smaller', 'tree'],
      model: 'Loops fit flat repetition, but recursion fits problems that branch or nest, like walking a tree, where each call handles a smaller copy of the same problem. The base case stops the shrinking, and the call stack remembers where to return to.',
    },
    {
      question: 'What actually happens inside the computer when recursion never stops?',
      concepts: ['call stack', 'overflow', 'base case'],
      model: 'Every call adds a frame to the call stack and waits for the smaller call to return. If the base case is never reached, frames pile up until the stack runs out of room and overflows, which crashes the program.',
    },
  ],
  'binary-search': [
    {
      question: 'Binary search is so fast, why not use it on every list?',
      concepts: ['sorted', 'half', 'precondition'],
      model: 'Binary search has a precondition: the data must be sorted. Each check throws away half the remaining range, and that only works because sorted order tells you which half the target can be in. On unsorted data the halves mean nothing.',
    },
    {
      question: 'Where do people usually mess up writing binary search?',
      concepts: ['midpoint', 'lo', 'hi'],
      model: 'The classic bugs are boundary bugs: using lo less than hi instead of lo less than or equal to hi, and moving lo to mid instead of mid plus one, which can loop forever. Testing with one element and with the target at each end catches most of them.',
    },
  ],
  'two-pointers-sliding-window': [
    {
      question: 'When the pair sum is too small, why is it safe to move the left pointer? Could the answer use that left value?',
      concepts: ['sorted', 'partner', 'discard'],
      model: 'On sorted data, the left value is paired with the largest possible partner, the right value. If even that sum is too small, every other partner is smaller still, so the left value can never be part of the answer and is safe to discard.',
    },
    {
      question: 'A sliding window sounds like checking every stretch. Why is it O(n) and not O(n squared)?',
      concepts: ['window', 'once', 'pointer'],
      model: 'Each character enters the window once and leaves at most once, so total pointer movement is bounded by a small multiple of n. Checking every stretch restarts from scratch each time, which is where the n squared comes from.',
    },
  ],
  sorting: [
    {
      question: 'Merge sort and quick sort are both fast. Why learn both?',
      concepts: ['average', 'worst case', 'pivot'],
      model: 'Merge sort guarantees O(n log n) and is stable, but needs extra memory. Quick sort partitions around a pivot, is fast on average and sorts in place, but its worst case is O(n squared) when pivots are unlucky. The trade is guarantee versus space and speed in practice.',
    },
    {
      question: 'What does stable even mean for a sort? The numbers end up sorted either way.',
      concepts: ['stable', 'order', 'equal'],
      model: 'A stable sort keeps items with equal keys in the order they originally appeared. If students with the same grade were alphabetical before the sort, a stable sort keeps them alphabetical within each grade, which matters when you sort by one thing after another.',
    },
  ],
  'dynamic-programming': [
    {
      question: 'Dynamic programming sounds like just recursion with a notebook. Is that all it is?',
      concepts: ['subproblems', 'storing', 'once'],
      model: 'That notebook is the whole point. Naive recursion recomputes the same subproblems exponentially many times. Dynamic programming stores each subproblem result so it is solved once, turning exponential time into polynomial time when subproblems overlap.',
    },
    {
      question: 'Memoization or tabulation, which one should I reach for?',
      concepts: ['memoization', 'tabulation', 'bottom-up'],
      model: 'Memoization is top-down recursion with a cache, and it only solves subproblems you actually reach. Tabulation is bottom-up table filling, which avoids recursion depth and often lets you keep only the last row. Same answers, different direction.',
    },
  ],
  'oop-pillars': [
    {
      question: 'Encapsulation just means making things private, right?',
      concepts: ['encapsulation', 'private', 'controlled'],
      model: 'Making fields private is the mechanism, but the idea is controlled access: the object protects its own rules, so a balance can only change through deposit and withdraw methods that check the amount. Private fields with no rules would not protect anything.',
    },
    {
      question: 'What is the actual difference between a class and an object? People mix them up constantly.',
      concepts: ['class', 'object', 'instance'],
      model: 'A class is the blueprint: it describes what data and behavior things of that kind have. An object is one instance built from that blueprint, with its own values. One BankAccount class, many account objects.',
    },
  ],
  polymorphism: [
    {
      question: 'If the variable type is Animal but the object is a Dog, whose speak runs? And why?',
      concepts: ['object', 'dog', 'actual'],
      model: 'The Dog version runs, because the method is chosen by the actual object at runtime, not by the variable type. The variable type only decides which methods you are allowed to call; the object decides how they behave.',
    },
    {
      question: 'Why is polymorphism worth the complexity? I could just check the type with if statements.',
      concepts: ['general type', 'new subtypes', 'working'],
      model: 'Code written against a general type keeps working when new subtypes appear, with no edits. If statements checking every type must be updated everywhere each time a new subtype arrives, which is exactly the maintenance pain polymorphism removes.',
    },
  ],
  strings: [
    {
      question: 'If strings are immutable, how does adding a character even work?',
      concepts: ['immutable', 'new string', 'original'],
      model: 'It creates a brand-new string with the extra character and leaves the original untouched. That is why calling concat and ignoring the result changes nothing: the new string was built and thrown away.',
    },
    {
      question: 'Building a long string in a loop with plus is fine, right?',
      concepts: ['copy', 'builder', 'loop'],
      model: 'Each plus copies the whole string built so far, so a loop building a long string copies more and more each round and becomes quadratic. A string builder keeps a mutable buffer and appends cheaply, then converts once at the end.',
    },
  ],
  sql: [
    {
      question: 'Why not just put everything in one big table and skip joins?',
      concepts: ['redundant', 'normalization', 'disagree'],
      model: 'One big table repeats the same facts in many rows, and redundant copies can disagree with each other when only some get updated. Normalization stores each fact once and uses keys and joins to reconnect it, trading a little query work for data that cannot contradict itself.',
    },
    {
      question: 'WHERE and HAVING both filter. When do I use which?',
      concepts: ['group', 'having', 'where'],
      model: 'WHERE filters individual rows before grouping. HAVING filters whole groups after GROUP BY and aggregation, which is why finding students with more than two enrollments needs HAVING COUNT greater than two: the count does not exist until the group is formed.',
    },
  ],
  'advanced-data-structures': [
    {
      question: 'A heap is not sorted, so how is it useful for getting the smallest?',
      concepts: ['root', 'min-heap', 'smallest'],
      model: 'A min-heap only guarantees the smallest element sits at the root, not that everything is sorted. That weaker promise is cheaper to maintain: insert and remove-min both cost O(log n), which is exactly what a priority queue needs.',
    },
    {
      question: 'Why would a search box use a trie instead of a hash set of words?',
      concepts: ['trie', 'prefix', 'path'],
      model: 'A hash set answers whether a whole word exists, but autocomplete needs every word starting with a prefix. In a trie each path spells a prefix, so you walk to the typed letters and everything below that node is a completion.',
    },
  ],
  'graph-algorithms': [
    {
      question: 'Dijkstra is famous, why can it not handle negative edge weights?',
      concepts: ['negative', 'non-negative', 'shortest'],
      model: 'Dijkstra assumes that once it settles the closest unsettled node, no cheaper route to it can appear later. A negative edge breaks that promise, because a longer-looking route could later drop in cost. That is why Dijkstra requires non-negative weights.',
    },
    {
      question: 'A minimum spanning tree sounds like a shortest path tree. Are they the same?',
      concepts: ['spanning tree', 'edges', 'cycle'],
      model: 'No. A minimum spanning tree connects all nodes with the smallest total edge weight and no cycles, using exactly n minus one edges. It optimizes the whole network cost, not the distance from one start node to each other node.',
    },
  ],
};

export const fakeStudentTopicIds = Object.keys(fakeStudentScripts);
