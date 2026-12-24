/**
 * Optional "Ask a tutor" endpoint.
 *
 * The app is fully playable without a backend: lessons, practice, reviews,
 * and progress all work offline in the browser. If you later deploy a small
 * serverless function that answers questions about a chunk (for example by
 * calling an LLM API with a key kept server-side), put its URL here. The app
 * will POST { topicTitle, chunkTitle, question } and expect { answer } back.
 * Never put an API key in this file: anything shipped to the browser is public.
 */
export const ASK_TUTOR_ENDPOINT = '';
