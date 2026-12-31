/**
 * AI tutor client.
 *
 * The app is a static GitHub Pages PWA with no backend, and it must stay
 * fully playable without AI. So this module has two paths:
 *
 *   1. Endpoint unreachable or disabled: return honest, built-in
 *      guidance with `source: 'fallback'`. It never pretends an AI answered.
 *   2. Endpoint configured (the deployed function is the default): POST
 *      the request to a small serverless function
 *      (see `api/tutor.ts` and `api/README.md`) that holds the provider API
 *      key server-side. The key must never ship to the browser, so nothing
 *      in this file reads or sends a key.
 *
 * Privacy: only the fields explicitly listed in {@link TutorRequest} are
 * sent, and only when an endpoint is configured and the learner asks.
 * Progress, identity, and anything else in the app never leave the device
 * through this module.
 */

export type TutorMode = 'hint' | 'feedback' | 'explain-differently' | 'question' | 'grade' | 'predict-react' | 'plan-personalize' | 'interview-followup' | 'ask-question' | 'code-review';

import {
  adjustPlanProposal,
  parsePlanProposal,
  planNoteOptsOutOfFinishAll,
  type PlanProposal,
} from './planPhases';

export type { PlanProposal };

export interface TutorRequest {
  mode: TutorMode;
  topicTitle: string;
  chunkTitle?: string;
  /** The question or teach-back prompt the learner is working on. */
  prompt?: string;
  /** What the learner wrote or said. Required for real feedback. */
  learnerAnswer?: string;
  /** A free-form question, mainly for mode 'question'. */
  question?: string;
  /**
   * Hint ladder position for mode 'hint':
   * 1 = small nudge, 2 = bigger hint, 3 = full explanation, which is only
   * appropriate after a genuine attempt.
   */
  hintLevel?: 1 | 2 | 3;
  /** Lesson text the tutor may ground its answer in (story, recap, ...). */
  context?: string;
  /** Concepts the prompt tests; used to ground AI grading. */
  concepts?: string[];
  /** Aggregate plan facts for plan-personalize; sent only on request. */
  planContext?: PlanContext;
  /** Earlier ask-thread turns for ask-question follow-ups, newest last. */
  history?: AskTurn[];
}

export interface AskTurn {
  role: 'learner' | 'tutor';
  text: string;
}

export interface PlanContext {
  today: string;
  mftDate: string | null;
  remainingChunks: number;
  defaultChunksPerDay: number;
  interviewDate?: string | null;
  finishBy?: string | null;
  bufferDays?: number;
  /** Default true; false only when the learner asks not to finish all. */
  finishAll?: boolean;
}

export interface TutorResponse {
  answer: string;
  /** One follow-up question for the learner, when the tutor asks one. */
  followUp?: string;
  /** 'ai' only when a configured endpoint actually answered. */
  source: 'ai' | 'fallback';
}

export interface AskTutorOptions {
  /** Override the configured endpoint. Mainly for tests. */
  endpoint?: string;
  /** Override fetch. Mainly for tests. */
  fetchFn?: typeof fetch;
  /** Abort the request after this many milliseconds. Default 20 seconds. */
  timeoutMs?: number;
}

const DEFAULT_TIMEOUT_MS = 20_000;

/**
 * The deployed tutor function for this app. This is a public URL, not a
 * secret: the provider API key lives only in that function's environment
 * variables on Vercel. Baking the default in means the GitHub Pages build
 * reaches the real AI tutor with no workflow or build-time configuration.
 * `VITE_AI_ENDPOINT` overrides it (set it empty to disable the AI tutor).
 */
export const DEFAULT_TUTOR_ENDPOINT = 'https://cs-duolingo.vercel.app/api/tutor';

/**
 * The configured tutor endpoint.
 *
 * Resolution order: an explicit override argument (tests, settings), then
 * the build-time `VITE_AI_ENDPOINT` environment variable (an empty string
 * disables the AI tutor), then {@link DEFAULT_TUTOR_ENDPOINT}, the deployed
 * function for this app. The endpoint is a public URL, not a secret: it
 * points at the serverless function that holds the real API key.
 */
export function tutorEndpoint(override?: string): string {
  if (typeof override === 'string') return override.trim();
  try {
    const env = import.meta.env as Record<string, unknown> | undefined;
    const value = env?.VITE_AI_ENDPOINT;
    if (typeof value === 'string') return value.trim();
  } catch {
    // import.meta.env is unavailable in some non-Vite runtimes.
  }
  return DEFAULT_TUTOR_ENDPOINT;
}

