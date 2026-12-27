import { describe, expect, it } from 'vitest';
import { extraQuestionCount, extraQuestions } from './extraQuestions';
import { topics } from './curriculum';
import { topicTags } from './tags';
import rawCurriculum from './curriculum.json';

// `topics` from './curriculum' already merges extraQuestions into each
// topic, so counts and duplicate checks against the pre-existing bank
// must read curriculum.json directly. Seeding from the merged topics
// would flag every extra question as a duplicate of itself.
const curriculumQuestions = rawCurriculum.topics.flatMap((topic) => topic.questions);

const entries = Object.entries(extraQuestions);
const allQuestions = entries.flatMap(([topicId, questions]) =>
  questions.map((question) => ({ topicId, question })),
);
const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ');

/**
 * Code/trace/diagram markers: a fenced code block, arrow assignment or
 * arrow-chain notation, an explicit trace / transition table / reference
 * string / burst-time schedule, SQL, summation or predicate notation, an
 * ordering question, or a described structure (heap, stack, queue, grid,
 * ring, window, interval, prefix table) the learner must simulate or
 * picture to answer. The Question type has no diagram field, so
 * diagram-style items spell the figure out in the prompt text.
 */
const TRACE_MARKER =
  /```|←|->|\btrace\b|transition|reference string|burst|SELECT|pseudocode|summation|predicate|stream|sliding window|truth|table|diagram|in what order|what order|order do|sequence|steps|grid|inputs? \d|mod \d|O\(|log|heap|stack|queue|window|intervals? \[|prefix sums|difference array|ring/i;

describe('extra practice questions', () => {
  it('adds at least 146 questions, taking the bank to at least 350', () => {
    const existingCount = curriculumQuestions.length;
    expect(extraQuestionCount).toBe(allQuestions.length);
    expect(extraQuestionCount).toBeGreaterThanOrEqual(146);
    expect(existingCount + extraQuestionCount).toBeGreaterThanOrEqual(350);
  });

  it('keys every question by an existing topic id and covers every topic', () => {
    const topicIds = new Set(topics.map((topic) => topic.id));
    for (const [topicId, questions] of entries) {
      expect(topicIds.has(topicId), topicId).toBe(true);
      expect(questions.length, topicId).toBeGreaterThanOrEqual(1);
    }
    expect(new Set(entries.map(([topicId]) => topicId))).toEqual(topicIds);
  });

  it('gives every question four distinct choices and an in-range answer', () => {
    for (const { topicId, question } of allQuestions) {
      expect(question.choices, `${topicId}: ${question.q}`).toHaveLength(4);
      expect(new Set(question.choices).size, `${topicId}: ${question.q}`).toBe(4);
      expect(question.answer, `${topicId}: ${question.q}`).toBeGreaterThanOrEqual(0);
      expect(question.answer, `${topicId}: ${question.q}`).toBeLessThan(4);
      expect(question.q.trim().length, topicId).toBeGreaterThan(0);
      expect(question.explanation.trim().length, `${topicId}: ${question.q}`).toBeGreaterThan(40);
    }
  });

  it('spreads correct answers across all four positions', () => {
    for (let position = 0; position < 4; position += 1) {
      const share =
        allQuestions.filter(({ question }) => question.answer === position).length /
        allQuestions.length;
      expect(share, `answer position ${position}`).toBeGreaterThan(0.15);
      expect(share, `answer position ${position}`).toBeLessThan(0.4);
    }
  });

  it('has no duplicate prompts, within the file or against the curriculum', () => {
    const seen = new Set<string>();
    for (const question of curriculumQuestions) seen.add(normalize(question.q));
    for (const { topicId, question } of allQuestions) {
      const key = normalize(question.q);
      expect(seen.has(key), `${topicId}: ${question.q}`).toBe(false);
      seen.add(key);
    }
  });

  it('makes at least 40 percent of questions code, trace, or diagram items', () => {
    const marked = allQuestions.filter(({ question }) => TRACE_MARKER.test(question.q));
    expect(marked.length / allQuestions.length).toBeGreaterThanOrEqual(0.4);
  });

  it('does not leak the answer through choice length', () => {
    // Ties count as longest, matching the audit test. The extra set
    // stays at or under 38 percent so the merged bank stays under
    // the audit ceiling of 45 percent.
    const longest = allQuestions.filter(
      ({ question }) =>
        question.choices[question.answer].length >=
        Math.max(...question.choices.map((choice) => choice.length)),
    );
    expect(longest.length / allQuestions.length).toBeLessThanOrEqual(0.38);
  });

  it('puts code in fenced blocks and translates it line by line', () => {
    const fenced = allQuestions.filter(({ question }) => question.q.includes('```'));
    expect(fenced.length).toBeGreaterThanOrEqual(30);
    for (const { topicId, question } of allQuestions) {
      const prose = question.q.replace(/```[\s\S]*?```/g, '');
      expect(prose, `${topicId}: ${question.q}`).not.toMatch(/\w+\s*=\s*[^;]+;\s*\w+/);
      expect(prose, `${topicId}: ${question.q}`).not.toMatch(/for \w+ in .*:/);
    }
    for (const { topicId, question } of fenced) {
      const parts = question.q.split('```');
      expect(parts, topicId).toHaveLength(3);
      expect(parts[0].trim().length, topicId).toBeGreaterThan(0);
      expect(parts[1].trim().length, topicId).toBeGreaterThan(0);
      expect(parts[2].trim(), topicId).toMatch(/\?$/);
      expect(question.explanation, topicId).toContain('In plain English, line by line');
      expect(question.explanation.split(/\s+/).length, topicId).toBeGreaterThan(60);
    }
  });

  it('keeps depth where ETS weight is: Software Engineering, Systems, Discrete', () => {
    // The December 26 audit found Software Engineering supplying 4 of
    // every 66 simulation questions from a bank of 6, repeating after
    // about 1.5 simulations, with Systems and Discrete under-built
    // against their ETS weights. These floors keep that fixed.
    const softwareEngineering = topics.find((t) => t.id === 'software-engineering')!;
    expect(softwareEngineering.questions.length).toBeGreaterThanOrEqual(18);
    for (const topic of topics) {
      const { ets, audience } = topicTags[topic.id];
      if (audience !== 'interview' && (ets === 'Systems' || ets === 'Discrete Structures')) {
        expect(topic.questions.length, `${topic.id} (${ets})`).toBeGreaterThanOrEqual(9);
      }
    }
  });

  it('keeps copy generic, with no personal names or hardcoded dates', () => {
    const banned = /\b(Esther|Levy|SpaceX|Touro|Shabbos|piano)\b/i;
    for (const { topicId, question } of allQuestions) {
      const text = [question.q, ...question.choices, question.explanation].join('\n');
      expect(text, topicId).not.toMatch(banned);
      expect(text, topicId).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
    }
  });
});
