/**
 * Connection chunks: one question at the end of a level that needs two
 * topics at once. Knowing each topic on its own is not the same as
 * seeing how they work together, and interviews and the MFT both ask
 * questions that sit on the seam between topics. Each chunk names the
 * two topics it combines, asks a single question that cannot be
 * answered well with only one of them, lists the core concepts a good
 * answer covers, and gives a clean model answer to compare against.
 *
 * Level labels follow the Interview Path stages: Level 1 is Core
 * Structures, Level 2 is Algorithms That Come Up, Level 3 is Patterns
 * in Practice, Level 4 is Talking Like an Engineer, and Level 5 is
 * Systems You Will Be Asked About. Chunks labeled MFT combine topics
 * from the MFT side of the map instead. A chunk sits at the earliest
 * level where both of its topics have already been taught, so it can
 * be offered as soon as that level is finished.
 */
export interface ConnectionChunk {
  /** Stable id, safe to key saved progress by. Never reuse an id. */
  id: string;
  /** Where the chunk belongs, e.g. 'Level 1' or 'MFT'. */
  levelLabel: string;
  /** The two curriculum topic ids this question combines. */
  topicIds: [string, string];
  /** Short name for the pairing, shown as the chunk title. */
  title: string;
  /** One question that needs both topics to answer well. */
  prompt: string;
  /**
   * Core points a good answer covers, phrased the way the visible
   * question asks about them, so grading never demands something the
   * question did not ask.
   */
  concepts: string[];
  /**
   * A clean, direct, interview-ready answer in three to five full
   * sentences, with no analogies.
   */
  modelAnswer: string;
  /** An optional second question that pushes one step further. */
  followUp?: string;
}