/** True when an AI tutor endpoint is configured. */
export function isTutorConfigured(override?: string): boolean {
  return tutorEndpoint(override).length > 0;
}

/**
 * Whether the AI tutor was configured at build time. Prefer
 * {@link isTutorConfigured} when an override might apply.
 */
export const AI_TUTOR_ENABLED: boolean = isTutorConfigured();

function clean(value: string | undefined): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** The thing the learner is working on, named as specifically as we can. */
function subjectOf(req: TutorRequest): string {
  const chunk = clean(req.chunkTitle);
  const topic = clean(req.topicTitle);
  if (chunk && topic) return `“${chunk}” in ${topic}`;
  if (chunk) return `“${chunk}”`;
  if (topic) return topic;
  return 'this chunk';
}

/** A bounded excerpt of lesson context, so fallback guidance can point at it. */
function contextExcerpt(req: TutorRequest, maxChars = 1200): string {
  const context = clean(req.context);
  if (!context) return '';
  return context.length > maxChars ? `${context.slice(0, maxChars)}…` : context;
}

/**
 * Built-in guidance used when no AI tutor is available. It is deliberately
 * honest about what it is, and it still walks the same hint ladder the AI
 * tutor would: small hint, then bigger hint, then a full explanation only
 * after a genuine attempt.
 */
