# AI tutor endpoint (`api/tutor.ts`)

This folder holds one optional piece: a small serverless function that lets
the CS Duolingo app ask an AI tutor for hints, individualized grading
(verdict, what was right, one fix, short model answer), feedback on teach-back /
mock / teach-the-student answers, explain-it-differently explanations, and
optional personalized study-plan phases.

The app itself is a static GitHub Pages PWA and works fully without this.
Anything shipped to the browser is public, so a provider API key can never
live in the app code. Instead, the app POSTs a tutor request to this
function, the function adds the key server-side and calls the provider, and
the app shows the returned `{ answer }`. If no endpoint is configured, or
the endpoint cannot be reached, the app shows honest built-in guidance and
says so. It never pretends an AI answered when one did not.

The tutoring rules are enforced in this function's system prompt (and, for
the attempt gate, in code before any provider call):

- **Hint ladder, always:** level 1 is a small nudge with no answer, level 2
  is a bigger hint that still leaves the last step to the learner, and
  level 3 is the full explanation, allowed only after a genuine attempt.
- **Feedback** names what was right, then exactly one specific gap, then
  asks exactly one follow-up question. It does not rewrite the answer.
- **Explain differently** uses a new analogy at a simpler level, then maps
  it back onto the real concept.
- **Plan-personalize** turns a learner's described constraints into
  dated study phases (label, start, end, chunks per day capped at 60,
  focus) plus a short explanation, returned as structured JSON. It uses
  only the aggregate plan facts sent with the request (today, MFT date,
  remaining chunks, default chunk pace) and never invents progress. The
  client re-validates and clamps every phase, and nothing applies until
  the learner confirms in the UI.
- **Ask-question** answers the learner's own question about the chunk
  she is reading, or a related wondering it sparked: that exact question
  first, one short paragraph, terms defined, then one sentence connecting
  back to the chunk, and nothing extra suggested. The ask thread so far
  (last 8 turns, validated server-side) rides along so follow-ups
  continue the conversation.
- **Predict-react** answers a predict-first guess in one or two sentences:
  it acknowledges the specific guess, says right / close / twist coming,
  and teases the lesson contrast without teaching the lesson. Guesses are
  never graded, and the client shows no reaction at all when this endpoint
  is unreachable.
- Full sentences, plain words, every term defined before it is used, and
  an analogy first, except the grade mode `modelAnswer`: the short perfect
  answer is direct, technical, and interview-ready, with no analogies,
  similes, or everyday pictures. The tutor never does graded work for the
  learner.
- Feedback or a level-3 hint with no learner attempt gets a request to
  attempt first, without calling (or paying) the provider.

## Deploying on Vercel (step by step)

You need: a Vercel account (the free tier is plenty for personal use) and
an API key from Anthropic or OpenAI.

1. Go to [vercel.com](https://vercel.com) and sign in (signing in with
   GitHub makes the next step easy).
2. Click **Add New… → Project**, then import this repository
   (`CS_Duolingo`). Vercel detects the `api/` folder automatically and
   turns `api/tutor.ts` into a serverless function at `/api/tutor`. No
   build settings need changing for the function itself; the static app
   keeps being served by GitHub Pages as before.
3. Before (or right after) the first deploy, open the new Vercel project
   and go to **Settings → Environment Variables**. Add:
   - `ANTHROPIC_API_KEY` **or** `OPENAI_API_KEY` — paste the key into the
     Vercel dashboard only. Never put it in chat, in code, in a commit, or
     in any `VITE_…` variable (those ship to the browser). If both keys are
     set, Anthropic is used.
   - `ALLOWED_ORIGIN` = `https://elevy16.github.io` — this is the CORS
     allow-list, so only the real app origin may call the function from a
     browser. (The code defaults to `*` if unset, which is fine for a
     first test but should not be the final state.)
   - Optional: `ANTHROPIC_MODEL` or `OPENAI_MODEL` to override the model.
     The defaults are `claude-haiku-5-5` (Claude Haiku 5.5, Anthropic's current fast model; Haiku 3.5 is retired) and `gpt-4o-mini`.
     **Verify the current model name** in the provider's dashboard/docs
     before relying on the default, since providers retire model names.
4. Deploy (or redeploy, if you added the variables after the first deploy —
   environment variables only apply to deployments made after they are
   set). Note your function URL; it looks like
   `https://<your-project>.vercel.app/api/tutor`.
5. Point the app at it. The endpoint URL is public information, not a
   secret. The deployed function for this app lives at
   `https://cs-duolingo.vercel.app/api/tutor`, and that URL is baked into
   the client as the default endpoint (`DEFAULT_TUTOR_ENDPOINT` in
   `src/lib/tutor.ts`), so the GitHub Pages build works with no workflow
   changes. To point at a different deployment, build with
   `VITE_AI_ENDPOINT=https://<your-project>.vercel.app/api/tutor`, which
   overrides the default; set it to an empty string to disable the AI
   tutor and use built-in guidance only.
6. Also set a spend limit in the provider's dashboard (Anthropic and
   OpenAI both offer monthly limits). That is the real backstop; the
   in-function rate limit below is only a speed bump.