export const allConnectionChunks: ConnectionChunk[] = [
  {
    id: 'connect-l1-hash-map-big-o',
    levelLabel: 'Level 1',
    topicIds: ['hash-map', 'big-o'],
    title: 'Why a hash map is fast, in Big O terms',
    prompt:
      'Why is looking up a key in a hash map usually O(1) instead of O(n), and what can make it slow down toward O(n)?',
    concepts: [
      'hash function turns the key into a location',
      'average case about constant time',
      'collisions put several keys in one bucket',
      'worst case grows toward O(n)',
      'extra memory and no meaningful order',
    ],
    modelAnswer:
      'A hash map runs the key through a hash function that computes where the entry lives, so lookup goes straight to that location instead of scanning every entry, which makes the average case O(1). When two keys hash to the same bucket, that is a collision, and the map has to search among the entries sharing the bucket. If collisions pile up badly, lookup degrades toward O(n), so a good hash function and resizing as the map fills keep buckets small. The trade-off is extra memory for the table and no meaningful ordering of the keys.',
    followUp:
      'When would you choose a sorted array over a hash map even though its lookup is slower?',
  },
  {
    id: 'connect-l1-trees-traversals',
    levelLabel: 'Level 1',
    topicIds: ['trees', 'tree-traversals'],
    title: 'Walking a tree two ways',
    prompt:
      'How do breadth-first and depth-first traversal differ on the same tree, which structure drives each one, and when does each order matter?',
    concepts: [
      'breadth-first goes level by level',
      'queue drives breadth-first search',
      'depth-first goes deep before backtracking',
      'stack or recursion drives depth-first search',
      'in-order traversal of a search tree gives sorted order',
    ],
    modelAnswer:
      'Breadth-first traversal visits a tree level by level, using a queue so nodes are processed in the order they were discovered. Depth-first traversal follows one branch all the way down before backtracking, using a stack or recursion to remember where to return. Breadth-first order matters when the closest node to the root is the answer, while depth-first order matters when a whole subtree must be finished before moving on. On a binary search tree, in-order depth-first traversal visits the values in sorted order.',
    followUp:
      'Which traversal would you use to print a file system so that every folder appears before its contents?',
  },
  {
    id: 'connect-l2-sorting-binary-search',
    levelLabel: 'Level 2',
    topicIds: ['sorting', 'binary-search'],
    title: 'Sorting first so searching is cheap',
    prompt:
      'You will search the same list of names thousands of times and rarely add new ones, so why is sorting once and then using binary search better than scanning, and when does that stop being true?',
    concepts: [
      'binary search needs sorted data',
      'check the middle and discard half',
      'sorting once costs O(n log n)',
      'each binary search costs O(log n)',
      'frequent insertions make keeping order expensive',
    ],
    modelAnswer:
      'Binary search only works on sorted data, because checking the middle element lets you discard half of what remains on every step. Sorting once costs O(n log n), and after that each of the thousands of searches costs O(log n) instead of the O(n) a scan would pay every time. The one-time sorting cost is quickly repaid when searches are frequent. It stops being true when insertions are frequent, because keeping the list sorted makes each insertion shift elements or forces a re-sort.',
    followUp:
      'How does the answer change if you search the list only once?',
  },
  {
    // Recursion moved into Core Structures when path order was fixed
    // to respect prerequisites, so this chunk now sits at Level 1.
    // The id keeps its original name because saved progress keys on it.
    id: 'connect-l2-recursion-stacks',
    levelLabel: 'Level 1',
    topicIds: ['recursion', 'stacks-queues'],
    title: 'Recursion is a stack you do not see',
    prompt:
      'How does the call stack make recursion work, what do the base case and the shrinking input each protect against, and how would you rewrite a deep recursion with an explicit stack?',
    concepts: [
      'each call pushes a frame on the call stack',
      'base case stops the recursion',
      'input shrinks toward the base case',
      'too many frames overflow the stack',
      'explicit stack stores the work yourself',
    ],
    modelAnswer:
      'Every recursive call pushes a frame onto the call stack holding that call\'s local variables and where to return, and frames pop off as calls finish. The base case is the input small enough to answer directly, and each call must shrink the input toward it or the recursion never ends. If the recursion goes too deep, the frames exhaust the stack and the program crashes with a stack overflow. Rewriting it iteratively means keeping your own stack of pending work, pushing and popping the same states the call stack would have held.',
    followUp:
      'Why can tail recursion sometimes run in constant stack space?',
  },
  {
    id: 'connect-l3-dynamic-programming-hash-map',
    levelLabel: 'Level 3',
    topicIds: ['dynamic-programming', 'hash-map'],
    title: 'Memoization: dynamic programming with a hash map',
    prompt:
      'How does storing answers in a hash map turn a slow recursive solution into dynamic programming, and what must be true about the subproblems for that to help?',
    concepts: [
      'overlapping subproblems repeat the same work',
      'memoization stores each answer by its input',
      'hash map lookup is about O(1)',
      'each distinct subproblem solved once',
      'memory trades for time',
    ],
    modelAnswer:
      'Plain recursion can solve the same subproblem many times when subproblems overlap, and that repeated work is what makes it exponential. Memoization stores each subproblem\'s answer in a hash map keyed by its input, so a repeated subproblem is an O(1) lookup instead of a full recomputation. Each distinct subproblem is then solved exactly once, and the total cost becomes the number of distinct subproblems times the work per subproblem. The price is memory for the stored answers, which is the standard time-for-space trade.',
    followUp:
      'When is a plain array a better memo table than a hash map?',
  },
  {
    id: 'connect-l3-heap-top-k-big-o',
    levelLabel: 'Level 3',
    topicIds: ['heap-top-k', 'big-o'],
    title: 'Top K without sorting everything',
    prompt:
      'Why does keeping a min-heap of size K beat sorting all n items when you only need the K largest, and what is the Big O of each approach?',
    concepts: [
      'min-heap of size K keeps the weakest survivor on top',
      'evict the smallest when a bigger item arrives',
      'each heap update costs O(log K)',
      'heap approach is O(n log K) overall',
      'full sort costs O(n log n)',
    ],
    modelAnswer:
      'A min-heap holding only the K largest items seen so far keeps the weakest of those survivors on top, ready to be evicted. Each new item either replaces that minimum or is discarded, and each heap update costs O(log K) because the heap never grows past K. Over all n items the total is O(n log K), with O(K) extra memory. Sorting everything costs O(n log n) and orders items you never needed, so the heap wins whenever K is much smaller than n.',
    followUp:
      'At what point does K get large enough that sorting everything is simpler and just as fast?',
  },
  {
    id: 'connect-l4-polymorphism-oop-pillars',
    levelLabel: 'Level 4',
    topicIds: ['polymorphism', 'oop-pillars'],
    title: 'Polymorphism through a shared interface',
    prompt:
      'How do encapsulation and inheritance set up polymorphism, so that one piece of calling code can handle many types without knowing which one it has?',
    concepts: [
      'shared interface or base class defines the contract',
      'each subclass provides its own implementation',
      'call is resolved to the actual object at runtime',
      'calling code depends on the contract, not the type',
      'new types plug in without editing the caller',
    ],
    modelAnswer:
      'Inheritance lets several classes share a common base class or interface that defines a contract, and encapsulation keeps each class\'s internal details behind that contract. Each subclass provides its own implementation of the shared methods, and at runtime the call is dispatched to the method of the actual object, which is polymorphism. The calling code depends only on the contract, so it never checks which concrete type it is holding. A new type can then be added by implementing the contract, with no edits to the existing caller.',
    followUp:
      'What goes wrong when a subclass breaks the promises its base class makes?',
  },
  {
    id: 'connect-l4-memory-recursion',
    levelLabel: 'Level 4',
    topicIds: ['memory', 'recursion'],
    title: 'Where recursive calls and their objects live',
    prompt:
      'In a recursive function that builds a new list at every call, what lives on the stack, what lives on the heap, and which one runs out first as the recursion deepens?',
    concepts: [
      'stack holds call frames with locals and references',
      'heap holds the objects themselves',
      'reference is an address pointing into the heap',
      'deep recursion overflows the stack',
      'unreachable heap objects are reclaimed',
    ],
    modelAnswer:
      'Each recursive call gets a frame on the stack holding its local variables, including the reference to the list it built. The list object itself lives on the heap, and the reference in the frame is just the address where that object sits. As recursion deepens, frames pile up and the stack, which is comparatively small and fixed, overflows long before the heap fills. Heap objects that no live reference points to anymore are reclaimed by garbage collection or freed manually, depending on the language.',
    followUp:
      'Why does returning a reference to a local variable cause trouble in some languages?',
  },
  {
    id: 'connect-l5-sql-hash-map',
    levelLabel: 'Level 5',
    topicIds: ['sql', 'hash-map'],
    title: 'Indexes and hash joins in SQL',
    prompt:
      'A SQL query filtering and joining large tables is slow, so how do an index and a hash join each borrow the hash map idea, and what do they cost?',
    concepts: [
      'table scan checks every row',
      'index speeds lookups on a column',
      'hash join builds a hash table on one side',
      'probing the hash table is about O(1) per row',
      'indexes slow down writes and take space',
    ],
    modelAnswer:
      'Without help, the database scans every row to find matches, which is O(n) per lookup and far worse for a join. An index on the filtered column lets the database jump close to the matching rows instead of scanning, the same direct-access idea a hash map uses. A hash join builds a hash table on the smaller table keyed by the join column, then probes it once per row of the larger table, so matching is about O(1) per row after the build. The costs are extra disk space and slower inserts and updates, because every index must be maintained on each write.',
    followUp:
      'Why might the database ignore an index you created and scan the table anyway?',
  },
  {
    id: 'connect-l5-processes-operating-systems',
    levelLabel: 'Level 5',
    topicIds: ['processes-threads', 'operating-systems'],
    title: 'Processes, threads, and the operating system',
    prompt:
      'How does the operating system use processes and threads differently to run many programs at once, and what does each choice cost in isolation and sharing?',
    concepts: [
      'process has its own memory space',
      'threads share the memory of their process',
      'operating system schedules work onto the CPU',
      'process isolation contains crashes',
      'shared memory makes thread bugs harder',
    ],
    modelAnswer:
      'The operating system runs each program as a process with its own private memory space, and it schedules processes and their threads onto the CPU in time slices so everything appears to run at once. Threads inside one process share that process\'s memory, which makes sharing data cheap but lets one thread\'s bug corrupt another\'s data. A crashing process is contained by its isolation and cannot take other programs down with it. Processes are therefore safer but heavier to create and communicate between, while threads are lighter and riskier.',
    followUp:
      'Why does switching between processes usually cost more than switching between threads?',
  },
  {
    id: 'connect-l5-polymorphism-software-engineering',
    levelLabel: 'Level 5',
    topicIds: ['polymorphism', 'software-engineering'],
    title: 'Polymorphism as a design tool',
    prompt:
      'How does designing around a polymorphic interface make software easier to test and extend, compared with branching on a type field everywhere?',
    concepts: [
      'depend on an interface, not concrete types',
      'new behavior arrives as a new implementation',
      'branching on type spreads edits across the codebase',
      'fake implementations make unit tests easy',
      'design pattern names the recurring solution',
    ],
    modelAnswer:
      'When code depends on an interface rather than concrete types, new behavior arrives as a new implementation of that interface instead of edits scattered through existing code. Branching on a type field does the opposite, because every new type forces changes in every branch that checks it. Interfaces also make unit testing easier, since a test can substitute a small fake implementation for a database or network service. This is why so many design patterns are really named ways of arranging polymorphic interfaces.',
    followUp:
      'When is a simple conditional honestly better than introducing an interface?',
  },
  {
    id: 'connect-mft-automata-complexity',
    levelLabel: 'MFT',
    topicIds: ['automata', 'complexity-classes'],
    title: 'What machines can recognize, and what problems cost',
    prompt:
      'How do finite automata, pushdown automata, and Turing machines differ in power, and how is that question different from asking whether a problem is in P or NP?',
    concepts: [
      'finite automaton has states and no extra memory',
      'pushdown automaton adds a stack',
      'Turing machine adds an unbounded tape',
      'each step recognizes strictly more languages',
      'P and NP classify problems by solving and verifying time',
    ],
    modelAnswer:
      'A finite automaton has only its current state as memory, so it recognizes exactly the regular languages. A pushdown automaton adds a stack, which lets it recognize context-free languages such as balanced parentheses, and a Turing machine adds an unbounded tape, making it as powerful as any computer. Each step up recognizes strictly more languages, which proves some problems are beyond a weaker model entirely. P and NP ask a different question about problems a Turing machine can solve at all, namely whether solutions can be found, or only verified, in polynomial time.',
    followUp:
      'Why can no finite automaton recognize strings with equal numbers of two symbols?',
  },
  {
    id: 'connect-mft-networking-distributed',
    levelLabel: 'MFT',
    topicIds: ['networking', 'distributed-systems'],
    title: 'Why distributed systems are hard on a real network',
    prompt:
      'TCP already delivers messages reliably, so why is keeping replicated data consistent across machines still hard, and what does the CAP theorem force you to choose?',
    concepts: [
      'TCP reliability holds within one connection',
      'partial failure leaves some machines running',
      'network partition splits machines into groups',
      'replication copies data for availability',
      'CAP forces consistency or availability during a partition',
    ],
    modelAnswer:
      'TCP guarantees reliable, ordered delivery within a single connection between two machines, but it says nothing about what happens when a machine or a whole network segment fails. Distributed systems face partial failure, where some machines keep running while others are unreachable, and no machine can tell a crashed peer from a slow one. Replication copies data across machines for availability, but a network partition can split those copies into groups that cannot communicate. The CAP theorem says that during such a partition a system must choose consistency, refusing requests to avoid stale answers, or availability, answering with possibly stale data.',
    followUp:
      'Which side of that choice should a banking ledger make, and which should a social feed make?',
  },
  {
    id: 'connect-mft-relations-databases-deep',
    levelLabel: 'MFT',
    topicIds: ['relations-and-proofs', 'databases-deep'],
    title: 'Tables are relations',
    prompt:
      'How is a database table a mathematical relation, and how do keys and normalization use that idea to keep each fact stored once?',
    concepts: [
      'relation is a set of tuples over attributes',
      'primary key identifies one tuple',
      'foreign key references a key in another relation',
      'normalization removes repeated facts',
      'storing a fact once prevents update anomalies',
    ],
    modelAnswer:
      'A database table is a relation, meaning a set of tuples, or rows, where each tuple gives a value for every attribute, or column. A primary key is the attribute set whose values identify exactly one tuple, and a foreign key in one relation references the primary key of another to connect them. Normalization splits relations so that each fact is stored in exactly one place, removing the repeated copies that unnormalized tables carry. Storing each fact once prevents update anomalies, where changing one copy and missing another leaves the database contradicting itself.',
    followUp:
      'What do you give up when you normalize aggressively, and how do real systems buy it back?',
  },
  {
    id: 'connect-mft-programming-languages-automata',
    levelLabel: 'MFT',
    topicIds: ['programming-languages', 'automata'],
    title: 'Automata inside every compiler',
    prompt:
      'Where do finite automata and context-free grammars each show up when a programming language is compiled, and why does the grammar need more power than the automaton?',
    concepts: [
      'lexer splits source into tokens',
      'finite automaton recognizes token patterns',
      'parser checks structure against a grammar',
      'context-free grammar handles nested structure',
      'nesting needs a stack, which finite automata lack',
    ],
    modelAnswer:
      'Compiling starts with a lexer that splits source code into tokens such as names, numbers, and operators, and token patterns are regular, so a finite automaton recognizes them. A parser then checks that the tokens form a valid program according to the language grammar. That grammar is context-free because programs nest, with blocks inside blocks and expressions inside expressions, and matching nested structure requires remembering an unbounded number of open constructs. A finite automaton has no stack to remember them with, which is exactly the extra power the grammar and its parser bring.',
    followUp:
      'Which stage reports an error for a misspelled keyword, and which for a missing closing brace?',
  },
  {
    id: 'connect-mft-security-hash-map',
    levelLabel: 'MFT',
    topicIds: ['security-basics', 'hash-map'],
    title: 'Two jobs for hashing',
    prompt:
      'Hashing powers both hash map lookups and password storage, so what does each one need from its hash function, and why is a fast hash good for one and dangerous for the other?',
    concepts: [
      'hash map needs speed and even spread',
      'collisions only slow a hash map down',
      'password hashing must be one-way',
      'salt makes each stored hash unique',
      'slow hashing raises the cost of guessing',
    ],
    modelAnswer:
      'A hash map needs its hash function to be fast and to spread keys evenly across buckets, and a collision there only costs a little performance. Password storage needs the opposite properties, because the stored hash must be one-way so the original password cannot be recovered from it. A unique salt per password ensures identical passwords store different hashes and defeats precomputed lookup tables. Password hashing is deliberately slow, since every extra millisecond multiplies the cost of guessing millions of passwords, while that same slowness would ruin a hash map.',
    followUp:
      'Why is encrypting passwords, rather than hashing them, the wrong design?',
  },
  {
    id: 'connect-l2-sorting-intervals',
    levelLabel: 'Level 2',
    topicIds: ['sorting', 'intervals'],
    title: 'Sorting is what makes intervals easy',
    prompt:
      'Why does sorting intervals by start time turn merging them into a single sweep, and what does the total cost become?',
    concepts: [
      'sorting by start time makes overlaps neighbors',
      'each interval only checks the last kept block',
      'overlap means next start before current end',
      'merging keeps earlier start and later end',
      'sorting dominates at O(n log n)',
    ],
    modelAnswer:
      'Sorting intervals by start time lines them up so that any interval that could overlap the current block is the very next one to examine. The sweep keeps one open block and compares each new interval only against it, merging when the next start falls before the current end and closing the block otherwise. Merging keeps the earlier start and the later end, so the block always covers everything absorbed into it. The sweep itself is O(n), so the O(n log n) sort dominates the total cost.',
    followUp:
      'How does the same sort-then-sweep idea count how many meeting rooms a schedule needs?',
  },
  {
    id: 'connect-l4-bit-basics-data-representation',
    levelLabel: 'Level 4',
    topicIds: ['bit-basics', 'data-representation'],
    title: 'Masks meet two\'s complement',
    prompt:
      'How do masks and shifts interact with two\'s complement representation, so that checking a sign or clearing a flag is just one bit operation?',
    concepts: [
      'mask isolates one bit with AND',
      'sign bit is the most significant bit',
      'negative numbers flip bits and add one',
      'arithmetic right shift copies the sign bit',
      'flags pack many yes-or-no facts into one integer',
    ],
    modelAnswer:
      'A mask has a single bit set, so ANDing a value with the mask isolates that bit, ORing sets it, and ANDing with the inverted mask clears it. In two\'s complement the most significant bit is the sign bit, so testing the sign of a number is just masking that one position. Negatives are stored by flipping every bit and adding one, which is why one adder handles both addition and subtraction. An arithmetic right shift copies the sign bit into the vacated positions, preserving the sign while dividing by two, and together these moves let one integer carry a whole set of permission flags.',
    followUp:
      'Why does shifting a negative number right with a logical shift give a huge positive value instead?',
  },
  {
    id: 'connect-l5-concurrency-operating-systems',
    levelLabel: 'Level 5',
    topicIds: ['concurrency-and-scheduling', 'operating-systems'],
    title: 'Scheduling, locks, and deadlock',
    prompt:
      'How do the operating system\'s scheduler and a program\'s locks interact, so that a locking bug can freeze processes the scheduler is otherwise ready to run?',
    concepts: [
      'scheduler shares the CPU among ready processes',
      'blocked processes wait instead of running',
      'locks protect shared data with mutual exclusion',
      'deadlock is circular waiting on held locks',
      'consistent lock ordering prevents the cycle',
    ],
    modelAnswer:
      'The scheduler shares the CPU among processes that are ready to run, giving each a time slice before switching to the next. A process that tries to take a held lock is not ready, so it blocks and waits while the scheduler runs other work. Locks provide mutual exclusion over shared data, but if two processes each hold one lock and wait for the other\'s, the waiting forms a cycle and neither can ever become ready again, which is deadlock. Acquiring locks in one fixed global order everywhere prevents that cycle from forming.',
    followUp:
      'Why can a high-priority process waiting on a lock held by a low-priority process still be delayed by unrelated medium-priority work?',
  },
  {
    id: 'connect-mft-logic-sets-digital-logic',
    levelLabel: 'MFT',
    topicIds: ['logic-sets', 'digital-logic'],
    title: 'Truth tables become circuits',
    prompt:
      'How does a propositional logic truth table turn directly into a digital circuit, and how do Boolean laws shrink that circuit?',
    concepts: [
      'truth table lists every input combination',
      'AND OR and NOT gates mirror the connectives',
      'each row of the table is one input pattern',
      'De Morgan and absorption simplify expressions',
      'fewer gates means a smaller cheaper circuit',
    ],
    modelAnswer:
      'A truth table lists the output for every combination of inputs, and each logical connective has a matching gate, with AND, OR, and NOT gates computing exactly what the connectives mean. Wiring gates to mirror a logical expression therefore builds a circuit whose behavior is the truth table, one row per input pattern. Boolean algebra laws such as De Morgan\'s laws and absorption rewrite the expression into an equivalent shorter one. Every term removed is gates the circuit no longer needs, so the simplified circuit is smaller, cheaper, and faster.',
    followUp:
      'Why can any truth table at all be built from just NAND gates?',
  },
  {
    id: 'connect-mft-discrete-math-big-o',
    levelLabel: 'MFT',
    topicIds: ['discrete-math', 'big-o'],
    title: 'Counting work with summations',
    prompt:
      'How does a summation from discrete math turn into a Big O bound, as in adding up the work of nested loops?',
    concepts: [
      'summation adds the work of each iteration',
      'arithmetic series sums to about n squared over two',
      'Big O keeps the fastest-growing term',
      'constant factors and lower terms are dropped',
      'geometric series is dominated by its last term',
    ],
    modelAnswer:
      'Counting an algorithm\'s work often produces a summation, one term for the cost of each iteration. A loop whose inner work grows by one each time sums 1 plus 2 up to n, and the arithmetic series formula makes that about n squared over two. Big O keeps only the fastest-growing term and drops constant factors, so the bound is O(n squared). A geometric series behaves differently, since each term doubles the last and the final term dominates the sum, which is why halving loops come out logarithmic.',
    followUp:
      'Why does a loop that halves its input each time sum to O(n) total work instead of O(n log n)?',
  },
  {
    id: 'connect-mft-logic-sets-relations',
    levelLabel: 'MFT',
    topicIds: ['logic-sets', 'relations-and-proofs'],
    title: 'Relations are sets of pairs',
    prompt:
      'How is a relation built out of sets, and how do reflexive, symmetric, and transitive turn one kind of relation into a partition?',
    concepts: [
      'relation is a set of ordered pairs',
      'Cartesian product holds every possible pair',
      'reflexive symmetric and transitive define equivalence',
      'equivalence classes partition the set',
      'classes are disjoint and cover everything',
    ],
    modelAnswer:
      'A relation on a set is itself a set, namely a set of ordered pairs drawn from the Cartesian product of the set with itself. The relation holds between two elements exactly when their pair is in that set, which makes properties like reflexivity and symmetry statements about which pairs are present. A relation that is reflexive, symmetric, and transitive is an equivalence relation. Such a relation partitions the set into equivalence classes that are disjoint and cover every element, grouping together exactly the elements related to each other.',
    followUp:
      'Why does dropping transitivity break the partition, even if the relation stays reflexive and symmetric?',
  },

];

/** The connection chunks that belong to one level, in authored order. */
export function connectionChunksForLevel(
  levelLabel: string,
): ConnectionChunk[] {
  const wanted = levelLabel.trim().toLowerCase();
  return allConnectionChunks.filter(
    (chunk) => chunk.levelLabel.toLowerCase() === wanted,
  );
}
