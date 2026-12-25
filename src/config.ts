/**
 * Optional AI tutor endpoint.
 *
 * The app is fully playable without a backend: lessons, practice, reviews,
 * concept grading, and progress all work offline in the browser. The AI
 * tutor calls the serverless function in `api/tutor.ts` (see
 * `api/README.md`), deployed at https://cs-duolingo.vercel.app/api/tutor;
 * that public URL is the client's default endpoint, and building with
 * VITE_AI_ENDPOINT set overrides it (empty disables the AI tutor). The app
 * POSTs { mode, topicTitle, chunkTitle, prompt, learnerAnswer, question,
 * hintLevel, context } and expects { answer, followUp? } back.
 * Never put an API key in this file or any VITE_ variable: anything shipped
 * to the browser is public. The key lives only in the serverless
 * function's environment variables.
 */
import { tutorEndpoint } from './lib/tutor';

export const ASK_TUTOR_ENDPOINT: string = tutorEndpoint();
