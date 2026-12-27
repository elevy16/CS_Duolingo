import { describe, expect, it } from 'vitest';
import {
  applySpeechResults,
  correctCsTranscript,
  dictationDisplayText,
  finalizeDictation,
  joinTranscript,
  noteDictationRestart,
  startDictationSession,
} from './speech';

describe('correctCsTranscript: CS vocabulary garbles', () => {
  it('fixes Big O notation however it was heard', () => {
    expect(correctCsTranscript('it is big oh of en')).toBe('it is Big O(n)');
    expect(correctCsTranscript('lookup is oh of one')).toBe('lookup is O(1)');
    expect(correctCsTranscript('sorting is big o of en log en')).toBe(
      'sorting is Big O(n log n)',
    );
    expect(correctCsTranscript('binary search is oh of log en')).toBe(
      'binary search is O(log n)',
    );
    expect(correctCsTranscript('nested loops are oh of en squared')).toBe(
      'nested loops are O(n^2)',
    );
    expect(correctCsTranscript('in big oh terms')).toBe('in Big O terms');
  });

  it('fixes "O of n" heard as ON and "O of log n" heard as all of login', () => {
    expect(correctCsTranscript('lookup is ON')).toBe('lookup is O(n)');
    expect(correctCsTranscript('the time complexity is ON')).toBe(
      'the time complexity is O(n)',
    );
    expect(correctCsTranscript('it runs in ON time')).toBe('it runs in O(n) time');
    expect(correctCsTranscript('binary search is all of login')).toBe(
      'binary search is O(log n)',
    );
    expect(correctCsTranscript('it is O of login')).toBe('it is O(log n)');
    expect(correctCsTranscript('it is oh of log in')).toBe('it is O(log n)');
    expect(correctCsTranscript('search is all of n')).toBe('search is O(n)');
  });

  it('fixes the other Big O variants however they were squashed', () => {
    expect(correctCsTranscript('hash lookup is O of one')).toBe(
      'hash lookup is O(1)',
    );
    expect(correctCsTranscript('hash lookup is O one')).toBe('hash lookup is O(1)');
    expect(correctCsTranscript('hash lookup is all one')).toBe(
      'hash lookup is O(1)',
    );
    expect(correctCsTranscript('nested loops are O of n squared')).toBe(
      'nested loops are O(n^2)',
    );
    expect(correctCsTranscript('nested loops are ON squared')).toBe(
      'nested loops are O(n^2)',
    );
    expect(correctCsTranscript('sorting is O of n log n')).toBe(
      'sorting is O(n log n)',
    );
    expect(correctCsTranscript('sorting is ON log n')).toBe('sorting is O(n log n)');
    expect(correctCsTranscript('sorting is ON login')).toBe('sorting is O(n log n)');
    expect(correctCsTranscript('sorting is big ON')).toBe('sorting is Big O(n)');
    expect(
      correctCsTranscript('lookup is O(1) and search is ON'),
    ).toBe('lookup is O(1) and search is O(n)');
    expect(correctCsTranscript('complexity: ON')).toBe('complexity: O(n)');
    expect(correctCsTranscript('O(1) for lookup and ON for search')).toBe(
      'O(1) for lookup and O(n) for search',
    );
  });

  it('fixes "O of N" heard as all of N and "O of one" heard as out of one', () => {
    expect(correctCsTranscript('lookup is all of N')).toBe('lookup is O(n)');
    expect(correctCsTranscript('search is out of N')).toBe('search is O(n)');
    expect(correctCsTranscript('it grows all of N')).toBe('it grows O(n)');
    expect(correctCsTranscript("that's all of N")).toBe("that's O(n)");
    expect(correctCsTranscript('all of N')).toBe('O(n)');
    expect(correctCsTranscript('it runs in all of N time')).toBe(
      'it runs in O(n) time',
    );
    expect(correctCsTranscript('sorting is all of N log N')).toBe(
      'sorting is O(n log n)',
    );
    expect(correctCsTranscript('nested loops are out of N squared')).toBe(
      'nested loops are O(n^2)',
    );
    expect(correctCsTranscript('binary search is out of login')).toBe(
      'binary search is O(log n)',
    );
    expect(correctCsTranscript('sorting is big all of N')).toBe(
      'sorting is Big O(n)',
    );
    expect(correctCsTranscript('hash map lookup is out of one')).toBe(
      'hash map lookup is O(1)',
    );
    expect(correctCsTranscript('lookup is all of one')).toBe('lookup is O(1)');
    expect(correctCsTranscript('it stays out of one')).toBe('it stays O(1)');
    expect(correctCsTranscript("that's out of one")).toBe("that's O(1)");
    expect(correctCsTranscript('out of one')).toBe('O(1)');
    expect(correctCsTranscript('Out of one is constant time')).toBe(
      'O(1) is constant time',
    );
    expect(correctCsTranscript('it runs in out of one time')).toBe(
      'it runs in O(1) time',
    );
    expect(correctCsTranscript('lookup is big out of one')).toBe(
      'lookup is Big O(1)',
    );
    expect(correctCsTranscript('lookup is all of one because it jumps straight there')).toBe(
      'lookup is O(1) because it jumps straight there',
    );
    expect(correctCsTranscript('hash map lookup is over one')).toBe(
      'hash map lookup is O(1)',
    );
    expect(correctCsTranscript('lookup is of one')).toBe('lookup is O(1)');
    expect(correctCsTranscript('it stays over one')).toBe('it stays O(1)');
    expect(correctCsTranscript("that's of one")).toBe("that's O(1)");
    expect(correctCsTranscript('over one')).toBe('O(1)');
    expect(correctCsTranscript('of one')).toBe('O(1)');
    expect(correctCsTranscript('all of one')).toBe('O(1)');
    expect(correctCsTranscript('Over one is constant time')).toBe(
      'O(1) is constant time',
    );
    expect(correctCsTranscript('Of one means constant time')).toBe(
      'O(1) means constant time',
    );
    expect(correctCsTranscript('it runs in over one time')).toBe(
      'it runs in O(1) time',
    );
    expect(correctCsTranscript('faster than of one')).toBe('faster than O(1)');
    expect(correctCsTranscript('lookup is big over one')).toBe(
      'lookup is Big O(1)',
    );
    expect(correctCsTranscript('lookup is big of one')).toBe(
      'lookup is Big O(1)',
    );
    expect(correctCsTranscript('hash map lookup, over one, because it jumps straight there')).toBe(
      'hash map lookup, O(1), because it jumps straight there',
    );
    expect(correctCsTranscript('lookup is O of N')).toBe('lookup is O(n)');
    expect(correctCsTranscript('lookup is oh of N')).toBe('lookup is O(n)');
    // "O of n" heard as the number 11.
    expect(correctCsTranscript('search is 11')).toBe('search is O(n)');
    expect(correctCsTranscript('the complexity is 11')).toBe(
      'the complexity is O(n)',
    );
    expect(correctCsTranscript("that's 11")).toBe("that's O(n)");
    expect(correctCsTranscript('11')).toBe('O(n)');
    expect(correctCsTranscript('11 is linear time')).toBe('O(n) is linear time');
    expect(correctCsTranscript('it runs in 11 time')).toBe('it runs in O(n) time');
    expect(correctCsTranscript('faster than 11')).toBe('faster than O(n)');
    expect(correctCsTranscript('sorting is big 11')).toBe('sorting is Big O(n)');
    expect(correctCsTranscript('sorting is 11 squared')).toBe(
      'sorting is O(n^2)',
    );
    expect(correctCsTranscript('O(1) for lookup and 11 for search')).toBe(
      'O(1) for lookup and O(n) for search',
    );
  });

  it('fixes squashed and split data-structure names, keeping plurals', () => {
    expect(correctCsTranscript('a hashmap stores a value')).toBe(
      'a hash map stores a value',
    );
    expect(correctCsTranscript('Hash maps are fast')).toBe('Hash maps are fast');
    expect(correctCsTranscript('a hashset only checks presence')).toBe(
      'a hash set only checks presence',
    );
    expect(correctCsTranscript('walk the link list')).toBe('walk the linked list');
    expect(correctCsTranscript('each key value pair')).toBe('each key-value pair');
    expect(correctCsTranscript('hash in the key picks a bucket')).toBe(
      'hashing the key picks a bucket',
    );
  });

  it('fixes spelled-out acronyms and OOP terms', () => {
    expect(correctCsTranscript('use bee eff ess on the graph')).toBe(
      'use BFS on the graph',
    );
    expect(correctCsTranscript('d f s goes deep first')).toBe('DFS goes deep first');
    expect(correctCsTranscript('polly morphism means many forms')).toBe(
      'polymorphism means many forms',
    );
    expect(correctCsTranscript('in capsulation hides the fields')).toBe(
      'encapsulation hides the fields',
    );
    expect(correctCsTranscript('in heritance reuses the parent class')).toBe(
      'inheritance reuses the parent class',
    );
  });

  it('fixes sequel only in a database context', () => {
    expect(correctCsTranscript('write a sequel query with a join')).toBe(
      'write a SQL query with a join',
    );
    expect(correctCsTranscript('the for in key points to the other table')).toBe(
      'the foreign key points to the other table',
    );
  });

  it('fixes algorithm and traversal phrasing', () => {
    expect(correctCsTranscript('breadth first search uses a queue')).toBe(
      'breadth-first search uses a queue',
    );
    expect(correctCsTranscript('an in order traversal visits sorted order')).toBe(
      'an inorder traversal visits sorted order',
    );
    expect(correctCsTranscript('watch the off by one error')).toBe(
      'watch the off-by-one error',
    );
    expect(correctCsTranscript('dike stra needs a priority cue')).toBe(
      'Dijkstra needs a priority queue',
    );
  });

  it('fixes "an array" heard as NRA and friends', () => {
    expect(correctCsTranscript('use NRA to store the values')).toBe(
      'use an array to store the values',
    );
    expect(correctCsTranscript('NRA stores values in order')).toBe(
      'An array stores values in order',
    );
    expect(correctCsTranscript('you need a NRA for that')).toBe(
      'you need an array for that',
    );
    expect(correctCsTranscript('store it in a ray and index into it')).toBe(
      'store it in an array and index into it',
    );
    expect(correctCsTranscript('a ray of numbers sorted ascending')).toBe(
      'an array of numbers sorted ascending',
    );
    expect(correctCsTranscript('the values in array are already sorted')).toBe(
      'the values in an array are already sorted',
    );
  });

  it('leaves ordinary English alone', () => {
    const ordinary = [
      'in order to finish, try again',
      'the sequel to the movie was better',
      'take a cue from her and pay cash',
      'oh of course that makes sense',
      'a stack of pancakes and a queue of people',
      'hash browns for breakfast',
      'the try was good and the heap of laundry grew',
      'the NRA announced a new policy',
      'a ray of sunshine came through the window',
      'put the results in array form',
      'turn it ON before you leave',
      'the light is ON',
      'it is on the table',
      'arrive ON time please',
      'ON Monday we meet again',
      'all of login attempts failed',
      'the login page asks for a password',
      'log in to your account first',
      'we are all one team here',
      'all of them are here already',
      'all of the elements were checked',
      'it visits all of n elements one by one',
      'choose one out of n elements at random',
      'made out of one piece of wood',
      'one out of one hundred people passed',
      'all of one hundred students passed',
      'it is out of one of the boxes',
      'we ran out of one time slot',
      'the items are out of order',
      'all of one team wore the same color',
      'made of one piece of wood',
      'she is part of one team',
      'each of one hundred students passed',
      'over one hundred people came',
      'it took over one hour to finish',
      'she jumped over one fence',
      'over one of the boxes was open',
      'it is over one of the boxes',
      'kind of one thing at a time',
      'we are of one mind on this',
      'a story of one time period',
      'over one time slot was left',
      'there are 11 elements in the array',
      '11 students came to class',
      'chapter 11 covers graphs',
      'we meet at 11',
      'finish by 11',
      'finish by 11:30 tonight',
      'the answer is 11.5',
      'it costs 11 dollars',
      '11 squared is 121',
      'she scored 11 out of 11',
    ];
    for (const sentence of ordinary) {
      expect(correctCsTranscript(sentence)).toBe(sentence);
    }
  });
});

