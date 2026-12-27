# CS Duolingo

**Live app:** https://elevy16.github.io/CS_Duolingo/

A Duolingo-style game for learning computer science in small, honest chunks.

I built this while preparing for the ETS Computer Science Major Field Test
and for software engineering interviews at the same time. Practice questions
never worked for me before I actually understood the material, and dense
cheat sheets just overwhelmed me. What worked was learning one small topic
at a time, out loud, in my own words — so I turned that into a game I would
actually open every day.

## What is in it

- **52 topics on two paths**, covering the ETS Major Field Test outline
  (programming, algorithms, systems, discrete math, software engineering,
  information management, and the rest) plus the pattern topics interviews
  ask that the MFT does not name.
- **483 chunks.** Every topic is a circle split into segments: short lesson
  chunks, a matching game, flashcards (264 cards), spot-the-mistake,
  practice questions (433 in the bank, ETS-style trace, diagram, and grouped-fragment questions included, choices shuffled per attempt so position and length do not leak answers; a practice chunk deals five at a time, rotating by day), a teach-back, and an interview
  challenge. Code in a question never hides inside the English: trace
  questions show a prompt, a monospace code block with real line breaks
  and indentation, then the question on its own line, and inline code
  terms are styled as code in questions, choices, and explanations.
- **Honest progress.** A segment turns green only for a chunk you actually
  finished. Rereading a green chunk is free and never takes progress away.
  XP is just points; the app says so.
- **Definitions before examples.** Every lesson defines its terms in full
  sentences before using them, because using a word before explaining it is
  where I used to get lost.
- **One woven pass, no walls of text.** Each learn chunk teaches one main
  idea in short paragraphs, with the story and the definition woven
  together instead of repeated, key terms bolded where they are defined,
  a tiny code or trace anchor where it helps, diagrams placed inside the
  lesson, and a one-sentence summary right before the quick check. A
  format test keeps every chunk under 220 words, forbids repeated
  sentences, and checks that every quick-check concept is still taught.