> Note: `src/config.ts` re-exports the same resolved endpoint as
> `ASK_TUTOR_ENDPOINT`; `src/lib/tutor.ts` is the source of truth.

## Testing it with curl

No key goes in the curl command — the key lives only in Vercel's
environment variables. Replace the URL with your deployment's.

```bash
curl -s -X POST https://<your-project>.vercel.app/api/tutor \
  -H 'Content-Type: application/json' \
  -d '{
    "mode": "hint",
    "topicTitle": "Data Structures",
    "chunkTitle": "Hash tables",
    "prompt": "Explain how a hash table finds a value.",
    "hintLevel": 1
  }'
```

Expected: `{"answer":"…"}` with a small nudge that does not give the answer
away. Other responses you may see, all as JSON:

- `400` — the body failed validation (unknown mode, missing `topicTitle`,
  a text field over 4,000 characters, `hintLevel` outside 1–3, …).
- `405` — anything other than POST (OPTIONS is answered for CORS).
- `429` — rate limit hit (see below).
- `503 {"error":"Tutor not configured"}` — neither provider key is set in
  the Vercel environment variables (or the deployment predates them).
- `502` — the provider could not answer (bad key, retired model name,
  provider outage). Check the model name and key in the dashboards; error
  details are deliberately not returned or logged, because provider errors
  can echo request content.

Try `"mode": "feedback"` with no `learnerAnswer`: you should get a reply
asking for an attempt first, and no provider call is made.

## Cost estimate (rough, verify current pricing)

The function caps output at 700 tokens, and a typical request is small:
the system prompt plus topic/prompt/context/attempt is roughly 1–2k input
tokens, and an answer is usually a few hundred output tokens.

Illustrative math only — check the provider's current price page, because
prices and model names change. If a small model cost, say, $1 per million
input tokens and $5 per million output tokens, then one answer at ~1,200
input + ~400 output tokens costs about
`1200/1e6 × $1 + 400/1e6 × $5 ≈ $0.003`, roughly a third of a cent.
At that rate, 100 tutor answers ≈ $0.30 and 1,000 ≈ $3. Personal study
use is pennies to a few dollars a month. The rate limit caps one IP at
30 requests/hour, and a provider-side monthly spend limit caps the worst
case no matter what.

## Privacy

- Nothing is sent anywhere until the learner actually asks the tutor, and
  only if an endpoint is configured. Lessons, practice, reviews, and
  progress work fully offline and never leave the device through this.
- When the tutor is asked, the app sends only the tutor request fields:
  mode, topic/chunk titles, the prompt, the learner's answer or question,
  the hint level, and any lesson context passed in. For plan-personalize
  only, it also sends the learner's plan note and aggregate plan facts
  (dates, remaining chunks, default pace, finish-by buffer, and whether
  finishing every chunk is required). The function validates the
  proposal total deterministically before returning it.
  For interview-followup it sends the problem, what the learner just
  said, and the interview transcript so far
  (dates, remaining chunks, default chunk pace). No identity, nothing else.
- That request goes to your own Vercel function, which forwards it to the
  one provider whose key you configured (Anthropic or OpenAI) and returns
  the answer. The function never logs learner answers.
- What the provider retains is governed by that provider's API data
  policy; check it in their dashboard/docs if that matters to you.
- The endpoint URL is public (it ships in the app bundle), which is why
  the rate limit, input caps, CORS allow-list, and provider spend limit
  all exist. None of them expose the key.

## Rate limit note

The function allows 30 requests per hour per IP address using a simple
in-memory token bucket. That memory belongs to one serverless instance, so
the counter resets when Vercel starts a fresh instance and is not shared
across concurrent instances. Treat it as a cost/abuse speed bump for a
personal app, not a hard guarantee. The hard guarantees are the provider
spend limit and, if this ever grows beyond personal use, a shared-store
rate limiter (for example Vercel KV / Upstash).

## Policy note: no AI-generated questions

This endpoint only hints, gives feedback, and re-explains material that
already exists in the curriculum. It deliberately does **not** generate
new practice questions: an AI-generated question with an unverified answer
key can teach something wrong with total confidence, and the learner has
no way to tell. If generated questions are ever added, they need a
verification step (a checked answer key, ideally human-reviewed) before a
learner sees them. That is not shipped here.