describe('joinTranscript', () => {
  it('appends after typed text with one space', () => {
    expect(joinTranscript('A hash set', 'only checks presence')).toBe(
      'A hash set only checks presence',
    );
    expect(joinTranscript('A hash set ', 'only checks presence')).toBe(
      'A hash set only checks presence',
    );
    expect(joinTranscript('', 'hello')).toBe('hello');
    expect(joinTranscript('hello', '  ')).toBe('hello');
    expect(joinTranscript('Done.', 'Next idea')).toBe('Done. Next idea');
  });
});

describe('dictation merging: live interim, finals commit once', () => {
  it('shows interim words live, replacing them as they refine', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [{ index: 0, transcript: 'a hash', isFinal: false }]);
    expect(s.interimText).toBe('a hash');
    expect(s.committedText).toBe('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'a hashmap stores', isFinal: false },
    ]);
    // Replaced, not appended: no "a hash a hashmap stores".
    expect(s.interimText).toBe('a hash map stores');
    expect(dictationDisplayText(s)).toBe('a hash map stores');
  });

  it('commits a final once and clears its interim', () => {
    let s = startDictationSession('Typed first.');
    s = applySpeechResults(s, [{ index: 0, transcript: 'then spoken', isFinal: false }]);
    s = applySpeechResults(s, [{ index: 0, transcript: 'then spoken words', isFinal: true }]);
    expect(s.committedText).toBe('Typed first. then spoken words');
    expect(s.interimText).toBe('');
    // Same final delivered again in a later event: no duplicate.
    s = applySpeechResults(s, [{ index: 0, transcript: 'then spoken words', isFinal: true }]);
    expect(s.committedText).toBe('Typed first. then spoken words');
  });

  it('keeps speaking after a final: next interim, next final', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [{ index: 0, transcript: 'first part', isFinal: true }]);
    s = applySpeechResults(s, [
      { index: 0, transcript: 'first part', isFinal: true },
      { index: 1, transcript: 'second', isFinal: false },
    ]);
    expect(dictationDisplayText(s)).toBe('first part second');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'first part', isFinal: true },
      { index: 1, transcript: 'second part', isFinal: true },
    ]);
    expect(s.committedText).toBe('first part second part');
    expect(s.interimText).toBe('');
  });

  it('tap-to-stop finalizes the interim words on screen', () => {
    let s = startDictationSession('A queue is');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'first in first out', isFinal: false },
    ]);
    s = finalizeDictation(s);
    expect(s.committedText).toBe('A queue is first in first out');
    expect(s.interimText).toBe('');
  });

  it('after a restart, a re-emitted previous final is not duplicated', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'a hash map stores values', isFinal: true },
    ]);
    s = noteDictationRestart(s);
    // New instance, indexes reset, and it re-emits the same phrase.
    s = applySpeechResults(s, [
      { index: 0, transcript: 'a hash map stores values', isFinal: true },
    ]);
    expect(s.committedText).toBe('a hash map stores values');
    // But genuinely new speech after the restart still commits.
    s = applySpeechResults(s, [
      { index: 1, transcript: 'by key', isFinal: true },
    ]);
    expect(s.committedText).toBe('a hash map stores values by key');
  });

  it('interim -> tap stop -> late final same text does not duplicate (iPhone bug)', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'It would take double the time', isFinal: false },
    ]);
    s = finalizeDictation(s);
    expect(s.committedText).toBe('It would take double the time');
    // iOS delivers the final result after stop() returns.
    s = applySpeechResults(s, [
      { index: 0, transcript: 'It would take double the time', isFinal: true },
    ]);
    expect(s.committedText).toBe('It would take double the time');
    // A late interim after stop is ignored too.
    s = applySpeechResults(s, [
      { index: 0, transcript: 'It would take double the time', isFinal: false },
    ]);
    expect(dictationDisplayText(s)).toBe('It would take double the time');
  });

  it('final -> tap stop -> late re-delivery does not duplicate', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'It would take double the time', isFinal: true },
    ]);
    s = finalizeDictation(s);
    s = applySpeechResults(s, [
      { index: 0, transcript: 'It would take double the time', isFinal: true },
    ]);
    expect(s.committedText).toBe('It would take double the time');
  });

  it('finalize is idempotent (double tap / racing error handler)', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'twice as long', isFinal: false },
    ]);
    s = finalizeDictation(s);
    s = finalizeDictation(s);
    expect(s.committedText).toBe('twice as long');
  });

  it('restart re-emitting the phrase as interim, then stop, does not duplicate', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [
      { index: 0, transcript: 'a hash map stores values', isFinal: true },
    ]);
    s = noteDictationRestart(s);
    s = applySpeechResults(s, [
      { index: 0, transcript: 'a hash map stores values', isFinal: false },
    ]);
    expect(dictationDisplayText(s)).toBe('a hash map stores values');
    s = finalizeDictation(s);
    expect(s.committedText).toBe('a hash map stores values');
  });

  it('a repeated phrase without a restart is kept (she may mean it)', () => {
    let s = startDictationSession('');
    s = applySpeechResults(s, [{ index: 0, transcript: 'very fast', isFinal: true }]);
    s = applySpeechResults(s, [{ index: 1, transcript: 'very fast', isFinal: true }]);
    expect(s.committedText).toBe('very fast very fast');
  });
});
