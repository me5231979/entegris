# VUCA for Team Leaders: Essentials (web course)

A 30 minute version of the VUCA course for Entegris team leaders. It keeps
the live simulation and cuts the rest down to the core model: the four
conditions, the four responses, the live shift, a short knowledge check and
one action for this week.

- Live (GitHub Pages): `https://me5231979.github.io/entegris/vuca-essentials/`
- Full course (about 75 minutes): `../vuca/`
- Build: `python3 vuca-essentials/build.py` writes `vuca-essentials/index.html`
  and copies it to `docs/vuca-essentials/`.
- Source: `src/body.html` (content), `src/style.css`, `src/pager.js`
  (book mode), `src/app.js` (shared engine, identical to the full course and
  the skill template).

## Timing (about 30 minutes)

| Part | Time | What the learner does |
|---|---|---|
| 01 Name it | ~5 min | Flip the four condition cards, then sort 8 shop-floor situations (target 7 of 8) |
| 02 Respond | ~6 min | Learn stabilize, explore, simplify, test; pick the words; diagnose 6 situations |
| 03 The live shift | ~12 min | Run the 10 minute simulation (or the text version) |
| 04 Knowledge check | ~3 min | 5 questions, 4 correct to pass |
| 05 Action plan | ~3 min | Three short prompts, Save my plan, print the summary |

Welcome, why it matters and sources add a minute or two of reading.

## The simulation

The Essentials course does not carry its own copy of the sim. The Apply page
opens `../vuca/sim/index.html?embed=1` in the same full-screen panel the full
course uses, so any fix to the sim reaches both courses. The sim must stay
published at `docs/vuca/sim/` for this course to work. No SCORM package is
built for Essentials.

## Optional layers

Listen narration is on: `narration/scripts.json` holds one script per page
(18), and `assets/audio/narr/<page id>.mp3` holds the clips, in the same
ElevenLabs voice (Bella, via Higgsfield) as the full course. `belief-1` and
`summary-1` reuse the full course's clips because those pages are the same;
the other 16 were recorded for this course. Clips are trimmed and leveled to
-16 LUFS with the ffmpeg chain in the skill's `references/narration.md`.

The "Ask the course" helper is off (no `chat/qa.json` yet). The build turns
it on when that file exists.

## Privacy

Progress is stored in `localStorage` under `vucaess-page` and
`vucaess-done-*` only. Typed answers are never stored or sent.

## Gate run (2026-12-09)

- axe a11y audit, desktop and 320px: 0 serious, 0 critical.
- Copy gate (`gate.py`): 0 failures (no em or en dashes).
- Round trip (20 checks): all pages reachable, drills 20/20, picks, flips,
  quiz pass at 4 of 5 with revisit links, save, print summary, progress 5/5,
  sim opens, posts its result and closes with focus returned, console clean,
  no 404s, no horizontal scroll at 320px, a narration clip loads for every
  page, and Listen plays the current page's clip.
