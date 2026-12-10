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

`sim/` is a 10 to 15 minute timed scenario that opens inside the course, in a
full-screen panel on the Apply page, so the course and the sim are one
experience. The learner supervises a clean molding room where line 3 molds
FOUP door frames (fictional people and plant, real Entegris product type)
and is scored on the course's three moves: Ask, Match, Tell.

- **The cause changes each run.** One of three: an unapproved hold pressure
  change, a failing heater band on barrel zone 2, or the new resin lot. The
  chart, the machine's event log, what Luis says and the approved fix all
  follow the cause. `?cause=pressure|heater|resin` fixes it for testing.
  "Run it again" picks a cause the learner has not seen and carries
  `seen`, `best` and `run` in the URL, not in storage.
- **The learner writes, not picks.** The huddle and the team update are
  five short typed parts (what we know, what we don't know yet, what comes
  first, what happens next, when you'll hear from me). Each part is judged
  after sending against the hint shown while writing, and the result quotes
  the learner's words. The call to Quality is a typed one-decision ask, up
  to three notes, and who decides what. The production manager calls at
  22:30 and needs a typed status. Typed text stays in memory for the debrief
  and is never stored or sent.
- **People react.** Six characters with their own colour and portrait:
  Dana (navy), Luis (teal), Keisha (amber) on the floor; Priya in Quality,
  Marcus in maintenance and Amara the production manager by phone or radio.
  Their lines follow the cause and what the learner has done.
- **Goals and score are live.** A goals panel grouped Ask, Match, Tell and
  Protect, a running score out of 100, a team tension meter and a shift bar
  with the promised update time marked.
- **A measured debrief.** Score ring and rating (Gold 90+, Silver 75+,
  Bronze 60+), six outcome measures with targets (out-of-spec parts in the
  bin, minutes until every part was measured, minutes until the team heard
  from the leader, promised update kept, time back in control, peak
  tension), bars for the three moves plus Protect, one next step, the
  learner's own huddle marked up, and the cause.
- **Look.** A 3D miniature of line 3 on a dark studio floor, matching the
  Essentials cover: four scene states and six portraits, generated with
  Runway (nano-banana-3, the scene as the reference for every other
  picture). Documents (lot tag, work instruction) are drawn in HTML so the
  text is always sharp. Voice lines are optional mp3 files in
  `sim/assets/audio/`; the build lists them in `window.SIM_AUDIO` and the
  page only offers a voice when its file exists.
- **Voices.** 21 clips (ElevenLabs v4): a 35 second narrated intro over
  four stills, and lines for Dana, Luis, Keisha, Priya, Marcus and Amara,
  each in a different voice. The Voices button in the header turns them
  off, and every line is also on screen as text. Four clips with numbers or
  times in them were transcribed and matched their scripts; the rest were
  not, and nobody has listened to any clip by ear.
- **Built for a first-time learner.** After an independent walkthrough: the
  clock waits for the first move and runs at 0.1 shift minutes per second;
  the feed bar always shows the clock and the next deadline; a reminder
  with a button arrives three minutes before the promised update; the time
  parser reads the time still ahead of the clock; the main button stays in
  reach in long dialogs and the learner's notes sit inside them; a weak
  call to Quality gets a four-row breakdown and keeps the typed text; the
  debrief names the most costly miss and one thing to do on the next
  shift; on a phone the scene shows people only.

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
- Accuracy (2026-12-10): on the 126 questions used for tuning, 120 correct
  answers, 3 with the right question offered, 2 off-topic questions safely
  declined, 1 miss. On 31 new questions written after tuning: 22 correct, 6
  with the right question offered, 1 off-topic declined, 1 miss, 1 wrong
  ("what time is it" gets the course length). No off-topic question got a
  real answer.

## Before release

- `[EDIT]` in the footer: the L&D accessibility contact address.
- Post-course survey link for the L1 feedback text.
- SCORM wrapper for the course itself (the simulation already has one).

## Gate record

Run 2026-12-10, Chromium (Playwright), local server, after the simulation
rebuild. The published SCORM download still holds the previous simulation;
the new package is built to `sim/dist/` and is not shipped yet.

| Gate | Result |
|---|---|
| Copy and structure (`gate.py`) | 0 failures (course and sim) |
| axe, 1440x900, 320x640, reduced motion, every page | 0 serious or critical |
| Round trip (every module, progress, storage, print, menu, console) | 47 of 47 |
| Sim axe, every state, 1440 and 320, reduced motion | 0 serious or critical |
| Sim round trip (`example-roundtrip-sim.js`) | 92 of 92: judge and time parser, ideal run for each of the three causes (A, 90 or more), unapproved wrong change (C), idle shift (C), result message |
| Sim usability (`example-usability-sim.js`) | 36 of 36 |
| Sim voices | intro plays and closes itself, captions follow the cues, Voices off requests no audio, console clean |
| Sim inside the course | 27 of 27 across the full course, Essentials and Essentials at phone width: the page opens the sim, the debrief shows, the score returns to the page |
| Sim SCORM mock on the new package (1.2 and 2004) | pass 98 of 100, idle fails, mid-run exit suspends |
| Narration | 33 clips transcribed and checked against the scripts (2026-12-07) |
| Ask the course | 126 tuned questions: 120 correct, 3 offered, 2 declined, 1 miss. 31 new questions: 22 correct, 6 offered, 1 declined, 1 miss, 1 wrong ("what time is it") |

Cover contrast (worst label 12.9:1, headline 7.13:1) and the word count
were last run on 2026-12-07 and those parts have not changed.

Not tested: real touch and an on-screen keyboard, a screen reader, landscape
phones, the Pause button and "Run it again" by hand.

Cover: the same animated cover as the Essentials course (added 2026-12-10).
An 8 second clip builds the miniature of line 3, then the finished picture
holds with a slow push-in. Files: `assets/img/cover-floor*.webp` and
`assets/video/cover-build.*`. Pause motion stops it, reduced motion shows
the finished picture only, and a blocked clip falls back to the picture.
Checked: 13 cover behaviours at desktop and phone, and text contrast over
the picture (worst 15.2:1). The earlier smoke video files remain in
`assets/video/` but the page no longer uses them.