function fallbackResponse(
  req: TutorRequest,
  reason: 'not-configured' | 'unreachable',
): TutorResponse {
  const opening =
    reason === 'unreachable'
      ? 'I could not reach the AI tutor just now, so here is built-in guidance instead of an AI answer.'
      : 'The AI tutor is not connected right now, so here is built-in guidance instead of an AI answer.';
  const subject = subjectOf(req);
  const prompt = clean(req.prompt);
  const question = clean(req.question);
  const attempt = clean(req.learnerAnswer);
  const excerpt = contextExcerpt(req);
  const promptLine = prompt ? ` The prompt you are working on is: “${prompt}”` : '';

  switch (req.mode) {
    case 'hint': {
      const level = req.hintLevel ?? 1;
      if (level === 1) {
        return {
          source: 'fallback',
          answer:
            `${opening} Here is a small hint for ${subject}.${promptLine} ` +
            'First, find the key term in the prompt, meaning the word or phrase the question is really about, and say its definition out loud in one plain sentence. ' +
            'Then ask yourself what the prompt wants you to do with that term: define it, explain how it works, or give an example. ' +
            'Write or say one sentence that starts with the definition, even if you are not sure it is right, because a rough first sentence is much easier to improve than a blank page.',
          followUp: 'What is your one-sentence definition of the key term?',
        };
      }
      if (level === 2) {
        return {
          source: 'fallback',
          answer:
            `${opening} Here is a bigger hint for ${subject}.${promptLine} ` +
            'Break your answer into three parts, in this order: what the thing is, how it works step by step, and one concrete example of it. ' +
            'Think back to the story or analogy in the lesson, because the story was chosen to mirror how the real thing behaves, so each part of the story usually maps to one part of your answer. ' +
            'If one part feels blank, that blank is the exact thing to reread in the chunk before you try again, and noticing it is real progress, not failure.',
          followUp: 'Which part feels least clear: what it is, how it works, or an example?',
        };
      }
      // Level 3 is the full explanation, and it is earned by attempting first.
      if (!attempt) {
        return {
          source: 'fallback',
          answer:
            `${opening} A full explanation works best after you have made a genuine attempt, because then you can see exactly where your thinking and the explanation differ. ` +
            `So before reading any explanation of ${subject}, write or say your best try first, even if it is only two or three rough sentences.${promptLine} ` +
            'Once your attempt exists, ask again and compare it part by part: the definition, the mechanism, and the example.',
          followUp: 'What is your best attempt, in your own words?',
        };
      }
      return {
        source: 'fallback',
        answer:
          `${opening} You have made an attempt, so now compare it against the lesson material for ${subject} part by part: first the definition, then how it works, then the example. ` +
          (excerpt
            ? `Here is the lesson material to compare against:\n\n${excerpt}\n\n`
            : 'Reread the chunk recap and check each part of your attempt against it. ') +
          'Where your words match the material, you know that part. Where they differ or go vague, that is the specific gap to fix, so rewrite just that part in your own words rather than starting over.',
        followUp: 'Which part of your attempt changed the most after comparing?',
      };
    }

    case 'grade': {
      return {
        source: 'fallback',
        answer: `${opening} Your answer was checked with the built-in concept check instead.`,
      };
    }
    case 'plan-personalize': {
      return {
        source: 'fallback',
        answer: `${opening} Your default plan stays exactly as it is.`,
      };
    }
    case 'interview-followup': {
      // No fake interviewer: the caller uses its labeled built-in probe.
      return { source: 'fallback', answer: '' };
    }
    case 'predict-react': {
      // No fake reaction: the caller treats fallback as "skip silently
      // and just show the lesson".
      return { source: 'fallback', answer: '' };
    }
    case 'feedback': {
      if (!attempt) {
        return {
          source: 'fallback',
          answer:
            `${opening} Feedback needs something to give feedback on, so make a genuine attempt first: say or write your explanation of ${subject} in your own words, without looking.${promptLine} ` +
            'A rough attempt is fine and expected. Once it exists, you can compare it against the chunk and find the one gap worth fixing.',
          followUp: 'What is your attempt, in your own words?',
        };
      }
      return {
        source: 'fallback',
        answer:
          `${opening} You made an attempt at ${subject}, and that attempt is the useful part, so now check it against three key points. ` +
          'First, did you define the key term in plain words before using it? ' +
          'Second, did you explain how it works, meaning the steps or cause and effect, and not just what it is called? ' +
          'Third, did you give one concrete example? ' +
          (excerpt
            ? `Compare against the lesson material here:\n\n${excerpt}\n\n`
            : 'Compare against the chunk recap to check each point. ') +
          'Pick the least clear of the three points and rewrite only that part, because fixing one specific gap teaches more than redoing everything.',
        followUp: 'Which key point was least clear in your attempt: definition, how it works, or example?',
      };
    }

    case 'explain-differently': {
      return {
        source: 'fallback',
        answer:
          `${opening} To get a different angle on ${subject}, reread the story at the start of the chunk and the recap at the end, and this time map the story onto the real thing piece by piece: each character or object in the story stands for something real, and each event in the story mirrors a step in how it works. ` +
          (excerpt
            ? `Here is the lesson material to reread with that mapping in mind:\n\n${excerpt}\n\n`
            : '') +
          'Then close the lesson and explain it out loud as if teaching a friend who has never heard the term, defining every new word before you use it. ' +
          'The exact spot where you get stuck while teaching is the spot to reread, and it is usually one small piece, not the whole topic.',
        followUp: 'Where exactly do you get stuck when you try to teach it out loud?',
      };
    }

    case 'question':
    case 'ask-question':
    default: {
      return {
        source: 'fallback',
        answer:
          `${opening} ` +
          (question
            ? `For your question about ${subject}, “${question}”, start by finding the key term inside it and defining that term in one plain sentence, because most confusion hides in one undefined word. `
            : `For ${subject}, start by naming the key term you are unsure about and defining it in one plain sentence, because most confusion hides in one undefined word. `) +
          'Then reread the part of the chunk that introduces that term, including its story or analogy, and try answering your question out loud in two or three sentences. ' +
          'If it still does not click, the hint ladder is there: ask for a small hint first, then a bigger one, and a full explanation after you have attempted it.',
        followUp: 'What is the key term in your question, defined in your own words?',
      };
    }
  }
}

/**
 * Build the exact JSON payload sent to the endpoint. Only whitelisted
 * TutorRequest fields are included, and undefined fields are omitted, so a
 * caller can never accidentally send extra app state.
 */
function buildPayload(req: TutorRequest): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    mode: req.mode,
    topicTitle: req.topicTitle,
  };
  if (req.chunkTitle !== undefined) payload.chunkTitle = req.chunkTitle;
  if (req.prompt !== undefined) payload.prompt = req.prompt;
  if (req.learnerAnswer !== undefined) payload.learnerAnswer = req.learnerAnswer;
  if (req.question !== undefined) payload.question = req.question;
  if (req.hintLevel !== undefined) payload.hintLevel = req.hintLevel;
  if (req.context !== undefined) payload.context = req.context;
  if (req.concepts !== undefined) payload.concepts = req.concepts;
  if (req.planContext !== undefined) payload.planContext = req.planContext;
  if (req.history !== undefined) payload.history = sanitizeAskHistory(req.history);
  return payload;
}

/**
 * Ask the tutor. Always resolves: with no endpoint, or on any network,
 * timeout, or malformed-response error, it resolves to honest fallback
 * guidance instead of throwing, so the UI never has to handle a rejection
 * just to keep the lesson going.
 *
 * The second argument is either an options object or, for convenience, a
 * bare fetch function.
 */
