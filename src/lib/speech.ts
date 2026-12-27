/**
 * Pure dictation helpers for the AnswerBox microphone.
 *
 * Two jobs, both testable without a browser:
 *  1. correctCsTranscript — a conservative correction layer that turns
 *     likely speech-recognition garbles of computer-science vocabulary
 *     ("big oh of en", "hashmap", "bee eff ess", "sequel query") into the
 *     term the learner actually said. It only rewrites phrases that are very
 *     unlikely to be ordinary English in a CS answer, so normal words
 *     ("in order to", "a cue", "try again", "cash") are left alone.
 *  2. Transcript merging — interim results replace each other live while
 *     she speaks, final results commit exactly once, and tapping stop
 *     finalizes whatever interim text is on screen.
 */

/** Terms worth hinting to the recognizer (grammars / phrase biasing). */
export const CS_PHRASES: readonly string[] = [
  'hash map', 'hash set', 'hash table', 'hashing', 'collision', 'bucket',
  'key value pair', 'array', 'an array', 'linked list', 'stack', 'queue', 'deque',
  'binary search tree', 'balanced tree', 'heap', 'priority queue', 'trie',
  'graph', 'vertex', 'vertices', 'edge', 'adjacency list', 'adjacency matrix',
  'breadth first search', 'depth first search', 'BFS', 'DFS', 'Dijkstra',
  'topological sort', 'union find', 'disjoint set', 'binary search',
  'merge sort', 'quick sort', 'bubble sort', 'insertion sort', 'selection sort',
  'heap sort', 'two pointers', 'sliding window', 'prefix sum',
  'dynamic programming', 'memoization', 'tabulation', 'subproblem',
  'optimal substructure', 'greedy algorithm', 'backtracking',
  'divide and conquer', 'recursion', 'recursive', 'base case', 'call stack',
  'Big O', 'O of n', 'O of log n', 'O of one', 'O of n squared',
  'O of n log n', 'Big O of n', 'Big O of log n', 'O(1)', 'O(n)',
  'O(log n)', 'constant time lookup',
  'constant time', 'logarithmic', 'linear time', 'quadratic',
  'polynomial', 'exponential', 'amortized', 'complexity',
  'polymorphism', 'encapsulation', 'inheritance', 'abstraction', 'interface',
  'class', 'object', 'constructor', 'method', 'override', 'overload',
  'SQL', 'database', 'primary key', 'foreign key', 'schema', 'query',
  'inner join', 'normalization', 'transaction', 'atomicity', 'index',
  'HTTP', 'REST API', 'endpoint', 'status code', 'idempotent', 'JSON',
  'request', 'response', 'authentication', 'authorization', 'encryption',
  'salted hash', 'async', 'await', 'promise', 'event loop', 'exception',
  'thread', 'concurrency', 'deadlock', 'mutex', 'semaphore', 'race condition',
  'operating system', 'process', 'stack overflow', 'garbage collection',
  'compiler', 'compile time', 'runtime', 'pseudocode', 'algorithm',
  'invariant', 'loop invariant', 'edge case', 'off by one', 'pointer',
  'node', 'iterator', 'boolean', 'integer', 'string', 'variable', 'function',
  'parameter', 'automata', 'finite state machine', 'regular expression',
  'regex', 'contrapositive', 'induction', 'permutation', 'combination',
  'NP-complete', 'JavaScript', 'TypeScript', 'Python', 'GitHub',
];

/**
 * Big O garbles that need context, handled before the plain rules below.
 *
 * Speech recognition hears "O of n" as the word "ON", "all of N", or
 * "out of N", "O of log n" as "all of login", and "O of one" as
 * "all of one", "out of one", "over one", or a bare "of one", and
 * "O of n" squashed all the way down to the number "11". Those
 * rewrites are only safe with complexity context:
 * ordinary "turn it ON", "the light is ON", "arrive ON time",
 * "all of login attempts failed", "all of n elements", and "made out of
 * one piece" must survive untouched. Uppercase ON is itself a signal
 * (ordinary "on" is lowercase mid-sentence), but it still needs a
 * complexity-flavoured neighbour before it becomes O(n).
 */
