import { describe, expect, it, vi } from 'vitest';
import {
  askTutor,
  DEFAULT_TUTOR_ENDPOINT,
  isTutorConfigured,
  tutorEndpoint,
  type TutorRequest,
} from './tutor';

const ENDPOINT = 'https://example.vercel.app/api/tutor';

const hintRequest: TutorRequest = {
  mode: 'hint',
  topicTitle: 'Data Structures',
  chunkTitle: 'Hash tables',
  prompt: 'Explain how a hash table finds a value.',
  hintLevel: 1,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('tutor configuration', () => {
  it('treats an empty endpoint as not configured', () => {
    expect(tutorEndpoint('')).toBe('');
    expect(tutorEndpoint('  ')).toBe('');
    expect(isTutorConfigured('')).toBe(false);
    expect(isTutorConfigured(ENDPOINT)).toBe(true);
  });

  it('defaults to the deployed tutor endpoint (a public URL, not a secret)', () => {
    expect(DEFAULT_TUTOR_ENDPOINT).toBe('https://cs-duolingo.vercel.app/api/tutor');
    expect(tutorEndpoint()).toBe(DEFAULT_TUTOR_ENDPOINT);
    expect(isTutorConfigured()).toBe(true);
  });
});

describe('fallback when no endpoint is configured', () => {
  it('returns honest built-in guidance and never claims to be AI', async () => {
    const fetchFn = vi.fn<typeof fetch>();
    const res = await askTutor(hintRequest, { endpoint: '', fetchFn });

    expect(res.source).toBe('fallback');
    expect(res.answer).toContain('not connected');
    expect(res.answer).toContain('built-in guidance instead of an AI answer');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('gives different guidance at each hint level', async () => {
    const level1 = await askTutor({ ...hintRequest, hintLevel: 1 }, { endpoint: '' });
    const level2 = await askTutor({ ...hintRequest, hintLevel: 2 }, { endpoint: '' });
    const level3NoAttempt = await askTutor({ ...hintRequest, hintLevel: 3 }, { endpoint: '' });
    const level3WithAttempt = await askTutor(
      { ...hintRequest, hintLevel: 3, learnerAnswer: 'It hashes the key to pick a bucket.' },
      { endpoint: '' },
    );

    expect(level1.answer).toContain('small hint');
    expect(level2.answer).toContain('bigger hint');
    expect(level1.answer).not.toBe(level2.answer);
    // Level 3 is the full explanation, gated on a genuine attempt.
    expect(level3NoAttempt.answer).toContain('genuine attempt');
    expect(level3WithAttempt.answer).toContain('compare');
    expect(level3NoAttempt.answer).not.toBe(level3WithAttempt.answer);
    for (const res of [level1, level2, level3NoAttempt, level3WithAttempt]) {
      expect(res.source).toBe('fallback');
      expect(res.followUp).toBeTruthy();
    }
  });

  it('feedback mode asks for an attempt first, then advises comparing key points', async () => {
    const noAttempt = await askTutor(
      { mode: 'feedback', topicTitle: 'Graphs', prompt: 'Teach BFS.' },
      { endpoint: '' },
    );
    expect(noAttempt.source).toBe('fallback');
    expect(noAttempt.answer).toContain('attempt first');

    const withAttempt = await askTutor(
      {
        mode: 'feedback',
        topicTitle: 'Graphs',
        prompt: 'Teach BFS.',
        learnerAnswer: 'BFS uses a queue and visits level by level.',
        context: 'Breadth-first search explores neighbors before going deeper.',
      },
      { endpoint: '' },
    );
    expect(withAttempt.source).toBe('fallback');
    expect(withAttempt.answer).toContain('key points');
    expect(withAttempt.answer).toContain('Breadth-first search explores neighbors');
    expect(withAttempt.followUp).toContain('?');
  });

  it('explain-differently points back at the story and recap', async () => {
    const res = await askTutor(
      { mode: 'explain-differently', topicTitle: 'Recursion', chunkTitle: 'Base cases' },
      { endpoint: '' },
    );
    expect(res.source).toBe('fallback');
    expect(res.answer).toContain('story');
    expect(res.answer).toContain('recap');
  });
});

describe('asking a configured endpoint', () => {
  it('POSTs exactly the tutor request fields and parses the answer', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () =>
      jsonResponse({ answer: 'A hash table is like a wall of labeled cubbies.', followUp: 'What picks the cubby?' }),
    );

    // An extra field smuggled onto the object must not be sent.
    const req = { ...hintRequest, progress: { secret: true } } as TutorRequest;
    const res = await askTutor(req, { endpoint: ENDPOINT, fetchFn });

    expect(res).toEqual({
      answer: 'A hash table is like a wall of labeled cubbies.',
      followUp: 'What picks the cubby?',
      source: 'ai',
    });

    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe(ENDPOINT);
    expect(init?.method).toBe('POST');
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    expect(JSON.parse(init?.body as string)).toEqual({
      mode: 'hint',
      topicTitle: 'Data Structures',
      chunkTitle: 'Hash tables',
      prompt: 'Explain how a hash table finds a value.',
      hintLevel: 1,
    });
  });

  it('accepts a bare fetch function as the second argument', async () => {
    // With no endpoint configured in the test environment this still
    // resolves to fallback rather than throwing.
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse({ answer: 'hi' }));
    const res = await askTutor(hintRequest, fetchFn);
    expect(['ai', 'fallback']).toContain(res.source);
    expect(res.answer.length).toBeGreaterThan(0);
  });

  it('falls back honestly when fetch rejects', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new Error('network down');
    });
    const res = await askTutor(hintRequest, { endpoint: ENDPOINT, fetchFn });

    expect(res.source).toBe('fallback');
    expect(res.answer).toContain('could not reach the AI tutor');
    expect(res.answer).toContain('built-in guidance');
  });

  it('falls back on a non-OK response', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse({ error: 'nope' }, 503));
    const res = await askTutor(hintRequest, { endpoint: ENDPOINT, fetchFn });
    expect(res.source).toBe('fallback');
    expect(res.answer).toContain('could not reach the AI tutor');
  });

  it('falls back on a malformed or empty answer', async () => {
    for (const body of [{}, { answer: '' }, { answer: '   ' }, { answer: 42 }, 'nope']) {
      const fetchFn = vi.fn<typeof fetch>(async () => jsonResponse(body));
      const res = await askTutor(hintRequest, { endpoint: ENDPOINT, fetchFn });
      expect(res.source).toBe('fallback');
      expect(res.answer.length).toBeGreaterThan(0);
    }
  });

  it('falls back when the request times out', async () => {
    const fetchFn = vi.fn<typeof fetch>(
      (_url, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        }),
    );
    const res = await askTutor(hintRequest, { endpoint: ENDPOINT, fetchFn, timeoutMs: 10 });
    expect(res.source).toBe('fallback');
    expect(res.answer).toContain('could not reach the AI tutor');
  });
});
