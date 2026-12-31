/**
 * Solved examples for what the questions test but the short lessons
 * do not show. Shown under a topic's last lesson. The numbers differ
 * from the quiz on purpose: these teach the method, not the answers.
 */
export const mftExamples: Record<string, string> = {
'digital-logic': `### XOR and truth tables
**XOR** means "one or the other, not both": it gives 1 only when the two inputs differ. A **truth table** lists every input with its output.

| A | B | AND | OR | XOR |
| 0 | 0 | 0 | 0 | 0 |
| 0 | 1 | 0 | 1 | 1 |
| 1 | 0 | 0 | 1 | 1 |
| 1 | 1 | 1 | 1 | 0 |

### Adders
A **half adder** adds two bits. A **full adder** adds three: two bits plus the carry coming in. Add them as ordinary numbers, then write the total in binary: the right digit is the **sum**, the left is the **carry**.

\`0 + 1 + 1 = 2\`, which is \`10\`: sum 0, carry 1.

### Multiplexer
A **multiplexer** is a channel switch. The **select bits**, read as a binary number, pick which input comes out. With select bits \`01\` (the number 1), the output is \`I1\`.

### Simplifying
**De Morgan:** push the NOT inside and swap AND with OR. \`NOT (A OR B)\` works the same way as the AND law above.
**Absorption:** in \`B AND (B OR C)\`, C can never change the result, so it is just \`B\`.`,

'architecture': `### How long does a program take?
Time = instructions × cycles per instruction ÷ cycles per second. A **cycle** is one tick of the clock, and 1 GHz is 1 billion ticks a second.

6 billion instructions, 2 cycles each, 4 GHz: \`6 x 2 / 4 = 3\` seconds.

### Opcodes
The **opcode** is the part of an instruction naming the operation. With n bits you can name \`2^n\` operations: 3 bits name 8.

### Pipelines and hazards
A **pipeline** is an assembly line: while one instruction executes, the next is already being decoded. A **data hazard** is when an instruction needs a result that is not ready yet. Fix it by **forwarding** (hand the result straight across) or **stalling** (wait).

### Direct-mapped cache
Each block has exactly one line it may use: \`block mod number_of_lines\`. A **hit** means it is already there. With 2 lines, request blocks 1, 3, 1, 1:

| Block | Line | Result |
| 1 | 1 | miss, load 1 |
| 3 | 1 | miss, 3 replaces 1 |
| 1 | 1 | miss, 1 replaces 3 |
| 1 | 1 | **hit** |

### Average memory access time
Hit time + miss rate × miss penalty. The **miss penalty** is the extra wait after a miss. 2 ns, 5 percent, 60 ns: \`2 + 0.05 x 60 = 5 ns\`.`,

'logic-sets': `### When is "if P then Q" false?
Think of a promise: "if it rains, I bring an umbrella". It is broken only when it rains and there is no umbrella. So **P true, Q false** is the only false case. If the promise holds and P is true, then Q must be true. That rule is **modus ponens**.

### Saying "not" to "every"
The opposite of "every X did it" is "**at least one** X did not". The opposite of "some X did it" is "no X did".

### Set counting
With universe \`{a, b, c}\`, the **complement** of \`{a}\` is everything else: \`{b, c}\`.

| Question | Rule | Example |
| Size of a union | add, then subtract the overlap | 7 + 5 - 2 = 10 |
| Power set (all subsets) | 2 to the size | size 3 gives 8 |
| Cartesian product (all pairs) | multiply sizes | 3 and 2 give 6 |`,

'discrete-math': `### Does order matter?
**Order matters** (roles, rankings): multiply a shrinking list. Gold and silver among 5 runners: \`5 x 4 = 20\`.
**Order does not matter** (a team): then divide by the ways to reorder the team. 2 people from 5: \`20 / 2 = 10\`.
**Repeats allowed** (passwords): the choices never shrink. 3 letters from \`{a, b}\`: \`2 x 2 x 2 = 8\`.

### Pigeonhole
If items go into boxes, some box holds at least items ÷ boxes, **rounded up**. 10 socks, 3 drawers: \`10 / 3 = 3.33\`, so at least 4.

### The algebra in an induction step
Prove \`1 + 3 + 5 + ... + (2n-1) = n^2\`.
Assume it works for n. The next odd number is \`2n + 1\`, so add it to both sides: \`n^2 + 2n + 1\`, which is \`(n + 1)^2\`. That is the formula with n + 1.

### Tracing a sequence
\`b0 = 2\`, each next is three times the last minus 1. Write each one down: 2, 5, 14, 41. So \`b3 = 41\`.`,

'complexity-classes': `### What a reduction tells you
"A **reduces** to B" means: you can turn any A problem into a B problem quickly. So a fast solver for B also solves A. A is **no harder than** B.

It only travels that way. A fast B gives a fast A. A fast A says nothing about B.

### Two ways to ask
The **decision** version has a yes or no answer: "is there a route under 50 miles?" The **optimization** version asks for the best: "what is the shortest route?" NP and NP-complete are defined using yes or no questions.`,

'automata': `### Trace a machine
Keep one finger on the current state and move once per letter. This machine accepts strings ending in b, so only \`B\` accepts.

| State | on a | on b |
| A (start) | A | B |
| B | A | B |

Input \`abab\`: A, A, B, A, B. It ends in B, so **accepted**.

### Groups in regular expressions
\`*\` repeats whatever is just before it. \`ab*\` is one a then any number of b's. \`(ab)*\` repeats the whole pair: nothing, \`ab\`, \`abab\`.

### NFA and epsilon
A **nondeterministic** machine (NFA) may have several next states, and an **epsilon** move changes state without reading anything. This is convenient, but it recognizes exactly the same languages as a deterministic one.

### Context-free grammars
A **grammar** is a set of replacement rules. **Epsilon** means the empty string. Rules \`S -> (S)\` and \`S -> epsilon\`: start with S and replace it again and again.

\`S\`, then \`(S)\`, then \`((S))\`, then \`(())\`.

Every step adds one on each side, so the counts always match. A finite machine cannot do that.`,

'operating-systems': `### Waiting time
**Waiting** = time spent ready but not running. **Burst** is how long a job needs. Jobs of 5, 1, 2 arriving together:

| Policy | Order | Each one waits | Average |
| First come first served | 5, 1, 2 | 0, 5, 6 | 11/3 |
| Shortest job first | 1, 2, 5 | 0, 1, 3 | 4/3 |

### Shortest remaining time first
Whenever a job arrives, run whichever has the least left. X (needs 5) starts at 0. Y (needs 2) arrives at 1. X has 4 left, so Y takes over and finishes at 3, then X finishes at 7.

### Page replacement
**FIFO** throws out the page loaded longest ago. **LRU** throws out the page **used** longest ago. A **fault** is a page that was not there. 2 frames, pages 7, 8, 7, 9, 7:

| Page | FIFO holds | LRU holds |
| 7 | 7 fault | 7 fault |
| 8 | 7 8 fault | 7 8 fault |
| 7 | 7 8 | 7 8 |
| 9 | 8 9 fault | 7 9 fault |
| 7 | 9 7 fault | 7 9 |

FIFO has 4 faults, LRU has 3.

### Page offset
An address splits into **page number** (which page) and **offset** (where inside it). A page of \`2^n\` bytes needs n offset bits: 1 KB is \`2^10\`, so 10 bits.`,

'networking': `### Usable addresses in a subnet
An IPv4 address is 32 bits. \`/n\` means n bits name the network. The rest name hosts, and 2 are reserved. So \`/28\` leaves 4 bits: \`16 - 2 = 14\` hosts.

### Opening a TCP connection
The **three-way handshake**: client says **SYN** ("can we talk?"), server says **SYN-ACK** ("yes, can you hear me?"), client says **ACK** ("yes").

### Layers
Each layer wraps the data in its own envelope, from the inside out: **transport** (TCP, reliable delivery), then **network** (IP, routing between networks), then **link** (the next hop).

### Longest prefix wins
A router picks the matching entry with the **most** network bits, because it is the most specific. For \`192.168.5.9\`, entry \`192.168.5.0/24\` beats \`192.168.0.0/16\`.

### Acknowledgment numbers
An ACK names the **next byte expected**. Send 200 bytes starting at 500 (bytes 500 to 699), and the reply is ACK 700.`,

'databases-deep': `### Normal forms
The **key** is what identifies a row. Every other column should depend on the key, the whole key, and nothing but the key.

| Problem | Example | Breaks |
| Depends on part of a two-column key | key (student, course), but student_name needs only student | 2nd normal form |
| Depends on a non-key column | key book_id, but author_city depends on author_id | 3rd normal form |

### Transaction anomalies
| Name | What T1 sees | Stopped by |
| Dirty read | data T2 has not committed | read committed |
| Non-repeatable read | the same row changed between two reads | repeatable read |
| Phantom read | new rows appear in the same search | serializable |

### Why B-trees
Reading disk is slow. A **B-tree** node holds many keys and has many children (large **fanout**), so the tree is very short and a search reads few pages.`,

'software-engineering': `### Testing words
| Word | Meaning |
| Regression testing | rerun old tests to check nothing broke |
| Acceptance testing | the customer decides whether to accept it |
| Test-driven development | write a failing test, make it pass, tidy up |
| Static analysis | inspect code without running it |
| Continuous integration | automatically build and test every change, and stop at a failure |

**Boundary values:** bugs hide at edges, so test just outside and on each end. For 10 to 20: 9, 10, 20, 21.

### Design words
**Cohesion** is how focused one module is (want high). **Coupling** is how much modules depend on each other (want low).
**Composition** is a part that dies with its owner, like rooms in a house.
**Observer:** listeners sign up, and the source notifies them all when it changes.
A **functional** requirement says what it does. A **nonfunctional** one says how well: speed, security, uptime.

### Cyclomatic complexity
Count the decisions (\`if\`, \`while\`, \`for\`) and add 1. It is the number of independent paths. One \`while\` with an \`if\` inside gives 3.

### Waterfall's risk
Testing comes last, so a misunderstood requirement is found late, when it costs the most to fix.`,

'programming-languages': `### Lexical scope
A function looks for a name **where it was written**, not where it was called.

\`\`\`
n = 10
def show():
    return n
def other():
    n = 99
    return show()
print(other())    # 10
\`\`\`

\`show\` was written next to \`n = 10\`, so the 99 inside \`other\` is invisible to it.

### Closures
A **closure** is a function that keeps the variables around where it was made, even after that outer function has returned.

### Bytecode
Java and Python first turn source into **bytecode**, a halfway language. A **virtual machine** then runs it on whatever computer you have.`,

'relations-and-proofs': `### Check a relation written as pairs
On \`{1, 2}\` with pairs \`(1,1), (2,2), (1,2)\`:

| Property | Question | Here |
| Reflexive | is every (x,x) there? | yes |
| Symmetric | is every pair also reversed? | no, (2,1) is missing |
| Transitive | do (a,b) and (b,c) always give (a,c)? | yes |

### Injective and surjective
**Injective** (one-to-one): no output used twice. **Surjective** (onto): no output left unused. A function from m things to n things has \`n^m\` possibilities, and cannot be injective if m is bigger than n.

### Remainder classes
"Same remainder when divided by 4" makes one class per remainder: 0, 1, 2, 3.

### Disproving "for every"
One **counterexample** is enough. "Every prime is odd" falls to 2.`,

'probability-and-number-theory': `### Euclid's algorithm
To find the **gcd** (biggest number dividing both), replace the bigger with the remainder until it is 0.

\`gcd(30, 12)\`: \`30 mod 12 = 6\`, then \`12 mod 6 = 0\`, so the gcd is 6.

### Inverse and cycles
The **inverse** of 2 modulo 5 is the x with \`2x mod 5 = 1\`. Just try: \`x = 3\`.
Powers of 3 modulo 5 cycle 3, 4, 2, 1. For the 6th power, \`6 mod 4 = 2\`, so take the 2nd: 4.

### Exactly k heads
Count the matching outcomes over all outcomes. Exactly one head in 2 flips: HT and TH, so 2 out of 4.

### Positive test: are you sick?
Use real counts. 100 people, 5 sick, 4 of them test positive, and 19 healthy people also test positive.
Positives = \`4 + 19 = 23\`. Chance of sick given positive = \`4 / 23\`, about 17 percent. Healthy people outnumber sick ones, so false alarms pile up.`,

'data-representation': `### Two's complement, step by step
To write -3 in 8 bits: write 3 as \`00000011\`, flip to \`11111100\`, add one: \`11111101\`.

**Sign extension:** to widen it, copy the leftmost bit: \`11111111 11111101\`.
**Overflow:** 8 signed bits hold -128 to 127. Going past one end wraps to the other: \`-128 - 1\` becomes 127.

### Hex and fractions
\`0x1B\` = 1 × 16 + 11 = 27. After the point, places are 1/2, 1/4, 1/8. So binary \`0.11\` = 0.75.

### UTF-8
Common English characters take 1 byte and rarer ones take up to 4, which saves space and still covers everything.`,

'concurrency-and-scheduling': `### Draw the timeline
**Round robin**, time slice (**quantum**) 2. P needs 4, Q needs 1:

| Time | Runs | Note |
| 0 to 2 | P | 2 left |
| 2 to 3 | Q | done at 3 |
| 3 to 5 | P | done at 5 |

With arrivals, **waiting** = start time - arrival time. A job that arrives at 1 and starts at 4 waited 3.
**Starvation** is waiting forever. **Aging** fixes it by raising priority the longer you wait.

### Semaphores
A **semaphore** is a box of tickets. Waiting takes one (or blocks if none), signalling returns one. In a **bounded buffer**, \`empty\` counts free slots and \`full\` counts items. A consumer facing an empty buffer blocks on \`full\`.

### Preventing deadlock
If everyone takes locks in the same order (A before B), no circle of waiting can form.`,

'distributed-systems': `### Quorums
With **N** copies, a write waits for **W** of them and a read asks **R**. If \`R + W > N\`, at least one copy you read has the latest write. N = 5, W = 3, R = 3 works. W = 2, R = 2 does not.

### Byzantine faults
A crashed machine is silent. A **Byzantine** machine keeps talking but lies or contradicts itself, which is much harder to handle.`,

'security-basics': `### SQL injection
If code glues user text into a query, typed text can become a command. A **parameterized query** sends the text separately, so it is only ever data.

### Signatures
Sign with your **private** key, and anyone checks with your **public** key. Success shows it came from you and was not altered. It does not hide the message.

### Rainbow tables
A **rainbow table** is a precomputed list of hashes for common passwords. A random **salt** makes that list useless.`,

'intelligent-systems': `### Precision and recall
| Word | Meaning |
| True positive | flagged, and really is |
| False positive | flagged, but is not |
| False negative | missed one |

**Precision** = of those flagged, how many were right: \`TP / (TP + FP)\`.
**Recall** = of the real ones, how many were found: \`TP / (TP + FN)\`.

30 true, 10 false positive, 20 missed: precision \`30/40 = 75%\`, recall \`30/50 = 60%\`.`,

'hci-graphics-ethics': `### Two rules worth knowing
**Fitts's law:** bigger and closer targets are faster to hit.
**Error prevention:** keep dangerous buttons away from common ones, make them look different, and ask before destroying.

### Counting colors
n bits give \`2^n\` values. 4 bits each for red, green and blue is 12 bits: \`2^12 = 4096\` colors.`,

'trees': `### Counting nodes
**Height** counts edges on the longest path down. A **perfect** tree (every level full) of height h has \`2^(h+1) - 1\` nodes: height 2 has 7.
A **complete** tree fills level by level, left to right. In a **full** tree every node has 0 or 2 children, so internal nodes = leaves - 1.

### Is it a valid search tree?
Every value must respect **all** its ancestors, not just its parent. Under root 20, nothing on the right side may be below 20.

### Deleting a node with two children
Replace it with its **in-order successor**: go one step right, then left as far as you can. That is the next bigger value.`,

'graphs': `### Degree
The **degree** is how many edges touch a node. Every edge has two ends, so **edges = sum of degrees ÷ 2**. Degrees 1, 2, 1 mean 2 edges.
In a directed graph, **indegree** counts arrows in and **outdegree** arrows out.

### Complete and bipartite
**Complete** (everyone linked to everyone): \`n x (n - 1) / 2\` edges. 4 nodes: 6.
**Bipartite:** you can color nodes two colors with no edge joining the same color. A triangle cannot be. A square can.

### Cheapest route
Try each route and add the weights. P-Q 1, Q-R 2, P-R 6: going through Q costs 3, which beats 6.`,

'advanced-data-structures': `### A heap in an array
The node at position i has its parent at \`(i - 1) // 2\` and children at \`2i + 1\` and \`2i + 2\`.

**Insert** 9 into max-heap \`[8, 5, 6]\`: add at the end \`[8, 5, 6, 9]\`, swap with parent 5 to get \`[8, 9, 6, 5]\`, swap with 8 to get \`[9, 8, 6, 5]\`.

**Remove the max** from \`[9, 8, 6, 5]\`: move the last to the top \`[5, 8, 6]\`, swap with the bigger child: \`[8, 5, 6]\`.

### Balance factor
Left height minus right height. AVL allows -1, 0 or 1. Anything else needs a rotation.`,

'sorting': `### Partition, step by step
Last item is the **pivot**. Keep a marker for where the next small item goes. \`[4, 9, 1, 3]\`, pivot 3:

| Look at | Smaller than 3? | List |
| 4 | no | 4 9 1 3 |
| 9 | no | 4 9 1 3 |
| 1 | yes, swap to front | 1 9 4 3 |
| end | put pivot after the small ones | 1 3 4 9 |

### One pass of each
**Selection:** swap the smallest to the front. **Insertion:** slide each next item left into the sorted part.

### Merge comparisons
Merging \`[2, 7]\` and \`[5, 6]\`: compare 2 and 5, 7 and 5, 7 and 6. That is 3, then 7 is copied free.

### Sorting without comparing
**Counting sort** counts how often each value appears, so the \`n log n\` limit for comparison sorts does not apply.`,

'algorithm-strategies': `### Picking the most meetings
To fit the most non-overlapping meetings, always take the one that **ends first**, because it leaves the most room. From 1-4, 2-3, 3-5: take 2-3, then 3-5.

### Match problem to strategy
| Clue | Strategy |
| fewest steps, every step equal | breadth-first search |
| try, and undo at a dead end | backtracking |
| same smaller problem repeats | dynamic programming |
| pieces never overlap | divide and conquer |`,

'graph-algorithms': `### Dijkstra in a table
Edges: S-A 4, S-B 1, B-A 2. Write the best known cost, and settle the cheapest each time.

| Settle | cost to A | cost to B |
| S (0) | 4 | 1 |
| B (1) | 3, via B | 1 |
| A (3) | 3 | 1 |

### Prim
Grow from one node, always adding the cheapest edge that reaches a **new** node. Add up those weights.

### Topological order and negative edges
List a node only after everything pointing into it. **Bellman-Ford** handles negative edges, which Dijkstra cannot.`,

'dynamic-programming': `### Coin table
Coins 1 and 3. Fewest coins for each amount = 1 + the best of "amount minus a coin".

| Amount | 0 | 1 | 2 | 3 | 4 |
| Coins | 0 | 1 | 2 | 1 | 2 |

### Knapsack
Items (weight, value): (1, 2) and (3, 5), bag holds 4. For each item, at each capacity, take the better of **skip it** or **its value plus the best for the room left**.

| Capacity | 0 | 1 | 2 | 3 | 4 |
| first item | 0 | 2 | 2 | 2 | 2 |
| both items | 0 | 2 | 2 | 5 | 7 |

### Longest common subsequence
Letters in the same order, gaps allowed. For "cat" and "cut" it is "ct", length 2. In the table, a matching letter adds 1 to the diagonal, otherwise copy the bigger of above or left.`,

'memory': `### Two classic bugs
A **dangling pointer** still points at memory you already freed, which may now hold something else.
A **memory leak** is memory never freed.

### Why cycles fool reference counting
**Reference counting** frees an object when nothing points to it. If A points to B and B points to A, both counts stay 1 forever. A **tracing** collector starts from your variables (the **roots**), never reaches A or B, and frees both.`,

'sql': `### Counting join rows
An inner join gives one row per **matching pair**. A **left join** also keeps unmatched left rows, filled with null. Customers Ana, Bo; Ana has 3 orders: inner gives 3 rows, left gives 4.

### Null counting
\`COUNT(*)\` counts rows. \`COUNT(col)\` skips nulls. For values 5, NULL: 2 and 1.

### The order a query runs
FROM, WHERE, GROUP BY, HAVING, SELECT, ORDER BY.

### Self-join and rollback
A **self-join** matches a table with itself, such as employees to their managers. Someone with no manager matches nothing.
Until you **commit**, a change can be undone with a **rollback**, even an UPDATE with no WHERE.`,

'processes-threads': `### Switching and forking
To pause a process, the system saves its **registers**, including the **program counter** (the next instruction), so it can resume.
\`fork()\` copies the process. Everything **after** the fork runs twice, once in each.
A process goes running, then waiting (for disk), then ready, then running again.

### The lost update
Two threads each add 1 to x = 7. Both read 7, both write 8. One update is lost. With a lock the answer is 9.`,

'ets-test-craft': `### Floor, ceiling and sums
**Floor** rounds down and **ceiling** rounds up: floor of 5.9 is 5, ceiling of 5.1 is 6.
A **summation** is a loop that adds. The sum of \`2i\` for i from 1 to 3 is \`2 + 4 + 6 = 12\`.`,
};
