# VUCA for Team Leaders (web course)

A self-paced web course for Entegris team leaders, built from the
facilitator deck and participant workbook. One HTML page, about 75 minutes,
in the VU course look set in the Entegris brand, with a cinematic Motion
Sites cover.

- Live (after merge to `main`): `https://me5231979.github.io/entegris/vuca/`
- Build: `python3 vuca/build.py` writes `vuca/index.html` and copies it with
  `assets/video/` to `docs/vuca/`.
- Source: `src/body.html` (content), `src/style.css`, `src/pager.js`
  (book mode), `src/app.js` (interactions).
- Reusable pattern: `skills/entegris-course-builder/`.
- Brand: `brand/ENTEGRIS-BRAND.md`.

Web only. The classroom edition, QR code and facilitator guide from the
first draft were removed and remain in git history if needed.

## Live simulation: Second shift, line 3

`sim/` is a 10 minute timed scenario that opens inside the course, in a
full-screen panel on the Apply page, so the course and the sim are one
experience. The learner first names the four VUCA conditions on the floor
(the diagnose step, matching the course's Step 1), then supervises a
clean molding room where line 3 molds FOUP door
frames (fictional people and plant, real Entegris product type). The
learner runs the VUCA moves against a live clock. The people wear
cleanroom coveralls with the Entegris logo. Media is AI generated with the
Higgsfield MCP: 10 stills and 8 captioned clips.

- Build: `python3 vuca/sim/build.py` (also run by `vuca/build.py`) writes
  `sim/index.html`, copies it to `docs/vuca/sim/`, and packages SCORM.
- SCORM: `sim/dist/vuca-sim-scorm12.zip`, also served at
  `docs/vuca/downloads/vuca-sim-scorm12.zip`. Upload it to the LMS as a
  SCORM 1.2 package. The page also talks to SCORM 2004 if the LMS offers it.
  It reports score (0 to 100), passed or failed (passed = 70 or more and no
  quality hold), one interaction per VUCA domain, and session time. Leaving
  mid-shift saves the attempt as incomplete.
- In the course: the Apply page loads `sim/index.html?embed=1` in a
  full-screen dialog. Embed mode makes no LMS calls; the "back to the
  course" links close the panel. The sim posts
  `{type:'vuca-sim-result', outcome, score, scores}` to the course, which
  shows the score on the Apply page for that visit only (nothing new is
  stored, so the privacy promise holds).
- Standalone or in another page: the same `postMessage` goes to any parent.
- Pattern and media workflow: `skills/entegris-course-builder/references/simulation.md`.

## Narration (Listen)

A facilitator voice that sets up each screen: what the learner is looking at
and what to do with it. 33 clips, one per page, about 13 minutes in all.

- Turn it on with **Listen** in the bottom bar. A slim strip docks above
  the bar and plays the clip for the current page. The page area shrinks to
  make room, so the strip never covers the screen. It has Pause, Replay,
  Show text (the transcript, WCAG 1.2.1, collapsed by default) and Stop.
  While it is on, each page
  turn plays that page's clip. Opening the simulation pauses it. Nothing
  plays until the learner selects Listen, and the on/off state is not stored.
- Voice: Bella (ElevenLabs), generated through Higgsfield's ElevenLabs
  engine (`text2speech_v2`, variant `elevenlabs`, preset voice
  `eba85120-4ed5-5202-a6f6-696e2c6fe2b6`).
- Scripts: `narration/scripts.json`, `{id, text}` per page. The id is the
  page id from the pager (`<section>-<n>`). The build injects the scripts as
  `window.COURSE_NARR` and stops if any clip is missing.
- Audio: `assets/audio/narr/<id>.mp3`, mono 44.1 kHz 64 kbps. Encode with
  silence trimmed, 150 ms lead, 0.4 s tail, and
  `loudnorm=I=-16:TP=-1.5:LRA=11`.
- Changing a page: edit its script, regenerate that one clip, encode it, run
  `python3 vuca/build.py`, then check the new take against the script
  (transcribe it; listen for the company name).

## Save my answers

Each set of typed prompts (section 01 reflection, island game notes, the
self-assessment prompts, and the action plan) ends with a **Save my
answers** (or **Save my plan**) button. Selecting it confirms, in a
`role="status"` line, that the answers are in the course summary and tells
the learner to select Next. With every box empty it asks for an answer
first. Editing after a save resets the button. The summary reads the boxes
live from the tab, so saving writes nothing to storage and sends nothing:
the message says the answers stay in this tab, so download the summary
before closing it.

## Ask the course (chat helper)

A chat panel that answers questions about the course using only the course.
It runs entirely in the page: no AI service, no network calls, and nothing
the learner asks is stored. The conversation clears on reload.

- Open it with **Ask** in the bottom bar. It opens as a side panel
  (full screen on phones) with a text box, suggested questions, and a
  "Go to this page" button on every answer.
- How it answers, in order:
  1. **Written answers** in `chat/qa.json` (71 entries, each with sample
     phrasings, extra keywords, the answer text, its page id, and follow-up
     questions). Every answer is drawn from the course text. "What's this page
     about?" reads the narration script for the current page.
  2. **Course passages**: if no written answer fits, it searches the course's
     own page text (about 210 passages, flip cards included) and quotes the
     closest one or two with their page.
  3. **Did you mean**: if it isn't sure, it offers up to three questions
     instead of guessing.
  4. **Not in this course**: it says so and suggests topics.
- Matching is keyword search (BM25) with light stemming, synonyms, and
  spelling correction for longer words. It cannot reason or write new
  sentences: it can only find what the course already says.
- Guardrails: it won't give knowledge check answers, skips quiz pages and
  practice-activity items when quoting, and for safety questions points to
  site procedures and escalation.
- Editing: add phrasings or keywords to an entry in `chat/qa.json`, or a
  new entry, then `python3 vuca/build.py`. The build checks every page id and
  follow-up link. Then run the question set:
  `node skills/entegris-course-builder/tools/chat-eval.js http://localhost:8765/index.html vuca/chat/eval.json`
  (exit code 1 if a tuned question gets a wrong confident answer).
- Accuracy (2026-12-07): on the 126 questions used for tuning, 120 correct
  answers, 3 with the right question offered, 2 off-topic questions safely
  declined, 1 miss. On 31 new questions written after tuning: 21 correct, 7
  with the right question offered, 1 off-topic declined, 1 miss, 1 wrong
  ("what time is it" gets the course length). No off-topic question got a
  real answer.

## Before release

- `[EDIT]` in the footer: the L&D accessibility contact address.
- Post-course survey link for the L1 feedback text.
- SCORM wrapper for the course itself (the simulation already has one).

## Gate record

Run 2026-12-07, Chromium (Playwright), local server.

| Gate | Result |
|---|---|
| Copy and structure (`gate.py`) | 0 failures |
| axe, 1440x900, 320x640, reduced motion, every page | 0 serious or critical |
| Cover contrast over video frames | all labels pass; worst 12.9:1 (labels), headline 7.13:1 |
| Round trip (every module, progress, storage, print, menu, console) | 45 of 45 |
| Reflow at 320px | no horizontal overflow |
| Reduced motion | video hidden, poster shown, marquee and rings stopped |
| Sim copy gate (`gate.py`) | 0 failures |
| Sim axe, 14 states, 1440 and 320, reduced motion | 0 serious or critical |
| Sim round trip | strong run A 100, idle C, violation C, stop only B, console clean |
| Sim inside the course | panel opens, diagnose 4 of 4, score returns to the page, 0 LMS calls, close and back links return focus, no mobile overflow |
| Sim SCORM mock (1.2 and 2004) | pass 100, five interactions, idle fails, mid-run exit suspends |
| Sim SCORM, mock LMS (1.2 and 2004) | pass, fail and mid-shift exit all report correctly |
| Sim captions | every line verified against the audio, then timed |
| Narration | 33 clips transcribed and checked against the scripts; Listen, page follow, pause, replay, hide text, stop and focus return pass at 1440 and 375; no new storage |
| Ask the course | 0 axe issues in the panel at 1440, 375 and 320; focus moves in and returns; arrow keys don't turn pages behind it; Go to this page lands on the page with focus; no new storage; console clean; question set as above |
| Word count (verbosity pass) | course 7,614 to 6,460 (down 15%); sim 3,373 to 3,123 (down 7%) |

Cover video: Motion Sites background (red and black smoke), self-hosted,
hue-shifted toward Entegris red, looped forward and back, under 1.5 MB.
