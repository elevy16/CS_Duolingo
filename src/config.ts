/**
 * Optional AI tutor endpoint.
 *
 * The app is fully playable without a backend: lessons, practice, reviews,
 * concept grading, and progress all work offline in the browser. To light
 * up the AI tutor, deploy the serverless function in `api/tutor.ts` (see
 * `api/README.md`) and build with VITE_AI_ENDPOINT set to its URL. The app
 * POSTs { mode, topicTitle, chunkTitle, prompt, learnerAnswer, question,
 * hintLevel, context } and expects { answer, followUp? } back.
 * Never put an API key in this file or any VITE_ variable: anything shipped
 * to the browser is public. The key lives only in the serverless
 * function's environment variables.
 */
export const ASK_TUTOR_ENDPOINT: string =
  (import.meta.env?.VITE_AI_ENDPOINT as string | undefined) ?? '';
