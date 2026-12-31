/** One plain sentence per non-blank line, keyed by the exact code shown. */
export const codeNotes: Record<string, string[]> = {
  "for word in [\"a\", \"b\", \"a\", \"a\", \"b\"]:\n    counts[word] = counts.get(word, 0) + 1":
    ["Go through the list one word at a time. The current one is called word.", "Add 1 to this word’s tally, starting from 0 if it is new."],
  "seen = set()\nfor x in [4, 4, 7, 4, 7]:\n    seen.add(x)\nprint(len(seen))":
    ["Make an empty set: a bag that keeps only one of each thing.", "Go through the numbers one at a time. The current one is x.", "Drop x into the set. If it is already there, nothing changes.", "Show how many different things the set holds."],
  "prices = {\"a\": 2}\nprices[\"a\"] = prices[\"a\"] * 3\nprices[\"b\"] = 5\nprint(prices[\"a\"] + prices[\"b\"])":
    ["Make a map with one pair: \"a\" costs 2.", "Read the value under \"a\", multiply by 3, and save it back under \"a\".", "Add a new pair: \"b\" costs 5.", "Add the two values and show the total."],
  "phones = {\"Maya\": \"555-0100\"}\nphones[\"Maya\"]":
    ["Make a map that pairs a name with a phone number.", "Look up the number saved under \"Maya\"."],
  "seen = {\"ana\"}\n\"ana\" in seen  # True":
    ["Make a set holding one name. Curly braces without pairs make a set.", "Ask: is \"ana\" in the set? The answer is True."],
  "newNode.next = head\nhead = newNode":
    ["Point the new node’s arrow at the current first node.", "Now call the new node the first one (the head)."],
  "total = 0\ncur = head\nwhile cur is not null:\n    total = total + cur.value\n    cur = cur.next\nprint(total)":
    ["Start a running total at zero.", "Put a finger, cur, on the first node.", "Keep going while the finger is on a real node.", "Add this node’s number to the total.", "Move the finger to the next node.", "Show the total."],
  "new.next = current.next\ncurrent.next = new":
    ["The new node points at whatever came after current.", "Then current points at the new node, so it sits between them."],
  "cur = head        # 3 -> 8 -> 6\nwhile cur.next is not null:\n    cur = cur.next\nprint(cur.value)":
    ["Put a finger, cur, on the first node. The comment shows the list.", "Keep going while there is another node after this one.", "Move the finger one node along.", "Show the value the finger ended on."],
  "push 4\npush 7\npop\npush 9\npush 1\npop":
    ["Put 4 on top of the stack.", "Put 7 on top of 4.", "Take the top item off (the newest one).", "Put 9 on top.", "Put 1 on top.", "Take the top item off."],
  "push 5\npush 8\npop\npush 2":
    ["Put 5 on the stack.", "Put 8 on top of it.", "Take the top item off.", "Put 2 on top."],
  "enqueue 3\nenqueue 5\ndequeue\nenqueue 7":
    ["3 joins the back of the line.", "5 joins behind 3.", "The front of the line leaves.", "7 joins the back."],
  "stack S \u2190 new stack\nfor i \u2190 1 to 5\n    if ( i mod 2 == 1 )\n        S.push ( i )\n    else\n        S.push ( S.pop ( ) * i )\n    end if\nend for\nprint ( S.pop ( ) + S.pop ( ) )":
    ["Make an empty stack called S.", "Repeat with i = 1, 2, 3, 4, 5.", "Is i odd? (A remainder of 1 after dividing by 2.)", "Odd: put i on the stack.", "Otherwise i is even.", "Take the top number off, multiply it by i, and put the result back.", "The if ends here.", "The loop ends here.", "Take two numbers off the top, add them, and show the result."],
  "queue Q \u2190 new queue\nfor i \u2190 1 to 4\n    Q.enqueue ( i )\nend for\nfor k \u2190 1 to 3\n    int a \u2190 Q.dequeue ( )\n    int b \u2190 Q.dequeue ( )\n    Q.enqueue ( a + b )\nend for\nprint ( Q.dequeue ( ) )":
    ["Make an empty queue (a line) called Q.", "Repeat with i = 1, 2, 3, 4.", "i joins the back of the line.", "The loop ends here.", "Do the next part three times.", "Take the front number and call it a.", "Take the new front number and call it b.", "Their sum joins the back of the line.", "The loop ends here.", "Take the front number and show it."],
  "push 2\npush 6\nx = pop\npush x + 1":
    ["Put 2 on the stack.", "Put 6 on top of it.", "Take the top off and save it in x.", "Put one more than x on the stack."],
  "search for 7 in:\n      8\n     / \\\n    3   10\n     \\\n      7":
    ["The goal: find the number 7.", "The top node (the root) is 8.", "Arrows down: smaller numbers go left, bigger go right.", "8 has two children: 3 on the left, 10 on the right.", "3 has one child, on its right side.", "That child is 7."],
  "A: B, C\nB: D\nC: D\nD:":
    ["A is connected to B and C.", "B leads to D.", "C also leads to D.", "D leads nowhere."],
  "for i in range(n):\n    for j in range(n):\n        print(i, j)":
    ["Outer loop: i goes 0 up to n - 1.", "Inner loop: for every i, j goes through all of 0 to n - 1.", "This runs once for every pair, so n times n times."],
  "i = 1\ncount = 0\nwhile i < 64:\n    i = i * 2\n    count = count + 1\nprint(count)":
    ["Start i at 1.", "Start the counter at 0.", "Repeat while i is below 64.", "Double i.", "Count this pass.", "Show how many passes it took."],
  "for i in range(n):\n    for j in range(i):\n        print(i, j)":
    ["Outer loop: i goes 0 up to n - 1.", "Inner loop: j only goes up to i, so it is short at first and grows.", "This runs about half of n times n."],
  "int n \u2190 64\nint count \u2190 0\nint i \u2190 1\nwhile ( i < n )\n    i \u2190 i * 2\n    count \u2190 count + 1\nend while\nprint ( count )":
    ["Set n to 64. int means it holds a whole number.", "A counter, starting at 0.", "i starts at 1.", "Repeat while i is smaller than n.", "Double i.", "Count this pass.", "The loop ends here.", "Show the count."],
  "int n \u2190 16\nint count \u2190 0\nint i \u2190 n\nwhile ( i \u2265 1 )\n    for j \u2190 1 to i\n        count \u2190 count + 1\n    end for\n    i \u2190 i div 2\nend while\nprint ( count )":
    ["Set n to 16.", "A counter, starting at 0.", "i starts at n, so 16.", "Repeat while i is at least 1.", "Inner loop: run i times.", "Count one.", "The inner loop ends.", "Halve i, dropping any fraction.", "The outer loop ends.", "Show the count."],
  "int n \u2190 8\nint count \u2190 0\nfor i \u2190 1 to n\n    int j \u2190 1\n    while ( j < n )\n        count \u2190 count + 1\n        j \u2190 j * 2\n    end while\nend for\nprint ( count )":
    ["Set n to 8.", "A counter, starting at 0.", "Outer loop: run n times.", "j starts over at 1 on every outer pass.", "Repeat while j is smaller than n.", "Count one.", "Double j.", "The inner loop ends.", "The outer loop ends.", "Show the count."],
  "for i in range(n):\n    for j in range(n):\n        print(i, j)  # n squared runs":
    ["Outer loop: runs n times.", "Inner loop: runs n times for each outer pass.", "The text after # is a comment for people; the computer skips it."],
  "i = 16\ncount = 0\nwhile i > 1:\n    i = i // 2\n    count = count + 1":
    ["Start i at 16.", "Start the counter at 0.", "Repeat while i is above 1.", "Halve i, dropping any fraction.", "Count this halving."],
  "def f(n):\n    if n == 0:\n        return 0\n    return n + f(n - 1)":
    ["Define a function f that takes a number n.", "The base case: is n zero?", "Then answer 0 with no more calls.", "Otherwise, n plus whatever f gives for one less."],
  "def f(n):\n    if n <= 1:\n        return 1\n    return n * f(n - 2)":
    ["Define a function f that takes n.", "The base case: is n 1 or less?", "Then answer 1.", "Otherwise, n times f of two less."],
  "def g(n):\n    if n < 2:\n        return n\n    return g(n - 1) + g(n - 2)":
    ["Define a function g that takes n.", "Base case: is n below 2?", "Then n itself is the answer.", "Otherwise, call itself twice and add the two answers."],
  "def p(n):\n    if n == 0:\n        return\n    print(n)\n    p(n - 1)\n    print(n)":
    ["Define a function p that takes n.", "Base case: is n zero?", "Then stop here and go back.", "Show n on the way down.", "Call itself with one less, and wait for it to finish.", "Show n again on the way back up."],
  "def sumTo(n, acc):\n    if n == 0:\n        return acc\n    return sumTo(n - 1, acc + n)":
    ["Define a function with n and acc, a running total.", "Is n zero?", "Then the running total is the answer.", "Otherwise call again with n one smaller and n added to the total."],
  "int f ( int n )\n    if ( n \u2264 1 )\n        return 1\n    end if\n    return f ( n - 1 ) + f ( n - 2 )\nend f\nprint ( f ( 5 ) )":
    ["Define f. It takes a whole number n and gives back a whole number.", "Base case: is n 1 or less?", "Then answer 1.", "The if ends here.", "Otherwise add the answers for n - 1 and n - 2.", "The function ends here.", "Run f with 5 and show the answer."],
  "void g ( int n )\n    if ( n > 0 )\n        g ( n - 1 )\n        print ( n )\n        g ( n - 1 )\n    end if\nend g\ng ( 3 )":
    ["Define g. void means it gives nothing back.", "Only do something if n is above 0.", "First, do the whole job for n - 1.", "Then show n.", "Then do the whole job for n - 1 again.", "The if ends here.", "The function ends here.", "Start it with 3."],
  "int h ( int a, int b )\n    if ( b == 0 )\n        return a\n    end if\n    return h ( b, a mod b )\nend h\nprint ( h ( 48, 18 ) )":
    ["Define h, which takes two whole numbers.", "Base case: is b zero?", "Then a is the answer.", "The if ends here.", "Call again: b becomes the first number, and the remainder of a ÷ b the second.", "The function ends here.", "Run it with 48 and 18 and show the answer."],
  "fact(4)=4*fact(3)\nfact(3)=3*fact(2)\nfact(2)=2*fact(1)\nfact(1)=1":
    ["The factorial of 4 is 4 times the factorial of 3, so it has to wait.", "3 also waits on a smaller one.", "So does 2.", "1 is the base case: it answers right away, and the waiting ones can finish."],
  "def f(n):\n    if n == 0:\n        return 1\n    return 2 * f(n - 1)":
    ["Define a function f that takes n.", "Base case: is n zero?", "Then answer 1.", "Otherwise, 2 times f of one less."],
  "int[] A \u2190 [2, 5, 8, 12, 16, 23, 38]\nint lo \u2190 0\nint hi \u2190 6\nint steps \u2190 0\nwhile ( lo \u2264 hi )\n    int mid \u2190 (lo + hi) div 2\n    steps \u2190 steps + 1\n    if ( A[mid] == 23 )\n        lo \u2190 hi + 1\n    else if ( A[mid] < 23 )\n        lo \u2190 mid + 1\n    else\n        hi \u2190 mid - 1\n    end if\nend while\nprint ( steps )":
    ["A sorted list of numbers. Positions start at 0.", "lo is the first position still possible.", "hi is the last position still possible.", "Count how many times we look.", "Keep going while any positions remain.", "Find the middle position.", "Count this look.", "Is the middle number 23?", "Found it: push lo past hi so the loop stops.", "Otherwise, is the middle too small?", "Then only the right side can hold it.", "In the last case the middle is too big.", "So only the left side can hold it.", "The if ends here.", "The loop ends here.", "Show the number of looks."],
  "int[] A \u2190 [1, 3, 3, 3, 7, 9]\nint lo \u2190 0\nint hi \u2190 6\nwhile ( lo < hi )\n    int mid \u2190 (lo + hi) div 2\n    if ( A[mid] < 3 )\n        lo \u2190 mid + 1\n    else\n        hi \u2190 mid\n    end if\nend while\nprint ( lo )":
    ["A sorted list with repeated 3s.", "lo starts at the first position.", "hi starts one past the last position.", "Repeat until lo and hi meet.", "Find the middle position.", "Is the middle number smaller than 3?", "Then throw away it and everything left of it.", "Otherwise it is 3 or bigger.", "Keep it as a candidate and drop what is to its right.", "The if ends here.", "The loop ends here.", "Show the position where they met."],
  "[1, 3, 5, 7, 9]  target 7\nmiddle is 5, so throw away the left half":
    ["A sorted list, and the number we want.", "The middle is smaller than 7, so only the right half can hold it."],
  "1,000,000 -> 500,000 -> 250,000 -> ...\nabout twenty checks":
    ["Each look cuts what is left in half.", "That is why a million items take only about twenty looks."],
  "A = [1, 4, 6, 9, 11]   (positions 0 to 4)\nlooking for 9":
    ["The sorted list. The first position is 0.", "The number we want."],
  "[2, 5, 8, 11, 14]  target 19\n2 + 14 = 16, too small, move left pointer right\n5 + 14 = 19, found it":
    ["A sorted list, and the sum we want.", "The sum is too small, so move to a bigger left number.", "This pair adds up to the target."],
  "window [4,1], next 4 repeats\nshrink: [1], add 4: [1,4]":
    ["A window is a stretch of the list. The next item is one it already has.", "Drop from the front until the repeat is gone, then add the new item."],
  "sorted list [1, 3, 4, 6, 9], find two that add to 10":
    ["The list is sorted, and we want two numbers with this sum."],
  "int[] A \u2190 [5, 2, 8, 1, 3]\nfor j \u2190 0 to 3\n    if ( A[j] > A[j + 1] )\n        int t \u2190 A[j]\n        A[j] \u2190 A[j + 1]\n        A[j + 1] \u2190 t\n    end if\nend for\nprint ( A )":
    ["A list of five numbers.", "j walks the positions 0 to 3.", "Is this number bigger than its right neighbor?", "Save it in t so it is not lost.", "Copy the smaller one into the left spot.", "Put the saved one in the right spot.", "The if ends here.", "The loop ends here.", "Show the list."],
  "int[] A \u2190 [6, 3, 7, 2, 5]\nint i \u2190 1\nwhile ( i \u2264 2 )\n    int key \u2190 A[i]\n    int j \u2190 i - 1\n    while ( j \u2265 0 and A[j] > key )\n        A[j + 1] \u2190 A[j]\n        j \u2190 j - 1\n    end while\n    A[j + 1] \u2190 key\n    i \u2190 i + 1\nend while\nprint ( A )":
    ["A list of five numbers.", "i is the position of the item to place next.", "Do this for positions 1 and 2.", "Hold that item in your hand as key.", "j is the position just left of it.", "While there is a bigger number to the left:", "Slide it one place right.", "Look further left.", "The inner loop ends.", "Drop key into the gap.", "Move on to the next item.", "The outer loop ends.", "Show the list."],
  "int[] A \u2190 [7, 2, 9, 4, 3, 5]\nint pivot \u2190 A[5]\nint s \u2190 0\nfor k \u2190 0 to 4\n    if ( A[k] < pivot )\n        int t \u2190 A[s]\n        A[s] \u2190 A[k]\n        A[k] \u2190 t\n        s \u2190 s + 1\n    end if\nend for\nint t \u2190 A[s]\nA[s] \u2190 A[5]\nA[5] \u2190 t\nprint ( A )":
    ["A list of six numbers.", "The pivot is the last one. Numbers get compared with it.", "s marks where the next small number should go.", "k walks every position except the pivot’s.", "Is this number smaller than the pivot?", "If so, swap it into spot s. First save spot s.", "Put the small number into spot s.", "Put the saved one where the small number was.", "Move s to the next spot.", "The if ends here.", "The loop ends here.", "Last swap: save what is in spot s.", "Put the pivot into spot s.", "Put the saved number at the end.", "Show the list."],
  "[5, 1, 4, 2]\none pass: [1, 4, 2, 5]":
    ["The list to sort.", "After comparing each neighbor pair once, the biggest is at the end."],
  "[8,3,10,1] pivot 8\nsmaller: [3,1] bigger: [10]":
    ["Pick 8 as the pivot.", "Put smaller numbers on one side and bigger ones on the other."],
  "A = [4, 2, 5, 1]\ncompare each neighbor pair once, swap if out of order":
    ["The list to sort.", "Look at pairs side by side and swap any that are the wrong way round."],
  "coins 1,3,4 target 6\ngreedy 4+1+1, better 3+3":
    ["The coins you have, and the amount to make.", "Always grabbing the biggest coin uses three; two 3s is better."],
  "split [8, 3, 5, 1] into [8, 3] and [5, 1]\nsort each piece, then merge: [1, 3, 5, 8]":
    ["Cut the list into two halves.", "Sort each half, then combine them in order."],
  "find(A)->X; find(B)->X\nsame leader, so same group":
    ["Ask each one who its group leader is.", "The same leader means they are already connected."],
  "ways to climb n stairs, taking 1 or 2 at a time":
    ["You want to count the different ways up the stairs."],
  "let x = 10;\nfunction f() {\n  let x = 5;\n  return x;\n}":
    ["Make a variable x outside, holding 10.", "Start a function called f. The { opens its body.", "A new x that exists only inside f.", "Hand back the x from inside.", "The } closes the function."],
  "a = 17\nb = a // 5\nc = a % 5\nprint(b * 10 + c)":
    ["a is 17.", "Divide by 5 and drop the fraction.", "The remainder after dividing by 5.", "Build one number from the two and show it."],
  "x = 0\nif x != 0 and 10 / x > 1:\n    print(\"big\")\nelse:\n    print(\"safe\")":
    ["x is 0.", "Both must be true. If the first is false, the second is never checked.", "Show big.", "Otherwise:", "Show safe."],
  "total = 0\nfor i in [1, 2, 3, 4, 5, 6]:\n    if i % 2 == 0:\n        continue\n    if i == 5:\n        break\n    total = total + i\nprint(total)":
    ["A running total.", "Go through 1 to 6.", "Is i even?", "Even: skip straight to the next number.", "Is i exactly 5?", "Then leave the loop entirely.", "Add i to the total.", "Show the total."],
  "def add_item(lst):\n    lst.append(9)\n\ndata = [1, 2]\nadd_item(data)\nprint(data)":
    ["Define a function that receives a list.", "Add 9 to the end of that same list.", "Make a list.", "Hand the list itself to the function.", "Show what the list holds now."],
  "i = 0\ncount = 0\nwhile i < 5:\n    i = i + 2\n    count = count + 1\nprint(count, i)":
    ["i starts at 0.", "The counter starts at 0.", "Repeat while i is below 5.", "Go up by 2.", "Count this pass.", "Show both numbers."],
  "int x \u2190 7\nif ( x > 5 )\n    x \u2190 x - 4\nend if\nif ( x > 5 )\n    x \u2190 x + 100\nelse if ( x > 2 )\n    x \u2190 x * 2\nelse\n    x \u2190 0\nend if\nprint ( x )":
    ["x is 7.", "Is x bigger than 5?", "Then take away 4.", "The if ends here.", "A new, separate check. Is x bigger than 5 now?", "Then add 100.", "Otherwise, is it bigger than 2?", "Then double it.", "If neither was true:", "set it to 0.", "The if ends here.", "Show x."],
  "int x \u2190 5\nvoid change ( )\n    int x \u2190 1\n    x \u2190 x + 10\nend change\nchange ( )\nprint ( x )":
    ["An x outside the function.", "Define a function that returns nothing.", "A new x that belongs only to the function.", "Changes the inside x.", "The function ends here.", "Run the function.", "Show the outside x."],
  "int[] A \u2190 [3, 8, 2, 9, 4]\nint best \u2190 A[0]\nint count \u2190 0\nfor i \u2190 1 to 4\n    if ( A[i] > best )\n        best \u2190 A[i]\n        count \u2190 count + 1\n    end if\nend for\nprint ( count )":
    ["A list of numbers.", "best starts as the first one.", "Counts how often we find a new best.", "Look at positions 1 to 4.", "Is this number bigger than the best so far?", "Then it becomes the best.", "And count that.", "The if ends here.", "The loop ends here.", "Show the count."],
  "const data = await fetchData();\nshow(data);":
    ["Ask for data and wait until it arrives, without freezing everything else.", "Then show it."],
  "try {\n  result = 10 / 0;\n} catch {\n  show(\"Cannot divide by zero\");\n}":
    ["Try this, and be ready for it to fail.", "Dividing by zero is the risky part.", "If something failed, come here instead of crashing.", "Show a friendly message.", "The end of the block."],
  "total = 0\nfor n in [3, 4, 5]:\n    if n % 2 == 1:\n        total = total + n\nprint(total)":
    ["A running total.", "Go through 3, 4 and 5.", "Is n odd?", "Then add it.", "Show the total."],
  "String s = \"cat\";\ns.concat(\"s\");\nSystem.out.println(s);":
    ["s holds the text \"cat\".", "This builds \"cats\" but does not save it. s itself never changes.", "Show s."],
  "s = \"abcdef\"\nprint(s[1:4])":
    ["s holds six letters; counting starts at 0.", "Show positions 1, 2 and 3. Position 4 is not included."],
  "result = \"\"\nfor ch in text:\n    result = result + ch":
    ["Start with empty text.", "Go through the text one letter at a time.", "Add the letter to the end of result."],
  "count = 0\nfor ch in \"education\":\n    if ch in \"aeiou\":\n        count = count + 1\nprint(count)":
    ["The counter starts at 0.", "Go through the word letter by letter.", "Is this letter a vowel?", "Then count it.", "Show the count."],
  "string s \u2190 \"level\"\nint i \u2190 0\nint j \u2190 length ( s ) - 1\nint matches \u2190 0\nwhile ( i < j )\n    if ( s[i] == s[j] )\n        matches \u2190 matches + 1\n    end if\n    i \u2190 i + 1\n    j \u2190 j - 1\nend while\nprint ( matches )":
    ["The word to check.", "i is a finger on the first letter.", "j is a finger on the last letter: length minus 1.", "Counts matching pairs.", "Repeat until the fingers meet.", "Are the two letters the same?", "Then count the match.", "The if ends here.", "Move the left finger right.", "Move the right finger left.", "The loop ends here.", "Show the count."],
  "string s \u2190 \"banana\"\nstring t \u2190 \"\"\nfor i \u2190 0 to length ( s ) - 1\n    if ( s[i] \u2260 \"a\" )\n        t \u2190 t + s[i]\n    else\n        t \u2190 s[i] + t\n    end if\nend for\nprint ( t )":
    ["The word to read.", "An empty string to build up.", "Go through every position.", "Is this letter something other than \"a\"?", "Then add it to the end of t.", "Otherwise it is an \"a\":", "add it to the front of t.", "The if ends here.", "The loop ends here.", "Show t."],
  "word = \"Maya\"\nword.length   // 4\nword[2]       // \"y\", counting positions from 0":
    ["word holds the text \"Maya\".", "Ask how many letters it has.", "Read the letter at position 2."],
  "builder.append(piece);   // collect pieces\ntext = builder.toString();":
    ["Add one piece to the collection.", "Join all the pieces into one string, once, at the end."],
  "out = \"\"\nfor c in \"abc\":\n    out = c + out":
    ["Start with empty text.", "Go through \"abc\" one letter at a time.", "Put the new letter in front of what is already there."],
  "x = 3\ny = 5\nx = x + y\ny = x - y\nx = x - y":
    ["x is 3.", "y is 5.", "x now holds both added together.", "The total minus y gives the old x.", "The total minus the new y gives the old y."],
  "total = 0\nfor i from 1 to 4:\n    if i is even:\n        total = total + i":
    ["The total starts at 0.", "Repeat with i = 1, 2, 3, 4.", "Is i even?", "Then add it."],
  "a \u2190 2\nb \u2190 3\na \u2190 a * b\nb \u2190 a - b\na \u2190 a + b":
    ["← means \"store\". a gets 2.", "b gets 3.", "Multiply them and store the result back in a.", "b becomes a minus b.", "a becomes a plus the new b."],
  "s \u2190 1\nfor i from 2 to 4:\n    s \u2190 s * i":
    ["s starts at 1.", "Repeat with i = 2, 3, 4.", "Multiply s by i."],
  "count \u2190 0\nfor i from 1 to 3:\n    for j from 1 to i:\n        count \u2190 count + 1":
    ["The counter starts at 0.", "Outer loop: i is 1, 2, 3.", "Inner loop: j goes from 1 up to the current i.", "Count one."],
  "x \u2190 2\nsteps \u2190 0\nwhile x < 20:\n    x \u2190 x * 2 + 1\n    steps \u2190 steps + 1":
    ["x starts at 2.", "Count the steps.", "Repeat while x is below 20.", "Double x and add 1.", "Count this step."],
  "best \u2190 A[1]\nhits \u2190 0\nfor i from 1 to 4:\n    if A[i] > best:\n        best \u2190 A[i]\n    if A[i] = 2:\n        hits \u2190 hits + 1":
    ["best starts as the item at position 1. This list counts from 1.", "hits counts how many 2s we see.", "Look at positions 1 to 4.", "Is this item bigger than the best?", "Then it is the new best.", "Is this item equal to 2?", "Then count it."],
  "temp \u2190 A[1]\nA[1] \u2190 A[3]\nA[3] \u2190 temp":
    ["Save the first item so it is not lost.", "Copy the third item into the first spot.", "Put the saved item into the third spot."],
  "int x \u2190 10\nint y \u2190 4\nwhile ( x > y )\n    x \u2190 x - 3\n    y \u2190 y + 1\nend while\nprint ( x + y )":
    ["x starts at 10.", "y starts at 4.", "Repeat while x is bigger than y.", "x goes down by 3.", "y goes up by 1.", "The loop ends here.", "Show their sum."],
  "void swap ( int a, int b )\n    int temp \u2190 a\n    a \u2190 b\n    b \u2190 temp\nend swap\nint m \u2190 2\nint n \u2190 8\nswap ( m, n )\nprint ( m * 10 + n )":
    ["A function that gets copies of two numbers.", "Save the first one.", "Move the second into the first.", "Put the saved one in the second.", "The function ends, and the copies are thrown away.", "m is 2.", "n is 8.", "Hand copies of m and n to swap.", "Show m and n as one number."],
  "void bump ( int[] A )\n    A[0] \u2190 A[0] + 5\nend bump\nint[] B \u2190 [1, 2, 3]\nbump ( B )\nbump ( B )\nprint ( B[0] + B[1] )":
    ["A function that receives a list (the real list, not a copy).", "Add 5 to the first item.", "The function ends here.", "Make a list.", "Run it once.", "Run it again.", "Add the first two items and show the result."],
  "int total \u2190 0\nfor i \u2190 1 to 4\n    for j \u2190 i to 4\n        total \u2190 total + 1\n    end for\nend for\nprint ( total )":
    ["A counter.", "i goes 1 to 4.", "j starts at i and goes to 4, so it gets shorter each time.", "Count one.", "The inner loop ends.", "The outer loop ends.", "Show the count."],
  "int[] A \u2190 [5, 1, 4, 2]\nint i \u2190 1\nwhile ( i \u2264 3 )\n    A[i] \u2190 A[i] + A[i - 1]\n    i \u2190 i + 1\nend while\nprint ( A[3] )":
    ["A list of numbers.", "Start at position 1.", "Go up to position 3.", "Add the left neighbor into this spot.", "Move one spot right.", "The loop ends here.", "Show the last item."],
  "int n \u2190 1234\nint r \u2190 0\nwhile ( n > 0 )\n    r \u2190 r * 10 + n mod 10\n    n \u2190 n div 10\nend while\nprint ( r )":
    ["The number to work on.", "r will be built up.", "Repeat while digits remain.", "Shift r left and attach n’s last digit (the remainder after ÷ 10).", "Chop the last digit off n.", "The loop ends here.", "Show r."],
  "total \u2190 0\nfor i from 1 to 4: add i to total":
    ["The total starts at 0.", "Add 1, then 2, then 3, then 4."],
  "n \u2190 0\nfor i \u2190 1 to 3\n    n \u2190 n + i * 2\nend for\nprint ( n )":
    ["n starts at 0.", "Repeat with i = 1, 2, 3.", "Add twice i to n.", "The loop ends here.", "Show n."],
  "account.deposit(50);      // allowed, rules checked\naccount.balance = -999;   // blocked, balance is private":
    ["Ask the account to add 50; it checks its own rules.", "Changing the balance directly is not allowed: it is private."],
  "class SavingsAccount extends BankAccount {\n  addInterest() { ... }\n}":
    ["SavingsAccount is a kind of BankAccount and gets everything it has.", "It adds one action of its own.", "The end of the class."],
  "pay(amount)\npay(amount, note)":
    ["One version takes just an amount.", "Another with the same name takes an amount and a note."],
  "shapes = [Circle(radius 1), Square(side 2)]\ntotal = 0\nfor s in shapes:\n    total = total + s.area()":
    ["A list holding a circle and a square.", "The total starts at 0.", "Go through the shapes one at a time.", "Ask each shape for its own area and add it."],
  "Animal a = new Dog()\na.bark()":
    ["The label says Animal, but the object made is a Dog.", "Try to call bark through the Animal label."],
  "violin.play();    // strings\ntrumpet.play();   // brass":
    ["Same action name, and a violin does it its way.", "A trumpet does it its own way."],
  "for animal in animals:\n    animal.makeSound()":
    ["Go through the animals one at a time.", "Each makes its own kind of sound."],
  "Animal a = new Cat()\na.speak()      // Cat overrides speak":
    ["The label says Animal; the object is a Cat.", "The Cat version runs."],
  "a = [1, 2]\nb = a\nb.append(3)\nprint(a)":
    ["a is a list.", "b is a second name for the same list.", "Add 3 through b.", "Show the list through a."],
  "list1 = [1, 2]\nlist2 = list1\nlist1.push(3)   // list2 now sees [1, 2, 3] too":
    ["Make a list.", "list2 is another name for that same list.", "Add 3; both names see it."],
  "a = [5]\nb = a\nc = [5]\nb.append(6)":
    ["a names a list holding 5.", "b names that same list.", "c names a different list that looks the same.", "Add 6 to the list a and b share."],
  "SELECT *\nFROM Students\nJOIN Enrollments\n  ON Students.id = Enrollments.student_id":
    ["Show every column.", "Start from the Students table.", "Attach rows from Enrollments.", "A pair matches when the student ids are equal."],
  "SELECT customer, SUM(amount)\nFROM Orders\nGROUP BY customer\nHAVING SUM(amount) > 15":
    ["Show each customer and the total of their amounts.", "Read from the Orders table.", "Make one group per customer.", "Keep only groups whose total is above 15."],
  "UPDATE Accounts\nSET balance = 0":
    ["Change rows in Accounts.", "Set balance to 0. There is no WHERE, so every row changes."],
  "SELECT c.name, COUNT(o.id)\nFROM Customers c\nLEFT JOIN Orders o ON o.customer_id = c.id\nGROUP BY c.name":
    ["Show each customer’s name and how many orders they have.", "Start from all customers.", "Attach their orders, keeping customers who have none.", "One group per name."],
  "SELECT name FROM customers\nWHERE city = 'Seattle';":
    ["Show only the name column from customers.", "Keep only rows where the city is Seattle."],
  "SELECT c.name, COUNT(o.id) AS order_count\nFROM customers c LEFT JOIN orders o ON o.customer_id = c.id\nGROUP BY c.name\nHAVING COUNT(o.id) > 2\nORDER BY order_count DESC LIMIT 10;":
    ["Show the name and a count of orders; AS gives the count a label.", "Keep every customer, attaching orders where there are any.", "One group per name.", "Keep groups with more than 2 orders.", "Biggest count first, and only the first 10."],
  "SELECT city, COUNT(*)\nFROM people\nGROUP BY city\n-- rows: (Ana, Rome), (Ben, Oslo), (Cy, Rome)":
    ["Show each city and how many rows it has.", "Read from the people table.", "Make one group per city.", "A comment listing the rows; the computer skips it."],
  "print(\"start\")\nfork()\nprint(\"hello\")":
    ["Show \"start\". There is only one process so far.", "Copy the process. Now two are running.", "Each of them shows \"hello\"."],
  "fork()\nfork()\nprint(\"hi\")":
    ["Copy the process: now 2.", "Both copy themselves: now 4.", "Every process shows \"hi\"."],
  "def add(a, b):\n    return a - b\nassert add(2, 3) == 5\nprint(\"passed\")":
    ["Define add.", "It hands back a minus b (look closely at the sign).", "Stop with an error unless the answer is 5.", "Only reached if the check passed."],
  "def grade(score, bonus):\n    result = \"fail\"\n    if score >= 60:\n        result = \"pass\"\n    if bonus:\n        result = result + \"+\"\n    return result":
    ["Define a function with a score and a yes/no called bonus.", "Assume fail.", "Did they reach 60?", "Then it is a pass.", "Is there a bonus?", "Then stick a + on the end.", "Hand back the result."],
  "def sign(n):\n    if n < 0:\n        return -1\n    if n > 0:\n        return 1\n    return 0":
    ["Define a function that reports a number’s sign.", "Is it below zero?", "Then answer -1.", "Is it above zero?", "Then answer 1.", "Otherwise it is zero."],
  "x = 1\ndef f():\n    return x\ndef g():\n    x = 2\n    return f()\nprint(g())":
    ["An x at the top level.", "Define f.", "f uses an x it does not define itself.", "Define g.", "g has its own x.", "g calls f.", "Show what g gives back."],
  "n = 10\ndef show():\n    return n\ndef other():\n    n = 99\n    return show()":
    ["An n at the top level.", "Define show.", "show looks for n where show was written.", "Define other.", "other has its own local n.", "other calls show."],
  "n = 10\ndef show():\n    return n\ndef other():\n    n = 99\n    return show()\nprint(other())    # 10":
    ["An n at the top level.", "Define show.", "show looks for n where show was written.", "Define other.", "other has its own local n.", "other calls show.", "Run other and show the result: the top-level n."],
  "counter = 0\nlock = Lock()\n# each of two threads runs:\nfor i in range(1000):\n    with lock:\n        counter = counter + 1\nprint(counter)":
    ["A shared counter.", "A lock: only one thread can hold it at a time.", "A comment for people; the computer skips it.", "Repeat 1000 times.", "Wait for the lock, hold it, then let it go after the block.", "Add 1 while no one else can interfere.", "Show the counter."],
  "x = x + 1   # two threads, no lock, x starts at 0":
    ["Read x, add 1, write it back. Two threads can get in each other’s way."],
  "count = 0\nwhile n != 0:\n    n = n & (n - 1)\n    count = count + 1":
    ["The counter starts at 0.", "Repeat until n has no 1 bits left.", "This removes the lowest 1 bit of n.", "Count one removed bit."],
  "12 & 10":
    ["AND the two numbers bit by bit."],
};
