import type { Question } from '../lib/types';

/**
 * Extra ETS-style practice questions, keyed by existing topic id.
 *
 * The Question type carries no diagram field, so diagram-style items
 * (trees, automata, heaps, graphs, page tables) describe the figure
 * in text: node values, edges, states, and transitions are spelled
 * out in the prompt so the item is answerable exactly as rendered.
 * Pseudocode uses the house dialect: the arrow means assignment,
 * code sits in fenced blocks between the prompt and the question,
 * every fenced explanation translates the code in plain English
 * line by line and names the idiom, and every explanation says why
 * the answer is right and why the most tempting wrong choice is
 * wrong. Choice lengths are balanced so the correct choice is not
 * usually the longest one.
 */
export const extraQuestions: Record<string, Question[]> = {
  "hash-map": [
    {
      q: "A hash table has 11 buckets and uses chaining. The hash function is `h(k) = k mod 11`. Keys 14, 25, and 36 are inserted. What is in bucket 3 afterward?",
      choices: [
        "Only key 14, because later collisions are rejected",
        "All three keys, chained together in bucket 3",
        "Keys 14 and 25, while 36 goes to bucket 4",
        "One key in each of buckets 3, 4, and 5",
      ],
      answer: 1,
      explanation: "Each key hashes to the same bucket because 14 mod 11, 25 mod 11, and 36 mod 11 are all equal to 3. With chaining, colliding keys are stored together in that bucket rather than rejected, so bucket 3 holds a chain of all three keys.",
    },
    {
      q: "Trace this code.\n\n```\nseen = set()\nfor x in [4, 4, 7, 4, 7]:\n    seen.add(x)\nprint(len(seen))\n```\n\nWhat prints?",
      choices: [
        "2",
        "5, one for each addition that was attempted",
        "3",
        "4",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `seen = set()` creates an empty set, the `for` line takes each value from the list one at a time and calls it `x`, and `seen.add(x)` inserts that value into the set. Finally `print(len(seen))` prints how many distinct values the set holds. This is the deduplication idiom: a set stores each distinct value only once, so adding 4 three times and 7 twice still leaves just {4, 7}. The size is 2, not 5, which counts the addition attempts instead of the distinct values kept.",
    },
    {
      q: "A hash table lookup is usually described as average-case O(1). What is the worst case when every key hashes to the same bucket and chaining is used?",
      choices: [
        "O(1), because hashing guarantees constant-time lookup no matter how the keys are distributed",
        "O(log n), because the chain in the crowded bucket is searched like a balanced binary tree",
        "O(n squared), because every bucket in the table is scanned during a single lookup operation",
        "O(n), because the lookup may scan a chain of all n keys",
      ],
      answer: 3,
      explanation: "Average-case O(1) assumes keys spread across buckets so chains stay short. If all n keys collide into one bucket, that bucket holds a chain of length n and a lookup may compare against every key in it, which is O(n), so hashing does not guarantee constant time.",
    },
    {
      q: "Why does a hash table resize and rehash its entries when the load factor grows past a threshold?",
      choices: [
        "To sort the keys into alphabetical order so that lookups can binary-search within each bucket",
        "To remove duplicate keys that accumulated in the table while the load factor was allowed to grow",
        "To spread entries over more buckets so chains stay short",
        "To convert the table into a balanced binary tree keyed by the hash values of its entries",
      ],
      answer: 2,
      explanation: "A high load factor means many entries per bucket, which makes chains long and lookups slow. Resizing to more buckets and rehashing spreads the same entries thinner, restoring short chains, and it does not sort keys or remove duplicates.",
    },
    {
      q: "Trace this code.\n\n```\nprices = {\"a\": 2}\nprices[\"a\"] = prices[\"a\"] * 3\nprices[\"b\"] = 5\nprint(prices[\"a\"] + prices[\"b\"])\n```\n\nWhat prints?",
      choices: [
        "7",
        "10",
        "11",
        "13",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `prices = {\"a\": 2}` creates a map storing 2 under the key \"a\". The next line reads the value under \"a\", multiplies it by 3, and stores the result, 6, back under the same key, replacing the old value. Then `prices[\"b\"] = 5` adds a second entry, and the last line prints the two stored values added together. This is the map update idiom, where assigning to an existing key overwrites it. The printed sum is 6 + 5 = 11, not 7, which would wrongly reuse the original 2.",
    },
  ],
  "linked-list": [
    {
      q: "A singly linked list is 8 -> 3 -> 6 -> null, and `node3` references the node holding 3. A new node holds 4 and must be inserted immediately after 3. Which order of assignments is correct?",
      choices: [
        "node3.next = newNode, then newNode.next = node3.next",
        "newNode.next = node3, then node3.next = newNode",
        "head = newNode, then newNode.next = node3",
        "newNode.next = node3.next, then node3.next = newNode",
      ],
      answer: 3,
      explanation: "The new node must first capture the reference to 6 through node3.next, and only then can node3.next be redirected to the new node. Reversing the order overwrites node3.next before it is saved, so the reference to 6 is lost and the new node would point to itself.",
    },
    {
      q: "Trace this code, where `head` points to the list 4 -> 9 -> 1 -> null.\n\n```\ntotal = 0\ncur = head\nwhile cur is not null:\n    total = total + cur.value\n    cur = cur.next\nprint(total)\n```\n\nWhat prints?",
      choices: [
        "14",
        "13",
        "9",
        "4",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `total = 0` starts a running sum at zero, and `cur = head` makes `cur` point at the first node. The `while` line repeats the indented lines as long as `cur` is not null: add the current node's value into `total`, then move `cur` to the next node. When `cur` becomes null the walk is finished and the total prints. This is the linked-list traversal idiom, following `next` pointers one node at a time. The values added are 4, 9, and 1, giving 14; stopping after the second node would give the tempting 13.",
    },
    {
      q: "A singly linked list is accessed only through its head reference, with no tail pointer. Which operation is O(1)?",
      choices: [
        "Reading the value at index k",
        "Deleting the head node",
        "Appending a node at the tail",
        "Searching for a given value",
      ],
      answer: 1,
      explanation: "Deleting the head only requires moving the head reference to the second node, which is constant work. Reading by index, appending at the tail, and searching all require walking node by node from the head, so they take time proportional to the distance walked.",
    },
    {
      q: "What does a doubly linked list gain, and what does it pay, compared with a singly linked list?",
      choices: [
        "It gains O(1) access by index, like an array, at the cost of slower insertion in the middle of the list",
        "It uses less memory per node than a singly linked list, at the cost of slower traversal in both directions",
        "It stays sorted automatically as nodes are inserted, at the cost of an extra pointer stored in every node",
        "It can traverse backward and delete a known node directly, at the cost of an extra pointer per node",
      ],
      answer: 3,
      explanation: "Each node in a doubly linked list stores a previous pointer as well as a next pointer, which allows backward traversal and unlinking a node you already reference. That extra pointer costs memory, and it does not provide index-based access the way an array does.",
    },
  ],
  "stacks-queues": [
    {
      q: "Trace this stack, starting empty.\n\n```\npush 5\npush 8\npop\npush 2\n```\n\nWhat is on top, and how many items does the stack hold?",
      choices: [
        "Top is 8, and the stack holds 3 items",
        "Top is 2, and the stack holds 2 items",
        "Top is 5, and the stack holds 2 items",
        "Top is 2, and the stack holds 3 items",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `push 5` puts 5 on the empty stack, `push 8` puts 8 on top of it, `pop` removes and discards that top item, 8, and `push 2` puts 2 on top of what remains. A stack is last-in, first-out, so the pop always takes the most recently pushed item, never the oldest one. At the end the stack holds 5 with 2 on top of it, which is 2 items. Answering 3 items wrongly counts the popped 8 as if it were still there.",
    },
    {
      q: "Trace this queue, starting empty.\n\n```\nenqueue 3\nenqueue 5\ndequeue\nenqueue 7\n```\n\nWhat is at the front, and in what order will the remaining items leave?",
      choices: [
        "Front is 5, and the items leave in the order 5, then 7",
        "Front is 3, and the items leave in the order 3, then 7",
        "Front is 7, and the items leave in the order 7, then 5",
        "Front is 5, and the items leave in the order 7, then 5",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `enqueue 3` adds 3 to the back of the empty queue, `enqueue 5` adds 5 behind it, `dequeue` removes the item at the front, which is 3 because it arrived first, and `enqueue 7` adds 7 behind the remaining 5. A queue is first-in, first-out, the opposite discipline from a stack. So 5 is now at the front and leaves before 7. The tempting stack-style answer, where 7 leaves first because it arrived last, reverses the order a queue guarantees.",
    },
    {
      q: "A postfix expression is evaluated with a stack: push each number, and for an operator pop two values, apply it, and push the result. What is the value of `3 4 + 5 *`?",
      choices: [
        "23, as if multiplication bound tighter than addition",
        "27",
        "35",
        "60",
      ],
      answer: 2,
      explanation: "Pushing 3 and 4 and then applying + pops both and pushes 7. Pushing 5 and applying * then computes 7 times 5, which is 35, whereas reading the symbols left to right as ordinary infix would give a different and incorrect grouping.",
    },
    {
      q: "A stack is used to check bracket matching by pushing each opening bracket and requiring each closing bracket to match the top. Why is the string `([)]` rejected?",
      choices: [
        "The string has more opening brackets than closing brackets, so one opener is left unmatched at the end",
        "The closing parenthesis arrives while [ is on top of the stack, so it does not match",
        "Stacks cannot store square brackets, only parentheses, so the [ is dropped when it is pushed",
        "The final ] has no matching opening bracket anywhere in the string, because the [ was already closed",
      ],
      answer: 1,
      explanation: "After pushing ( and then [, the top of the stack is [, so the next closing bracket must be ] to be valid. The ) that appears instead does not match [, which means the brackets cross rather than nest, even though the counts of each kind are equal.",
    },
    {
      q: "A queue is built from two stacks: enqueue pushes onto an inbox stack, and dequeue pops from an outbox stack, refilling the outbox by moving everything from the inbox when the outbox is empty. Values 1, 2, 3 are enqueued, then one dequeue happens, then 4 is enqueued, then a dequeue happens. What do the two dequeues return?",
      choices: [
        "1, then 2",
        "3, then 4",
        "1, then 4",
        "3, then 2",
      ],
      answer: 0,
      explanation: "The first dequeue empties the inbox into the outbox, reversing 1, 2, 3 so that 1 is on top and is returned. The value 4 goes onto the inbox and does not jump ahead of the 2 and 3 still waiting in the outbox, so the second dequeue returns 2.",
    },
  ],
  "trees": [
    {
      q: "Values are inserted into an initially empty binary search tree in the order 20, 10, 30, 25, 27. What is the height of the resulting tree, measured in edges from the root to the deepest leaf?",
      choices: [
        "2",
        "4, counting nodes on the deepest path instead of edges",
        "5",
        "3",
      ],
      answer: 3,
      explanation: "The root is 20, 30 goes to its right, 25 goes left of 30, and 27 goes right of 25, forming the path 20 to 30 to 25 to 27. That path has 3 edges, so the height is 3, and counting nodes on the path instead of edges would give the wrong value of 4.",
    },
    {
      q: "A binary tree has root 10, left child 5, and right child 15, and the node 5 has a right child 12. Is this a valid binary search tree?",
      choices: [
        "Yes, because 12 is greater than its parent 5, which is the only comparison a search tree requires",
        "Yes, because every parent in the tree is smaller than its right child and larger than its left",
        "No, because 12 is in the left subtree of 10 but is greater than 10",
        "No, because the node 15 has no children and a search tree must be complete",
      ],
      answer: 2,
      explanation: "In a binary search tree every value in the left subtree of 10 must be smaller than 10, not merely larger than its immediate parent. The value 12 satisfies the comparison against 5 but violates the bound set by the root, so the tree is invalid even though each parent-child pair looks locally correct.",
    },
    {
      q: "A complete binary tree contains 10 nodes. What is its height in edges?",
      choices: [
        "4",
        "2",
        "3",
        "9",
      ],
      answer: 2,
      explanation: "A complete binary tree fills levels left to right, so 10 nodes occupy levels holding 1, 2, 4, and then 3 nodes. That is four levels, which means the deepest node is 3 edges below the root, so the height is 3 rather than the number of levels.",
    },
    {
      q: "A perfect binary tree has height 3, measured in edges from the root to the leaves. How many nodes does it contain in total?",
      choices: [
        "7",
        "8, counting only the leaves on the bottom level",
        "12",
        "15",
      ],
      answer: 3,
      explanation: "A perfect tree of height 3 has levels of 1, 2, 4, and 8 nodes, which sum to 15. The value 8 counts only the leaves on the bottom level, and 7 would be the total for a perfect tree of height 2.",
    },
    {
      q: "A binary search tree diagram has root 8, left child 3 with children 1 and 6, and right child 10. In what order does an in-order traversal visit the nodes?",
      choices: [
        "8, 3, 1, 6, 10, visiting each node before its children",
        "1, 6, 3, 10, 8, visiting each node after its children",
        "1, 3, 6, 8, 10, in sorted order",
        "8, 3, 10, 1, 6, level by level from the root",
      ],
      answer: 2,
      explanation: "In-order traversal visits the left subtree, then the node, then the right subtree. On a binary search tree that yields sorted order: 1, 3, 6, 8, 10, unlike pre-order, post-order, or level order.",
    },
    {
      q: "A binary search tree has root 20, left child 10, and right child 30, where 30 has left child 25 and right child 40, and 25 has left child 22. Deleting 20 by replacing it with its in-order successor uses which value?",
      choices: [
        "25, the left child of the right child of the root",
        "30, the right child of the root itself",
        "10, the largest value in the left subtree",
        "22, the smallest value in the right subtree",
      ],
      answer: 3,
      explanation: "The in-order successor is the smallest value greater than 20, found by going right once then left as far as possible. That path reaches 22, and copying it to the root keeps the search-tree ordering valid.",
    },
  ],
  "tree-traversals": [
    {
      q: "A binary tree has root M, left child F, and right child T, and F has left child B and right child H. What is the preorder traversal?",
      choices: [
        "M, F, B, H, T",
        "B, F, H, M, T",
        "B, H, F, T, M",
        "M, T, F, H, B",
      ],
      answer: 0,
      explanation: "Preorder visits a node before its subtrees, so it starts with the root M, then walks the left subtree as F, B, H, and finishes with the right child T. The sequence B, F, H, M, T is the inorder traversal, which visits the root between its subtrees instead.",
    },
    {
      q: "A binary tree has root 8, left child 3, and right child 10, and 3 has left child 1 and right child 6. What is the postorder traversal?",
      choices: [
        "8, 3, 1, 6, 10",
        "1, 6, 3, 10, 8",
        "1, 3, 6, 8, 10",
        "6, 1, 3, 10, 8",
      ],
      answer: 1,
      explanation: "Postorder visits both subtrees before the node itself, so the left subtree yields 1, 6, 3, then the right subtree yields 10, and the root 8 comes last. Starting with 8 would be preorder, and placing 8 in the middle would be inorder.",
    },
    {
      q: "A tree has root A with children B and C, B has children D and E, and C has child F. What order does a breadth-first traversal visit the nodes in?",
      choices: [
        "A, B, D, E, C, F",
        "A, C, B, F, E, D",
        "D, E, B, F, C, A",
        "A, B, C, D, E, F",
      ],
      answer: 3,
      explanation: "Breadth-first search finishes one level before starting the next, so it visits A, then B and C, then D, E, and F. The order A, B, D, E, C, F dives down the left branch first, which is depth-first behavior rather than level order.",
    },
    {
      q: "An iterative depth-first preorder traversal uses a stack. When a node is popped and visited, its children are pushed so that the left child is visited before the right child. In what order are the children pushed?",
      choices: [
        "Left child first, then right child",
        "Right child first, then left child",
        "Both children at once, in either order",
        "Only the left child; the right child is handled by recursion",
      ],
      answer: 1,
      explanation: "A stack returns the most recently pushed item first, so pushing the right child before the left child leaves the left child on top to be visited next. Pushing the left child first would bury it under the right child and produce a right-to-left traversal instead.",
    },
  ],
  "graphs": [
    {
      q: "An undirected graph has five vertices with degrees 2, 3, 3, 2, and 2. How many edges does the graph have?",
      choices: [
        "6",
        "12",
        "5",
        "7",
      ],
      answer: 0,
      explanation: "Every edge contributes 1 to the degree of each of its two endpoints, so the degrees sum to twice the number of edges. The degrees sum to 12, which means there are 6 edges, and answering 12 forgets to divide by two.",
    },
    {
      q: "A directed graph has edges A -> B, A -> C, B -> C, and C -> A. What are the indegree and outdegree of C?",
      choices: [
        "Indegree 1 and outdegree 2",
        "Indegree 2 and outdegree 2",
        "Indegree 2 and outdegree 1",
        "Indegree 3 and outdegree 1",
      ],
      answer: 2,
      explanation: "Two edges point into C, namely A -> C and B -> C, so its indegree is 2. Only one edge leaves C, namely C -> A, so its outdegree is 1, and swapping the two counts confuses incoming edges with outgoing ones.",
    },
    {
      q: "A complete graph on 6 vertices has an edge between every pair of vertices. How many edges does it have?",
      choices: [
        "30, counting each pair of vertices in both orders",
        "15",
        "36",
        "12",
      ],
      answer: 1,
      explanation: "Each of the 6 vertices pairs with 5 others, giving 30 counted pairs, but each edge is counted twice in that product. Dividing by two gives 15 edges, which is the number of ways to choose 2 vertices from 6.",
    },
    {
      q: "A graph is bipartite if its vertices can be split into two groups so that every edge connects vertices from different groups. Which of these graphs is bipartite?",
      choices: [
        "A cycle of length 4",
        "A cycle of length 5",
        "A triangle with a pendant vertex attached",
        "A complete graph on 4 vertices",
      ],
      answer: 0,
      explanation: "Alternating the two groups around a cycle of length 4 returns to the start consistently, so it is bipartite. An odd cycle such as a cycle of length 5 or a triangle forces two adjacent vertices into the same group, which breaks the condition.",
    },
    {
      q: "An undirected graph has adjacency lists A: B, C and B: A, D and C: A, D and D: B, C. Breadth-first search starts at A and visits neighbors in alphabetical order. In what order are vertices first visited?",
      choices: [
        "A, then B, then C, then D",
        "A, then B, then D, then C, diving deep first",
        "A, then C, then D, then B, following the last neighbor",
        "A, then D, then B, then C, jumping to the farthest vertex",
      ],
      answer: 0,
      explanation: "BFS queues A's neighbors B and C before exploring either, so both are visited before D, which is discovered from B. That level-by-level order is A, B, C, D, while A, B, D, C would be depth-first.",
    },
    {
      q: "A weighted graph has edges A-B costing 2, A-C costing 5, B-C costing 1, B-D costing 4, and C-D costing 1. Tracing shortest paths from A, what is the cheapest cost to reach D?",
      choices: [
        "5, by the path A to C to D using two edges",
        "4, by the path A to B to C to D",
        "6, by the path A to B to D using two edges",
        "7, because every edge on some path must be paid for",
      ],
      answer: 1,
      explanation: "The path through B and C costs 2 plus 1 plus 1, totaling 4. Both two-edge routes cost more, 5 via C directly and 6 via B directly, so the three-edge path wins.",
    },
  ],
  "advanced-data-structures": [
    {
      q: "A max-heap is stored as the array [90, 70, 80, 30, 60]. The value 85 is inserted by appending it and bubbling it up while it exceeds its parent. What is the resulting array?",
      choices: [
        "[90, 85, 80, 30, 60, 70]",
        "[85, 70, 80, 30, 60, 90]",
        "[90, 70, 80, 30, 60, 85]",
        "[90, 70, 85, 30, 60, 80]",
      ],
      answer: 3,
      explanation: "The appended 85 sits at index 5, whose parent is index 2 holding 80, so they swap. Its new parent is the root 90, which is larger, so bubbling stops and the array is [90, 70, 85, 30, 60, 80], with 85 never reaching the root.",
    },
    {
      q: "A max-heap is stored as the array [50, 30, 40, 10, 20]. The maximum is removed by moving the last element to the root and sifting it down. What is the resulting array?",
      choices: [
        "[30, 20, 40, 10]",
        "[40, 20, 30, 10]",
        "[40, 30, 20, 10]",
        "[20, 30, 40, 10]",
      ],
      answer: 2,
      explanation: "Removing 50 moves the last element, 20, to the root, giving [20, 30, 40, 10]. Sifting down swaps 20 with its larger child, which is 40 rather than 30, producing [40, 30, 20, 10] and restoring the heap property.",
    },
    {
      q: "In an AVL tree, a node has a left subtree of height 3 and a right subtree of height 1. What is its balance factor, defined as left height minus right height, and what follows?",
      choices: [
        "Balance factor 2, which is acceptable in an AVL tree as long as the root itself stays balanced",
        "Balance factor -2, so the tree is unbalanced on the right side and needs a left rotation",
        "Balance factor 2, so the tree is unbalanced and needs a rotation",
        "Balance factor 4, so the node must be deleted and its subtrees merged back together",
      ],
      answer: 2,
      explanation: "The balance factor is 3 minus 1, which is 2, and an AVL tree allows only -1, 0, or 1 at every node. A factor of 2 therefore triggers a rotation to rebalance, rather than being acceptable or requiring deletion.",
    },
    {
      q: "A trie stores a large dictionary of words. Looking up whether any stored word starts with a given prefix of length m takes time proportional to what?",
      choices: [
        "O(n), the number of stored words",
        "O(n log n), for sorting the matches",
        "O(1), regardless of the prefix",
        "O(m), the length of the prefix",
      ],
      answer: 3,
      explanation: "A trie lookup follows one edge per character of the prefix, so the work depends on the prefix length m and not on how many words are stored. That is the advantage over scanning all n words, although the cost is not constant because longer prefixes take more steps.",
    },
  ],
  "big-o": [
    {
      q: "Trace this code.\n\n```\ni = 1\ncount = 0\nwhile i < 64:\n    i = i * 2\n    count = count + 1\nprint(count)\n```\n\nWhat prints, and what is the running time as a function of the limit n?",
      choices: [
        "6, and the loop runs O(log n) times",
        "64, and the loop runs O(n) times",
        "7, and the loop runs O(log n) times",
        "32, and the loop runs O(n) times",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `i = 1` and `count = 0` set the starting value and the iteration counter. The `while i < 64` line repeats the indented lines while `i` is still below 64: double `i`, then add one to `count`. The last line prints how many doublings happened. This is the repeated-doubling idiom, the signature of logarithmic time. The value of `i` runs through 2, 4, 8, 16, 32, and 64, which is 6 doublings, so 6 prints and the loop runs O(log n) times for a limit of n, not O(n) times.",
    },
    {
      q: "Trace the running time of this code.\n\n```\nfor i in range(n):\n    for j in range(i):\n        print(i, j)\n```\n\nHow many times does `print` run, and what is the Big O?",
      choices: [
        "n squared times in total, which is O(n squared) once constant factors are dropped",
        "n(n - 1) / 2 times, which is O(n squared)",
        "n times in total, which is O(n) because the inner loop is nested inside the outer one",
        "2n times in total, which is O(n) because each loop contributes a factor of n",
      ],
      answer: 1,
      explanation: "In plain English, line by line: the outer `for i in range(n)` line lets `i` take the values 0 through n - 1, one pass at a time. Inside each pass, `for j in range(i)` lets `j` run from 0 up to but not including the current `i`, so the inner body runs exactly `i` times, and `print(i, j)` is that inner body. This is the triangular nested-loop idiom. The print counts are 0 + 1 + 2 + ... + (n - 1), which sum to n(n - 1) / 2. That is about half of n squared, and Big O drops the constant factor, giving O(n squared) rather than O(n).",
    },
    {
      q: "An algorithm performs exactly 3n squared + 100n + 7 basic operations on an input of size n. What is its Big O?",
      choices: [
        "O(n)",
        "O(3n squared + 100n + 7)",
        "O(n cubed)",
        "O(n squared)",
      ],
      answer: 3,
      explanation: "As n grows large, the 3n squared term dominates the 100n and 7 terms, and Big O drops constant multipliers such as the 3. The result is O(n squared), while keeping every term describes the exact count rather than the growth rate.",
    },
    {
      q: "A recursive algorithm satisfies T(n) = 2T(n / 2) + O(n), splitting the problem into two halves and doing linear work to combine the results. What is its running time?",
      choices: [
        "O(n)",
        "O(n log n)",
        "O(n squared)",
        "O(2 to the n)",
      ],
      answer: 1,
      explanation: "There are log n levels of splitting, and the total combining work across each level is O(n), so the overall work is O(n log n). This is the merge sort recurrence, and it is faster than quadratic because the halves are solved independently rather than re-solved.",
    },
    {
      q: "Compare two ways to sum an array of length n: an iterative loop with one running-total variable, and a recursion that sums the first element plus the sum of the rest. What is the extra space used by each?",
      choices: [
        "O(1) for the loop and O(n) for the recursion, which keeps a call frame per element",
        "O(1) for both, since neither version copies the array or allocates a second array of the same length",
        "O(n) for both, since both versions touch every element of the array exactly once before finishing",
        "O(n) for the loop, which stores every partial sum, and O(1) for the recursion, which stores nothing",
      ],
      answer: 0,
      explanation: "The loop needs only a constant number of variables no matter how large n is. The recursion keeps one waiting call frame per element until the base case is reached, so its call stack grows to O(n) even though it never copies the array.",
    },
  ],
  "recursion": [
    {
      q: "Trace this function.\n\n```\ndef f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 2)\n```\n\nWhat is `f(6)`?",
      choices: [
        "720",
        "24",
        "48",
        "36",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `def f(n)` defines a function taking one number. The `if n <= 1` line is the base case, returning 1 and stopping the recursion. Otherwise the last line returns `n` times the result of calling `f` again on `n - 2`, two less than the current input. This is recursion with a step of two, like a factorial over every other number. So f(6) = 6 * f(4) = 6 * 4 * f(2) = 6 * 4 * 2 * f(0), and f(0) returns 1, giving 48. The tempting 720 is the full factorial, which would require stepping down by one.",
    },
    {
      q: "Trace this function.\n\n```\ndef g(n):\n    if n < 2:\n        return n\n    return g(n - 1) + g(n - 2)\n```\n\nHow many calls to `g` are made in total when computing `g(4)`, including the first call?",
      choices: [
        "5",
        "9",
        "7",
        "15",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `def g(n)` defines the function, and `if n < 2: return n` is the base case, handing back 0 or 1 directly. The last line is the recursive case: it calls `g` twice, once on `n - 1` and once on `n - 2`, and adds the two results. This is the naive Fibonacci recursion idiom, where overlapping subproblems are recomputed instead of remembered. Counting calls, g(0) and g(1) take 1 call each, g(2) takes 3, g(3) takes 5, and g(4) takes 1 + 5 + 3 = 9 calls in total, not the 5 distinct inputs.",
    },
    {
      q: "Trace this function.\n\n```\ndef p(n):\n    if n == 0:\n        return\n    print(n)\n    p(n - 1)\n    print(n)\n```\n\nWhat does `p(2)` print, in order?",
      choices: [
        "2, 1, 1, 2",
        "2, 1",
        "1, 2, 2, 1",
        "2, 1, 2",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `def p(n)` defines the function, and `if n == 0: return` is the base case that stops the recursion without printing. For larger n, the function first prints `n`, then calls `p(n - 1)` to handle the smaller problem, and then prints `n` a second time after that call returns. This print-before-and-after idiom produces output on both the way down and the way back up the call stack. So p(2) prints 2, the inner call prints 1 and then 1 again, and finally the outer call prints 2, giving 2, 1, 1, 2 rather than just 2, 1.",
    },
    {
      q: "Trace this tail-recursive helper, which carries an accumulator named `acc`.\n\n```\ndef sumTo(n, acc):\n    if n == 0:\n        return acc\n    return sumTo(n - 1, acc + n)\n```\n\nWhat is `sumTo(4, 0)`, and what is special about the recursive call?",
      choices: [
        "10, and the function still has to add n after the recursive call returns to its caller",
        "4, and the accumulator argument is ignored until the base case finally returns it unchanged",
        "24, and the recursive call multiplies the accumulator instead of adding n to it each time",
        "10, and the recursive call is the last thing the function does",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `def sumTo(n, acc)` defines a helper taking a countdown value and an accumulator holding the sum so far. The line `if n == 0: return acc` is the base case, handing back the finished sum. Otherwise the last line calls `sumTo(n - 1, acc + n)`, folding the current `n` into the accumulator before recursing. This is the accumulator, or tail-recursion, idiom: the recursive call is the very last thing the function does, with no arithmetic waiting after it returns. Tracing sumTo(4, 0) gives accumulators 4, 7, 9, and finally 10, so the answer is 10 with nothing left to add on the way back up.",
    },
    {
      q: "A recursive algorithm satisfies T(n) = T(n - 1) + O(n), doing linear work and then recursing on a problem one smaller. What is its running time?",
      choices: [
        "O(n)",
        "O(n log n)",
        "O(n squared)",
        "O(2 to the n)",
      ],
      answer: 2,
      explanation: "The total work is n plus (n - 1) plus (n - 2) down to 1, which sums to about n squared over 2. Dropping the constant factor gives O(n squared), so shrinking by only one each time is far more expensive than halving the problem.",
    },
  ],
  "binary-search": [
    {
      q: "Binary search looks for 10 in the sorted list [2, 4, 6, 8, 10, 12], checking the middle element of the current range each time. Which values are compared against 10, in order?",
      choices: [
        "8, then 10",
        "6, then 8, then 10",
        "6, then 10",
        "10 immediately",
      ],
      answer: 2,
      explanation: "The first range covers all six elements, so its middle element is 6, which is less than 10 and discards the left half including 6. The remaining range is [8, 10, 12], whose middle element is 10, so the search ends after comparing 6 and then 10.",
    },
    {
      q: "Binary search looks for 7 in the sorted list [2, 4, 6, 8, 10, 12], checking the middle element of the current range each time. Which values are compared against 7, in order, before the search reports failure?",
      choices: [
        "6, then 8",
        "8, then 6",
        "6, then 10, then 12",
        "6, then 10, then 8",
      ],
      answer: 3,
      explanation: "The middle of the full list is 6, which is less than 7, so the search continues in [8, 10, 12] and compares against its middle, 10. Since 10 is greater than 7, the range narrows to just [8], and comparing 8 shows 7 is absent, giving the sequence 6, 10, 8.",
    },
    {
      q: "In a language with fixed-width integers, why is the midpoint in binary search often computed as `lo + (hi - lo) / 2` instead of `(lo + hi) / 2`?",
      choices: [
        "Adding lo and hi can overflow the integer type when both are large",
        "The second form gives the wrong midpoint whenever the range has an odd number of elements in it",
        "The first form runs in O(log n) time while the second form runs in O(n) time on large arrays",
        "Division must happen before addition in every language, or the expression will not compile",
      ],
      answer: 0,
      explanation: "When lo and hi are both near the maximum representable integer, their sum overflows and can become negative, producing a bogus midpoint. Computing lo plus half the distance between them gives the same midpoint without ever forming that large sum.",
    },
  ],
  "two-pointers-sliding-window": [
    {
      q: "Two pointers start at the ends of the sorted list [1, 3, 4, 6, 8, 10] and the target sum is 14. The pointers first indicate 1 and 10. What is the correct first move?",
      choices: [
        "Move the right pointer left, because 1 + 10 = 11 is less than 14",
        "Move the left pointer right, because 1 + 10 = 11 is less than 14",
        "Stop, because no pair can reach 14",
        "Move both pointers inward at once",
      ],
      answer: 1,
      explanation: "The current sum is 11, which is below the target 14, so the sum must increase, and on sorted data only moving the left pointer to a larger value does that. Moving the right pointer left would make the sum even smaller and could discard the 10 that pairs with 4 to reach 14.",
    },
    {
      q: "A sliding window of fixed size 3 moves across [2, 1, 5, 1, 3, 2]. What is the largest sum of any window?",
      choices: [
        "8",
        "11",
        "6",
        "9",
      ],
      answer: 3,
      explanation: "The four windows sum to 2 + 1 + 5 = 8, then 1 + 5 + 1 = 7, then 5 + 1 + 3 = 9, and finally 1 + 3 + 2 = 6. The largest of these is 9, and each new sum is found by subtracting the leaving element and adding the entering one.",
    },
    {
      q: "Duplicates are removed in place from a sorted array using a slow pointer marking the end of the unique prefix and a fast pointer scanning ahead. What invariant does the slow pointer maintain?",
      choices: [
        "Everything after the slow pointer has already been checked and contains no duplicates of the kept values",
        "Everything up to the slow pointer is the deduplicated prefix, in sorted order",
        "The slow pointer always holds the largest value seen so far, and everything before it is smaller than it",
        "The array beyond the slow pointer is sorted in reverse order, ready to be merged back into the prefix",
      ],
      answer: 1,
      explanation: "The algorithm copies a value into the prefix only when it differs from the last value already kept, so the region up to the slow pointer always holds each distinct value once, in order. The region beyond it is unprocessed input, not checked or reversed data.",
    },
  ],
  "sorting": [
    {
      q: "Insertion sort processes [4, 2, 5, 1] by taking each element and inserting it into the sorted prefix. What is the array after the element 5 has been processed?",
      choices: [
        "[2, 4, 5, 1]",
        "[2, 4, 1, 5]",
        "[1, 2, 4, 5]",
        "[4, 2, 5, 1]",
      ],
      answer: 0,
      explanation: "Inserting 2 into the prefix [4] gives [2, 4], and then 5 is already larger than everything in the prefix, so it stays in place. The array is therefore [2, 4, 5, 1], with the final 1 not yet processed, so the array is not fully sorted yet.",
    },
    {
      q: "Selection sort makes one full pass over [8, 3, 6, 2], finding the smallest element and swapping it into the first position. What is the array after this pass?",
      choices: [
        "[2, 8, 6, 3]",
        "[3, 8, 6, 2]",
        "[2, 3, 6, 8]",
        "[2, 3, 8, 6]",
      ],
      answer: 2,
      explanation: "The smallest element is 2 at the last position, and swapping it with the first element 8 gives [2, 3, 6, 8]. Selection sort swaps rather than shifting, so the 8 moves directly to the end instead of the elements between sliding over.",
    },
    {
      q: "Quick sort partitions [3, 8, 2, 7, 5] using the last element, 5, as the pivot, scanning left to right and swapping every element smaller than the pivot toward the front before placing the pivot. What is the array after partitioning?",
      choices: [
        "[3, 2, 7, 5, 8]",
        "[3, 2, 5, 7, 8]",
        "[2, 3, 5, 7, 8]",
        "[5, 3, 2, 7, 8]",
      ],
      answer: 1,
      explanation: "The scan keeps 3 at the front, skips 8, and swaps 2 forward past the 8, giving [3, 2, 8, 7, 5]. Placing the pivot by swapping it with the 8 yields [3, 2, 5, 7, 8], where everything left of 5 is smaller and everything right of it is larger, though neither side is sorted yet.",
    },
    {
      q: "The merge step combines the sorted lists [1, 4, 9] and [2, 3, 10] by repeatedly comparing the two front elements and taking the smaller. How many comparisons are made before one list is exhausted?",
      choices: [
        "5",
        "6, comparing until both lists are completely exhausted",
        "3",
        "4",
      ],
      answer: 0,
      explanation: "The comparisons are 1 against 2, 4 against 2, 4 against 3, 4 against 10, and 9 against 10, taking 1, 2, 3, 4, and 9 in that order. After the fifth comparison the left list is empty, so the remaining 10 is copied with no further comparison, making 5 in total rather than 6.",
    },
    {
      q: "Why does the Omega(n log n) lower bound for sorting not rule out counting sort running in O(n + k) time?",
      choices: [
        "Counting sort is actually slower than n log n in practice once its counting array has to be initialized and scanned",
        "The lower bound applies only to sorting numbers, not to sorting other kinds of data such as strings or records",
        "Counting sort uses extra memory proportional to k, and using that memory cancels the comparison lower bound",
        "The bound covers only comparison sorts, and counting sort never compares elements",
      ],
      answer: 3,
      explanation: "The lower bound comes from counting how many orderings comparisons can distinguish, so it constrains only algorithms that learn about the input through comparisons. Counting sort instead uses the values themselves as indexes, which lets it beat the bound when the value range k is small, at the cost of extra memory.",
    },
  ],
  "algorithm-strategies": [
    {
      q: "Coins of denominations 1, 3, and 4 are available in unlimited supply, and change of 6 must be made with as few coins as possible. A greedy algorithm always takes the largest coin that fits. What happens?",
      choices: [
        "Greedy uses 2 coins, 3 + 3, which is optimal and shows the greedy choice works for these denominations",
        "Greedy uses 3 coins, which is optimal because no two of the available coins can sum to exactly 6",
        "Greedy uses 3 coins (4 + 1 + 1), but the optimum is 2 coins (3 + 3)",
        "Greedy fails to make 6 at all, because after taking a 4 the remaining 2 cannot be formed from 3s and 4s",
      ],
      answer: 2,
      explanation: "Taking the largest coin first gives 4, leaving 2 to make with two 1 coins, for 3 coins in total. Using two 3 coins makes 6 with only 2 coins, so the locally largest choice leads to a worse overall result and greedy is not optimal for these denominations.",
    },
    {
      q: "To schedule the maximum number of non-overlapping activities, the standard greedy algorithm repeatedly picks which activity next?",
      choices: [
        "The compatible activity with the earliest start time",
        "The shortest compatible activity",
        "The compatible activity with the earliest finish time",
        "The compatible activity that overlaps the fewest others",
      ],
      answer: 2,
      explanation: "Choosing the activity that finishes earliest leaves the most room for the remaining activities, and this choice can be shown never to hurt an optimal schedule. Picking the earliest start or the shortest activity can each block several others and produce a smaller schedule.",
    },
    {
      q: "Three problems are described. I: find the shortest path in an unweighted graph. II: place queens on a board so none attack each other, abandoning partial placements that already conflict. III: compute a value defined by overlapping smaller instances of itself, reusing stored answers. Which strategies match I, II, and III respectively?",
      choices: [
        "Depth-first search, greedy, and divide and conquer",
        "Breadth-first search, dynamic programming, and backtracking",
        "Dijkstra with a priority queue, backtracking, and greedy",
        "Breadth-first search, backtracking, and dynamic programming",
      ],
      answer: 3,
      explanation: "Breadth-first search explores an unweighted graph level by level, so the first time it reaches a vertex is along a shortest path. Abandoning conflicting partial placements is backtracking, and reusing stored answers to overlapping subproblems is dynamic programming, so the three strategies match in that order.",
    },
    {
      q: "What distinguishes divide and conquer from dynamic programming when both break a problem into subproblems?",
      choices: [
        "Divide and conquer subproblems are independent; dynamic programming subproblems overlap and repeat",
        "Divide and conquer is always recursive and dynamic programming never is, since tables can only be filled iteratively",
        "Dynamic programming only works on sorted input, while divide and conquer works on input in any order at all",
        "Divide and conquer stores every subproblem answer in a table so that no subproblem is ever solved twice",
      ],
      answer: 0,
      explanation: "In divide and conquer, such as merge sort, the halves do not share subproblems, so each is solved once. In dynamic programming the same subproblem arises many times, which is exactly why storing and reusing its answer saves so much work.",
    },
  ],
  "graph-algorithms": [
    {
      q: "A weighted undirected graph has edges A-B with weight 2, A-C with weight 5, B-C with weight 1, B-D with weight 4, and C-D with weight 1. What is the shortest path distance from A to D?",
      choices: [
        "6, along A -> B -> D",
        "4, along A -> B -> C -> D",
        "6, along A -> C -> D",
        "5, along A -> C -> B -> D",
      ],
      answer: 1,
      explanation: "The path A to B to C to D costs 2 plus 1 plus 1, which is 4. Going directly through B to D costs 2 plus 4, which is 6, and through C first costs 5 plus 1, which is also 6, so the route through both B and C is shortest.",
    },
    {
      q: "Prim’s algorithm grows a minimum spanning tree from vertex A in a graph with edges A-B weight 1, B-C weight 2, A-C weight 4, C-D weight 1, and B-D weight 5. What is the total weight of the minimum spanning tree?",
      choices: [
        "5",
        "7",
        "8",
        "4",
      ],
      answer: 3,
      explanation: "Starting from A, the cheapest edge leaving the tree is A-B with weight 1, then B-C with weight 2, and then C-D with weight 1. These three edges connect all four vertices with total weight 4, and any tree using the weight 4 or weight 5 edge instead would cost more.",
    },
    {
      q: "A directed acyclic graph has edges A -> C, B -> C, and C -> D. Which ordering is a valid topological order?",
      choices: [
        "C, A, B, D",
        "A, B, C, D",
        "A, C, B, D",
        "D, C, B, A",
      ],
      answer: 1,
      explanation: "A topological order places every vertex before the vertices its edges point to, so A and B must both come before C, and C must come before D. The order A, B, C, D satisfies all three edges, while placing C before B or D first violates an edge direction.",
    },
    {
      q: "Which shortest-path algorithm correctly handles negative edge weights, provided there is no negative cycle reachable on the way to the target?",
      choices: [
        "Bellman-Ford",
        "Dijkstra with a binary heap",
        "Breadth-first search",
        "Prim’s algorithm",
      ],
      answer: 0,
      explanation: "Bellman-Ford relaxes every edge repeatedly, so it keeps improving distances even when an edge weight is negative, as long as no negative cycle makes distances shrink forever. Dijkstra settles vertices permanently and can be fooled by a later negative edge, and Prim’s algorithm solves spanning trees rather than shortest paths.",
    },
  ],
  "dynamic-programming": [
    {
      q: "The minimum number of coins needed for each amount is built up in a table using coin denominations 1, 3, and 4, where each entry is one plus the best entry for the amount minus a coin. What is the table entry for amount 6?",
      choices: [
        "3, from the greedy choice 4 + 1 + 1",
        "1",
        "2",
        "4",
      ],
      answer: 2,
      explanation: "The entry for 6 considers one plus the entries for 5, 3, and 2, and the entry for 3 is 1 because a single 3 coin makes that amount. So the best choice is 1 plus 1, which is 2, corresponding to two 3 coins rather than the greedy choice of a 4 and two 1 coins.",
    },
    {
      q: "Items have weights and values (2, 3), (3, 4), and (4, 5), and the knapsack capacity is 5. Each item may be taken at most once. What is the maximum total value?",
      choices: [
        "8, taking the items worth 3 and 5 together",
        "7",
        "5",
        "9",
      ],
      answer: 1,
      explanation: "Taking the first two items uses weight 2 plus 3, which is exactly the capacity 5, and gives value 3 plus 4, which is 7. Taking the heaviest item alone gives only 5, and no combination reaches 8 because the items giving that value would exceed the capacity.",
    },
    {
      q: "The longest common subsequence of the strings \"abc\" and \"ac\" is computed with a table. What is its length, and which subsequence achieves it?",
      choices: [
        "Length 2, achieved by \"ac\"",
        "Length 3, achieved by \"abc\"",
        "Length 1, achieved by \"a\"",
        "Length 2, achieved by \"bc\"",
      ],
      answer: 0,
      explanation: "A subsequence keeps the relative order of characters without requiring them to be adjacent, so \"ac\" appears in order inside both strings. Nothing longer works because the second string has only two characters, and \"bc\" is not a subsequence of \"ac\" since it contains no b.",
    },
    {
      q: "A memoized Fibonacci function stores each computed value in a table before returning it. Computing fib(n) this way takes how much time and extra space?",
      choices: [
        "O(2 to the n) time and O(n) space",
        "O(n) time and O(1) space",
        "O(n squared) time and O(n) space",
        "O(n) time and O(n) space",
      ],
      answer: 3,
      explanation: "Each of the n values is computed once and then read from the table, so the total work is O(n) instead of exponential. The table itself holds n entries, and the recursion also uses stack space, so the extra space is O(n) rather than constant.",
    },
  ],
  "programming-fundamentals": [
    {
      q: "Trace this code, where `//` is integer division that discards the remainder and `%` gives the remainder.\n\n```\na = 17\nb = a // 5\nc = a % 5\nprint(b * 10 + c)\n```\n\nWhat prints?",
      choices: [
        "34",
        "72",
        "32",
        "17",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `a = 17` stores 17 in `a`. The line `b = a // 5` uses integer division, asking how many whole times 5 fits into 17, which is 3, and stores that in `b`. The line `c = a % 5` stores the remainder of that division, which is 2. The last line prints `b * 10 + c`, combining the two stored values. Together `//` and `%` are the quotient-and-remainder idiom. The printed value is 3 * 10 + 2 = 32, not 17, which would just be the original number handed back unchanged.",
    },
    {
      q: "Trace this code, where `and` short-circuits, meaning the right side is evaluated only if the left side is true.\n\n```\nx = 0\nif x != 0 and 10 / x > 1:\n    print(\"big\")\nelse:\n    print(\"safe\")\n```\n\nWhat prints, and why is there no division-by-zero error?",
      choices: [
        "\"big\" prints, because 10 / 0 is treated as a large number",
        "Nothing prints, because the program crashes on the division",
        "\"safe\" prints, because x != 0 is false so the division is never evaluated",
        "\"safe\" prints, because the division result is compared after the error is caught",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `x = 0` stores zero in `x`. The `if` line tests two things joined by `and`: first whether `x != 0`, and only if that is true, whether `10 / x > 1`. Because `x` is 0, the first test is false, and short-circuit evaluation means the second test, the one containing the dangerous division, is never evaluated at all. So the condition is false, the `else` branch runs, and \"safe\" prints. There is no division-by-zero error precisely because the guard test runs first; evaluating both sides always would crash.",
    },
    {
      q: "Trace this code.\n\n```\ntotal = 0\nfor i in [1, 2, 3, 4, 5, 6]:\n    if i % 2 == 0:\n        continue\n    if i == 5:\n        break\n    total = total + i\nprint(total)\n```\n\nWhat prints?",
      choices: [
        "9",
        "16",
        "1",
        "4",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `total = 0` starts a running sum, and the `for` line feeds the values 1 through 6 into `i` one at a time. Inside, `if i % 2 == 0: continue` skips the rest of the loop body for even values, and `if i == 5: break` abandons the loop entirely when `i` reaches 5. Only values surviving both tests reach `total = total + i`. This is the filter-and-stop loop idiom. The value 1 is added, 2 is skipped, 3 is added, 4 is skipped, and 5 breaks the loop before being added, so the total prints as 4, not 9.",
    },
    {
      q: "Trace this code.\n\n```\ndef add_item(lst):\n    lst.append(9)\n\ndata = [1, 2]\nadd_item(data)\nprint(data)\n```\n\nWhat prints?",
      choices: [
        "[1, 2, 9]",
        "[1, 2]",
        "[9]",
        "An error, because lst is a local variable",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `def add_item(lst)` defines a function whose parameter `lst` will refer to whatever list is passed in, and its body appends 9 to that list. Below the definition, `data = [1, 2]` creates a list, `add_item(data)` calls the function with that list, and `print(data)` shows the list afterward. This is the shared-reference idiom: the parameter and `data` point at the same list object, so appending through `lst` changes what `data` sees. The printout is [1, 2, 9], not [1, 2], which would require the function to have received its own private copy.",
    },
    {
      q: "In most programming languages, subtraction associates to the left. What is the value of the expression `10 - 4 - 3`?",
      choices: [
        "9",
        "3",
        "-3",
        "7",
      ],
      answer: 1,
      explanation: "Left associativity groups the expression as (10 - 4) - 3, which is 6 - 3, giving 3. Grouping it as 10 - (4 - 3) would give 9, but that right-to-left grouping is not how subtraction is evaluated.",
    },
    {
      q: "Trace this code.\n\n```\ni = 0\ncount = 0\nwhile i < 5:\n    i = i + 2\n    count = count + 1\nprint(count, i)\n```\n\nWhat prints?",
      choices: [
        "5 and 5",
        "2 and 4",
        "3 and 5",
        "3 and 6",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `i = 0` and `count = 0` initialize the loop variable and an iteration counter. The `while i < 5` line repeats the indented lines while `i` stays below 5: add 2 to `i`, then add 1 to `count`. The last line prints both values once the condition finally fails. This is the counting-loop idiom, where the counter records how many times the body ran. The body runs starting from i = 0, then 2, then 4, leaving i = 6 after three runs, so it prints 3 and 6. The tempting 5 and 5 assumes `i` climbs by one and stops exactly at the limit.",
    },
  ],
  "strings": [
    {
      q: "Trace this code, where string indexes start at 0 and a slice includes the start index but excludes the end index.\n\n```\ns = \"abcdef\"\nprint(s[1:4])\n```\n\nWhat prints?",
      choices: [
        "\"abc\"",
        "\"bcd\"",
        "\"bcde\"",
        "\"cde\"",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `s = \"abcdef\"` stores the six-letter string, with indexes 0 through 5 pointing at a, b, c, d, e, and f. The line `print(s[1:4])` prints a slice of that string, starting at index 1 and stopping just before index 4. This is the half-open slice idiom: the start index is included, the end index is excluded, and the length is end minus start. The slice therefore contains the characters at indexes 1, 2, and 3, which are b, c, and d, so \"bcd\" prints. Including index 4 as well would give the tempting four-letter \"bcde\".",
    },
    {
      q: "Trace this loop in a language with immutable strings, where `text` has length n and each `+` builds a brand-new string.\n\n```\nresult = \"\"\nfor ch in text:\n    result = result + ch\n```\n\nWhat is the total cost of building the result this way, and what fixes it?",
      choices: [
        "O(n squared), because each append copies the string so far; joining collected pieces once makes it O(n)",
        "O(n), because each append adds exactly one character and copying the earlier characters is free; nothing needs fixing",
        "O(n log n), because the string is rebalanced like a tree after each append; sorting the characters fixes it",
        "O(1), because immutable strings are stored by reference and shared; copying the result at the end fixes it",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `result = \"\"` starts with an empty string, the `for ch in text` line takes each character of the length-n text one at a time, and `result = result + ch` builds a brand-new string by copying everything accumulated so far plus the new character, because immutable strings cannot grow in place. This repeated-concatenation pattern copies 1, then 2, then 3 characters, and so on up to n, for a total of about n squared over 2 copied characters. So the cost is O(n squared), not O(n): each append looks like one character of work but secretly recopies the whole prefix. Collecting the pieces in a list and joining them once is the standard fix, bringing the total back to O(n).",
    },
    {
      q: "Trace this code.\n\n```\ncount = 0\nfor ch in \"education\":\n    if ch in \"aeiou\":\n        count = count + 1\nprint(count)\n```\n\nWhat prints?",
      choices: [
        "4",
        "6",
        "5",
        "3",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `count = 0` starts a counter at zero, and the `for ch in \"education\"` line takes each character of the word one at a time, calling it `ch`. The indented `if ch in \"aeiou\"` line tests whether that character is a vowel, and only then does `count = count + 1` raise the counter. The last line prints the final count. This is the counting-with-a-condition idiom, the same shape as frequency counting. The vowels in \"education\" are e, u, a, i, and o, five in all, so 5 prints; the consonants d, c, t, and n add nothing.",
    },
  ],
  "pseudocode": [
    {
      q: "Trace this ETS-style pseudocode, where the arrow means assignment.\n\n```\na ← 2\nb ← 3\na ← a * b\nb ← a - b\na ← a + b\n```\n\nWhat are `a` and `b` at the end?",
      choices: [
        "a = 6 and b = 3",
        "a = 9 and b = 3",
        "a = 9 and b = 6",
        "a = 5 and b = 3",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `a ← 2` stores 2 in `a` and `b ← 3` stores 3 in `b`, since the arrow means assignment. Next `a ← a * b` replaces `a` with 2 * 3 = 6. Then `b ← a - b` uses the new `a`, computing 6 - 3 = 3 and storing it in `b`. Finally `a ← a + b` computes 6 + 3 = 9. This is the sequential-update idiom: every line reads the most recently stored values, not the original ones. The result is a = 9 and b = 3; using the original a = 2 in later lines gives the tempting wrong values.",
    },
    {
      q: "Trace this pseudocode.\n\n```\ns ← 1\nfor i from 2 to 4:\n    s ← s * i\n```\n\nWhat is `s` at the end?",
      choices: [
        "24",
        "9",
        "12",
        "6",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `s ← 1` starts a running value at 1, which is the right identity for multiplication. The line `for i from 2 to 4` runs the indented line with `i` equal to 2, then 3, then 4. Each run executes `s ← s * i`, multiplying the running value by the current `i` and storing it back. This is the accumulator idiom, building a product one factor at a time, essentially computing a factorial. The value goes 1, then 2, then 6, then 24, so `s` ends at 24. Adding the numbers instead of multiplying them would give the tempting 9.",
    },
    {
      q: "Trace this pseudocode.\n\n```\ncount ← 0\nfor i from 1 to 3:\n    for j from 1 to i:\n        count ← count + 1\n```\n\nWhat is `count` at the end?",
      choices: [
        "9",
        "3",
        "12",
        "6",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `count ← 0` starts a counter at zero. The outer line `for i from 1 to 3` runs its body with `i` equal to 1, then 2, then 3. Inside each outer pass, `for j from 1 to i` runs the innermost line `count ← count + 1` exactly `i` times, once per value of `j`. This is the triangular nested-loop idiom, where the inner trip count depends on the outer variable. The increments total 1 + 2 + 3 = 6, so `count` ends at 6, not the 9 that two independent loops of length 3 would produce.",
    },
    {
      q: "Trace this pseudocode.\n\n```\nx ← 2\nsteps ← 0\nwhile x < 20:\n    x ← x * 2 + 1\n    steps ← steps + 1\n```\n\nWhat are `x` and `steps` at the end?",
      choices: [
        "x = 11 and steps = 2",
        "x = 20 and steps = 3",
        "x = 23 and steps = 3",
        "x = 23 and steps = 4",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `x ← 2` sets the starting value and `steps ← 0` sets an iteration counter. The line `while x < 20` repeats the two indented lines while `x` is below 20: replace `x` with `x * 2 + 1`, then add one to `steps`. This is the iterate-until-threshold idiom, where the value overshoots the limit on the final pass. Starting from 2, the updates give 5, then 11, then 23, and the loop stops because 23 is not less than 20. Three updates ran, so x = 23 and steps = 3; expecting `x` to land exactly on 20 is the tempting mistake.",
    },
    {
      q: "Trace this pseudocode, where A is the array [5, 2, 8, 2] indexed from 1.\n\n```\nbest ← A[1]\nhits ← 0\nfor i from 1 to 4:\n    if A[i] > best:\n        best ← A[i]\n    if A[i] = 2:\n        hits ← hits + 1\n```\n\nWhat are `best` and `hits` at the end?",
      choices: [
        "best = 5 and hits = 2",
        "best = 8 and hits = 1",
        "best = 8 and hits = 2",
        "best = 2 and hits = 4",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `best ← A[1]` starts the champion at the first element, 5, and `hits ← 0` starts a counter. The `for i from 1 to 4` line visits each array position, and inside it two separate tests run: if the current element beats `best`, it becomes the new `best`, and if the current element equals 2, `hits` goes up by one. This combines the running-maximum idiom with a counting idiom in one pass. The 8 replaces 5 as `best`, and both 2s are counted, so best = 8 and hits = 2. Note the single equals sign inside the `if` tests equality; it does not assign.",
    },
    {
      q: "Trace this pseudocode, where A is the array [4, 7, 1] indexed from 1.\n\n```\ntemp ← A[1]\nA[1] ← A[3]\nA[3] ← temp\n```\n\nWhat is the array A at the end?",
      choices: [
        "[4, 7, 1]",
        "[1, 7, 1]",
        "[4, 7, 4]",
        "[1, 7, 4]",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `temp ← A[1]` saves a copy of the first element, 4, in a temporary variable. Then `A[1] ← A[3]` overwrites the first position with the last element, 1, which is safe only because the 4 was saved. Finally `A[3] ← temp` writes the saved 4 into the last position. This is the swap-with-a-temporary idiom, the standard way to exchange two values without losing either. The array ends as [1, 7, 4], with the middle element untouched. Skipping the temporary would duplicate the 1 and lose the 4, giving [1, 7, 1].",
    },
  ],
  "oop-pillars": [
    {
      q: "A class defines two methods named `area`, one taking no arguments and one taking a scale factor, while a subclass redefines `area` with no arguments to return a different value. Which pairing of terms is correct?",
      choices: [
        "The two methods in one class are overloading; the subclass version is overriding",
        "Both pairs are overriding, because the method name area is reused in every case",
        "Both pairs are overloading, because the parameter lists differ somewhere in each pair",
        "The subclass version is overloading and the pair in one class is overriding",
      ],
      answer: 0,
      explanation: "Overloading means several methods share a name but differ in their parameter lists within the same class. Overriding means a subclass supplies its own version of a method with the same signature as the parent, replacing the inherited behavior.",
    },
    {
      q: "A Car class contains an Engine object and delegates starting to it, rather than extending an Engine class. Which design relationship does this illustrate, and why is it usually preferred here?",
      choices: [
        "Inheritance, because a car is a kind of engine and inherits the engine’s starting behavior",
        "Composition, because a car has an engine rather than being a kind of engine",
        "Polymorphism, because the engine object can be swapped at runtime and no other design allows that",
        "Encapsulation, because the engine is hidden from the driver behind the car’s public methods",
      ],
      answer: 1,
      explanation: "Composition models a has-a relationship, and a car has an engine without being a type of engine, so extending Engine would state a false is-a relationship. Composition also lets the engine part be replaced or varied independently of the Car class.",
    },
    {
      q: "An abstract class Shape declares an abstract method `area` with no implementation. Which statement is true?",
      choices: [
        "Shape can be instantiated directly, and its area method returns zero by default until a subclass overrides it",
        "Subclasses inherit the abstract area method and may not redefine it, so every shape reports the same area",
        "Abstract classes cannot have any implemented methods at all; every method they declare must be abstract",
        "Shape cannot be instantiated, and a concrete subclass must implement area",
      ],
      answer: 3,
      explanation: "An abstract class is an incomplete blueprint, so creating a Shape object directly is not allowed because its area behavior is undefined. A concrete subclass such as Circle must provide the missing implementation before objects of that subclass can be created.",
    },
  ],
  "polymorphism": [
    {
      q: "Trace this code, where Circle and Square each override the `area` method of Shape.\n\n```\nshapes = [Circle(radius 1), Square(side 2)]\ntotal = 0\nfor s in shapes:\n    total = total + s.area()\n```\n\nUsing pi as approximately 3.14, what is `total` at the end?",
      choices: [
        "About 3.14",
        "About 7.14",
        "About 9.42",
        "Exactly 5",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `shapes = [Circle(radius 1), Square(side 2)]` builds a list holding one circle and one square. Then `total = 0` starts a running sum, the `for s in shapes` line takes each shape in turn, and `total = total + s.area()` adds that shape's own area into the sum. This is the polymorphic dispatch idiom: the same `area()` call runs the circle formula for the circle and the square formula for the square. The circle contributes about 3.14 and the square contributes 4, so the total is about 7.14, not 3.14, which counts only the first shape.",
    },
    {
      q: "Code that saves records depends only on a Storage interface with a `save` method, and both a file-based class and a database class implement that interface. What does this design make easy?",
      choices: [
        "Swapping the storage implementation without changing the code that saves records",
        "Running the save method faster in both implementations, because the interface call is optimized by the compiler",
        "Preventing any new storage classes from being added later, which keeps the set of implementations closed",
        "Sharing one copy of the data between all objects automatically, so file and database stay in sync",
      ],
      answer: 0,
      explanation: "Because the saving code talks to the interface rather than to a concrete class, a different implementation can be substituted without editing that code. This is the practical payoff of polymorphism, and it says nothing by itself about speed or shared data.",
    },
    {
      q: "Trace this code in a statically typed language. Animal declares a method `speak`, and its subclass Dog adds a method `bark` that Animal does not declare.\n\n```\nAnimal a = new Dog()\na.bark()\n```\n\nWhat happens when the second line is compiled?",
      choices: [
        "It runs the Dog bark method, because the object really is a Dog and dispatch uses the runtime type",
        "It runs the Animal speak method instead, because bark is not part of the Animal interface",
        "It is a compile-time error, because Animal declares no bark method",
        "It compiles without complaint but fails at runtime when the object is checked against the declared type",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `Animal a = new Dog()` declares a variable whose declared type is Animal and stores a Dog object in it, which is allowed because a Dog is a kind of Animal. The second line, `a.bark()`, tries to call the bark method through that variable. In a statically typed language the compiler checks method calls against the declared type, and Animal declares `speak` but no `bark`, so the call is rejected at compile time. This is the declared-type-versus-runtime-type distinction: dispatch of an overridden method uses the object's real type, but which methods may be called at all is decided by the variable's declared type. The tempting answer, that it runs because the object really is a Dog, confuses those two rules.",
    },
  ],
  "memory": [
    {
      q: "Trace this code.\n\n```\na = [1, 2]\nb = a\nb.append(3)\nprint(a)\n```\n\nWhat prints?",
      choices: [
        "[1, 2]",
        "[1, 2, 3]",
        "[3]",
        "An error, because b is a copy",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `a = [1, 2]` creates a list and makes `a` refer to it. The line `b = a` copies that reference, so `b` now refers to the very same list rather than to a copy of it. Then `b.append(3)` adds 3 to the shared list, and `print(a)` displays the list through the other name. This is the aliasing idiom: two variables, one object. So [1, 2, 3] prints, even though the append was written using `b`. Expecting [1, 2] assumes assignment copies the list, which would need an explicit copy operation.",
    },
    {
      q: "A program frees a block of memory but keeps a pointer to it and later reads through that pointer. What is this bug called, and why is it dangerous?",
      choices: [
        "A dangling pointer, because the freed memory may be reused for other data",
        "A memory leak, because the freed memory can never be reused by any later allocation in the program",
        "A stack overflow, because the pointer keeps growing without bound each time the freed block is read",
        "A race condition, because two threads end up sharing the pointer to the freed block of memory",
      ],
      answer: 0,
      explanation: "After the memory is freed, the pointer dangles because it still holds an address the program no longer owns. Reading through it may return whatever new data reused that space, whereas a memory leak is the opposite problem of never freeing memory at all.",
    },
    {
      q: "Two objects each hold a reference to the other, and nothing else in the program references either of them. Why can a tracing garbage collector reclaim them while simple reference counting cannot?",
      choices: [
        "The tracer deletes objects in alphabetical order of their class names, regardless of whether anything references them",
        "Reference counting only runs when memory is completely full, and by then the cycle has already been forgotten",
        "The objects become reachable again through each other, so the tracer treats the cycle as part of the program",
        "The tracer finds them unreachable from the roots, while each reference count stays above zero",
      ],
      answer: 3,
      explanation: "A tracing collector starts from the program roots and marks everything reachable, so the isolated pair is unmarked and can be reclaimed despite referencing each other. Reference counting sees each count held at one by the other object, so neither count reaches zero and the cycle leaks.",
    },
  ],
  "sql": [
    {
      q: "The table `Orders(id, customer, amount)` contains the rows (1, \"A\", 10), (2, \"A\", 20), (3, \"B\", 5), and (4, \"B\", 7). Trace this query.\n\n```\nSELECT customer, SUM(amount)\nFROM Orders\nGROUP BY customer\nHAVING SUM(amount) > 15\n```\n\nWhich rows does it return?",
      choices: [
        "Customer A with 30 and customer B with 12",
        "Only customer B with total 12",
        "Only customer A with total 30",
        "One row per order, four rows in total",
      ],
      answer: 2,
      explanation: "In plain English, line by line: `SELECT customer, SUM(amount)` says the result shows each customer next to the total of their amounts. The line `FROM Orders` names the source table, and `GROUP BY customer` gathers each customer's rows into one group so the sum is computed per customer: 30 for A and 12 for B. Finally `HAVING SUM(amount) > 15` filters those finished groups, keeping only totals above 15. This is the group-then-filter idiom, where HAVING tests aggregates that WHERE cannot see. Only customer A with 30 survives; keeping both customers forgets the HAVING filter.",
    },
    {
      q: "The table `Customers(id, name)` has 3 rows, and `Orders(id, customer_id)` has 4 rows, of which 3 match a customer and 1 has a customer_id matching nobody. How many rows does a LEFT JOIN of Customers to Orders on the matching id return, assuming every customer has at least one order?",
      choices: [
        "5",
        "4, one row for every order in the Orders table",
        "3",
        "7",
      ],
      answer: 2,
      explanation: "A left join keeps every row from the left table, pairing each customer with each of that customer’s orders. The 3 matching orders each produce one row and already cover all 3 customers, so no null-padded customer rows are added, and the unmatched order on the right side is dropped, giving 3 rows in total.",
    },
    {
      q: "The table `T(x)` contains the values 1, 2, 2, and NULL. What do `COUNT(*)` and `COUNT(x)` return for this table?",
      choices: [
        "Both return 4",
        "COUNT(*) returns 3 and COUNT(x) returns 4",
        "Both return 3, because duplicates are ignored",
        "COUNT(*) returns 4 and COUNT(x) returns 3",
      ],
      answer: 3,
      explanation: "COUNT(*) counts rows regardless of their contents, so it returns 4. COUNT(x) counts only rows where x is not NULL, so it returns 3, and neither form removes the duplicate 2 unless DISTINCT is specified.",
    },
    {
      q: "This statement is run with no WHERE clause, inside a transaction that has not yet been committed.\n\n```\nUPDATE Accounts\nSET balance = 0\n```\n\nWhich statement about its effect is true?",
      choices: [
        "Every row is set to 0, but rolling back the transaction undoes it",
        "Only the first row of the table is changed, as a safety measure against accidental mass updates",
        "The statement is rejected outright for missing a WHERE clause, so no rows are changed at all",
        "Every row is changed permanently the moment the statement runs, committed or not",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `UPDATE Accounts` names the table whose rows will change, and `SET balance = 0` says the balance column of each affected row becomes 0. The crucial point is what is missing: with no WHERE clause, there is no filter, so every row in the table is affected, not just the first one. This is the unfiltered-update idiom, a classic accidental mass update. Because the statement runs inside an uncommitted transaction, however, its changes are not yet permanent, and rolling the transaction back undoes them entirely. So every row is set to 0 for now, but a rollback restores the original balances; claiming the change is permanent the moment the statement runs ignores the transaction.",
    },
    {
      q: "In what order does a database logically evaluate the clauses of a query containing FROM, WHERE, GROUP BY, HAVING, SELECT, and ORDER BY?",
      choices: [
        "SELECT first, then FROM, then WHERE, then GROUP BY, then HAVING, then ORDER BY last",
        "FROM, then WHERE, then GROUP BY, then HAVING, then SELECT, then ORDER BY",
        "FROM, then SELECT, then WHERE, then GROUP BY, then HAVING, then ORDER BY",
        "ORDER BY first, then FROM, then WHERE, then GROUP BY, then HAVING, then SELECT",
      ],
      answer: 1,
      explanation: "Although SELECT is written first, the database logically starts with FROM to gather rows, filters them with WHERE, forms groups, filters groups with HAVING, computes the SELECT expressions, and sorts last with ORDER BY. This order explains why a column alias defined in SELECT usually cannot be used in WHERE.",
    },
    {
      q: "The table Customers(id, name) has rows (1, Ana) and (2, Ben). The table Orders(id, customer_id) has rows (10, 1) and (11, 1). Trace this query.\n\n```\nSELECT c.name, COUNT(o.id)\nFROM Customers c\nLEFT JOIN Orders o ON o.customer_id = c.id\nGROUP BY c.name\n```\n\nWhat does it return?",
      choices: [
        "Ana with 2 and Ben with 0",
        "Ana with 2 only, because Ben has no matching orders",
        "Ana with 2 and Ben with 1, counting his empty joined row",
        "Ana with 1 and Ben with 1, one row per customer",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `SELECT c.name, COUNT(o.id)` asks for each name and a count of matching order ids, `FROM Customers c` starts from every customer, and `LEFT JOIN Orders o ON o.customer_id = c.id` attaches matching orders while keeping customers who have none. Then `GROUP BY c.name` collapses the joined rows into one group per customer for counting. This is the left-join counting idiom: Ben survives the join with a null order id, and COUNT of that column ignores nulls, so Ben correctly gets 0 rather than disappearing or counting 1.",
    },
    {
      q: "The table Employees(id, name, manager_id) has rows (1, Ana, null), (2, Ben, 1), and (3, Cid, 1). A self-join matches each employee row to the row of their manager. How many employee-manager pairs does it produce?",
      choices: [
        "3 pairs, because every employee row matches some manager row",
        "2 pairs: Ben with Ana, and Cid with Ana",
        "1 pair, because Ana is the only manager in the table",
        "6 pairs, because each employee matches every other employee",
      ],
      answer: 1,
      explanation: "Ben and Cid each match Ana as their manager, giving two pairs. Ana's manager_id is null, so she matches nobody and produces no pair in an inner self-join.",
    },
  ],
  "web-apis": [
    {
      q: "A client sends a request with valid credentials for a resource it is not permitted to access. Which HTTP status code best fits, and how does it differ from 401?",
      choices: [
        "401 Unauthorized; 403 is reserved for resources that do not exist on the server at all",
        "404 Not Found; 401 means the server crashed while handling the request that was sent",
        "500 Internal Server Error; 401 means the request itself was malformed and could not be parsed",
        "403 Forbidden; 401 means the client is not authenticated at all",
      ],
      answer: 3,
      explanation: "A 403 response means the server understood who the client is but refuses access to that resource. A 401 response instead signals that authentication is missing or invalid, so the client should log in first, which is a different problem from lacking permission.",
    },
    {
      q: "An API response carries the header `Content-Type: application/json` and a body of `{\"ok\": true}`. What does the header tell the client?",
      choices: [
        "How long the client may cache the response before it must ask the server for a fresh copy",
        "How to interpret the body bytes, namely as JSON data",
        "Which user account the response belongs to, so the client can display the right profile",
        "That the request must be retried with a different method, because the body is not plain text",
      ],
      answer: 1,
      explanation: "The Content-Type header declares the media type of the body so the client knows to parse it as JSON rather than as HTML or plain text. Caching lifetime is governed by headers such as Cache-Control, not by Content-Type.",
    },
  ],
  "processes-threads": [
    {
      q: "When the operating system switches the CPU from one process to another, what must it save for the outgoing process so it can resume later exactly where it left off?",
      choices: [
        "Its registers, including the program counter, along with its process state",
        "A copy of its entire address space written to disk, so the memory image can be reloaded when it resumes",
        "Only its process ID, since everything else about the process can be reconstructed from the ID alone",
        "The contents of the CPU cache, and nothing else, because the registers are shared between processes",
      ],
      answer: 0,
      explanation: "Resuming a process requires restoring the values its computation was using, so the kernel saves its registers and program counter in its process control block. Its memory stays where it is in RAM or swap and is not copied out on every switch, which is part of why switching is relatively cheap.",
    },
    {
      q: "A thread in one process crashes with a fatal memory error, and a thread in another process is unaffected, while sibling threads in the crashing process die with it. What explains this?",
      choices: [
        "Threads run on separate CPUs while processes share one CPU, so a crash can only kill the threads on its own core",
        "Processes share one memory space and threads do not, which is why only sibling processes are affected by a crash",
        "Threads of a process share one address space, while separate processes are isolated from each other",
        "The scheduler protects processes but not threads, by policy, restarting any process whose memory is corrupted",
      ],
      answer: 2,
      explanation: "Threads within a process share the same address space, so a fatal fault corrupts or terminates the whole process and all its threads. Separate processes have isolated address spaces enforced by the memory management unit, so the fault cannot reach into another process.",
    },
    {
      q: "Two threads each increment a shared counter once, where incrementing means read the value, add one, and write it back. The counter starts at 0, and both threads read before either writes. What is the final value?",
      choices: [
        "2",
        "1",
        "0",
        "It is always 2 because increments are atomic",
      ],
      answer: 1,
      explanation: "Both threads read the starting value 0, each computes 0 plus 1, and each writes back 1, so one increment is lost. The final value is 1 rather than 2, which is why a lock or an atomic increment is needed to make the read-modify-write sequence indivisible.",
    },
    {
      q: "Trace the state sequence of one process: it is running, then it requests disk input and must wait, then the disk finishes, then the scheduler picks it again. In what order do its states occur?",
      choices: [
        "Running, waiting, ready, running",
        "Running, ready, waiting, running, in that order",
        "Running, waiting, running, ready, in that order",
        "Ready, waiting, running, ready, in that order",
      ],
      answer: 0,
      explanation: "Requesting input moves a running process to waiting. When the input completes it becomes ready, not running, and only the scheduler moving it onto the CPU makes it running again.",
    },
    {
      q: "Trace this code, where fork creates a child process that continues from the same point.\n\n```\nprint(\"start\")\nfork()\nprint(\"hello\")\n```\n\nHow many times does each line print?",
      choices: [
        "\"start\" twice and \"hello\" twice, because the child reruns the whole program",
        "\"start\" once and \"hello\" twice, once per process",
        "\"start\" once and \"hello\" once, because the child replaces the parent",
        "\"start\" twice and \"hello\" once, because only the parent continues after fork",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `print(\"start\")` runs once in the original process, then `fork()` duplicates that process so a parent and a child both exist, each about to execute the next line. Finally `print(\"hello\")` runs in both processes, so it appears twice. This is the fork idiom: the child does not restart the program, it continues from the fork point with a copy of the parent's state, which is why \"start\" prints only once.",
    },
    {
      q: "Threads of one process share the heap and global variables. Which of these does each thread keep separately?",
      choices: [
        "Its own copy of the heap, isolated from the other threads",
        "Its own program code, loaded separately for each thread",
        "Its own stack and registers",
        "Its own global variables, so threads cannot interfere",
      ],
      answer: 2,
      explanation: "Each thread has its own stack, holding its call frames and locals, plus its own registers. The heap, globals, and code are shared, which is exactly why unsynchronized thread access races.",
    },
  ],
  "digital-logic": [
    {
      q: "A two-input XOR gate outputs 1 exactly when its inputs differ. What is the output for inputs 1 and 1, and for inputs 1 and 0?",
      choices: [
        "0 for inputs 1 and 1, and 1 for inputs 1 and 0",
        "1 in both cases",
        "0 in both cases",
        "1 for inputs 1 and 1, and 0 for inputs 1 and 0",
      ],
      answer: 0,
      explanation: "XOR detects difference, so equal inputs of 1 and 1 produce 0, while differing inputs 1 and 0 produce 1. This is the opposite of an XNOR gate, which outputs 1 when the inputs are the same.",
    },
    {
      q: "By De Morgan’s law, the expression NOT (A OR B) is equivalent to which expression?",
      choices: [
        "(NOT A) OR (NOT B), distributing the NOT over the OR without changing the connective",
        "A AND B, because the two negations cancel each other out completely",
        "NOT (A AND B), because OR and AND swap places inside the parentheses",
        "(NOT A) AND (NOT B)",
      ],
      answer: 3,
      explanation: "De Morgan’s law says negating a disjunction gives the conjunction of the negations, so NOT (A OR B) equals (NOT A) AND (NOT B). Keeping the OR after negating each part would be the equivalent of NOT (A AND B) instead.",
    },
    {
      q: "A half adder adds two single bits. For inputs 1 and 1, what are its sum and carry outputs?",
      choices: [
        "Sum 1 and carry 1",
        "Sum 0 and carry 0",
        "Sum 0 and carry 1",
        "Sum 1 and carry 0",
      ],
      answer: 2,
      explanation: "Adding 1 and 1 in binary gives 10, meaning a sum bit of 0 and a carry bit of 1 into the next position. The sum output is the XOR of the inputs and the carry output is their AND, which matches those values.",
    },
    {
      q: "A 4-to-1 multiplexer has inputs I0, I1, I2, I3 and two select bits. The select bits are 10 in binary. Which input appears at the output?",
      choices: [
        "I1",
        "I3",
        "I2",
        "I0",
      ],
      answer: 2,
      explanation: "The select bits form the binary number 10, which is 2 in decimal, so the multiplexer routes input I2 to the output. Reading the select bits in the wrong order would give 01 and wrongly select I1.",
    },
    {
      q: "A circuit computes F = A AND (NOT B). In its truth table, for which input row is F equal to 1?",
      choices: [
        "Only when A is 1 and B is 1, so both inputs are on",
        "Whenever A is 1, whatever value B happens to have",
        "Whenever B is 0, whatever value A happens to have",
        "Only when A is 1 and B is 0",
      ],
      answer: 3,
      explanation: "NOT B is 1 only when B is 0, and AND also needs A to be 1. So the single row A equals 1 and B equals 0 makes F equal to 1, and every other row gives 0.",
    },
    {
      q: "A full adder adds three bits: A is 1, B is 1, and the carry-in is 1. What are its sum and carry-out outputs?",
      choices: [
        "Sum 1 and carry-out 1, because the total is three",
        "Sum 0 and carry-out 1, because two of the inputs cancel out",
        "Sum 1 and carry-out 0, because a full adder never carries twice",
        "Sum 0 and carry-out 0, because three ones overflow the adder",
      ],
      answer: 0,
      explanation: "Three ones add to three, which in binary is 11. The low bit is the sum output, 1, and the high bit is the carry-out, also 1.",
    },
    {
      q: "Using Boolean algebra, the expression A OR (A AND B) simplifies to which of these?",
      choices: [
        "A AND B, because the AND term is the more specific one",
        "A, by the absorption law",
        "A OR B, because both variables appear in the expression",
        "B, because A cancels out of both terms",
      ],
      answer: 1,
      explanation: "If A is true the OR is true regardless, and if A is false both terms are false, so the expression always equals A. This simplification is the absorption law, and it removes a gate from the circuit.",
    },
  ],
  "architecture": [
    {
      q: "A program executes 2 billion instructions with an average of 1.5 cycles per instruction on a 3 gigahertz processor. About how long does it take?",
      choices: [
        "About 0.5 seconds",
        "About 3 seconds",
        "About 4.5 seconds",
        "About 1 second",
      ],
      answer: 3,
      explanation: "The total cycle count is 2 billion times 1.5, which is 3 billion cycles. At 3 billion cycles per second, that takes about 1 second, so both the instruction count and the cycles per instruction matter, not the clock rate alone.",
    },
    {
      q: "In a pipelined processor, an instruction needs a value that the immediately preceding instruction has not finished computing. What is this situation called, and what is a common remedy?",
      choices: [
        "A data hazard, remedied by forwarding the result directly or stalling",
        "A cache miss, remedied by prefetching the needed value into the cache before it is used",
        "A branch misprediction, remedied by flushing the pipeline and restarting at the correct target",
        "A page fault, remedied by loading the missing page from disk into physical memory",
      ],
      answer: 0,
      explanation: "A data hazard occurs when an instruction depends on a result that is still moving through the pipeline. Forwarding passes the result directly from the stage that produced it to the stage that needs it, avoiding a stall, whereas branch misprediction is a control hazard instead.",
    },
    {
      q: "An instruction format uses a 4-bit opcode field. How many distinct instructions can the format encode at most?",
      choices: [
        "4",
        "16",
        "8",
        "32",
      ],
      answer: 1,
      explanation: "Each of the 4 opcode bits can be 0 or 1, giving 2 to the 4th power, which is 16 distinct bit patterns. That limits the format to at most 16 distinct instructions, regardless of how many operand bits follow the opcode.",
    },
    {
      q: "Why does a program that repeatedly scans a small array run much faster the second time than a program that jumps randomly through a huge array?",
      choices: [
        "The processor skips instructions it has seen before, so the second scan executes almost no instructions at all",
        "Random access uses more registers than sequential access, forcing values to be reloaded from main memory",
        "The huge array must be reloaded from disk on every access, while the small array stays in registers",
        "The small array fits in cache, while random access to the huge array keeps missing the cache",
      ],
      answer: 3,
      explanation: "Repeated access to a small region keeps its data in the fast cache, which is temporal locality, and sequential access also uses neighboring bytes brought in together, which is spatial locality. Random jumps through a huge array keep evicting cached data, so most accesses pay the slower main-memory latency.",
    },
    {
      q: "Trace a direct-mapped cache with 4 lines, where a block numbered n goes to line n mod 4 and the cache starts empty. Blocks are requested in the order 0, 4, 0, 8, 0. How many hits occur?",
      choices: [
        "Two hits, because block 0 is requested three times in the sequence",
        "One hit, on the final request for block 0",
        "Zero hits, because every request evicts the block the next one needs",
        "Four hits, because only the first request can miss in a warm cache",
      ],
      answer: 2,
      explanation: "Blocks 0, 4, and 8 all map to line 0, so each request evicts the previous block. Every access therefore misses, even though block 0 is requested three times, which is the classic conflict-miss pattern.",
    },
    {
      q: "A cache has a hit time of 1 nanosecond, a miss rate of 10 percent, and a miss penalty of 100 nanoseconds. What is the average memory access time?",
      choices: [
        "10 nanoseconds, which is the miss rate times the miss penalty alone",
        "5.5 nanoseconds, halfway between the hit time and the miss penalty",
        "101 nanoseconds, because most accesses pay the full miss penalty",
        "11 nanoseconds: 1 plus 0.1 times 100",
      ],
      answer: 3,
      explanation: "Average access time is hit time plus miss rate times miss penalty, which is 1 plus 0.1 times 100, giving 11 nanoseconds. The 90 percent of accesses that hit keep the average close to the hit time.",
    },
  ],
  "logic-sets": [
    {
      q: "In propositional logic, the implication P -> Q is false in exactly one situation. Which one?",
      choices: [
        "P is false and Q is true",
        "P is true and Q is false",
        "P is false and Q is false",
        "P is true and Q is true",
      ],
      answer: 1,
      explanation: "An implication promises that whenever P holds, Q holds too, so it is broken only when P is true and Q is false. When P is false the promise was never triggered, so the implication is considered true regardless of Q.",
    },
    {
      q: "The universe is U = {1, 2, 3, 4, 5} and A = {2, 4}. What is the complement of A relative to U?",
      choices: [
        "{1, 3, 5}",
        "{2, 4}",
        "{1, 2, 3, 4, 5}",
        "The empty set",
      ],
      answer: 0,
      explanation: "The complement contains exactly the elements of the universe that are not in A. Removing 2 and 4 from {1, 2, 3, 4, 5} leaves {1, 3, 5}, while {2, 4} is A itself.",
    },
    {
      q: "What is the negation of the statement \"Every student in the class passed\"?",
      choices: [
        "No student in the class passed the exam, not even the strongest students in the class",
        "Every student in the class failed the exam, with no exceptions of any kind",
        "At least one student in the class did not pass",
        "At least one student in the class passed the exam, possibly all of them",
      ],
      answer: 2,
      explanation: "Negating a universal statement produces an existential one: it is false that everyone passed exactly when at least one student did not pass. Saying nobody passed is much stronger than needed, since a single failure already makes the original statement false.",
    },
    {
      q: "A set A has 4 elements and a set B has 3 elements. How many elements do the power set of A and the Cartesian product A x B have, respectively?",
      choices: [
        "8 and 7",
        "16 and 12",
        "16 and 7, adding the set sizes for the product",
        "12 and 16",
      ],
      answer: 1,
      explanation: "The power set contains every subset of A, and each of the 4 elements is either in or out, giving 2 to the 4th power, which is 16 subsets. The Cartesian product pairs each element of A with each element of B, giving 4 times 3, which is 12 ordered pairs.",
    },
    {
      q: "A truth table shows that P implies Q is true, and P itself is true. What must be true about Q?",
      choices: [
        "Q must be false, because the implication already used up its truth",
        "Q could be either, because implications say nothing about Q",
        "Q must be true, by modus ponens",
        "Q is true only if P is also implied by Q",
      ],
      answer: 2,
      explanation: "An implication P implies Q is false only when P is true and Q is false. Since the implication and P are both true, Q cannot be false, which is the modus ponens rule.",
    },
    {
      q: "Set A has 10 elements, set B has 6 elements, and their intersection has 4 elements. How many elements are in the union of A and B?",
      choices: [
        "16, because the sizes of the two sets simply add together",
        "20, because each shared element is counted twice on purpose",
        "8, because the intersection is subtracted twice from the total",
        "12, because the 4 shared elements are counted once",
      ],
      answer: 3,
      explanation: "Inclusion-exclusion adds the sizes and subtracts the overlap once, since shared elements were counted twice. That gives 10 plus 6 minus 4, which is 12 elements in the union.",
    },
  ],
  "discrete-math": [
    {
      q: "A club with 6 members chooses a president, a vice president, and a secretary, with no member holding two offices. How many outcomes are possible?",
      choices: [
        "120",
        "20",
        "216",
        "18",
      ],
      answer: 0,
      explanation: "There are 6 choices for president, then 5 remaining for vice president, then 4 for secretary, giving 6 times 5 times 4, which is 120. The value 20 would count unordered groups of three, but here the offices are distinct so order matters.",
    },
    {
      q: "Twenty-five items are placed into 12 boxes. By the pigeonhole principle, what can be guaranteed?",
      choices: [
        "Some box contains exactly 3 items",
        "Every box contains at least 2 items",
        "Some box is empty",
        "Some box contains at least 3 items",
      ],
      answer: 3,
      explanation: "If every box held at most 2 items, the boxes could hold at most 24 items, but there are 25, so some box must hold at least 3. The principle guarantees at least 3 in some box, not exactly 3, and it says nothing about every box being nonempty.",
    },
    {
      q: "In an induction proof that 1 + 2 + ... + n = n(n + 1) / 2, the inductive step assumes the formula for n and must prove it for n + 1. Which algebra completes the step?",
      choices: [
        "Substituting n = 1 into both sides of the formula and checking that the two sides agree",
        "Adding n to (n + 1)(n + 2) / 2 and simplifying the result back to n(n + 1) / 2",
        "Adding n + 1 to n(n + 1) / 2 and simplifying to (n + 1)(n + 2) / 2",
        "Dividing both sides of the formula by n + 1 and cancelling the common factor that appears",
      ],
      answer: 2,
      explanation: "The sum up to n + 1 is the sum up to n plus the new term n + 1, so the inductive hypothesis replaces the sum up to n with n(n + 1) / 2. Adding n + 1 and simplifying gives (n + 1)(n + 2) / 2, which is exactly the formula with n replaced by n + 1.",
    },
    {
      q: "How many ways are there to choose a committee of 2 people from a group of 7, where the order of choosing does not matter?",
      choices: [
        "42, counting the order within each chosen pair",
        "14",
        "21",
        "49",
      ],
      answer: 2,
      explanation: "Ordered choices give 7 times 6, which is 42, but each committee is counted twice, once in each order. Dividing by 2 gives 21 committees, which is the binomial coefficient C(7, 2).",
    },
    {
      q: "A sequence is defined by a0 = 1 and each later term is twice the previous term plus 1. Trace the sequence: what is the fourth term, a3?",
      choices: [
        "15, from the sequence 1, 3, 7, 15",
        "9, from doubling each term and adding 1 only at the end",
        "7, because a3 is the third term when counting from a0",
        "31, from applying the rule one extra time",
      ],
      answer: 0,
      explanation: "Applying the recurrence step by step gives a1 equals 3, a2 equals 7, and a3 equals 15. Each term is one less than a power of two, which is the pattern the recurrence builds.",
    },
    {
      q: "How many strings of length 4 can be formed from a 3-letter alphabet if letters may repeat?",
      choices: [
        "24, which is 4 factorial arrangements of the positions",
        "81, which is 3 choices multiplied together 4 times",
        "12, which is 3 letters times 4 positions",
        "64, which is 4 choices multiplied together 3 times",
      ],
      answer: 1,
      explanation: "Each of the 4 positions independently has 3 choices, and independent choices multiply. That gives 3 to the fourth power, which is 81 strings, with repetition allowed throughout.",
    },
  ],
  "complexity-classes": [
    {
      q: "Problem A reduces in polynomial time to problem B, and B is known to be solvable in polynomial time. What follows about A?",
      choices: [
        "A is NP-complete, because it reduces to a problem that is solvable in polynomial time",
        "Nothing can be concluded about A from the reduction and the fact that B is easy",
        "B reduces to A as well, so the two problems are equivalent under polynomial-time reductions",
        "A is also solvable in polynomial time",
      ],
      answer: 3,
      explanation: "To solve A, transform the instance into an instance of B and then run the polynomial-time algorithm for B, and the composition of two polynomial-time steps is polynomial. The reduction direction matters: this argument gives information about A, not a reduction from B to A.",
    },
    {
      q: "Which statement correctly distinguishes a decision problem from the related optimization problem, using the traveling salesperson problem as the example?",
      choices: [
        "The decision version asks whether a tour of length at most k exists; optimization asks for the shortest",
        "The decision version asks for the shortest tour itself; the optimization version asks only whether a tour of length at most k exists",
        "Both versions ask exactly the same question, differing only in the input format used to describe the cities",
        "The decision version is always solvable in polynomial time, because it only needs a yes-or-no answer",
      ],
      answer: 0,
      explanation: "Complexity classes such as NP are defined for yes-or-no decision problems, so the decision version includes a bound k and asks whether a tour within that bound exists. The optimization version asks for the best tour itself, and being able to answer the decision version lets one binary-search the optimum.",
    },
    {
      q: "A problem is in NP because a proposed solution can be checked in polynomial time. What does this fact alone not guarantee?",
      choices: [
        "That checking a proposed solution is fast",
        "That a solution can be found in polynomial time",
        "That the problem can be expressed as a yes-or-no question",
        "That a correct solution, once supplied, will be accepted by the checker",
      ],
      answer: 1,
      explanation: "Membership in NP is about verifying a supplied certificate quickly, not about finding one. Whether every problem whose solutions are easy to check is also easy to solve is exactly the open P versus NP question, so NP membership alone does not promise a fast algorithm.",
    },
  ],
  "automata": [
    {
      q: "A deterministic finite automaton has states q0, q1, and q2, starts in q0, and accepts only in q2. Its transitions are: from q0, a goes to q1 and b stays in q0; from q1, a stays in q1 and b goes to q2; from q2, both a and b stay in q2. Which input string is accepted?",
      choices: [
        "\"ba\"",
        "\"bba\"",
        "\"a\"",
        "\"abb\"",
      ],
      answer: 3,
      explanation: "Reading \"abb\" moves from q0 to q1 on the a, then to q2 on the first b, and stays in q2 on the second b, ending in the accept state. The strings \"ba\", \"bba\", and \"a\" all end in q1, so they are rejected; this machine accepts exactly the strings containing \"ab\" as a substring.",
    },
    {
      q: "Which string is matched by the regular expression `(ab)*a`, where * means zero or more repetitions of the preceding group?",
      choices: [
        "\"abab\"",
        "\"aba\"",
        "\"ba\"",
        "\"abb\"",
      ],
      answer: 1,
      explanation: "The expression matches zero or more copies of \"ab\" followed by a final \"a\", giving strings such as \"a\", \"aba\", and \"ababa\". The string \"abab\" ends in b and \"ba\" does not fit the pattern at all, so neither matches.",
    },
    {
      q: "What extra power does a nondeterministic finite automaton have over a deterministic one, and what is known about the languages they recognize?",
      choices: [
        "It may branch or take epsilon transitions, yet it recognizes exactly the same regular languages",
        "It recognizes strictly more languages than a deterministic automaton, including balanced parentheses and a^n b^n",
        "It has a stack in addition to its states, so it recognizes the context-free languages instead of the regular ones",
        "It can loop forever on some inputs without consuming symbols, so in the end it recognizes no languages at all",
      ],
      answer: 0,
      explanation: "A nondeterministic automaton can branch into multiple possible states and can move without consuming input, but a subset construction converts it into an equivalent deterministic machine. Both therefore recognize exactly the regular languages, and recognizing balanced parentheses requires the stack of a pushdown automaton.",
    },
    {
      q: "A context-free grammar has the single rule S -> aSb together with S -> epsilon, where epsilon is the empty string. Which language does it generate?",
      choices: [
        "All strings over the alphabet {a, b}, including strings where b symbols appear before any a symbols",
        "Strings with more a symbols than b symbols, since each use of the rule adds an a before it adds a b",
        "Strings of some number of a symbols followed by the same number of b symbols",
        "Strings where a and b strictly alternate, starting with a and ending with b, of any even length",
      ],
      answer: 2,
      explanation: "Each use of the first rule wraps one more a on the left and one more b on the right around the inner string, and the second rule ends the process with nothing in the middle. The generated strings are therefore a^n b^n for n at least 0, with equal counts, which no finite automaton can recognize.",
    },
  ],
  "operating-systems": [
    {
      q: "Three processes arrive at time 0 with burst times 4, 3, and 2, and run in that order under first-come, first-served scheduling. What is the average waiting time?",
      choices: [
        "3 time units, the average of the three burst times the processes arrived with",
        "11/3, about 3.67 time units",
        "9/3, exactly 3 time units, from waiting times of 0, 4, and 5",
        "7 time units, the waiting time of the last process to start running",
      ],
      answer: 1,
      explanation: "The first process waits 0, the second waits for the first to finish, which is 4, and the third waits 4 plus 3, which is 7. The average waiting time is (0 + 4 + 7) / 3, which is 11/3, so the longest process running first penalizes both of the others.",
    },
    {
      q: "Three processes arrive at time 0: P1 needs 6 units, P2 needs 2 units, and P3 needs 4 units. Under nonpreemptive shortest-job-first scheduling, in what order do they run, and what is the average waiting time?",
      choices: [
        "P2, P3, P1, with average waiting time 8/3",
        "P1, P3, P2, with average waiting time 8/3",
        "P2, P3, P1, with average waiting time 4",
        "P3, P2, P1, with average waiting time 2",
      ],
      answer: 0,
      explanation: "Shortest-job-first runs the bursts in increasing order, so P2 runs first, then P3, then P1. Their waiting times are 0, 2, and 6, averaging 8/3, which is lower than first-come, first-served would give for the order P1, P2, P3.",
    },
    {
      q: "A system has 3 page frames, initially empty, and uses FIFO page replacement. The reference string is 1, 2, 3, 1, 4. How many page faults occur?",
      choices: [
        "5, faulting on every reference in the string",
        "3",
        "2",
        "4",
      ],
      answer: 3,
      explanation: "The references to 1, 2, and 3 each fault and fill the frames, and the next reference to 1 is a hit. Referencing 4 faults and evicts 1, the oldest loaded page, giving 4 faults in total rather than a fault on every reference.",
    },
    {
      q: "A system has 3 page frames, initially empty. The reference string is 1, 2, 3, 1, 4, 1. How many page faults occur under LRU replacement, and how does FIFO compare on the same string?",
      choices: [
        "Both give 4 faults",
        "LRU gives 5 faults, while FIFO gives 4",
        "LRU gives 4 faults, while FIFO gives 5",
        "Both give 6 faults",
      ],
      answer: 2,
      explanation: "Under LRU, referencing 1 before the fault on 4 makes 2 the least recently used page, so 2 is evicted and the final reference to 1 still hits, for 4 faults. Under FIFO the oldest loaded page is 1, so it is evicted when 4 arrives and the final reference to 1 faults again, giving 5.",
    },
    {
      q: "A virtual address space uses pages of 4 kilobytes, which is 2 to the 12th power bytes. How many bits of a virtual address form the page offset, and what does the remaining high part identify?",
      choices: [
        "4 offset bits, and the high part of the address is the offset within the physical frame",
        "12 offset bits, and the high part of the address identifies which process owns the page",
        "12 offset bits, and the high part is the page number used to find the frame",
        "20 offset bits, and the high part is the page number used to look up the frame in the table",
      ],
      answer: 2,
      explanation: "An offset must distinguish every byte within a page, so a page of 2 to the 12th power bytes needs exactly 12 offset bits. The remaining high bits form the virtual page number, which the page table translates into a physical frame number while the offset passes through unchanged.",
    },
    {
      q: "Three processes run under preemptive shortest-remaining-time-first scheduling. P1 arrives at time 0 needing 8 units, P2 arrives at time 1 needing 4, and P3 arrives at time 2 needing 2. In what order do they finish?",
      choices: [
        "P3 first, then P2, then P1",
        "P1 first, then P2, then P3, in arrival order",
        "P2 first, then P3, then P1, shortest job first",
        "P3 first, then P1, then P2, because P1 started first",
      ],
      answer: 0,
      explanation: "P1 runs until P2 arrives with less remaining time, then P3 arrives shorter still and preempts. P3 finishes at time 4, P2 resumes and finishes next, and P1, with the most remaining, finishes last.",
    },
    {
      q: "A diagram shows process P1 holding resource R1 and waiting for R2, while P2 holds R2 and waits for R1. Each resource has exactly one instance. What is this situation?",
      choices: [
        "Starvation, because one process keeps losing to the other",
        "Deadlock, because each process waits forever for the other",
        "Thrashing, because the system spends its time swapping pages",
        "A race condition, because the result depends on timing",
      ],
      answer: 1,
      explanation: "The waits form a cycle with single-instance resources, so neither process can ever proceed, which is deadlock. Starvation is indefinite postponement while others progress, and thrashing is about paging, not resource waits.",
    },
  ],
  "networking": [
    {
      q: "A subnet is written with the prefix length /26, meaning 26 bits identify the network. How many usable host addresses does the subnet have?",
      choices: [
        "64",
        "30",
        "254",
        "62",
      ],
      answer: 3,
      explanation: "A /26 prefix leaves 32 minus 26, which is 6 host bits, giving 2 to the 6th power, which is 64 addresses. Two of those are reserved as the network and broadcast addresses, leaving 62 usable host addresses.",
    },
    {
      q: "In what order do the messages of the TCP three-way handshake occur when a client opens a connection?",
      choices: [
        "Client sends SYN, server replies SYN-ACK, client sends ACK",
        "Client sends ACK, server replies SYN, client sends SYN-ACK",
        "Server sends SYN, client replies SYN-ACK, server sends ACK",
        "Client sends SYN, server replies ACK, client sends SYN-ACK",
      ],
      answer: 0,
      explanation: "The client initiates with a SYN carrying its starting sequence number, the server acknowledges it and sends its own SYN in the SYN-ACK, and the client acknowledges that with a final ACK. Only after these three messages is the connection established for data transfer.",
    },
    {
      q: "Which pairing of protocol to layer is correct in the standard layered model?",
      choices: [
        "TCP routes packets between networks at the network layer, and IP provides reliable, ordered delivery above it",
        "IP routes packets between networks; TCP provides reliable delivery at the transport layer",
        "HTTP assigns IP addresses to hosts when they join a network, and DNS encrypts the traffic between them",
        "Ethernet provides end-to-end reliable delivery across the whole internet, retransmitting any frames that are lost",
      ],
      answer: 1,
      explanation: "IP is the network-layer protocol responsible for addressing and routing packets across networks, but it offers no delivery guarantee. TCP sits above it at the transport layer and adds reliability, ordering, and flow control between the two endpoints.",
    },
    {
      q: "Trace a message down the protocol stack as it is sent. In what order are the headers added around the application data?",
      choices: [
        "Link header first, then network, then transport, wrapping outward",
        "Network header first, then link, then transport, wrapping outward",
        "Transport header first, then network, then link, wrapping outward",
        "All headers at once, in a single combined header block",
      ],
      answer: 2,
      explanation: "Encapsulation wraps layer by layer: transport adds its header making a segment, network wraps that in a packet, and the link layer wraps the packet in a frame. The receiver unwraps them in reverse order.",
    },
    {
      q: "A routing table has entries for 10.0.0.0/8, 10.1.0.0/16, 10.1.2.0/24, and a default route. A packet arrives addressed to 10.1.2.5. Which entry does the router choose?",
      choices: [
        "10.0.0.0/8, because it is the first entry that matches",
        "The default route, because the address is not listed exactly",
        "10.1.0.0/16, because it balances specificity against table size",
        "10.1.2.0/24, the longest matching prefix",
      ],
      answer: 3,
      explanation: "All three prefixes match the address, and routers choose the longest matching prefix because it is the most specific route. The /24 entry wins over the /16 and /8 entries and the default.",
    },
    {
      q: "A sender transmits a TCP segment starting at sequence number 1000 with 1000 bytes of data. The receiver replies with an acknowledgment number of 2000. What does that acknowledgment mean?",
      choices: [
        "All bytes before 2000 arrived, and 2000 is the next byte expected",
        "The receiver is asking for byte 2000 to be sent again",
        "Exactly 2000 bytes were lost and must be retransmitted",
        "The connection will close after 2000 more bytes",
      ],
      answer: 0,
      explanation: "TCP acknowledgments are cumulative: ACK 2000 means every byte up to 1999 arrived in order. It also names the next byte the receiver expects, which is how the sender knows the segment landed.",
    },
  ],
  "databases-deep": [
    {
      q: "A table has columns (order_id, customer_id, customer_city), where order_id is the key, each order belongs to one customer, and each customer has one city. Which normal form does this violate, and why?",
      choices: [
        "First normal form, because the table has three columns and each row stores more than one fact about an order",
        "Second normal form, because order_id is a single-column key and partial dependencies need a composite key",
        "No normal form is violated; the design is fully normalized because every column depends on order_id",
        "Third normal form, because customer_city depends on customer_id, not the key",
      ],
      answer: 3,
      explanation: "The city is determined by the customer, and the customer is determined by the order, so customer_city depends transitively on the key through the non-key column customer_id. That transitive dependency violates third normal form and means a customer moving cities requires updating every one of their order rows.",
    },
    {
      q: "One transaction reads a value written by another transaction that has not yet committed, and that other transaction then rolls back. What is this anomaly called, and which isolation level prevents it?",
      choices: [
        "A lost update, prevented by read uncommitted isolation, which lets transactions see each other’s writes",
        "A dirty read, prevented by read committed isolation or stronger",
        "A phantom read, prevented only by serializable isolation, since new rows can appear between reads",
        "A deadlock, prevented by two-phase locking, which orders how transactions acquire their locks",
      ],
      answer: 1,
      explanation: "Reading uncommitted data that later disappears on rollback is a dirty read, because the reader acted on a value that never officially existed. Read committed isolation prevents it by only exposing committed values, while read uncommitted is precisely the level that allows it.",
    },
    {
      q: "Why do database indexes typically use B-trees with a large fanout rather than binary search trees?",
      choices: [
        "A high fanout keeps the tree shallow, so a lookup touches few disk pages",
        "B-trees keep their keys unsorted within each node, which makes inserting a new key much faster",
        "Binary search trees cannot store duplicate keys, while database indexes routinely need duplicate entries",
        "B-trees use less memory than any other index structure, because they store no pointers between nodes",
      ],
      answer: 0,
      explanation: "Each B-tree node holds many keys and is sized to match a disk page, so the tree height stays small even for millions of rows. A lookup therefore reads only a few pages from disk, whereas a binary tree would need one page read per level over many more levels.",
    },
    {
      q: "In a transaction schedule, transaction T1 reads a balance, then T2 updates that balance and commits, then T1 reads the balance again and sees a different value. What is this anomaly called?",
      choices: [
        "A dirty read, because T1 read data that was never committed",
        "A lost update, because one of the writes overwrote the other",
        "A non-repeatable read",
        "A phantom read, because new rows appeared between the reads",
      ],
      answer: 2,
      explanation: "Reading the same row twice in one transaction and getting different values, because another transaction committed in between, is a non-repeatable read. A dirty read involves uncommitted data, which T2's commit rules out.",
    },
    {
      q: "A table has columns (order_id, product_id, product_name, quantity), its key is (order_id, product_id), and product_name depends only on product_id. Which normal form does this table violate?",
      choices: [
        "First normal form, because the table contains repeating groups",
        "Third normal form only, because the dependency is transitive",
        "No normal form, because the key uniquely identifies every row",
        "Second normal form, because of the partial dependency on part of the key",
      ],
      answer: 3,
      explanation: "A non-key attribute depending on only part of a composite key is a partial dependency, which second normal form forbids. Moving product_name to a product table keyed by product_id fixes it.",
    },
  ],
  "software-engineering": [
    {
      q: "After a bug fix is merged, the team reruns the existing test suite to confirm that previously working behavior still works. What is this practice called?",
      choices: [
        "Acceptance testing",
        "Load testing",
        "Regression testing",
        "Exploratory testing",
      ],
      answer: 2,
      explanation: "Regression testing checks that a change has not broken behavior that used to work, which is why the existing suite is rerun after every fix. Acceptance testing instead checks the product against user requirements, and load testing checks behavior under heavy traffic.",
    },
    {
      q: "A module has high cohesion and low coupling. What does that say about its design?",
      choices: [
        "It contains many unrelated responsibilities and depends on many other modules for most of the work it does",
        "Its parts serve one focused responsibility, and it depends weakly on other modules",
        "It is tightly bound to the modules it calls, which makes changes safe because everything moves together",
        "Its internal parts are loosely related to one another, which makes the module easy to reuse elsewhere",
      ],
      answer: 1,
      explanation: "Cohesion measures how focused a module is on a single responsibility, and coupling measures how strongly it depends on other modules. High cohesion with low coupling is the goal because such a module is easier to understand, test, and change without ripple effects.",
    },
    {
      q: "A developer follows this sequence for each small feature: write a failing unit test, write just enough code to pass it, then refactor while keeping the test green. What practice is this sequence?",
      choices: [
        "Test-driven development",
        "Waterfall development, because each phase finishes before the next begins",
        "Regression testing, because the same test is run again after refactoring",
        "Acceptance testing, because the customer checks the feature at the end",
      ],
      answer: 0,
      explanation: "Writing the test first, then the code that passes it, then refactoring is test-driven development. Regression testing reruns old tests after a change, and acceptance testing is the customer checking the finished system.",
    },
    {
      q: "A requirements document states: the system must answer 95 percent of search requests within 200 milliseconds. What kind of requirement is this?",
      choices: [
        "A functional requirement, because it describes what the search feature does",
        "A nonfunctional performance requirement",
        "A design constraint, because it names the database the search must use",
        "A user story, because it is written from the searcher's point of view",
      ],
      answer: 1,
      explanation: "Response time says how well the system must perform, not what it must do, so it is a nonfunctional requirement. Functional requirements name behaviors, such as returning matching results for a query.",
    },
    {
      q: "Two branches both edit the same line of the same file in different ways, and then one branch is merged into the other. What happens in version control?",
      choices: [
        "The newer edit silently wins, because version control always keeps the latest change",
        "Both edits are kept one after the other, so the file ends up with two copies of the line",
        "A merge conflict that a person must resolve by choosing the final text",
        "The merge is refused forever, and one branch has to be deleted and rewritten",
      ],
      answer: 2,
      explanation: "When both sides changed the same line, the tool cannot know which version is intended, so it reports a merge conflict. A person edits the file to the intended final text and completes the merge.",
    },
    {
      q: "Trace this test code.\n\n```\ndef add(a, b):\n    return a - b\nassert add(2, 3) == 5\nprint(\"passed\")\n```\n\nWhat happens when it runs?",
      choices: [
        "\"passed\" prints, because assert only warns when a check fails",
        "5 prints, because assert prints the value it checked",
        "Nothing runs, because a function must be defined after it is called",
        "The assertion fails and \"passed\" is never printed",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `def add(a, b):` defines a function taking two inputs, and `return a - b` hands back their difference, which is a bug because the name promises addition. The `assert` line calls add(2, 3), gets -1, and checks it against 5, and a failed assert stops the program with an error. So the `print` line is never reached and \"passed\" does not appear. This is the unit-test idiom: one small check that fails loudly the moment behavior drifts from the specification.",
    },
    {
      q: "A stock-price display, a chart, and an alert service must all update whenever a price changes, without the price object knowing who they are. Which design pattern fits this diagram of one source and many listeners?",
      choices: [
        "Observer, where listeners subscribe and get notified of changes",
        "Singleton, where only one instance of the price object may exist",
        "Adapter, where one interface is converted into another interface",
        "Factory, where object creation is delegated to a separate method",
      ],
      answer: 0,
      explanation: "One subject notifying many subscribed listeners is the Observer pattern. Singleton restricts instance count, Adapter converts interfaces, and Factory hides how objects are created, none of which broadcast changes.",
    },
    {
      q: "An input field accepts integers from 1 to 100 inclusive. Which set of test values best follows boundary value analysis for this range?",
      choices: [
        "1, 50, and 100, covering the start, middle, and end of the range",
        "0, 1, 100, and 101",
        "0, 50, and 101, covering below, inside, and above the range",
        "1 and 100 only, because those are the smallest and largest legal values",
      ],
      answer: 1,
      explanation: "Boundary value analysis tests just inside and just outside each edge, where off-by-one bugs live. For 1 to 100 that means 0 and 1 at the low edge and 100 and 101 at the high edge.",
    },
    {
      q: "A continuous integration pipeline runs these steps in order: build, unit tests, integration tests, deploy to staging. A change breaks a unit test. What should the pipeline do?",
      choices: [
        "Skip to deployment, because staging is where real problems are found",
        "Run the integration tests twice, to check whether the failure was a fluke",
        "Stop and report failure, without deploying the broken change",
        "Deploy only the files that changed, since the rest of the system still works",
      ],
      answer: 2,
      explanation: "Each pipeline step gates the next, so a failing unit test stops the sequence and the change is not deployed. That fast, automatic feedback is the point of continuous integration.",
    },
    {
      q: "Trace this code and count its independent paths.\n\n```\ndef grade(score, bonus):\n    result = \"fail\"\n    if score >= 60:\n        result = \"pass\"\n    if bonus:\n        result = result + \"+\"\n    return result\n```\n\nWhat is the cyclomatic complexity of this function?",
      choices: [
        "2, one for each if statement in the function",
        "4, one for every line that can execute",
        "1, because the function always returns a single value",
        "3, one for each decision plus one",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `def grade(score, bonus):` defines the function, `result = \"fail\"` sets the default outcome, and the first `if` upgrades it to \"pass\" when the score reaches 60. The second `if` appends a plus when a bonus applies, and `return result` hands back the final string. Cyclomatic complexity counts decision points plus one, and this is the branching idiom it measures: two independent ifs give three independent paths through the code, so the complexity is 3, not 2.",
    },
    {
      q: "Before final delivery, the customer runs the system against the agreed requirements to decide whether to accept it. What is this stage called?",
      choices: [
        "Acceptance testing",
        "Unit testing, because the customer checks one requirement at a time",
        "Integration testing, because the whole system is assembled by then",
        "Regression testing, because earlier features might have broken",
      ],
      answer: 0,
      explanation: "The customer checking the finished system against the requirements, to accept or reject it, is acceptance testing. Unit and integration testing are done by developers earlier, on smaller pieces.",
    },
    {
      q: "A team follows waterfall: all requirements are frozen up front, then design, then code, then testing at the very end. What is the classic risk of this sequence?",
      choices: [
        "The team ships too often, so users cannot keep up with the changes",
        "A misunderstood requirement is discovered late, when fixing it is most expensive",
        "Developers refactor too much, because no phase ever officially ends",
        "Testing happens before coding, so tests are written against imaginary behavior",
      ],
      answer: 1,
      explanation: "Waterfall delays working software until late, so a wrong assumption in the frozen requirements surfaces at final testing. Changing requirements then means redoing design and code, which is why iterative processes seek feedback earlier.",
    },
    {
      q: "In a class diagram, an Order contains OrderLine objects, and deleting an Order deletes its OrderLines with it. Which relationship is this?",
      choices: [
        "Aggregation, where the parts exist independently of the whole",
        "Inheritance, where OrderLine is a specialized kind of Order",
        "Composition, where the parts cannot outlive the whole",
        "Association, where the two classes merely know about each other",
      ],
      answer: 2,
      explanation: "When the part's lifetime is bound to the whole, so deleting the order deletes its lines, the relationship is composition. Aggregation is the weaker form where parts survive on their own.",
    },
    {
      q: "A tool scans source code without running it and reports an unused variable and a possible null dereference. What kind of analysis is this?",
      choices: [
        "Dynamic analysis, because the tool watches the program while it runs",
        "Black-box testing, because the tool only sees inputs and outputs",
        "Load testing, because the tool checks behavior under heavy traffic",
        "Static analysis, examining code without executing it",
      ],
      answer: 3,
      explanation: "Examining code without executing it is static analysis, which catches problems like unused variables early. Dynamic analysis and testing require the program to actually run.",
    },
  ],
  "programming-languages": [
    {
      q: "Trace this code in a language with lexical scoping, where a function body looks up free variables in the scope where the function was defined.\n\n```\nx = 1\ndef f():\n    return x\ndef g():\n    x = 2\n    return f()\nprint(g())\n```\n\nWhat prints?",
      choices: [
        "1",
        "2",
        "An error, because x is not defined inside f",
        "0",
      ],
      answer: 0,
      explanation: "In plain English, line by line: `x = 1` creates an outer variable holding 1. The definition `def f(): return x` makes a function whose body refers to that outer `x`, since `f` defines no `x` of its own. Then `def g()` defines a second function that creates its own local `x = 2` and returns whatever `f()` gives, and the last line prints the result of calling `g()`. This is lexical scoping: a function looks up free variables where it was defined, not where it was called. So `f` finds the outer 1 and 1 prints; the local 2 inside `g` would only win under dynamic scoping.",
    },
    {
      q: "In a language with lexical closures, a closure is created inside a function and returned to the caller. What does the closure retain access to after the enclosing function has returned?",
      choices: [
        "Only copies of the values those variables held at creation time, in every language that supports closures",
        "Nothing at all; captured variables are freed as soon as the enclosing function returns to its caller",
        "The caller’s local variables at each call site, looked up dynamically whenever the closure is invoked",
        "The captured variables of the enclosing scope, kept alive while the closure exists",
      ],
      answer: 3,
      explanation: "A closure bundles a function with references to the variables of the scope where it was created, and those variables stay alive while the closure can still be called. That is why a counter closure can keep incrementing its own private count across calls.",
    },
    {
      q: "How does a bytecode virtual machine, as used by Java or Python, execute a program?",
      choices: [
        "Source is translated directly to machine code for one specific processor before distribution, with no intermediate form",
        "The virtual machine runs the source text line by line with no intermediate form, parsing each line as it executes",
        "Source compiles to portable bytecode, which the virtual machine interprets or compiles at runtime",
        "Bytecode is executed by the CPU hardware directly on all machines, because every processor understands the same bytecode",
      ],
      answer: 2,
      explanation: "Compiling to bytecode gives a portable intermediate form that is not tied to one processor. The virtual machine then executes that bytecode, often compiling hot parts to native code just in time, which combines portability with much of the speed of native execution.",
    },
  ],
  "relations-and-proofs": [
    {
      q: "A function f from {1, 2, 3} to {a, b, c} is defined by f(1) = a, f(2) = a, and f(3) = b. Which description is correct?",
      choices: [
        "f is injective but not surjective, because c is never hit by any input value",
        "f is surjective but not injective, because a is hit by two different input values",
        "f is neither injective nor surjective",
        "f is bijective, because the domain and codomain have the same size",
      ],
      answer: 2,
      explanation: "The function is not injective because both 1 and 2 map to a, so two inputs share an output. It is not surjective because c is never produced as an output, and a bijection would need both properties at once.",
    },
    {
      q: "An equivalence relation on a set partitions the set into equivalence classes. Which property of the classes always holds?",
      choices: [
        "Every class contains exactly the same number of elements",
        "There is always exactly one class",
        "Classes may overlap as long as they share the reflexive elements",
        "The classes are disjoint and together cover the whole set",
      ],
      answer: 3,
      explanation: "Every element belongs to its own class by reflexivity, so the classes cover the set, and if two classes shared an element, symmetry and transitivity would force them to be the same class. Classes therefore form a partition, though they need not have equal sizes.",
    },
    {
      q: "To disprove the claim \"for every integer n, n squared + n is odd\", which approach works?",
      choices: [
        "Give a counterexample, such as n = 1, where the value is 2 and even",
        "Prove the claim for n = 2 and n = 3 separately, then generalize the pattern to every remaining integer",
        "Show the claim holds for all even n, which covers half of the integers the claim talks about",
        "Prove the claim for n = 0 and then carry it to every integer by induction",
      ],
      answer: 0,
      explanation: "A universal claim is destroyed by a single counterexample, and n = 1 gives 1 + 1 = 2, which is even. Checking a few cases where a claim holds can never prove it for all integers, which is why the counterexample is the decisive move here.",
    },
    {
      q: "A relation on the set {1, 2, 3} contains the pairs (1,1), (2,2), (3,3), (1,2), (2,1), (2,3), and (3,2). Which properties does it have?",
      choices: [
        "Reflexive, symmetric, and transitive, so it is an equivalence relation",
        "Symmetric and transitive, but not reflexive",
        "Reflexive and symmetric, but not transitive",
        "Reflexive and transitive, but not symmetric",
      ],
      answer: 2,
      explanation: "Every element relates to itself and every pair appears in both directions, so it is reflexive and symmetric. But 1 relates to 2 and 2 relates to 3 while 1 does not relate to 3, so transitivity fails.",
    },
    {
      q: "The relation 'has the same remainder when divided by 3' is applied to the numbers 0 through 8. Into how many equivalence classes does it partition them?",
      choices: [
        "9 classes, because every number is its own class",
        "1 class, because all the numbers are related to each other",
        "6 classes, because the numbers pair up by remainder",
        "3 classes, one for each possible remainder",
      ],
      answer: 3,
      explanation: "Remainders modulo 3 can only be 0, 1, or 2, and numbers sharing a remainder form one class. So the nine numbers split into exactly 3 equivalence classes of three numbers each.",
    },
    {
      q: "Consider all functions from a 3-element set to a 2-element set. Which statement about them is correct?",
      choices: [
        "There are 8 functions, and none of them is injective",
        "There are 6 functions, and some of them are injective",
        "There are 9 functions, and exactly one is bijective",
        "There are 8 functions, and exactly half of them are surjective",
      ],
      answer: 0,
      explanation: "Each of the 3 inputs chooses one of 2 outputs, giving 2 cubed, which is 8 functions. By the pigeonhole principle two inputs must share an output, so no function can be injective, let alone bijective.",
    },
  ],
  "probability-and-number-theory": [
    {
      q: "The Euclidean algorithm computes gcd(48, 18) by repeatedly replacing the larger number with the remainder. What is the gcd, and what is the first remainder computed?",
      choices: [
        "The gcd is 6, and the first remainder computed is 48 mod 18 = 2",
        "The gcd is 6, and the first remainder is 48 mod 18 = 12",
        "The gcd is 12, and the first remainder computed is 12, which then divides 18",
        "The gcd is 3, and the first remainder computed is 12, which then leads down to 3",
      ],
      answer: 1,
      explanation: "The steps are 48 mod 18 = 12, then 18 mod 12 = 6, then 12 mod 6 = 0, so the last nonzero remainder, 6, is the gcd. Answering 12 stops after the first step and mistakes an intermediate remainder for the final result.",
    },
    {
      q: "A fair six-sided die is rolled once. What is the expected value of the number shown?",
      choices: [
        "3, the middle face of the die when the faces are listed in increasing order",
        "4, because the higher faces are slightly more likely than the lower ones",
        "21, the sum of all six faces of the die added together",
        "3.5",
      ],
      answer: 3,
      explanation: "The expected value is the average of the equally likely outcomes 1 through 6, whose sum is 21. Dividing by 6 gives 3.5, which need not be an outcome the die can actually show.",
    },
    {
      q: "Working modulo 7, what is the multiplicative inverse of 3, meaning the value x with 3x congruent to 1 modulo 7?",
      choices: [
        "2",
        "5",
        "3, because a number and its inverse must match modulo 7",
        "6",
      ],
      answer: 1,
      explanation: "Multiplying 3 by 5 gives 15, and 15 mod 7 is 1, so 5 is the inverse of 3 modulo 7. The other candidates give 3 times 2 = 6, 3 times 3 = 2, and 3 times 6 = 4 modulo 7, none of which equals 1.",
    },
    {
      q: "In a table of 1000 people, 10 have a condition and 9 of those test positive, while 99 of the 990 without it also test positive. Given a positive test, what is the probability the person has the condition?",
      choices: [
        "90 percent, matching how often the test catches the condition",
        "9 out of 108, about 8 percent",
        "9 out of 1000, just under 1 percent of everyone tested",
        "About 50 percent, because positive results split evenly",
      ],
      answer: 1,
      explanation: "There are 9 true positives and 99 false positives, so 108 positives in total. Only 9 of those have the condition, giving 9 out of 108, about 8 percent, far below the test's detection rate.",
    },
    {
      q: "Three fair coins are flipped. What is the probability of getting exactly two heads?",
      choices: [
        "1 out of 4, because two heads is one of four head counts",
        "1 out of 2, because heads and tails are equally likely",
        "3 out of 8, since three of the eight outcomes qualify",
        "3 out of 6, because order does not matter for coin flips",
      ],
      answer: 2,
      explanation: "There are 8 equally likely outcomes, and exactly two heads occurs in three of them, depending on which coin shows tails. So the probability is 3 out of 8.",
    },
    {
      q: "Working modulo 5, the powers of 2 cycle through 2, 4, 3, 1. What is 2 to the 10th power modulo 5?",
      choices: [
        "1, because every tenth power is a multiple of the modulus",
        "2, because the exponent 10 is even",
        "0, because 1024 is divisible by 5",
        "4, because the cycle position of the 10th power matches the 2nd",
      ],
      answer: 3,
      explanation: "The cycle length is 4, and 10 mod 4 is 2, so the 10th power matches the 2nd power in the cycle, which is 4. Directly, 1024 divided by 5 leaves remainder 4.",
    },
  ],
  "data-representation": [
    {
      q: "In 8-bit two’s complement representation, what bit pattern represents -5?",
      choices: [
        "11111011",
        "10000101",
        "11111010",
        "00000101",
      ],
      answer: 0,
      explanation: "To negate 5, which is 00000101, invert every bit to get 11111010 and then add 1, giving 11111011. The pattern 10000101 is sign-and-magnitude representation instead, which is not how two’s complement encodes negative numbers.",
    },
    {
      q: "What is the hexadecimal number 0x2F in decimal?",
      choices: [
        "215",
        "45",
        "47",
        "32",
      ],
      answer: 2,
      explanation: "The digit 2 is in the sixteens place and F stands for 15, so the value is 2 times 16 plus 15, which is 47. Reading the digits as decimal, or treating F as 5, gives the incorrect alternatives.",
    },
    {
      q: "In 8-bit two’s complement arithmetic, what is the result of adding 1 to 127, and what is this phenomenon called?",
      choices: [
        "The result is 128, stored in the same 8 bits without any problem or loss of information",
        "The result wraps to -128, an example of signed overflow",
        "The result wraps around to 0, an example of unsigned underflow in two’s complement arithmetic",
        "The operation traps and the program always stops, because 127 is the largest representable value",
      ],
      answer: 1,
      explanation: "The largest 8-bit two’s complement value is 127, whose pattern is 01111111, and adding 1 gives 10000000, which represents -128. This signed overflow wraps silently in most languages, which is why range checks matter when values approach the limit.",
    },
    {
      q: "Why does UTF-8 use a variable number of bytes per character instead of a fixed width for every character?",
      choices: [
        "ASCII characters take one byte and rarer characters take more, saving space while covering all of Unicode",
        "Variable width makes every character the same size in memory, so indexing by character stays constant time",
        "Fixed-width encodings cannot represent ASCII characters at all, because ASCII predates Unicode by decades",
        "UTF-8 uses more bytes for ASCII than for other characters, which keeps common text aligned to word boundaries",
      ],
      answer: 0,
      explanation: "UTF-8 encodes the ASCII range in a single byte, identical to plain ASCII, and uses two to four bytes for the rest of Unicode. That keeps text in common scripts compact while still representing every character, which a fixed 4-byte encoding would waste space doing.",
    },
    {
      q: "What decimal value does the binary fraction 0.101 represent?",
      choices: [
        "0.101, because the digits keep their decimal meaning",
        "0.625, from one half plus one eighth",
        "0.5, because only the first bit after the point counts",
        "0.75, from one half plus one quarter",
      ],
      answer: 1,
      explanation: "Bits after the binary point are worth halves, quarters, and eighths. So 0.101 is 1/2 plus 0/4 plus 1/8, which is 0.625, and the zero bit contributes nothing.",
    },
    {
      q: "The 8-bit two's complement pattern for -5 is 11111011. Sign-extending it to 16 bits gives which pattern?",
      choices: [
        "0000000011111011, padding the new positions with zeros",
        "1111111100000101, moving the magnitude into the low byte",
        "1111111111111011, copying the sign bit into the new positions",
        "0000000000000101, because the sign is stored separately",
      ],
      answer: 2,
      explanation: "Sign extension copies the sign bit into every new high position, preserving the value -5. Padding with zeros would turn the pattern into a large positive number instead.",
    },
  ],
  "concurrency-and-scheduling": [
    {
      q: "Two processes arrive at time 0: P1 needs 3 units of CPU and P2 needs 2 units. They run under round-robin scheduling with a time quantum of 2, and P1 runs first. At what times do P2 and P1 finish?",
      choices: [
        "P1 finishes at time 3 and P2 finishes at time 5",
        "P2 finishes at time 2 and P1 finishes at time 5",
        "Both finish at time 5",
        "P2 finishes at time 4 and P1 finishes at time 5",
      ],
      answer: 3,
      explanation: "P1 runs for one quantum of 2 units and is preempted with 1 unit left, then P2 runs its full 2 units and finishes at time 4. P1 then runs its remaining unit and finishes at time 5, so round robin lets the shorter job complete before the longer one despite starting second.",
    },
    {
      q: "A counting semaphore initialized to 3 guards a pool of identical resources, and each process waits on the semaphore before taking a resource and signals it when done. How many processes can hold a resource at the same time?",
      choices: [
        "Exactly 1",
        "At most 4",
        "At most 3",
        "Unlimited, because semaphores only count",
      ],
      answer: 2,
      explanation: "The semaphore value represents how many resources are currently free, and each successful wait decrements it, blocking when it reaches zero. Starting from 3 therefore admits at most 3 processes at once, while a binary semaphore initialized to 1 would admit only one, like a mutex.",
    },
    {
      q: "Deadlock requires four conditions, including circular wait. A system prevents deadlock by requiring every process to acquire locks in a fixed global order. Which condition does this break, and why?",
      choices: [
        "Mutual exclusion, because locks acquired in a fixed global order can safely be shared between processes",
        "Hold and wait, because processes must release every lock they hold before requesting any additional locks",
        "Circular wait, because a cycle would require acquiring some lock out of order",
        "No preemption, because the fixed ordering now lets the system take locks away from a waiting process",
      ],
      answer: 2,
      explanation: "If all processes request locks in the same global order, a waiting cycle would require the lock numbers around the cycle to both increase and return to the start, which is impossible. The locks are still mutually exclusive and still held while waiting, so it is specifically the circular wait condition that is broken.",
    },
    {
      q: "In priority scheduling, a low-priority process may never run because higher-priority work keeps arriving. What is this problem called, and what technique addresses it?",
      choices: [
        "Deadlock, addressed by preempting the low-priority process whenever a higher-priority process becomes ready",
        "Thrashing, addressed by adding more memory so the low-priority process stops paging its working set in and out",
        "Priority inversion, addressed by lowering all priorities until the waiting process is no longer at the bottom",
        "Starvation, addressed by aging, which gradually raises the waiting priority",
      ],
      answer: 3,
      explanation: "Starvation means a process waits indefinitely without making progress even though the system as a whole is busy. Aging fixes it by slowly increasing the effective priority of processes that have waited a long time, guaranteeing they eventually run.",
    },
    {
      q: "A bounded buffer uses semaphores empty, full, and mutex, starting at N, 0, and 1. The buffer is completely full and a producer tries to add an item. On which semaphore does the producer block?",
      choices: [
        "On full, because the buffer has no items to take",
        "On mutex, because the consumer holds the lock forever",
        "On none of them, because producers never wait in this scheme",
        "On empty, because no free slot exists yet",
      ],
      answer: 3,
      explanation: "The producer waits on empty before inserting, and empty is zero when the buffer is full. It blocks there until a consumer removes an item and signals empty, while full is what consumers wait on.",
    },
    {
      q: "Three processes run under nonpreemptive shortest-job-first scheduling. P1 arrives at time 0 needing 6 units, P2 arrives at time 1 needing 2, and P3 arrives at time 2 needing 3. What is the average waiting time?",
      choices: [
        "About 3.67 units, from waits of 0, 5, and 6",
        "About 1.67 units, because the shortest job runs first overall",
        "About 5 units, the average of the three burst times",
        "Zero, because shortest-job-first never makes a process wait",
      ],
      answer: 0,
      explanation: "Only P1 is present at time 0, so it runs first despite being longest, finishing at time 6. P2 then waits 5 units and P3 waits 6, averaging 11 divided by 3, about 3.67.",
    },
    {
      q: "Trace this code, where two threads each run the loop shown.\n\n```\ncounter = 0\nlock = Lock()\n# each of two threads runs:\nfor i in range(1000):\n    with lock:\n        counter = counter + 1\nprint(counter)\n```\n\nWhat prints?",
      choices: [
        "Some value below 2000, because increments overwrite each other",
        "Exactly 2000, because the lock makes each increment atomic",
        "Exactly 1000, because the threads share one loop counter",
        "Exactly 2001, because the initial zero is counted as an increment",
      ],
      answer: 1,
      explanation: "In plain English, line by line: `counter = 0` creates the shared total, `lock = Lock()` creates the guard, and the comment says both threads run the loop below. Each pass enters `with lock:`, which lets only one thread inside at a time, then `counter = counter + 1` reads, adds, and writes back safely before the lock is released. Finally `print(counter)` shows the total. This is the mutual-exclusion idiom: without the lock the read-add-write steps could interleave and lose updates, but with it all 2000 increments land.",
    },
  ],
  "distributed-systems": [
    {
      q: "Three replicas of a value must support reads and writes that overlap enough to stay consistent. With N = 3 replicas, a write quorum of W = 2, and a read quorum of R = 2, why does this configuration work?",
      choices: [
        "Because R + W > N, so read and write quorums always overlap in a replica",
        "Because R + W = N exactly, so reads and writes never touch the same replica and cannot conflict with each other",
        "Because each of the three replicas stores a different value, and the reader picks whichever value it prefers",
        "Because quorums eliminate the need for replicas to communicate with each other after a write has completed",
      ],
      answer: 0,
      explanation: "With 3 replicas, any 2 chosen for a write and any 2 chosen for a read must share at least one replica, since 2 plus 2 exceeds 3. That overlapping replica holds the latest written value, so the reader can detect and use it, which is the point of the quorum condition R + W > N.",
    },
    {
      q: "In a distributed system, a node that keeps running but sends arbitrary or contradictory messages to different peers is exhibiting which kind of fault?",
      choices: [
        "A crash fault",
        "A Byzantine fault",
        "A partition fault",
        "An omission fault, where messages are simply lost",
      ],
      answer: 1,
      explanation: "A Byzantine fault is the most general failure, where a faulty node may behave arbitrarily, including lying differently to different peers. A crash fault is the simpler case where the node simply stops, which is much easier for the remaining nodes to tolerate.",
    },
  ],
  "security-basics": [
    {
      q: "A web application builds a database query by pasting user input directly into the query string. What attack does this enable, and what is the standard defense?",
      choices: [
        "Cross-site scripting, defended by encrypting the database so injected scripts cannot be read back by browsers",
        "A denial of service, defended by adding more servers so the extra query load can be absorbed during an attack",
        "Password cracking, defended by salting the user input before it is pasted into the query string sent to the database",
        "SQL injection, defended by parameterized queries that keep input separate from the query",
      ],
      answer: 3,
      explanation: "When user input is pasted into a query, crafted input can change the meaning of the query itself, which is SQL injection. Parameterized queries fix the query structure in advance and pass the input as data only, so it can never be reinterpreted as query syntax.",
    },
    {
      q: "A sender signs a message with a private key, and receivers verify it with the corresponding public key. What does a successful verification establish?",
      choices: [
        "The message contents are secret from everyone except the receiver, who alone can decrypt and read them",
        "The message came from the private-key holder and was not altered",
        "The receiver is the only party who can read the message, because verification uses the public key",
        "The message was delivered exactly once and cannot be replayed by an attacker later on",
      ],
      answer: 1,
      explanation: "Signing with the private key and verifying with the public key provides authenticity and integrity, because only the key holder could produce a signature that verifies, and any alteration breaks it. It provides no secrecy, since anyone with the public key can read the message and check the signature.",
    },
  ],
  "intelligent-systems": [
    {
      q: "In A* search, the heuristic estimates the remaining cost to the goal. What must be true of the heuristic for A* to guarantee an optimal path?",
      choices: [
        "It must never overestimate the true remaining cost",
        "It must always overestimate, to explore fewer nodes",
        "It must equal the exact remaining cost for every node",
        "It must be zero for all nodes",
      ],
      answer: 0,
      explanation: "An admissible heuristic never overestimates the true remaining cost, which ensures A* does not discard the optimal path by thinking it looks too expensive. Setting the heuristic to zero still works but degenerates into uniform-cost search, and overestimating can return a suboptimal path.",
    },
    {
      q: "A classifier produces 80 true positives, 20 false positives, and 10 false negatives on a test set. What is its precision?",
      choices: [
        "About 89 percent",
        "About 73 percent",
        "80 percent",
        "20 percent",
      ],
      answer: 2,
      explanation: "Precision is the fraction of positive predictions that are correct, which is 80 divided by 80 plus 20, giving 80 percent. The value near 89 percent is the recall, 80 divided by 80 plus 10, which measures how many actual positives were found instead.",
    },
  ],
  "hci-graphics-ethics": [
    {
      q: "According to Fitts’s law, which change makes a button faster to click?",
      choices: [
        "Making the button smaller and farther away, so the pointer travels a shorter, more precise path to reach it",
        "Making the button larger and placing it closer to where the pointer starts",
        "Giving the button a longer, more descriptive text label so users can find it faster by reading the screen",
        "Moving the button to a random position each time, so users stay alert and move the pointer more quickly",
      ],
      answer: 1,
      explanation: "Fitts’s law says the time to acquire a target grows with the distance to it and shrinks with its size. A larger, nearer button is therefore faster to click, which is why important actions get big targets and screen edges are valuable because the pointer cannot overshoot them.",
    },
    {
      q: "A pixel color is stored with 8 bits each for red, green, and blue. How many distinct colors can be represented?",
      choices: [
        "About 16.7 million, which is 2 to the 24th power",
        "256, because each of the three channels can take 256 different values on its own",
        "About 65 thousand, which is 2 to the 16th power",
        "24, one distinct color for each bit used to store the pixel",
      ],
      answer: 0,
      explanation: "The three channels together use 24 bits, so the number of combinations is 2 to the 24th power, which is 16,777,216 colors. The value 256 counts the levels of a single channel, not the combinations across all three.",
    },
  ],
  "binary-search-patterns": [
    {
      q: "A predicate on capacities is false, false, true, true, true for capacities 10, 20, 30, 40, 50, and it stays true for all larger capacities. Binary search on the answer finds what?",
      choices: [
        "50, the largest capacity tested",
        "20, the largest capacity for which the predicate is false",
        "The predicate cannot be searched because it is not a sorted array",
        "30, the smallest capacity for which the predicate is true",
      ],
      answer: 3,
      explanation: "A monotone predicate that switches from false to true exactly once can be binary searched just like a sorted array. The search converges on the boundary, which is 30, the smallest feasible capacity, rather than the largest value tested.",
    },
    {
      q: "The sorted array [4, 5, 6, 7, 0, 1, 2] was rotated once. Searching for 0, the middle element is 7. Which half is searched next, and why?",
      choices: [
        "The left half, because 0 is less than the middle element 7 and binary search always follows the smaller side",
        "The left half, because it contains the larger elements and 0 must be hiding among them after the rotation",
        "The right half, because the sorted left half [4, 5, 6, 7] cannot contain 0",
        "Neither half; once an array has been rotated, binary search is impossible and a linear scan is required",
      ],
      answer: 2,
      explanation: "In a rotated sorted array at least one half is always in sorted order, and here the left half [4, 5, 6, 7] is sorted with a range that excludes 0. The target must therefore be in the right half, so half the array is still discarded at each step even though the whole array is not sorted.",
    },
    {
      q: "A sorted array has unknown length, and a target sits near index 100. Exponential search first probes indexes 1, 2, 4, 8, and so on until it brackets the target, then binary searches inside the bracket. What is the running time in terms of the target position i?",
      choices: [
        "O(i), because every element before the target position is examined at least once during the probing phase",
        "O(sqrt i), because the probes jump by doubling and the square root counts how many doublings are needed",
        "O(log i), because the bracketing probes and the binary search are both logarithmic",
        "O(1), because the bracket around the target is found immediately, no matter how far away the target sits",
      ],
      answer: 2,
      explanation: "Doubling the probe index reaches past position i after about log i probes, and the bracket found has size proportional to i, so binary searching it also takes O(log i) steps. The total is O(log i), which is valuable when the array length is unknown or the target is near the front.",
    },
  ],
  "prefix-sums": [
    {
      q: "For the array [3, -1, 4, 2], prefix sums with a leading zero are [0, 3, 2, 6, 8]. What is the sum of the elements at indexes 1 through 2, and how is it computed from the prefix sums?",
      choices: [
        "3, computed as prefix[2] minus prefix[1], which is 2 minus 3",
        "6, computed as prefix[3] alone",
        "5, computed as prefix[4] minus prefix[1]",
        "3, computed as prefix[3] minus prefix[1], which is 6 minus 3",
      ],
      answer: 3,
      explanation: "The sum over indexes 1 through 2 is -1 plus 4, which is 3. In prefix terms it is prefix[3] minus prefix[1], because prefix[3] totals the first three elements and subtracting prefix[1] removes the element before the range.",
    },
    {
      q: "A difference array records range updates: adding 3 to indexes 1 through 3 of a zero array of length 5 is done by adding 3 at index 1 and subtracting 3 at index 4, then taking prefix sums. What array results?",
      choices: [
        "[0, 3, 3, 3, 0]",
        "[0, 3, 3, 0, 0]",
        "[3, 3, 3, 3, 0]",
        "[0, 3, 6, 9, 9]",
      ],
      answer: 0,
      explanation: "The prefix sums of the difference array stay at 0 before index 1, rise to 3 at index 1, and hold at 3 until the subtraction at index 4 brings them back to 0. The result is [0, 3, 3, 3, 0], so each range update costs O(1) instead of touching every element in the range.",
    },
    {
      q: "A two-dimensional prefix sum table P stores sums over rectangles from the top-left corner. The sum over a sub-rectangle is computed by inclusion-exclusion. Which description is correct?",
      choices: [
        "Add the four corner values of the rectangle, counting the top-left corner twice because it belongs to both strips",
        "Take the large rectangle, subtract the strips above and left, and add back the corner subtracted twice",
        "Take the large rectangle and subtract the corner region once, leaving the strips above and to the left included",
        "Multiply the row prefix sum by the column prefix sum and divide by the value stored at the top-left corner",
      ],
      answer: 1,
      explanation: "The large prefix rectangle includes extra strips above and to the left of the target, so both strips are subtracted. The top-left corner region lies in both strips and was subtracted twice, so it is added back once, which is the inclusion-exclusion correction.",
    },
  ],
  "intervals": [
    {
      q: "Meetings occupy the intervals [1, 3], [2, 6], [8, 10], and [15, 18]. After merging overlapping intervals, what remains?",
      choices: [
        "[1, 3], [2, 6], [8, 10], and [15, 18]",
        "[1, 10] and [15, 18]",
        "[1, 6] and [8, 18]",
        "[1, 6], [8, 10], and [15, 18]",
      ],
      answer: 3,
      explanation: "The intervals [1, 3] and [2, 6] overlap, so they merge into [1, 6], while [8, 10] and [15, 18] overlap nothing and stay separate. Sorting by start time first is what makes this single left-to-right pass possible.",
    },
    {
      q: "Meetings run from 9 to 10, 9 to 11, and 10 to 12, where a meeting ending at 10 frees its room for one starting at 10. What is the minimum number of rooms needed?",
      choices: [
        "3, giving every meeting a room of its own",
        "2",
        "1",
        "4",
      ],
      answer: 1,
      explanation: "At time 9 two meetings start together, so at least 2 rooms are required. The meeting ending at 10 frees a room for the one starting at 10, so 2 rooms suffice, and the answer is the maximum number of meetings overlapping at any instant.",
    },
  ],
  "heap-top-k": [
    {
      q: "A min-heap holds the 3 largest values seen so far from the stream 5, 1, 9, 3, 7, replacing its root whenever a larger value arrives. What does the heap contain at the end, and what is its root?",
      choices: [
        "It contains {5, 7, 9} with root 5",
        "It contains {1, 3, 5} with root 1",
        "It contains {7, 9} with root 7",
        "It contains {3, 7, 9} with root 3, keeping the later arrivals",
      ],
      answer: 0,
      explanation: "The heap first holds 5, 1, and 9, then 3 replaces the root 1, and then 7 replaces the new root 3, leaving {5, 7, 9}. The root of a min-heap is its smallest element, 5, which is exactly the threshold a new value must beat to enter the top 3.",
    },
    {
      q: "A running median is maintained with two heaps: a max-heap for the lower half of the values and a min-heap for the upper half, with sizes differing by at most one. Why does this arrangement expose the median in O(1) time?",
      choices: [
        "The two heaps together keep all values fully sorted, so the middle element can be read off by index",
        "The median is stored separately and updated by scanning both heaps from root to leaves after every insertion",
        "The median sits at one or both heap roots, the largest lower value and the smallest upper value",
        "Each heap root holds the average of its half, and averaging the two roots gives the median directly",
      ],
      answer: 2,
      explanation: "Every value in the lower half is at most every value in the upper half, so the boundary between the halves is where the median sits. The max-heap root is the largest lower value and the min-heap root is the smallest upper value, so reading the median only requires peeking at the roots, while insertions cost O(log n) to rebalance.",
    },
    {
      q: "Merging k sorted lists containing N elements in total uses a heap holding the current front element of each list. What is the running time?",
      choices: [
        "O(N k)",
        "O(N log k)",
        "O(N log N) in all cases",
        "O(k log N)",
      ],
      answer: 1,
      explanation: "Each of the N elements is removed from and replaced in a heap of size at most k, and each heap operation costs O(log k). The total is therefore O(N log k), which beats scanning all k list fronts for every element when k is large.",
    },
  ],
  "graph-traversal-patterns": [
    {
      q: "Breadth-first search from A on an undirected graph with edges A-B, A-C, B-D, C-D, and D-E assigns distances in edges. What distance does it assign to E, and through which path?",
      choices: [
        "Distance 3, for example A -> B -> D -> E",
        "Distance 2, through A -> D -> E",
        "Distance 4, through A -> B -> C -> D -> E",
        "Distance 1, through a direct edge",
      ],
      answer: 0,
      explanation: "Breadth-first search expands level by level: B and C are at distance 1, D is reached at distance 2 through either of them, and E is reached from D at distance 3. There is no edge from A to D, so a distance of 2 is impossible.",
    },
    {
      q: "Breadth-first search on a grid starts simultaneously from two source cells, (0, 0) and (2, 2), moving only up, down, left, or right. What distance does it assign to cell (0, 2)?",
      choices: [
        "4, reached only from the source at (0, 0) by walking right twice and down twice",
        "1, because both sources expand at once and their frontiers meet immediately at (0, 2)",
        "3, because the two sources block each other’s paths across the middle of the grid",
        "2, reached from either source in two moves",
      ],
      answer: 3,
      explanation: "Multi-source breadth-first search enqueues all sources at distance 0 and expands level by level, so each cell gets its distance to the nearest source. Cell (0, 2) is two moves from (0, 0) and also two moves from (2, 2), so its assigned distance is 2.",
    },
    {
      q: "During depth-first search on a directed graph, an edge is found pointing to a vertex that is currently on the recursion stack. What does this reveal?",
      choices: [
        "The graph is disconnected",
        "The vertex has already been fully processed",
        "The graph contains a directed cycle",
        "The graph is a tree",
      ],
      answer: 2,
      explanation: "A vertex on the recursion stack is an ancestor of the current vertex in the search tree, so an edge back to it closes a loop. That back edge proves a directed cycle exists, whereas an edge to a finished vertex would reveal no such thing.",
    },
  ],
  "bit-basics": [
    {
      q: "Trace this computation, where ^ is bitwise XOR, & is bitwise AND, and | is bitwise OR. What are 5 ^ 3, 5 & 3, and 5 | 3?",
      choices: [
        "2, 1, and 7 respectively",
        "6, 7, and 1 respectively",
        "6, 1, and 7 respectively",
        "8, 0, and 8 respectively",
      ],
      answer: 2,
      explanation: "In binary, 5 is 101 and 3 is 011. XOR gives 110, which is 6; AND gives 001, which is 1; and OR gives 111, which is 7, so each operator is applied independently to every bit position.",
    },
    {
      q: "Trace this loop, which counts the set bits in a number. The operator `&` is bitwise AND.\n\n```\ncount = 0\nwhile n != 0:\n    n = n & (n - 1)\n    count = count + 1\n```\n\nFor n = 13, how many iterations run, and why?",
      choices: [
        "4 iterations, because 13 needs 4 bits to write down and the loop visits each bit position once",
        "13 iterations, because n decreases by exactly 1 each time until it finally reaches zero",
        "2 iterations, because 13 is odd and the loop only counts the trailing one bits",
        "3 iterations, because 13 is 1101 and each pass clears the lowest set bit",
      ],
      answer: 3,
      explanation: "In plain English, line by line: `count = 0` starts the counter, and `while n != 0` repeats the indented lines until no set bits remain. Inside, `n = n & (n - 1)` replaces `n` with itself ANDed with one less than itself, which clears exactly the lowest set bit, and `count = count + 1` records that one bit was removed. This is the clear-the-lowest-set-bit idiom, the standard bit-counting trick. Since 13 is 1101 in binary, with three set bits, the loop runs 3 times: 13 becomes 12, then 8, then 0. It does not run 13 times, because `n` drops by more than one whenever the lowest set bit is not the units bit.",
    },
    {
      q: "In two’s complement arithmetic, how is the negation of an integer x computed from its bit pattern, and what is -x when x is 6 in 8 bits?",
      choices: [
        "Invert all bits and add 1; -6 is 11111010",
        "Flip only the sign bit; -6 is 10000110",
        "Invert all bits without adding; -6 is 11111001",
        "Subtract x from 255; -6 is 11111001",
      ],
      answer: 0,
      explanation: "Negation in two’s complement is bitwise inversion followed by adding 1, so 00000110 becomes 11111001 and then 11111010. Flipping only the sign bit gives sign-and-magnitude, and inverting without adding 1 gives the ones complement value, which is off by one.",
    },
  ],
  "logic-estimation": [
    {
      q: "A system stores 1 million records of about 100 bytes each. Roughly how much storage do the records occupy?",
      choices: [
        "About 10 megabytes",
        "About 100 megabytes",
        "About 1 gigabyte",
        "About 100 kilobytes",
      ],
      answer: 1,
      explanation: "Multiplying 1 million records by 100 bytes gives 100 million bytes, which is about 100 megabytes. Estimation questions like this reward tracking powers of ten carefully, since each wrong option is off by a factor of ten or more.",
    },
    {
      q: "In any undirected graph, the sum of all vertex degrees is always even. Which invariant argument proves this?",
      choices: [
        "Vertices can be paired up so that their degrees cancel out, leaving an even total for each pair of vertices",
        "Degrees are always even numbers individually, because edges arrive at a vertex in matched incoming and outgoing pairs",
        "Removing a vertex changes the sum by an even amount only, since its incident edges disappear two at a time",
        "Each edge contributes exactly 2 to the sum, one per endpoint, so the total is twice the edge count",
      ],
      answer: 3,
      explanation: "Counting degree contributions edge by edge, every edge adds 1 to the degree of each of its two endpoints, for a total contribution of 2. The sum of degrees is therefore twice the number of edges, which is always even, even though individual degrees may be odd.",
    },
  ],
  "system-design-basics": [
    {
      q: "A stateless web service is struggling under load, and requests carry everything needed to handle them. Which scaling approach does statelessness make straightforward, and why?",
      choices: [
        "Adding more memory to the single server, because session state must stay in one place for requests to find it",
        "Adding identical servers behind a load balancer, since any server can handle any request",
        "Sharding the database by request type, because stateless requests cannot be routed to a single database",
        "Caching every response at the edge, because stateless services cannot compute a response more than once",
      ],
      answer: 1,
      explanation: "When servers keep no per-client state between requests, a load balancer can send each request to any healthy server, so capacity grows by adding machines. This horizontal scaling is exactly what session state stored on one server would prevent.",
    },
    {
      q: "Keys are assigned to servers by consistent hashing, placing servers and keys on a ring and giving each key to the next server clockwise. What happens when one server is added to the ring?",
      choices: [
        "Only the keys in the arc the new server takes over move; most keys stay put",
        "Every key is rehashed against the new set of servers and roughly all of them move to a different server",
        "No keys move at all, and the new server receives no traffic until the next full rehash of the key space",
        "All keys move to the new server until it fills up, after which new keys spill back to the older servers",
      ],
      answer: 0,
      explanation: "The new server claims only the stretch of the ring between its predecessor and itself, so just the keys in that arc change owner. With ordinary hashing modulo the server count, by contrast, adding a server changes the modulus and remaps nearly every key, which is the disruption consistent hashing avoids.",
    },
  ],
  "ets-test-craft": [
    {
      q: "In mathematical notation, the floor of 3.7 and the ceiling of 3.2 are which values, respectively?",
      choices: [
        "4 and 3, rounding both values toward the nearest integer",
        "3 and 3",
        "3 and 4",
        "4 and 4",
      ],
      answer: 2,
      explanation: "The floor rounds down to the greatest integer not exceeding the value, so the floor of 3.7 is 3. The ceiling rounds up to the smallest integer at least the value, so the ceiling of 3.2 is 4, and confusing the two directions swaps the answers.",
    },
    {
      q: "What is the value of the summation of i squared as i runs from 1 to 4?",
      choices: [
        "10",
        "30",
        "16",
        "100",
      ],
      answer: 1,
      explanation: "The terms are 1 squared, 2 squared, 3 squared, and 4 squared, which are 1, 4, 9, and 16. Adding them gives 30, whereas 10 would be the sum of i itself and 100 would be the square of that sum.",
    },
  ],
};

/** Total number of extra questions across all topics. */
export const extraQuestionCount: number = Object.values(extraQuestions).reduce(
  (sum, questions) => sum + questions.length,
  0,
);
