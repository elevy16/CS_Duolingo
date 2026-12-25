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

- **43 topics across 6 levels**, covering the ETS Major Field Test outline
  (programming, algorithms, systems, discrete math, software engineering,
  information management, and the rest), ordered so the interviewable
  material comes first and the MFT-only topics come last.
- **402 chunks.** Every topic is a circle split into segments: short lesson
  chunks, flashcards (210 cards), a matching game, spot-the-mistake,
  practice questions (168, choices shuffled per attempt so position and length do not leak answers), a teach-back, and an interview
  challenge.
- **Honest progress.** A segment turns green only for a chunk you actually
  finished. Rereading a green chunk is free and never takes progress away.
  XP is just points; the app says so.
- **Definitions before examples.** Every lesson defines its terms in full
  sentences before using them, because using a word before explaining it is
  where I used to get lost.
- **Teach-back, not recitation.** Chunks end with one short question you can
  answer out loud (Web Speech API microphone, with an editable transcript)
  or by typing. Passing a topic's teach-back banks it.
- **Adaptive spaced review with a cap.** Each banked topic has its own
  memory-strength estimate: clean recalls stretch the gap further, shaky
  ones bring it back sooner, the same idea behind Duolingo's half-life
  model. The daily queue is capped at three, shakiest first, so reviews
  never pile up into debt, and one round a day is a mixed review drawn
  from older topics. Misses go to an error log and flag the topic as a
  weak spot until you clear them. A review deck deals up to ten flashcards
  from banked topics only, shakiest first; "Got it" stretches that topic's
  schedule, "Still shaky" brings it back tomorrow.
- **Two paths, one curriculum, one progress store.** Every topic is
  tagged with its ETS category and whether it is interview core,
  MFT-only, or both. All shows everything in learning (dependency)
  order; the Interview Path surfaces what interviews ask, including two
  interview-only topics (Two Pointers & Sliding Window and Dynamic
  Programming) labeled as such. Chunks finished on either path are
  green on both, because paths only filter topics over a single
  progress store keyed by topic and chunk id.
- **MFT Curriculum map in the menu.** Test-weight order is a coverage
  checklist, not a way to learn, so the hamburger menu holds an MFT
  Curriculum progress view: ETS categories heaviest first with their
  weight ranges, banked topics and chunks per category, a progress bar
  each, the weakest heavily-tested category called out, and tappable
  topics for walking the categories like a checklist before the test.
  The same menu holds mock interview, boss level, teach-a-fake-student,
  coding patterns, review deck, glossary, error patterns, the timed
  MFT simulation, and export/import, keeping the dashboard to the
  quest, Continue, and review chips only when something is due.
- **Your MFT date, countdown, and honest plan.** On first run the app
  asks for your planned MFT date (skippable, editable anytime in the
  menu). A calm countdown sits in the dashboard, and "Your plan" in the
  menu shows the remaining chunks as an honest hours range, finish-date
  projections at 1, 1.5, and 2 hours of daily study, and the buffer left
  before the test for reviews and timed simulations. Confidence through
  clear math, not softening: the projections assume a real daily effort.
  The chosen date also drives the spaced-review interval cap, so reviews
  stay within a week until your test, then stretch normally.
- **A finish line, not a guilt ledger.** Three small rounds is a complete
  day. After that the app tells you stopping is fine; another round is
  optional, never owed. Hearts refill daily and running out never locks
  you out of learning.
- **Checkpoints** at the end of each level mix that level's questions with
  older topics, the way a real test does.
- **Forgiving streak.** Finishing your quest on 7 days earns a streak
  freeze (hold up to 2), and a freeze automatically covers a missed day,
  so a rest day does not break the chain.
- **Installable PWA.** Add it to your iPhone Home Screen and it opens like
  an app, works offline, and saves progress in your browser's localStorage.
  Nothing is uploaded anywhere; there is no account and no backend.
  Progress can be exported to a JSON file and imported in another browser,
  with a confirmation step before anything is overwritten.

## How free-text answers are graded

There is no server, so teach-backs and quick checks are graded in the
browser by looking for the topic's own key terms (its flashcard vocabulary)
inside your answer. Using most of the concepts a chunk taught, in your own
words, passes. Anything less is never auto-passed and never auto-failed:
the app reveals the key points and asks you to judge honestly — "I got it"
or "Not yet." Choosing "Not yet" keeps the topic in your review queue,
which is the point.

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

- **Ask-a-tutor backend.** `src/config.ts` has a clearly marked
  `ASK_TUTOR_ENDPOINT` stub. Point it at a small serverless function that
  answers questions about the current chunk (API key kept server-side) and
  the in-app "Ask a question about this chunk" box lights up. The app is
  fully playable without it.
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

- **Mock interview.** One coding problem, a gentle elapsed timer, and the
  order a real interview demands: talk the approach out loud first
  (microphone with an editable transcript, typing fallback), then write
  pseudocode, then compare against the model solution and honestly check
  a six-item rubric (clarify, brute force, optimize, complexity, edge
  cases, communication). Problems rotate and prefer topics already banked.
  Finishing counts as one quest round.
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
  searchable, grouped by level and topic. It grows with the learner
  instead of overwhelming her.