export async function askTutor(
  req: TutorRequest,
  optionsOrFetch: AskTutorOptions | typeof fetch = {},
): Promise<TutorResponse> {
  const options: AskTutorOptions =
    typeof optionsOrFetch === 'function' ? { fetchFn: optionsOrFetch } : optionsOrFetch;
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint) return fallbackResponse(req, 'not-configured');

  const fetchFn = options.fetchFn ?? fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(req)),
      signal: controller.signal,
    });
    if (!res.ok) return fallbackResponse(req, 'unreachable');

    const data: unknown = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') return fallbackResponse(req, 'unreachable');
    const { answer, followUp } = data as { answer?: unknown; followUp?: unknown };
    if (typeof answer !== 'string' || !answer.trim()) {
      return fallbackResponse(req, 'unreachable');
    }
    const response: TutorResponse = { answer: answer.trim(), source: 'ai' };
    if (typeof followUp === 'string' && followUp.trim()) {
      response.followUp = followUp.trim();
    }
    return response;
  } catch {
    // Network failure, timeout abort, or a fetch implementation error.
    return fallbackResponse(req, 'unreachable');
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// AI individualized grading. The verdict comes from the tutor endpoint;
// when it cannot be reached, grade is null and the caller falls back to the
// built-in concept grader, labeled honestly. Never fakes an AI verdict.
// ---------------------------------------------------------------------------
export type GradeVerdict = 'correct' | 'partly' | 'not-yet';

export interface AiGrade {
  verdict: GradeVerdict;
  gotRight: string;
  fix: string;
  modelAnswer: string;
}

export interface GradeResponse {
  grade: AiGrade | null;
  source: 'ai' | 'fallback';
}

/** Parse and validate a grade payload from the endpoint. */
export function parseGrade(data: unknown): AiGrade | null {
  if (!data || typeof data !== 'object') return null;
  const raw = (data as { grade?: unknown }).grade;
  if (!raw || typeof raw !== 'object') return null;
  const g = raw as Record<string, unknown>;
  const rawVerdict = typeof g.verdict === 'string'
    ? g.verdict.trim().toLowerCase().replace(/[\s_]+/g, '-')
    : '';
  const verdict: GradeVerdict | null =
    rawVerdict === 'correct' ? 'correct'
    : rawVerdict.startsWith('part') ? 'partly'
    : rawVerdict === 'not-yet' || rawVerdict === 'incorrect' || rawVerdict === 'wrong'
      ? 'not-yet'
      : null;
  if (!verdict) return null;
  const gotRight = typeof g.gotRight === 'string' ? g.gotRight.trim() : '';
  const fix = typeof g.fix === 'string' ? g.fix.trim() : '';
  const modelAnswer = typeof g.modelAnswer === 'string' ? g.modelAnswer.trim() : '';
  if (!gotRight || !fix || !modelAnswer) return null;
  return { verdict, gotRight, fix, modelAnswer };
}

/**
 * Whether an answer earns green. AI verdict is primary: correct passes;
 * partly passes only when the built-in concept check also passed (the core
 * is demonstrably there); not-yet retries. With no AI grade, the concept
 * check decides, as before.
 */
export function verdictPasses(verdict: GradeVerdict | null, conceptPassed: boolean): boolean {
  if (verdict === 'correct') return true;
  if (verdict === 'partly') return conceptPassed;
  if (verdict === 'not-yet') return false;
  return conceptPassed;
}

const gradeCache = new Map<string, AiGrade>();

export function gradeCacheKey(req: TutorRequest): string {
  return [req.topicTitle, req.chunkTitle ?? '', req.prompt ?? '',
    (req.concepts ?? []).join('|'), (req.learnerAnswer ?? '').trim().toLowerCase()]
    .join('\n');
}

/** Test hook: forget cached grades. */
export function clearGradeCache(): void { gradeCache.clear(); }

/**
 * Grade one free-text answer with the AI tutor. One call per distinct
 * answer text: re-checking the same answer reuses the cached grade instead
 * of billing again. Always resolves; fallback means grade is null.
 */
export async function gradeAnswer(
  req: Omit<TutorRequest, 'mode'>,
  options: AskTutorOptions = {},
): Promise<GradeResponse> {
  const full: TutorRequest = { ...req, mode: 'grade' };
  const key = gradeCacheKey(full);
  const cached = gradeCache.get(key);
  if (cached) return { grade: cached, source: 'ai' };
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint || !(req.learnerAnswer ?? '').trim()) return { grade: null, source: 'fallback' };
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(full)),
      signal: controller.signal,
    });
    if (!res.ok) return { grade: null, source: 'fallback' };
    const grade = parseGrade(await res.json().catch(() => null));
    if (!grade) return { grade: null, source: 'fallback' };
    gradeCache.set(key, grade);
    return { grade, source: 'ai' };
  } catch {
    return { grade: null, source: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Predict-first reaction. The guess is NEVER graded: no verdict, no hearts,
// no XP, no progress effect. The AI just acknowledges the specific guess
// and teases the lesson contrast. Offline or unreachable means null, and
// the caller silently shows the lesson with no reaction card and no fake
// reaction text.
// ---------------------------------------------------------------------------
const predictCache = new Map<string, string>();

export function predictCacheKey(req: TutorRequest): string {
  return [req.topicTitle, req.chunkTitle ?? '', req.prompt ?? '',
    (req.learnerAnswer ?? '').trim().toLowerCase()].join('\n');
}

/** Test hook: forget cached reactions. */
export function clearPredictCache(): void { predictCache.clear(); }

/** Validate a reaction: non-empty plain text, kept to a card-sized length. */
export function parseReaction(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const answer = (data as { answer?: unknown }).answer;
  if (typeof answer !== 'string') return null;
  const text = answer.trim().replace(/\s+/g, ' ');
  if (text.length < 10) return null;
  return text.length > 600 ? `${text.slice(0, 597).trimEnd()}…` : text;
}

/**
 * React to one predict-first guess. One call per distinct guess text:
 * re-showing the same lesson reuses the cached reaction instead of
 * billing again. Always resolves; null means show no reaction.
 */
export async function reactToPrediction(
  req: Omit<TutorRequest, 'mode'>,
  options: AskTutorOptions = {},
): Promise<string | null> {
  const full: TutorRequest = { ...req, mode: 'predict-react' };
  if (!(req.learnerAnswer ?? '').trim()) return null;
  const key = predictCacheKey(full);
  const cached = predictCache.get(key);
  if (cached) return cached;
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint) return null;
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(full)),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const reaction = parseReaction(await res.json().catch(() => null));
    if (!reaction) return null;
    predictCache.set(key, reaction);
    return reaction;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Personalized study plan. Optional and explicit: only when the learner
// describes their constraints and taps ask does anything leave the device,
// and only aggregate facts (dates, remaining chunks, default chunk pace) plus their own
// note. The AI proposes phases; parsePlanProposal validates and clamps
// them, and nothing applies until the learner confirms in the UI.
// ---------------------------------------------------------------------------
export interface PersonalizePlanResponse {
  proposal: PlanProposal | null;
  source: 'ai' | 'fallback';
  error?: string;
}

export async function personalizePlan(
  note: string,
  planContext: PlanContext,
  options: AskTutorOptions = {},
): Promise<PersonalizePlanResponse> {
  const trimmed = note.trim();
  if (!trimmed) return { proposal: null, source: 'fallback', error: 'Describe your constraints first.' };
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint) {
    return { proposal: null, source: 'fallback', error: 'The AI tutor is not connected, so your default plan stays as it is.' };
  }
  const finishAll = planContext.finishAll ?? !planNoteOptsOutOfFinishAll(trimmed);
  const enrichedContext: PlanContext = { ...planContext, finishAll };
  const req: TutorRequest = {
    mode: 'plan-personalize',
    topicTitle: 'Study plan',
    learnerAnswer: trimmed.slice(0, 4000),
    planContext: enrichedContext,
  };
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(req)),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { proposal: null, source: 'fallback', error: 'The AI tutor could not be reached just now. Your default plan is unchanged; try again in a bit.' };
    }
    const parsed = parsePlanProposal(await res.json().catch(() => null), {
      today: planContext.today,
      mftDate: planContext.mftDate,
    });
    // The model chooses the shape; deterministic client math owns the
    // total. Unless the learner opted out, daily counts are raised
    // until the phases cover every remaining chunk by the finish-by
    // buffer date, with an interview/event day kept light.
    const proposal = parsed
      ? adjustPlanProposal(parsed, {
          today: planContext.today,
          mftDate: planContext.mftDate,
          remainingChunks: planContext.remainingChunks,
          defaultChunksPerDay: planContext.defaultChunksPerDay,
          interviewDate: planContext.interviewDate,
          note: trimmed,
          finishAll,
          bufferDays: planContext.bufferDays,
        })
      : null;
    if (!proposal) {
      return { proposal: null, source: 'fallback', error: 'The AI reply did not contain a usable plan, so nothing changed. Try describing the phases with dates.' };
    }
    return { proposal, source: 'ai' };
  } catch {
    return { proposal: null, source: 'fallback', error: 'The AI tutor could not be reached just now. Your default plan is unchanged; try again in a bit.' };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Mock interview follow-up. The AI interviewer probes the learner's actual
// answer (complexity, edge cases, clarification) and never gives the
// solution during the interview. Unreachable means null, and the caller
// asks a labeled built-in probe instead of faking an AI question.
// ---------------------------------------------------------------------------

/** Validate a follow-up: short interviewer speech ending in a question. */
export function parseFollowup(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const answer = (data as { answer?: unknown }).answer;
  if (typeof answer !== 'string') return null;
  const text = answer.trim().replace(/\s+/g, ' ');
  if (text.length < 10) return null;
  // Models sometimes phrase the probe as a statement ("I'm curious how
  // you would...") with no question mark; that is still a follow-up.
  const normalized = text.includes('?') ? text
    : /\b(how|what|why|when|where|which|would|could|can|do|does|is|are)\b/i.test(text)
      ? `${text.replace(/\.+$/, '')}?`
      : null;
  if (!normalized) return null;
  if (text.includes('```')) return null;
  return normalized.length > 500 ? `${normalized.slice(0, 497).trimEnd()}…` : normalized;
}

export async function interviewFollowup(
  req: Omit<TutorRequest, 'mode'>,
  options: AskTutorOptions = {},
): Promise<string | null> {
  const full: TutorRequest = { ...req, mode: 'interview-followup' };
  if (!(req.learnerAnswer ?? '').trim()) return null;
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint) return null;
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(full)),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return parseFollowup(await res.json().catch(() => null));
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// Ask a question about this chunk. Her own wondering, answered directly in
// one short paragraph and tied back to the chunk, with the thread so far
// sent as context so follow-ups continue the conversation. Unreachable
// means honest built-in guidance labeled as fallback, never fake AI.
// ---------------------------------------------------------------------------