function correctBigOGarbles(text: string): string {
  // Nouns that make "login" the ordinary sign-in word, not "log n".
  const notLoginNoun =
    '(?!\\s+(?:attempts?|pages?|screens?|forms?|credentials|details|process|system|users?|failures?|errors?|notifications?|button|link)\\b)';
  // Ways "O(n" arrives squashed: ON, O N, oh en, o en.
  const nToken = '(?:ON|O\\s+N|[Oo]h\\s+[Ee]n|[Oo]\\s+[Ee]n)';
  const logToken = `(?:login|log\\s+in|log\\s+(?:n|en))${notLoginNoun}`;
  // Case-insensitive context patterns below would also match ordinary
  // lowercase "on" ("it is on"); only the exact garble spellings count.
  const isNToken = (token: string) =>
    /^(?:ON|O\s+N|[Oo]h\s+[Ee]n|[Oo]\s+[Ee]n)$/.test(token);
  // Every way "O of one" arrives: "all/out/over of one", "over one",
  // or a bare "of one" with the O swallowed entirely.
  const oneGarble =
    '(?:(?:all|out|over)\\s+of\\s+(?:one|1)|over\\s+(?:one|1)|of\\s+(?:one|1))';
  let out = text;

  // The correctly-heard forms first, so the bare "of one" garble below
  // cannot match inside "oh of one" / "O of one" and leave a stray O.
  out = out.replace(/\b[Bb]ig\s+(?:oh|o)\s+of\s+(?:one|1)\b/gi, 'Big O(1)');
  out = out.replace(/\b(?:oh|o)\s+of\s+(?:one|1)\b/gi, 'O(1)');

  // "big all of login" / "big out of N" / "big ON login" / "big ON".
  out = out.replace(
    new RegExp(`\\b[Bb]ig\\s+(?:all|out|oh|o)\\s+of\\s+(?:n|en)\\s+${logToken}`, 'gi'),
    'Big O(n log n)',
  );
  out = out.replace(
    new RegExp(`\\b[Bb]ig\\s+(?:all|out|oh|o)\\s+of\\s+${logToken}`, 'gi'),
    'Big O(log n)',
  );
  out = out.replace(
    /\b[Bb]ig\s+(?:all|out|oh|o)\s+of\s+(?:n|en)\s+squared\b/gi,
    'Big O(n^2)',
  );
  out = out.replace(/\b[Bb]ig\s+(?:all|out)\s+of\s+(?:n|en)\b/gi, 'Big O(n)');
  out = out.replace(new RegExp(`\\b[Bb]ig\\s+${oneGarble}\\b`, 'gi'), 'Big O(1)');
  out = out.replace(
    new RegExp(`\\b[Bb]ig\\s+${nToken}\\s+${logToken}`, 'g'),
    'Big O(n log n)',
  );
  out = out.replace(
    new RegExp(`\\b[Bb]ig\\s+${nToken}\\s+squared\\b`, 'g'),
    'Big O(n^2)',
  );
  out = out.replace(new RegExp(`\\b[Bb]ig\\s+${nToken}\\b`, 'g'), 'Big O(n)');

  // "all of login" / "out of login" / "O of login" is O(log n), unless a
  // sign-in noun follows ("all of login attempts failed" stays as said).
  out = out.replace(
    new RegExp(`\\b(?:all|out|oh|o)\\s+of\\s+(?:n|en)\\s+${logToken}`, 'gi'),
    'O(n log n)',
  );
  out = out.replace(
    new RegExp(`\\b(?:all|out|oh|o)\\s+of\\s+${logToken}`, 'gi'),
    'O(log n)',
  );
  // "all of en" is never ordinary English; "out of n squared" neither.
  out = out.replace(
    /\b(?:all|out)\s+of\s+(?:n|en)\s+log\s+(?:n|en)\b/gi,
    'O(n log n)',
  );
  out = out.replace(/\b(?:all|out)\s+of\s+(?:n|en)\s+squared\b/gi, 'O(n^2)');
  out = out.replace(/\b(?:all|out)\s+of\s+en\b/gi, 'O(n)');

  // Squashed compounds: "ON login", "ON log n", "ON squared".
  out = out.replace(new RegExp(`\\b${nToken}\\s+${logToken}`, 'g'), 'O(n log n)');
  out = out.replace(new RegExp(`\\b${nToken}\\s+squared\\b`, 'g'), 'O(n^2)');

  // "O one" / "all of one" / "over one" / "of one" is O(1) only in complexity
  // context; "all one team", "made out of one piece", and "out of one
  // hundred" stay ordinary.
  const complexitySubject =
    '(?:time\\s+complexity|space\\s+complexity|complexity|runtime|running\\s+time|worst\\s+case|best\\s+case|average\\s+case|cost|bound|answer|result|lookup|search|sorting|insertion|deletion|traversal|access|operation|algorithm|the\\s+loop|each\\s+step|it|this|that)';
  const complexityVerb =
    "(?:\\s+(?:is|are|was|were|be|stays?|remains?|becomes?|takes?|runs?|costs?|grows?|scales?)(?:\\s+still)?|['’]s)\\s+";
  // Words that may follow the notation itself. Anything else following
  // ("elements", "piece", "hundred", "of the boxes") means the phrase
  // was ordinary English with n/one as a count, so it stays untouched.
  const notationFollower =
    '(?=\\s+(?:time|space|complexity|and|or|but|because|so|for|than|versus|vs\\.?|when|while|if|then|is|are|was|were)\\b|[.!?,;:]|$)';
  // With a complexity subject already established, prepositions may
  // follow too: "lookup is out of one in the worst case".
  const subjectFollower =
    '(?=\\s+(?:time|space|complexity|and|or|but|because|so|for|than|versus|vs\\.?|when|while|if|then|is|are|was|were|in|on|at|with|without)\\b|[.!?,;:]|$)';
  out = out.replace(
    new RegExp(
      `\\b(${complexitySubject}${complexityVerb})(?:${oneGarble}\\b${subjectFollower}|(?:all|oh|o)\\s+(?:one|1)\\b${subjectFollower})`,
      'gi',
    ),
    '$1O(1)',
  );
  out = out.replace(
    new RegExp(
      `\\b((?:in|by|than|versus|vs\\.?|compared\\s+to)\\s+)(?:${oneGarble}\\b${notationFollower}|(?:oh|o)\\s+(?:one|1)\\b${notationFollower})`,
      'gi',
    ),
    '$1O(1)',
  );
  // "over one time" / "of one space": the trailing complexity
  // noun gives it away, unless it is an ordinary time slot/period.
  out = out.replace(
    new RegExp(
      `(?<!\\b(?:made|part|each|one|kind|type|sort)\\s)\\b${oneGarble}\\b(?=\\s+(?:time(?!\\s+(?:slot|period|frame|window)\\b)|space|complexity)\\b)`,
      'gi',
    ),
    'O(1)',
  );
  // A bare copula with nothing ordinary after it: "it is over one",
  // "that stays of one." — but not "out of one of the boxes".
  out = out.replace(
    new RegExp(
      `\\b((?:is|are|was|were|be|stays?|remains?|becomes?)\\s+)${oneGarble}\\b${notationFollower}`,
      'gi',
    ),
    '$1O(1)',
  );
  // A whole answer that is just the notation, however it was heard.
  out = out.replace(
    new RegExp(`^\\s*${oneGarble}\\s*([.!?]?)\\s*$`, 'i'),
    'O(1)$1',
  );
  out = out.replace(
    new RegExp(
      `^\\s*${oneGarble}\\b(?=\\s+(?:is|are|was|were|means)\\b)`,
      'i',
    ),
    'O(1)',
  );
  // Already talking complexity ("hash map lookup, out of one, because
  // it jumps straight there"): a remaining all/out of one with nothing
  // ordinary after it is the notation, never "made out of one ...".
  if (
    /(?:\bBig\s+O\b|\bO\([^)]*\)|\bcomplexity\b|\blookup\b|\bconstant\s+time\b|\blogarithmic\b|\blinear\s+time\b)/i.test(
      out,
    )
  ) {
    out = out.replace(
      new RegExp(
        `(?<!\\b(?:made|part|each|one|kind|type|sort|all|out|over)\\s)\\b${oneGarble}\\b${subjectFollower}`,
        'gi',
      ),
      'O(1)',
    );
  }

  // "all of N" / "out of N" with a complexity subject: "search is all
  // of N", "it grows out of N", "that's all of N".
  out = out.replace(
    new RegExp(
      `\\b(${complexitySubject}${complexityVerb})(?:all|out)\\s+of\\s+(?:n|en)\\b${subjectFollower}`,
      'gi',
    ),
    '$1O(n)',
  );
  // The same garble without a subject, when nothing ordinary follows:
  // "all of N." / "in all of N time" / "faster than out of N". A noun
  // right after ("all of n elements", "one out of n choices") means n
  // was a count, so those stay exactly as said.
  out = out.replace(
    new RegExp(
      `(?<!\\bone\\s)\\b(?:all|out)\\s+of\\s+(?:n|en)\\b${notationFollower}`,
      'gi',
    ),
    'O(n)',
  );

  // "O of n" heard as the number "11" ("oh en" squashed). Only with
  // complexity context: "there are 11 elements", "chapter 11", "meet
  // at 11", "by 11:30", "11.5", and "11 squared is 121" stay ordinary.
  // The guards after 11 reject clock times and decimals.
  const eleven = '11(?!\\s*:\\d|\\.\\d)';
  out = out.replace(new RegExp(`\\b[Bb]ig\\s+${eleven}\\b`, 'g'), 'Big O(n)');
  out = out.replace(
    new RegExp(
      `\\b(${complexitySubject}${complexityVerb})${eleven}\\s+squared\\b${subjectFollower}`,
      'gi',
    ),
    '$1O(n^2)',
  );
  out = out.replace(
    new RegExp(
      `\\b(${complexitySubject}${complexityVerb})${eleven}\\b${subjectFollower}`,
      'gi',
    ),
    '$1O(n)',
  );
  // "runs in 11 time", but never a bare deadline "finish by 11".
  out = out.replace(
    new RegExp(
      `\\b((?:in|bounded\\s+by|proportional\\s+to)\\s+)${eleven}\\b(?=\\s+(?:time|space|complexity)\\b)`,
      'gi',
    ),
    '$1O(n)',
  );
  out = out.replace(
    new RegExp(
      `\\b((?:than|versus|vs\\.?|compared\\s+to)\\s+)${eleven}\\b${notationFollower}`,
      'gi',
    ),
    '$1O(n)',
  );
  // A whole answer that is just the notation, heard as a number.
  out = out.replace(/^\s*11\s*([.!?]?)\s*$/, 'O(n)$1');
  out = out.replace(
    /^\s*11\b(?=\s+(?:is|means)\s+(?:linear|the\s+complexity|complexity)\b)/i,
    'O(n)',
  );
  // Already talking complexity ("O(1) for lookup and 11 for search"):
  // a remaining 11 with nothing ordinary after it is the notation.
  if (
    /(?:\bBig\s+O\b|\bO\([^)]*\)|\bcomplexity\b|\blookup\b|\bconstant\s+time\b|\blogarithmic\b|\blinear\s+time\b)/i.test(
      out,
    )
  ) {
    out = out.replace(
      new RegExp(`\\b((?:and|or|than|versus|vs\\.?)\\s+)${eleven}\\b${notationFollower}`, 'gi'),
      '$1O(n)',
    );
  }

  // Bare "ON" becomes O(n) only with complexity context around it.
  // A one-word answer of just "ON" is the notation, not the preposition.
  out = out.replace(/^\s*ON\s*([.!?]?)\s*$/, 'O(n)$1');
  // "time complexity is ON", "complexity: ON", "runtime ON".
  out = out.replace(
    /\b((?:time\s+|space\s+)?(?:complexity|runtime|running\s+time|cost|order)(?:\s+(?:is|are|was|were|of)\s+|\s*:\s*|\s+))(ON)\b/gi,
    (match, prefix: string, token: string) =>
      token === 'ON' ? `${prefix}O(n)` : match,
  );
  // "lookup is ON", "it takes ON", "the loop grows ON".
  out = out.replace(
    new RegExp(
      `\\b(${complexitySubject}\\s+(?:is|are|was|were|takes?|runs?|costs?|grows?|scales?)\\s+)(${nToken})\\b`,
      'gi',
    ),
    (match, prefix: string, token: string) =>
      isNToken(token) ? `${prefix}O(n)` : match,
  );
  // "runs in ON", "bounded by ON", "faster than ON", "proportional to ON".
  out = out.replace(
    new RegExp(
      `\\b((?:runs?|running|grows?|scales?|bounded|proportional|faster|slower|better|worse)\\s+(?:in|by|to|than|as)\\s+)(${nToken})\\b`,
      'gi',
    ),
    (match, prefix: string, token: string) =>
      isNToken(token) ? `${prefix}O(n)` : match,
  );
  // "in ON time", "in ON space", a trailing "in ON." — but never the
  // punctual "arrive ON time", which has no such preposition before it.
  out = out.replace(
    /\b((?:[Ii]n|[Bb]y|[Tt]han|[Vv]ersus|vs\.?|[Cc]ompared\s+to)\s+)ON\b(?=\s+(?:time|space|complexity)\b|[.!?,;:]|\s+(?:and|or|but|because|so)\b|$)/g,
    '$1O(n)',
  );
  // "ON complexity" / "ON time complexity" is notation, not English.
  out = out.replace(/\bON\b(?=\s+(?:time\s+|space\s+)?complexity\b)/g, 'O(n)');
  // Already talking complexity ("O(1) for lookup and ON for search"):
  // a remaining ON after a comparison word is the notation, unless an
  // ordinary object follows ("and ON the table" stays).
  if (/(?:\bBig\s+O\b|\bO\([^)]*\)|\bcomplexity\b|\blogarithmic\b|\blinear\s+time\b|\bquadratic\b)/i.test(out)) {
    out = out.replace(
      /\b((?:and|or|than|versus|vs\.?|to|from|between)\s+)(ON)\b(?!\s+(?:the|a|an|it|this|that|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b)/gi,
      (match, prefix: string, token: string) =>
        token === 'ON' ? `${prefix}O(n)` : match,
    );
  }
  return out;
}