- **Teach-back, not recitation.** Chunks end with one short, specific
  question about exactly what that chunk taught (never a generic "main
  idea" prompt), which you can answer out loud or by typing. Dictation
  is live, like chat voice input: words appear in the answer box in
  italics while you speak, settle into normal text as each phrase
  finalizes, and tapping the mic again stops and finalizes the interim
  words; the transcript stays editable. A conservative CS-vocabulary
  correction layer fixes likely mishearings ("big oh of en" becomes
  Big O(n), "hashmap" becomes hash map, "sequel query" becomes SQL
  query) without touching ordinary English, and recognizer grammar /
  phrase hints are used where the browser supports them. Passing a
  topic's teach-back banks it.
- **Adaptive spaced review with a cap.** Each banked topic has its own
  memory-strength estimate: clean recalls stretch the gap further, shaky
  ones bring it back sooner, the same idea behind Duolingo's half-life
  model. The daily queue is capped at three, shakiest first, so reviews
  never pile up into debt, and one round a day is a mixed review drawn
  from older topics. Misses go to an error log and flag the topic as a
  weak spot until you clear them. A review deck deals up to ten flashcards
  from banked topics only, shakiest first; "Got it" stretches that topic's
  schedule, "Still shaky" brings it back tomorrow. Flashcards can also be
  answered out loud: tap the microphone, say what the term means, and the
  AI tutor flips the card green (had it), yellow (partly, missing piece
  shown, back in two days), or red (not yet, back tomorrow). Flip and
  self-grade stays for quiet places. Every study screen carries the same
  two quiet tools: an ask pill with the card or question as context, and
  a "come back to this" bookmark, one tap, before or after answering, no
  dialog and no penalty, for the answer you got right without really
  understanding (timed boss and simulation screens keep the bookmark and
  hold the ask pill until feedback, so the test stays a test). Flagged
  questions return in review tomorrow, topic flagged shaky, and clear
  only when answered correctly there without being flagged again.
  Flashcards rated "still learning" are never dropped, however many
  passes they miss: they join a visible still-learning count and
  resurface first in the review deck from tomorrow until recalled.
- **Code is translated, not just shown.** Every pseudocode question's
  explanation walks the code in plain English line by line and names the
  idiom (get-with-default frequency counting, insert-at-head, nested
  loops), lessons that introduce code translate it right after the code
  block before any question uses it, and every coding-pattern model
  solution ships with a plain-English walkthrough.
- **Two paths, one curriculum, one progress store.** The Interview Path
  puts core structures and patterns first, including ten interview-only
  pattern topics (two pointers, dynamic programming, binary search
  patterns, prefix sums, intervals, heap top-K, BFS/DFS patterns, bit
  basics, logic and estimation, and system design basics) taught as
  read, recall, and speak chunks, not LeetCode grind. The MFT Path
  orders by ETS weight while keeping prerequisites sensible, pulls
  Systems earlier, and adds ETS test craft: the pseudocode dialect,
  grouped stems, pacing, and never leaving a blank. Every topic and
  chunk is notated Interview only, MFT only, or Both with a visible
  chip on both paths and once at the top of its topic page. Chunks finished on either
  path are green on both, because paths only order topics over a
  single progress store keyed by topic and chunk id. Dates are always
  the learner's own: set an MFT date and an interview date in Plan,
  and each path shows its own countdown.
- **Home is the path, bottom nav for the rest.** Home opens on the
  winding trail itself, the Learn quest and a segmented Review ring as a slim header over
  it, the current topic under a pin (an arrow pill jumps to it; no
  Continue button), and a dotted S-curve connector through
  the node centers (green only behind banked topics). A bottom nav
  (Path, Plan, Practice, More) stays on browse surfaces (Path, Plan,
  topic, reference pages) with the current surface active, and hides
  during focused sessions. Practice groups its tiles by intent (Due
  now: deck, flagged, retest; Perform: mock, coding, teach; Test
  yourself: mixed, boss, simulation) with stable slots disabled at
  zero; More groups Reference tiles (MFT map, two-minute versions,
  glossary, error patterns) over Your data and App list rows
  (export/import, updates, version). Screens explain themselves
  visually; where a number matters it is a chip or a bar, not a
  paragraph. One naming set everywhere: Path, Plan, Stage.
- **Connection chunks and honest decay.** Small nodes on the trail
  right after the later of their two topics (checkpoints are small
  trail nodes closing each stage), connection nodes combine two
  topics in one question that needs both
  (hash map plus Big O, recursion plus stacks, and so on), because
  interviews and the MFT ask on the seam between topics. Green
  segments also fade as a topic's review comes due, never below a
  visible floor, so the path shows memory honestly; passing review
  re-lights them. The pin and arrow pill always land on the one
  next thing, topic, unlocked connection, or checkpoint, so there
  is no deciding when.
- **Your MFT date, countdown, and honest plan.** On first run the app
  asks for your planned MFT date (skippable, editable anytime in
  Plan). A calm countdown sits in the dashboard, and Plan in the
  bottom nav shows the plan under one short goal line as a vertical saga
  map: a few history days sit behind today as green checks with the
  chunks actually done, then chunky round nodes wind down the page,
  one node per planned day, each sized by that day's chunks with the
  count inside, so light days are cool pebbles and heavy days are
  warm glowing boulders. Today pulses under a pin with a Today
  bubble (the pin, not a green fill; green means done), and a slim
  left-aligned date label heads each stretch with its dates and
  daily count, deliberately unlike the stage headers on the topic
  path. Side flag notations project cumulative planned chunks
  against each stage's remaining work, so the map says where a stage
  finishes, where you will be by the interview, and whether every
  stage is done at the finish flag. The pace math itself lives in
  one collapsed "How the math works" section, stated once. Under the
  saga the page is only that collapsed math, the Dates card, and
  phase editing; standing/progress duplicates live on home and the
  MFT map, not repeated here.
  Briefcase, finish-flag, and
  trophy landmarks are the biggest nodes, with tiny date pills; a
  coffee marks where a heavy stretch begins and a moon where the
  buffer begins, nothing random. A plan that falls short shows
  cracked amber gap nodes before the finish flag, scaled to the
  missing share of the remaining work, while the buffer days after
  the flag stay small and pale. MFT and interview
  dates share one Dates card. The home
  screen keeps it slim: one journey strip, pin today, a dotted
  road to a briefcase labeled with days to the interview, then a
  dotted road to a trophy labeled with days to the MFT. The strip
  opens Plan; pace details live there, not as a warning on home.
  Home has one action: a Review ring whose segments light as due,
  flagged, still-learning, and coding work clears, glowing when the
  day's review is done; it deals whatever is due, then mixed. Mock
  and Mixed live in the Practice tab.
  Confidence through clear math, not softening: plans count chunks
  per day, with no estimated study time. The chosen date also drives the spaced-review
  interval cap, so reviews stay within a week until your test, then
  stretch normally.
- **Personalize the plan with AI, optionally.** In Plan you can
  describe your real schedule by typing or talking ("lighter until my
  final next week, heavier before my interview, stay
  heavy before the MFT") and the AI proposes dated phases with chunks
  per day and a focus. Finishing every remaining chunk by the
  finish-by date (test date minus 3 buffer days) is the default goal:
  the app recalculates the proposal deterministically, keeps light
  stretches and an interview or exam day light, raises heavy daily
  counts until the phase total covers every remaining chunk, and
  shows each phase as days × chunks/day = subtotal with the counted
  total. Only an explicit request not to finish everything, or a
  stated daily cap, turns that goal off. You review and can edit every
  phase before applying; nothing changes until you confirm, and
  resetting to the default plan is one tap. An already-applied plan
  that falls short gets a one-tap "Fix my plan to finish everything"
  button: it recalculates the existing phases with the same math,
  preserving their shape and keeping light and interview days light,
  and shows the preview math before applying. Gap lines separate the
  flat daily average from the higher heavy-day count that keeping
  light days light requires. Applied phases drive today's quest finish line, the
  chunks-per-day target, and the finish projection, which stays honest
  when phases are not enough and names the options plainly. Only your
  note and aggregate facts (dates, remaining chunks, default chunk pace,
  finish-by buffer, and whether finishing all is required) are sent,
  and only when you tap ask.
- **Stage-aware MFT gap advice.** The MFT Curriculum map does not call
  later, unreached categories a "biggest gap" while you are learning in
  path order. It shows a neutral coverage summary early, surfaces
  skipped or shaky topics behind your position, and only names a
  biggest gap when most of the path is done or in final-week triage
  within 7 days of the MFT.
- **A plan-based quest, not random quests.** Today's quest is one main
  bar asking the planned phase count, kept as written: a light phase
  asks little, an intense heavy phase asks a lot. No plan asks the
  chosen default pace, five chunks a day unless changed. A Review bar
  appears only when spaced reviews or flagged questions are actually
  due (capped at 3 so the queue never becomes debt). Extra chunks bank
  slack: tomorrow's target stays as planned, the projected finish
  pulls earlier, and the heavy stretch has that many fewer chunks to
  cover, with more covered before any interview date. A shortfall
  spreads over future heavy days, a little each, never a tomorrow
  spike. Finishing the quest pops up once a day with a +20 XP bonus,
  streak-freeze progress, slack banked, and the recalculated finish.
  The finish-everything goal (every chunk done 3 days before your
  test date) shows as one short, neutral pace line: what the plan
  schedules by the finish date and the daily average finishing all
  would take, with heavy phases or a plan adjustment as the lever.
  It never labels you behind, especially not on a completed quest. Phases are directly
  editable on the plan page (dates, chunks per day, focus, add or
  remove), with a confidence check on finishing everything with
  buffer. Hearts refill daily and running out never locks you out
  of learning.
- **Checkpoints** at the end of each path stage mix that stage's
  questions, unlocking when every topic in the stage is complete.
  Passes earned under the old level checkpoints still count.
- **ETS-shaped simulation.** The timed simulation deals 66 questions
  weighted by ETS category (Programming 16, Systems 13, Algorithms 13,
  Discrete 12, and the three light categories 4 each), from MFT
  material only, preferring questions you have not seen in practice,
  checkpoints, or earlier simulations, so the score does not inflate
  readiness. The result breaks down by category.
- **Forgiving streak.** Everyone starts with one streak freeze, and
  finishing your quest on 7 days earns another (hold up to 2). A freeze
  automatically covers a missed day,
  so a rest day does not break the chain.
- **Installable PWA.** Add it to your iPhone Home Screen and it opens like
  an app, works offline, and saves progress in your browser's localStorage.
  Nothing is uploaded anywhere; there is no account and no backend
  required. The optional AI tutor below is the only exception, and only
  when you deploy it and tap a tutor button.
  Progress can be exported to a JSON file and imported in another browser,
  with a confirmation step before anything is overwritten.
  Updates check themselves whenever the app comes back to the foreground;
  when a new version is ready, a "New version ready" banner offers a
  one-tap refresh. Checks compare the running build against a
  network-fetched `version.json`, so a stale service-worker check
  can never claim the app is up to date over a newer deploy (the
  menu also has Check for updates and shows the
  running version's build stamp), so there is no close-and-reopen dance.

## How free-text answers are graded

Checking a free-text answer (quick check, teach-back, interview, review,
teach-the-student) sends that one answer to the AI tutor endpoint, which
grades it individually against the prompt and its concepts: a verdict
(correct, partly, or not yet), what you got right in your own words, the
one thing to fix, and a short model answer written the way you would say
it in an interview: direct and technical, with no analogies. Correct turns the chunk green;
partly turns it green only when the built-in concept check also passed;
not yet means hide the feedback and retry from memory. Teach-back pieces
are graded one short question at a time against only the core concepts
that visible question asks about (unasked topic material is never
graded, and a clear core answer is correct, not partly), with
one-sentence feedback; partly there shows the fix and
moves to the next piece instead of demanding a perfect paragraph. Re-checking the
same answer reuses the cached grade instead of billing again. If the AI
cannot be reached, the built-in concept check (key terms used in real
sentences, keyword soup earns nothing) decides instead, labeled honestly
as built-in, with the key points revealed for comparison.

Predict-first guesses are the exception: they are never graded, and cost
no hearts or XP either way. When you tap "Show me the lesson," the lesson
opens immediately and the AI tutor reacts to your specific guess in a
sentence or two above it — right, close, or a twist is coming — then gets
out of the way. If the AI cannot be reached, no reaction card appears at
all; the app never fakes one.

## Tech stack

- React 19 + TypeScript + Vite
- `vite-plugin-pwa` for the manifest and offline service worker
- Vitest for unit tests of the progress, review-scheduling, and grading logic
- No backend, no database, no tracking. Curriculum ships as a typed JSON
  data file (`src/data/curriculum.json`), extracted from the original
  prototype by `scripts/extract-curriculum.py`, which whitelists content
  fields only — a learner's personal progress is never part of the repo.

## Run it

```bash
npm install
npm run dev      # local development
npm test         # unit tests
npm run build    # production build in dist/
npm run preview  # serve the production build
```

To use it on your phone, deploy `dist/` to any static host (GitHub Pages,
Netlify, Vercel), open the URL in Safari, and choose Share → Add to Home
Screen.

## Roadmap

- **Generated practice questions, deliberately deferred.** An AI can
  generate fresh questions forever, but a generated question with a wrong
  answer key teaches a falsehood confidently, which is poison in a study
  app. The bank stays human-verified until generation can be constrained
  to variations of verified templates with a flag-suspicious path. The AI
  tutor below is where AI helps safely: feedback and hints, not answer keys.
- Cross-device progress sync (today progress lives in one browser).
- More practice questions per topic, especially ETS-style pseudocode items.

## Author

Built by Esther Levy, CS senior, while studying for the Major Field Test
and interviewing for her first software role.


## Tutor-audit round

A full tutor audit hardened the learning loop: shuffled multiple-choice
choices with balanced distractors, prompt-specific teach-back concepts with
keyword-soup-resistant grading and retry-before-self-judgment, diagrams in
the most visual topics, story/definition/example merged into the learn
chunks, predict-first prompts on guessable chunks, dependency-ordered
sequence, missed questions re-queued until correct, error-log retesting
that clears only on a later day, review intervals capped at seven days
before the MFT, a five-topic mixed round, rotating checkpoint questions,
15 write-then-compare coding patterns, and a timed 66-question MFT
simulation with an ETS-category breakdown.

## Learning modes round

Five modes train performance and retention, not just recognition:

- **Voice mock interview.** A calm start screen with one Start button, and
  the gentle timer starts only when you press it. The interviewer speaks
  the problem out loud with the browser's built-in text-to-speech while
  the words reveal on screen (mute and replay always available, honest
  text-only fallback where synthesis is unsupported). You answer by voice
  with live italic dictation or by typing, the AI interviewer follows up
  on what you actually said for two probing exchanges (complexity, edge
  cases, clarification, never giving the solution), then you write
  pseudocode and get individualized feedback: verdict, what you got right,
  one fix, and the short perfect answer with no analogies. The transcript
  stays visible as conversation bubbles, the model pseudocode and honest
  six-item rubric sit collapsed below the feedback, and finishing counts
  as one quest round with XP once a day. Problems come only from topics
  banked or at least 60 percent done (with an honest fallback note when
  nothing qualifies yet), never repeat back to back when the pool has an
  alternative, and each is a curated spin: the same core idea asked from
  a different angle than the chunks, with its own verified model. The
  second follow-up is one small interviewer twist she may not have been
  taught; feedback teaches it as one new thing learned, not a failure.
- **Error patterns.** Every question in the bank is tagged with a named
  trap (off-by-one, order matters, growth rate and average versus worst
  case, pointers and references, trace-it, missing precondition, choosing
  the structure, paired terms swapped, state and timing, counting,
  representation, definition check). The error log groups misses under
  "Your traps" with what to check next time, and a pattern clears only
  when its misses are re-answered correctly on a later day.
- **Boss level.** Twenty mixed timed questions drawn only from banked
  topics, with no topic labels, because recognizing what kind of problem
  you are looking at is half the test. It stays locked until four topics
  are banked, and ends with category and error-pattern breakdowns.
- **Teach the fake student.** Scripted "but why not just..." follow-ups
  for 18 core topics, answered out loud or typed, graded on the concepts
  each question tests, with the model answer revealed only after a
  genuine attempt.
- **Growing glossary.** Terms appear only after they have actually been
  met in a completed chunk or a topic's flashcards, in plain words,
  searchable, grouped by stage and topic as compact rows that expand
  on tap to the definition only. It grows with the learner
  instead of overwhelming her.


## Fluency round: coding review, two-minute versions, connections, AI tutor

- **Spaced review of coding patterns.** Writing two-sum once does not mean
  you can write it in January, so each of the 15 patterns enters the same
  adaptive review schedule as topics after its first completion. Due
  patterns resurface on the dashboard and at the top of Coding patterns;
  you rewrite the pseudocode from memory, compare with the model, and
  judge honestly: clean recall stretches the interval, shaky returns
  tomorrow. Legacy completions migrate into the schedule automatically.
- **Two-minute versions.** Every one of the 52 topics has an elevator
  explanation, the version you would give an interviewer. Each topic page
  carries its own, and the menu collects all of them into a morning-of
  review sheet in path order, banked topics marked and unbanked ones
  honestly labeled, because a skim is not the same as knowing it.
- **Topic connections.** Fluency is seeing how the pieces relate, so each
  topic page shows what it builds on and what it leads to, as tappable
  chips with banked state. Hash maps lead to two-sum and sliding window;
  recursion leads to trees, traversals, and dynamic programming.
- **Topic pages start with learning.** Title, chips, one short
  why-it-matters line, and the Next chunk button fit the first phone
  screen; the chunk list with progress follows. The two-minute version,
  full intro, recap, and connections live collapsed below the chunks,
  there when wanted and never standing between the learner and studying.
- **AI tutor, hint ladder always.** A tutor panel on learn chunks,
  teach-backs, mock interviews, and fake-student answers offers a small
  hint, then a bigger hint, then the full explanation only after a
  genuine attempt, because the struggle is where retention happens. It can
  give feedback on your actual answer (one specific gap, one follow-up
  question) and explain a chunk differently, with a new analogy at a
  simpler level. At the bottom of the panel sits a slim ask pill: your
  own question about the chunk, typed or dictated with live italic
  transcription, answered inline in a compact bubble thread with the
  chunk as context. Follow-ups continue the thread, and Clear wipes it.

### AI tutor architecture, cost, and deploy

The app is a static GitHub Pages site, and a static site cannot hold an
API key: anything shipped to the browser is public. So the tutor is split
in two. The frontend (`src/lib/tutor.ts`, `src/components/TutorPanel.tsx`)
POSTs to a configurable endpoint, and `api/tutor.ts` is a ready-to-deploy
serverless function that holds the provider key in its environment
variables, validates and rate-limits requests, and enforces the hint
ladder in its system prompt. With no endpoint configured, the panel still
works and labels its built-in guidance honestly; the app never pretends
an AI answered, and everything else works offline exactly as before.

The real AI is on: `api/tutor.ts` is deployed on Vercel at
`https://cs-duolingo.vercel.app/api/tutor` (default model
`claude-haiku-5-5`), with the provider key held only in Vercel's
environment variables (never in code, never in chat) and `ALLOWED_ORIGIN`
set to the GitHub Pages origin. That public endpoint URL is the client's
default, so the Pages build needs no extra configuration; building with
`VITE_AI_ENDPOINT` set overrides it. See `api/README.md` to deploy your
own copy. Cost at personal scale is pennies: a small model answering
in roughly one to two thousand tokens per tap, a few dozen taps a day at
most, is well under a dollar a month at current small-model prices (an
estimate; check your provider's pricing). Privacy: your answer is sent to
your endpoint, and from there to the model provider, only when you tap a
tutor button. Progress and identity never leave the device.