/** Whitelist and bound thread history: last 8 turns, plain text only. */
export function sanitizeAskHistory(history: AskTurn[] | undefined): AskTurn[] {
  if (!Array.isArray(history)) return [];
  return history
    .filter((t) => t && (t.role === 'learner' || t.role === 'tutor') &&
      typeof t.text === 'string' && t.text.trim().length > 0)
    .slice(-8)
    .map((t) => ({ role: t.role, text: t.text.trim().slice(0, 1000) }));
}

/** Validate an ask answer: non-empty plain text, card-sized. */
export function parseAskAnswer(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null;
  const answer = (data as { answer?: unknown }).answer;
  if (typeof answer !== 'string') return null;
  const text = answer.trim();
  if (text.length < 10) return null;
  return text.length > 2000 ? `${text.slice(0, 1997).trimEnd()}…` : text;
}

/**
 * Ask one question in the chunk thread. Always resolves; fallback source
 * means built-in guidance, labeled as such by the caller.
 */
export async function askQuestion(
  req: Omit<TutorRequest, 'mode' | 'history'> & { history?: AskTurn[] },
  options: AskTutorOptions = {},
): Promise<TutorResponse> {
  const question = (req.question ?? '').trim();
  if (!question) {
    return {
      source: 'fallback',
      answer: 'Ask me anything about this chunk, even a half-formed wondering, and I will answer that exact question.',
    };
  }
  const full: TutorRequest = {
    ...req,
    mode: 'ask-question',
    question: question.slice(0, 2000),
    history: sanitizeAskHistory(req.history),
  };
  const endpoint = tutorEndpoint(options.endpoint);
  if (!endpoint) return fallbackResponse(full, 'not-configured');
  const fetchFn = options.fetchFn ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  try {
    const res = await fetchFn(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(buildPayload(full)),
      signal: controller.signal,
    });
    if (!res.ok) return fallbackResponse(full, 'unreachable');
    const answer = parseAskAnswer(await res.json().catch(() => null));
    if (!answer) return fallbackResponse(full, 'unreachable');
    return { answer, source: 'ai' };
  } catch {
    return fallbackResponse(full, 'unreachable');
  } finally {
    clearTimeout(timer);
  }
}
