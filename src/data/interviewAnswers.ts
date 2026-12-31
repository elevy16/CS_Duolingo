/** A short answer to each Stage 1 interview question, said the way you would say it. */
export const interviewAnswers: Record<string, string[]> = {
  'hash-map': [
    'I would use a hash set.',
    'I only need to know whether a name is taken, so there is no value to store with it.',
    'A set checks in about constant time. An array would have to look through names one by one.',
  ],
  'big-o': [
    'I would look for work that grows faster than the number of users.',
    'A loop inside a loop is O(n squared): 100 users is 10,000 steps, but 100,000 users is 10 billion.',
    'Then I would replace the inner search with something faster, such as a hash map lookup, and measure again.',
  ],
  'linked-list': [
    'I would choose a linked list.',
    'Inserting a song only changes a couple of arrows, so nothing has to shift over.',
    'I give up jumping straight to song number 50: I would have to walk there one song at a time.',
  ],
  'stacks-queues': [
    'I would read the code one character at a time.',
    'Each time I see an opening bracket, I push it onto a stack.',
    'Each time I see a closing bracket, I pop, and the two must match.',
    'At the end the stack must be empty.',
  ],
  'recursion': [
    'I would choose recursion when the problem contains smaller copies of itself, like folders inside folders.',
    'The risk is that every waiting call takes memory.',
    'If it goes too deep, or has no base case, the program crashes with a stack overflow.',
  ],
  'trees': [
    'A balanced search tree keeps its items in order.',
    'So it can list them sorted, or find everything between two values.',
    'A hash map is faster for one exact lookup (about O(1) against O(log n)), but it has no order.',
  ],
  'tree-traversals': [
    'I would use BFS, breadth-first search.',
    'It checks all direct friends first, then friends of friends.',
    'So the first time it reaches the person, that chain is the shortest. DFS might find a long way round first.',
  ],
  'graphs': [
    'Each course is a node, and an arrow goes from a course to the course that requires it.',
    'To find an order, I take any course with nothing left to finish first, then cross it off.',
    'I repeat until none are left. This is called a topological sort.',
    'If I get stuck with courses left over, two of them require each other in a circle.',
  ],
  'advanced-data-structures': [
    'I would use a heap when I keep needing the smallest or largest item while new items keep arriving.',
    'Adding or removing takes O(log n).',
    'Sorting puts everything in order once, which is more work than needed if I only want the next one.',
  ],
};