/**
 * Ordered rewrite rules. Earlier (more specific / multi-word) rules win.
 * Every pattern is anchored on word boundaries so substrings of ordinary
 * words are never touched.
 */
const RULES: ReadonlyArray<
  readonly [RegExp, string | ((match: string, ...groups: string[]) => string)]
> = [
  // ---- Big O notation: "big oh of en" / "oh of log en" / "o of one" ----
  [/\bbig\s+(?:oh|o)\s+of\s+(?:en|n)\s+log\s+(?:en|n)\b/gi, 'Big O(n log n)'],
  [/\bbig\s+(?:oh|o)\s+of\s+log\s+(?:en|n)\b/gi, 'Big O(log n)'],
  [/\bbig\s+(?:oh|o)\s+of\s+(?:en|n)\s+squared\b/gi, 'Big O(n^2)'],
  [/\bbig\s+(?:oh|o)\s+of\s+(?:en|n)\b/gi, 'Big O(n)'],
  [/\bbig\s+(?:oh|o)\s+of\s+(?:one|1)\b/gi, 'Big O(1)'],
  [/\b(?:oh|o)\s+of\s+(?:en|n)\s+log\s+(?:en|n)\b/gi, 'O(n log n)'],
  [/\b(?:oh|o)\s+of\s+log\s+(?:en|n)\b/gi, 'O(log n)'],
  [/\b(?:oh|o)\s+of\s+(?:en|n)\s+squared\b/gi, 'O(n^2)'],
  [/\b(?:oh|o)\s+of\s+(?:en|n)\b/gi, 'O(n)'],
  [/\b(?:oh|o)\s+of\s+(?:one|1)\b/gi, 'O(1)'],
  [/\bbig\s+oh\b/gi, 'Big O'],
  [/\bo\s*\(\s*en\s*\)/gi, 'O(n)'],
  [/\bo\s*\(\s*log\s+en\s*\)/gi, 'O(log n)'],

  // ---- Spelled-out acronyms ----
  [/\bbee\s+eff\s+ess\b/gi, 'BFS'],
  [/\bb\s+f\s+s\b/gi, 'BFS'],
  [/\bdee\s+eff\s+ess\b/gi, 'DFS'],
  [/\bd\s+f\s+s\b/gi, 'DFS'],
  [/\bs\s+q\s+l\b/gi, 'SQL'],
  [/\bh\s+t\s+t\s+p\s+s\b/gi, 'HTTPS'],
  [/\bh\s+t\s+t\s+p\b/gi, 'HTTP'],
  [/\ba\s+p\s+i\b/gi, 'API'],
  [/\bjay\s*son\b/gi, 'JSON'],
  [/\bj\s+son\b/gi, 'JSON'],
  [/\ba\s+v\s+l\b/gi, 'AVL'],
  [/\bn\s+p\s*-\s*complete\b/gi, 'NP-complete'],
  [/\bn\s+p\s+complete\b/gi, 'NP-complete'],
  [/\bd\s+a\s+g\b/gi, 'DAG'],
  [/\bd\s+o\s+m\b/gi, 'DOM'],
  [/\bc\s+s\s+s\b/gi, 'CSS'],
  [/\bh\s+t\s+m\s+l\b/gi, 'HTML'],

  // ---- SQL, only where "sequel" is clearly the database language ----
  [/\bsequel\s+(query|queries|database|table|join|statement|injection)\b/gi, 'SQL $1'],
  [/\b(in|using|with)\s+sequel\b/gi, (_m, prep: string) => `${prep} SQL`],

  // ---- Data structures ----
  [/\bhashmaps\b/gi, 'hash maps'],
  [/\bhashmap\b/gi, 'hash map'],
  [/\bhashsets\b/gi, 'hash sets'],
  [/\bhashset\b/gi, 'hash set'],
  [/\bhashtables\b/gi, 'hash tables'],
  [/\bhashtable\b/gi, 'hash table'],
  [/\bhash\s*in\b/gi, 'hashing'],
  [/\blink(?:ed)?\s+lists\b/gi, 'linked lists'],
  [/\blink(?:ed)?\s+list\b/gi, 'linked list'],
  [/\bdouble\s+link(?:ed)?\s+list\b/gi, 'doubly linked list'],
  [/\bbinary\s+search\s+trees\b/gi, 'binary search trees'],
  [/\bbinary\s+search\s+tree\b/gi, 'binary search tree'],
  [/\bby\s+nary\s+(search|tree)\b/gi, 'binary $1'],
  [/\bred\s+black\s+tree\b/gi, 'red-black tree'],
  [/\bpriority\s+(?:cue|q)\b/gi, 'priority queue'],
  [/\bkey\s+value\s+pairs\b/gi, 'key-value pairs'],
  [/\bkey\s+value\s+pair\b/gi, 'key-value pair'],
  [/\badjacency\s+(list|matrix)\b/gi, 'adjacency $1'],
  [/\bprefix\s+(?:try|tree)\b/gi, 'prefix trie'],
  [/\btry\s+data\s+structure\b/gi, 'trie data structure'],
  [/\bunion\s+find\b/gi, 'union-find'],
  [/\bdisjoint\s+sets\b/gi, 'disjoint sets'],
  [/\bdisjoint\s+set\b/gi, 'disjoint set'],
  [/\bde\s*que\b/gi, 'deque'],
  [/\bheep\b/gi, 'heap'],
  [/\bstack\s+overflow\b/gi, 'stack overflow'],
  [/\ban\s+a\s+ray\b/gi, 'an array'],
  [/\bthe\s+a\s+ray\b/gi, 'the array'],
  // "an array" is very often heard as the acronym "NRA". In a CS answer
  // that is essentially always the garble — but leave the organization
  // alone where the context says so ("the NRA announced...", "NRA members").
  [/\ba\s+NRA\b/g, 'an array'],
  [
    /(?<!\b[Tt]he\s)\bNRA\b(?![’']s\b)(?!\s+(?:announced|said|says|lobbies|lobbying|members|convention|spokesperson|spokesman)\b)/g,
    'an array',
  ],
  [/\ben\s+array\b/gi, 'an array'],
  // "a ray" only where the surroundings are clearly data, never
  // "a ray of sunshine/light" or other ordinary uses.
  [
    /\b(in|into|using|with|from|through)\s+a\s+ray\b(?!\s+of\s+(?:sunshine|light|hope)\b)/gi,
    '$1 an array',
  ],
  [
    /\ba\s+ray\s+of\s+(values|numbers|elements|items|strings|integers|objects)\b/gi,
    'an array of $1',
  ],
  [/\ba\s+rays\s+of\s+(values|numbers|elements|items|strings|integers|objects)\b/gi, 'arrays of $1'],
  // Dropped article: "values in array are..." / "stored in array", but
  // never the correct phrase "in array form/order".
  [/\b(values|elements|items|numbers|strings|objects|data)\s+in\s+array\b/gi, '$1 in an array'],
  [/\bstored\s+in\s+array\b/gi, 'stored in an array'],
  [/\bin\s+array\s+(are|is|you|we|each)\b/gi, 'in an array $1'],

  // ---- Algorithms ----
  [/\bbreadth\s+first\s+search\b/gi, 'breadth-first search'],
  [/\bdepth\s+first\s+search\b/gi, 'depth-first search'],
  [/\bmerge\s+sort\b/gi, 'merge sort'],
  [/\bquick\s+sort\b/gi, 'quicksort'],
  [/\bbubble\s+sort\b/gi, 'bubble sort'],
  [/\binsertion\s+sort\b/gi, 'insertion sort'],
  [/\bselection\s+sort\b/gi, 'selection sort'],
  [/\bheap\s+sort\b/gi, 'heapsort'],
  [/\btopological\s+sort\b/gi, 'topological sort'],
  [/\btwo\s+pointers\b/gi, 'two pointers'],
  [/\bsliding\s+window\b/gi, 'sliding window'],
  [/\bprefix\s+sums\b/gi, 'prefix sums'],
  [/\bprefix\s+sum\b/gi, 'prefix sum'],
  [/\bdivide\s+and\s+conquer\b/gi, 'divide and conquer'],
  [/\bdike\s*stra\b/gi, 'Dijkstra'],
  [/\bdijk\s*stra\b/gi, 'Dijkstra'],
  [/\balgo\s+rhythm\b/gi, 'algorithm'],
  [/\bdynamic\s+programming\b/gi, 'dynamic programming'],
  [/\bmemo\s*ization\b/gi, 'memoization'],
  [/\bsub\s*problems\b/gi, 'subproblems'],
  [/\bsub\s*problem\b/gi, 'subproblem'],
  [/\boptimal\s+sub\s*structure\b/gi, 'optimal substructure'],
  [/\bback\s*tracking\b/gi, 'backtracking'],
  [/\boff\s+by\s+one\b/gi, 'off-by-one'],
  [/\bedge\s+cases\b/gi, 'edge cases'],
  [/\bedge\s+case\b/gi, 'edge case'],
  [/\bbase\s+cases\b/gi, 'base cases'],
  [/\bbase\s+case\b/gi, 'base case'],
  [/\bloop\s+invariant\b/gi, 'loop invariant'],
  [/\ba\s+mortized\b/gi, 'amortized'],
  [/\blog\s+a\s*rhythmic\b/gi, 'logarithmic'],

  // ---- OOP ----
  [/\bpolly\s*morphism\b/gi, 'polymorphism'],
  [/\bpoly\s+morphism\b/gi, 'polymorphism'],
  [/\bin\s+capsulation\b/gi, 'encapsulation'],
  [/\bin\s+heritance\b/gi, 'inheritance'],
  [/\bab\s+straction\b/gi, 'abstraction'],

  // ---- Recursion ----
  [/\brecur\s*sion\b/gi, 'recursion'],
  [/\bwreckursion\b/gi, 'recursion'],
  [/\bcall\s+stack\b/gi, 'call stack'],
  [/\btail\s+recursion\b/gi, 'tail recursion'],

  // ---- Databases / web ----
  [/\bprimary\s+keys\b/gi, 'primary keys'],
  [/\bprimary\s+key\b/gi, 'primary key'],
  [/\bfor\s+in\s+keys\b/gi, 'foreign keys'],
  [/\bfor\s+in\s+key\b/gi, 'foreign key'],
  [/\bforeign\s+keys\b/gi, 'foreign keys'],
  [/\bforeign\s+key\b/gi, 'foreign key'],
  [/\binner\s+join\b/gi, 'inner join'],
  [/\bskeema\b/gi, 'schema'],
  [/\ba\s+tomicity\b/gi, 'atomicity'],
  [/\brest\s+api\b/gi, 'REST API'],
  [/\bstatus\s+codes\b/gi, 'status codes'],
  [/\bstatus\s+code\b/gi, 'status code'],
  [/\bi\s+dem\s*potent\b/gi, 'idempotent'],
  [/\beye\s+dem\s*potent\b/gi, 'idempotent'],
  [/\bsalted\s+hash(?:es)?\b/gi, 'salted hash'],
  [/\bcash\s+(hit|miss|line|invalidation)\b/gi, 'cache $1'],

  // ---- Systems / languages ----
  [/\bgarbage\s+collection\b/gi, 'garbage collection'],
  [/\brace\s+condition\b/gi, 'race condition'],
  [/\bmute\s*ex\b/gi, 'mutex'],
  [/\boperating\s+systems\b/gi, 'operating systems'],
  [/\boperating\s+system\b/gi, 'operating system'],
  [/\bcompile\s+time\b/gi, 'compile time'],
  [/\brun\s*time\b/gi, 'runtime'],
  [/\bpseudo\s+code\b/gi, 'pseudocode'],
  [/\bregular\s+expressions\b/gi, 'regular expressions'],
  [/\bregular\s+expression\b/gi, 'regular expression'],
  [/\bred\s*jex\b/gi, 'regex'],
  [/\breg\s+ex\b/gi, 'regex'],
  [/\bfinite\s+state\s+machine\b/gi, 'finite state machine'],
  [/\bjava\s+script\b/gi, 'JavaScript'],
  [/\btype\s+script\b/gi, 'TypeScript'],
  [/\bgit\s*hub\b/gi, 'GitHub'],
  [/\ba\s+sink\s+(function|code|await)\b/gi, 'async $1'],
  [/\bevent\s+loop\b/gi, 'event loop'],
  [/\bbool\s*ean\b/gi, 'boolean'],
  [/\bcontra\s*positive\b/gi, 'contrapositive'],

  // ---- Traversals: only with the word "traversal", so "in order to"
  // ---- and other ordinary phrases are never rewritten.
  [/\bin\s+order\s+traversal\b/gi, 'inorder traversal'],
  [/\bpre\s+order\s+traversal\b/gi, 'preorder traversal'],
  [/\bpost\s+order\s+traversal\b/gi, 'postorder traversal'],
  [/\blevel\s+order\s+traversal\b/gi, 'level-order traversal'],
];

/** Apply the CS vocabulary correction layer to one transcript segment. */
export function correctCsTranscript(text: string): string {
  let out = correctBigOGarbles(text);
  for (const [pattern, replacement] of RULES) {
    out = out.replace(pattern, (match: string, ...groups: unknown[]) => {
      let next =
        typeof replacement === 'function'
          ? replacement(match, ...(groups.slice(0, -2) as string[]))
          : replacement.replace(/\$(\d)/g, (_d, n: string) =>
              String(groups[Number(n) - 1] ?? ''),
            );
      // Keep a sentence-start capital the recognizer gave us:
      // "Hash maps are..." must not become "hash maps are...". Only at a
      // sentence start, though: mid-sentence "use NRA to store" becomes
      // "use an array to store", not "use An array to store".
      const offset = Number(groups[groups.length - 2] ?? 0);
      const source = String(groups[groups.length - 1] ?? '');
      const atSentenceStart = /(?:^|[.!?]\s*)$/.test(source.slice(0, offset));
      if (atSentenceStart && /^[A-Z]/.test(match) && /^[a-z]/.test(next)) {
        next = next[0].toUpperCase() + next.slice(1);
      }
      return next;
    });
  }
  // Tidy spacing the recognizer sometimes leaves behind.
  out = out.replace(/\s+([.,!?;:])/g, '$1').replace(/[ \t]{2,}/g, ' ');
  return out;
}

/** Join a committed answer and a new spoken segment with sane spacing. */
export function joinTranscript(base: string, addition: string): string {
  const add = addition.trim();
  if (!add) return base;
  if (!base.trim()) return add;
  if (/[\s\n]$/.test(base) || /^[.,!?;:]/.test(add)) return base + add;
  return `${base} ${add}`;
}

export interface SpeechResultSegment {
  /** Index within the current recognition instance's result list. */
  index: number;
  transcript: string;
  isFinal: boolean;
}

export interface DictationSession {
  /** Full answer text committed so far, including anything typed first. */
  committedText: string;
  /** Live interim words, shown italic; replaced as recognition refines. */
  interimText: string;
  /** Final result indexes already committed for this instance. */
  processedFinalIndexes: readonly number[];
  /** Normalized last committed final, for restart de-duplication. */
  lastFinalNormalized: string;
  /** True when recognition restarted since the last final committed. */
  restartedSinceFinal: boolean;
  /**
   * True once tap-to-stop (or a fatal stop) has finalized the session.
   * Recognition events that arrive afterwards are late deliveries of
   * speech already on screen — iOS Safari commonly sends the final
   * result after stop() — and must never append a second copy.
   */
  stopped: boolean;
}

export function startDictationSession(existingText: string): DictationSession {
  return {
    committedText: existingText,
    interimText: '',
    processedFinalIndexes: [],
    lastFinalNormalized: '',
    restartedSinceFinal: false,
    stopped: false,
  };
}

/** Mark a recognition restart: result indexes start over at zero. */
export function noteDictationRestart(session: DictationSession): DictationSession {
  return { ...session, processedFinalIndexes: [], restartedSinceFinal: true };
}

function normalizeForDedupe(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Fold one recognition event's results into the session.
 * Finals commit exactly once per index; interim text is replaced, never
 * appended, so words appear live and then settle. After a restart, an
 * exact repeat of the last final (a known iOS/Chrome quirk where the
 * new instance re-emits the previous phrase) is skipped once.
 */
export function applySpeechResults(
  session: DictationSession,
  results: readonly SpeechResultSegment[],
): DictationSession {
  // Late results after tap-to-stop are re-deliveries of the interim text
  // finalizeDictation already committed. Ignoring them is what stops
  // "It would take double the time It would take double the time".
  if (session.stopped) return session;
  let { committedText, lastFinalNormalized, restartedSinceFinal } = session;
  const processed = new Set(session.processedFinalIndexes);
  const interimParts: string[] = [];

  for (const result of [...results].sort((a, b) => a.index - b.index)) {
    const corrected = correctCsTranscript(result.transcript).trim();
    if (!corrected) continue;
    if (!result.isFinal) {
      // An interim that exactly repeats the segment just committed is a
      // re-delivery (seen on iOS around stop/restart), not new speech.
      // Dropping it keeps the display — and a tap-to-stop finalize —
      // from showing the phrase twice. A genuinely repeated phrase
      // still commits when its own final arrives.
      if (normalizeForDedupe(corrected) === lastFinalNormalized && lastFinalNormalized) {
        continue;
      }
      interimParts.push(corrected);
      continue;
    }
    if (processed.has(result.index)) continue;
    processed.add(result.index);
    const normalized = normalizeForDedupe(corrected);
    if (restartedSinceFinal && normalized && normalized === lastFinalNormalized) {
      // Re-emitted previous phrase after a restart; do not duplicate it.
      restartedSinceFinal = false;
      continue;
    }
    committedText = joinTranscript(committedText, corrected);
    lastFinalNormalized = normalized;
    restartedSinceFinal = false;
  }

  return {
    committedText,
    interimText: interimParts.join(' '),
    processedFinalIndexes: [...processed],
    lastFinalNormalized,
    restartedSinceFinal,
    stopped: false,
  };
}

/**
 * Tap-to-stop: whatever interim words are on screen become part of the
 * answer, in normal text, ready to edit.
 */
export function finalizeDictation(session: DictationSession): DictationSession {
  // Idempotent: a second finalize (double tap, error handler racing the
  // stop tap) must not append the interim words again.
  if (session.stopped) return session;
  const interim = session.interimText.trim();
  // If the interim on screen exactly repeats the last committed final,
  // it is the same segment re-delivered, not a second saying.
  const duplicate =
    interim !== '' &&
    session.lastFinalNormalized !== '' &&
    normalizeForDedupe(interim) === session.lastFinalNormalized;
  return {
    ...session,
    committedText: duplicate
      ? session.committedText
      : joinTranscript(session.committedText, session.interimText),
    interimText: '',
    lastFinalNormalized: interim
      ? normalizeForDedupe(interim)
      : session.lastFinalNormalized,
    restartedSinceFinal: false,
    stopped: true,
  };
}

/** What the answer box shows: committed text plus live interim words. */
export function dictationDisplayText(session: DictationSession): string {
  return joinTranscript(session.committedText, session.interimText);
}
