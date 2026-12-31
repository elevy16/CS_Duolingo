/**
 * Plain explanations for the Python in the walkthroughs: one sentence
 * per line of each build, and a card for every word that shows up.
 */
export interface CodeWord {
  id: string;
  label: string;
  match: RegExp;
  what: string;
  when: string;
  /** A small example and what it does. */
  examples: [string, string][];
}

const w = (id: string, label: string, match: RegExp, what: string, when: string, ...examples: [string, string][]): CodeWord =>
  ({ id, label, match, what, when, examples });

export const codeWords: CodeWord[] = [
  w('class', 'class', /^class /, 'A blueprint for making your own kind of thing.', 'When you want data and the actions on it kept together.',
    ['class Dog:', 'the blueprint'], ['rex = Dog()', 'makes one actual dog from it']),
  w('def', 'def', /\bdef /, 'Short for "define". It names a set of steps (a function). Nothing runs yet.', 'When you want to run the same steps later, by name.',
    ['def hello():\n    print("hi")', 'saves the steps'], ['hello()', 'now they run']),
  w('init', '__init__', /__init__/, 'The setup steps. Python runs them by itself, once, each time a new thing is made.', 'To give a new thing its starting values.',
    ['def __init__(self):\n    self.count = 0', 'every new counter starts at 0'], ['def __init__(self, name):\n    self.name = name', 'Dog("Rex") stores the name Rex']),
  w('self', 'self', /\bself\b/, '"This very one." It is the particular thing being worked on. Python fills it in for you.', 'Inside a class, to reach that thing’s own stored values.',
    ['self.count', 'my own count'], ['a.enqueue(1)', 'inside, self means a']),
  w('empty-list', '[ ]', /\[\]/, 'An empty list: a row of boxes with nothing in it yet.', 'When you will add items later.',
    ['names = []', 'starts empty'], ['nums = [4, 7]', 'starts with two items']),
  w('empty-dict', '{ }', /\{\}/, 'An empty dictionary (hash map): pairs of key and value, like a name and a phone number.', 'When you need to look something up by name.',
    ['ages = {}', 'starts empty'], ['ages["Ana"] = 20', 'saves 20 under Ana']),
  w('get', '.get', /\.get\(/, 'Looks up a key, and gives your backup value if the key is not there.', 'When the key might be missing.',
    ['ages.get("Ana", 0)', 'Ana’s age, or 0'], ['counts.get("z", 0) + 1', '1 the first time']),
  w('append', '.append', /\.append\(/, 'Adds one item to the end of a list.', 'To put something on top of a stack, or at the back of a line.',
    ['a = [1]\na.append(2)', 'a is now [1, 2]'], ['names.append("Bo")', 'Bo goes last']),
  w('pop', '.pop', /\.pop\(/, 'Removes an item and hands it to you. () takes the last one, (0) takes the first.', 'To take from a stack or a queue.',
    ['[1, 2, 3].pop()', 'gives 3'], ['[1, 2, 3].pop(0)', 'gives 1']),
  w('set', 'set', /visited = \{|visited\.add/, 'A collection with no repeats, good for asking "have I seen this?"', 'To remember what you already handled.',
    ['seen = {1}', 'holds 1'], ['seen.add(1)', 'still only one 1']),
  w('for', 'for', /^for /, 'Repeats the indented lines once for each item.', 'When you know what you are going through.',
    ['for c in "hi":\n    print(c)', 'prints h, then i'], ['for i in range(3):', 'i is 0, 1, 2']),
  w('range', 'range', /range\(/, 'A run of numbers. The end number is not included.', 'To loop a set number of times or over positions.',
    ['range(3)', '0, 1, 2'], ['range(2, 5)', '2, 3, 4']),
  w('len', 'len', /len\(/, 'How many items there are.', 'To find the last position: len minus 1.',
    ['len([5, 6, 7])', '3'], ['len("hi")', '2']),
  w('while', 'while', /^while /, 'Keeps repeating as long as the condition is true.', 'When you do not know how many times in advance.',
    ['while n > 0:\n    n = n - 1', 'counts down to 0'], ['while box:', 'runs while box is not empty']),
  w('if', 'if / else', /^(if|else)\b/, 'Runs the indented lines only when the condition is true. else covers the other case.', 'To make a choice.',
    ['if x > 0:\n    print("plus")', 'only for positive x'], ['if not box:', 'true when box is empty']),
  w('not', 'not', /\bnot\b/, 'Flips true and false. An empty list counts as false.', 'To ask "is it empty?" or "is it not there?"',
    ['not []', 'True: it is empty'], ['x not in seen', 'True if x is missing']),
  w('none', 'None', /None/, '"Nothing here." A value that means empty or missing.', 'When there is no answer or no next item.',
    ['node.next = None', 'the end of the list'], ['if head is None:', 'the list is empty']),
  w('return', 'return', /^return\b/, 'Ends the function right away and hands a value back to whoever called it.', 'When you have the answer.',
    ['def two():\n    return 2', 'two() becomes 2'], ['x = q.dequeue()', 'x receives what was returned']),
  w('equals', '= and ==', /=/, 'One = stores a value. Two == asks "are these equal?"', '= to save, == inside an if.',
    ['x = 5', 'x now holds 5'], ['if x == 5:', 'checks it']),
  w('plus-equals', '+= and -=', /[+-]=/, 'Change a number by an amount.', 'To move a position or keep a count.',
    ['i += 1', 'same as i = i + 1'], ['j -= 1', 'same as j = j - 1']),
  w('dot', 'the dot', /[a-z]\.[a-z]/, '"Belonging to." thing.name is that thing’s name; thing.act() does its action.', 'To reach inside a thing.',
    ['node.next', 'this node’s next node'], ['box.append(1)', 'box’s own add action']),
  w('floor', '//', /\/\//, 'Divide and drop the fraction.', 'To find a middle position.',
    ['7 // 2', '3'], ['(0 + 4) // 2', '2']),
  w('arrow', '←', /←/, '"Store into." The value on the right goes into the name on the left.', 'Pseudocode uses it where Python uses =.',
    ['x ← 5', 'x now holds 5'], ['x ← x + 1', 'x goes up by 1']),
  w('for-to', 'for … to', /^for .*( to | from )/, 'A loop that counts. Both end numbers are included.', 'To repeat a set number of times.',
    ['for i ← 1 to 3', 'i is 1, 2, 3'], ['for i from 2 to 4:', 'i is 2, 3, 4']),
  w('end', 'end', /^end /, 'Marks where a block stops.', 'Pseudocode uses it to close a loop, an if, or a function.',
    ['end for', 'the loop stops here'], ['end if', 'the choice stops here']),
  w('mod', 'mod and %', /\bmod\b| % /, 'The remainder left after dividing.', 'To test odd or even, or to get a last digit.',
    ['7 mod 2', '1'], ['1234 % 10', '4']),
  w('div', 'div', /\bdiv\b/, 'Divide and drop the fraction.', 'To find a middle position.',
    ['7 div 2', '3'], ['1234 div 10', '123']),
  w('types', 'int / void / string', /^(int|void|string|String)\b/, 'Says what kind of value something is. void means "gives nothing back".', 'Some languages make you write it.',
    ['int x ← 5', 'a whole number'], ['void hello ( )', 'returns nothing']),
  w('print', 'print', /print/, 'Shows a value on the screen.', 'To see a result.',
    ['print("hi")', 'shows hi'], ['print ( x )', 'shows what x holds']),
  w('select', 'SELECT … FROM', /^(SELECT|FROM)\b/, 'SELECT picks which columns to show. FROM says which table.', 'At the start of every query.',
    ['SELECT name FROM pets', 'every pet’s name'], ['SELECT * FROM pets', '* means every column']),
  w('where', 'WHERE', /\bWHERE\b/, 'Keeps only the rows that pass a test.', 'To filter before grouping.',
    ["WHERE city = 'Oslo'", 'only Oslo rows'], ['WHERE age > 3', 'only older than 3']),
  w('join', 'JOIN', /\bJOIN\b/, 'Glues rows from two tables that match. LEFT JOIN keeps every row of the first.', 'When the answer lives in two tables.',
    ['JOIN orders ON orders.pet_id = pets.id', 'each pet with its orders']),
  w('group', 'GROUP BY / HAVING', /\b(GROUP BY|HAVING)\b/, 'GROUP BY makes one pile per value. HAVING keeps only some piles.', 'For counts and totals.',
    ['GROUP BY city', 'one row per city'], ['HAVING COUNT(*) > 1', 'cities with two or more']),
  w('fork', 'fork', /fork\(/, 'Copies the running program. Both copies continue.', 'To start another process.',
    ['fork()', '1 process becomes 2']),
];

export function wordsIn(line: string): CodeWord[] {
  return codeWords.filter((word) => word.match.test(line.trim()));
}

/** One plain sentence for each non-blank line of a build, in order. */
export const lineNotes: Record<string, string[]> = {
  'stacks-queues': [
    'Start a blueprint for a new kind of thing called Queue.',
    'The setup steps. They run once, when you write q = Queue().',
    'Give this queue its own empty pile named inbox. The name is our choice: it is where new items arrive.',
    'Give it a second empty pile named outbox: items wait here to leave.',
    'Define the "add" action. x is the item being added.',
    'Put x on top of the inbox pile.',
    'Define the "serve" action.',
    'Is the outbox empty? Only then do we move things.',
    'Keep going while the inbox still has something.',
    'Take the top item off inbox and call it x.',
    'Put that item on top of outbox.',
    'Take the top of outbox and hand it back to the caller.',
  ],
  'hash-map': [
    'Define a function that receives a word.',
    'Make an empty tally sheet.',
    'Go through the word one letter at a time. Each letter is called c.',
    'Add 1 to this letter’s tally, starting from 0 if it is new.',
    'Go through the word a second time.',
    'Does this letter appear exactly once?',
    'Then it is the answer: hand it back and stop.',
    'We got through every letter, so there is no unique one.',
  ],
  'linked-list': [
    'Define a function: head is the first node, target is the value to remove.',
    'Is the list empty?', 'Then there is nothing to give back.',
    'Is the very first node the one to remove?', 'Then the list now starts at the second node.',
    'Put a finger, cur, on the first node.', 'Repeat while there is a node after cur.',
    'Is the next node the one to remove?', 'Make cur point past it.', 'Done, so leave the loop.',
    'Otherwise move the finger forward.', 'Hand back the start of the list.',
  ],
  'recursion': [
    'Define a function that adds up a list.', 'Is the list empty?', 'An empty list adds up to 0. This stops the calls.',
    'Ask this same function to add everything after the first item.', 'Add the first item to that and hand it back.',
  ],
  'binary-search': [
    'Define a search in a sorted list.', 'lo is the first position still possible.', 'hi is the last position still possible.',
    'Keep looking while any positions remain.', 'Find the middle position.', 'Is the middle the target?', 'Hand back its position.',
    'Is the middle too small?', 'Then only the right side can hold it.', 'Otherwise the middle is too big.', 'Then only the left side can hold it.',
    '-1 is the usual signal for "not found".',
  ],
  'sorting': [
    'Define a sort for list a.', 'Go through every item from the second one.', 'Hold this item in your hand as key.',
    'Look at the item just to its left.', 'While that one exists and is bigger than key:', 'Slide it one place right.',
    'Look further left.', 'Drop key into the gap.', 'Hand back the sorted list.',
  ],
  'strings': [
    'Define a check on a string s.', 'i is the left finger.', 'j is the right finger, on the last letter.',
    'Repeat until the fingers meet.', 'Do the two letters differ?', 'Then it is not a palindrome.',
    'Move the left finger right.', 'Move the right finger left.', 'Every pair matched.',
  ],
  'trees': [
    'Define insert: n is the current node, v is the new value.', 'Is this spot empty?', 'Then make a new node here.',
    'Is v smaller than this node?', 'Insert into the left side and reconnect it.', 'Otherwise:', 'Insert into the right side and reconnect it.',
    'Hand this node back to the one above.',
  ],
  'graphs': [
    'Define a search starting at one node.', 'A list for the order of visits.', 'The waiting line, holding the start.',
    'The nodes already seen.', 'Repeat while someone is waiting.', 'Serve the one at the front.', 'Record the visit.',
    'Look at each neighbor.', 'Is this neighbor new?', 'Mark it as seen.', 'Put it at the back of the line.', 'Hand back the visit order.',
  ],
  'two-pointers-sliding-window': [
    'Define the search in a sorted list.', 'Left finger.', 'Right finger.', 'Repeat until they meet.', 'Add the two numbers.',
    'Did we hit the target?', 'Hand back both numbers.', 'Is the sum too small?', 'Move the left finger to a bigger number.',
    'Otherwise it is too big.', 'Move the right finger to a smaller number.', 'No pair works.',
  ],
  'dynamic-programming': [
    'Define a function for n stairs.', 'One box per stair from 0 to n, all starting at 1.', 'Fill in stairs 2 up to n.',
    'Ways to reach the stair one below.', 'Ways to reach the stair two below.', 'You arrive from either, so add them.', 'The last box is the answer.',
  ],
};
