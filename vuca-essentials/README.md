# VUCA for Team Leaders: Essentials (web course)

A 30 minute web version of the VUCA course for Entegris team leaders, built
from the facilitator deck and participant workbook. It is organized around
the three points a learner should still know in a month:

1. **Ask:** "What is making this situation difficult right now?"
2. **Match:** stabilize volatility, explore uncertainty, simplify complexity,
   test ambiguity. Always protect safety and quality, and escalate what is
   not yours to decide.
3. **Tell:** what we know, what we do not know yet, the priority right now,
   what happens next, and when the next update is.

- Live (GitHub Pages): `https://me5231979.github.io/entegris/vuca-essentials/`
- Full course (about 75 minutes): `../vuca/`
  (the learner-facing pages and narration never mention or link to it; the
  client presents this as the only course)
- Build: `python3 vuca-essentials/build.py` writes `vuca-essentials/index.html`
  and copies it, with `assets/video`, `assets/img` and `assets/audio/narr`,
  to `docs/vuca-essentials/`.
- Source: `src/body.html` (content), `src/style.css`, `src/pager.js`
  (book mode), `src/app.js` (shared engine, identical to the full course and
  the skill template).

## Languages

One course, one page per language, and a picker in the top bar that keeps the
learner on the same page when they switch. English is `index.html`; the others
are `zh-CN.html`, `zh-TW.html`, `ja.html`, `ko.html`, `ms.html`, `de.html`,
`fr.html` and `he.html` (Hebrew reads right to left). Everything is built once
into plain files: there is no translation service at run time, so the course
can be packaged for an LMS later as it stands.

- Each language has its own page text, buttons, messages, calendar entries,
  printed summary, captions and ten dubbed videos with translated on-screen
  words.
- Still English in every language: the page narration (the Listen button is
  hidden until a language is recorded), the live simulation (the page says
  so) and the optional "Ask the course" helper.
- How a language is made, reviewed and tested: `i18n/README.md`.

## Timing (about 30 minutes, 21 pages)

| Part | Time | What the learner does |
|---|---|---|
| Welcome and film | ~3 min | Watch the 99 second overview video (Ask. Match. Tell.) |
| 01 Ask | ~4 min | Flip the four condition cards, then sort 6 shop-floor situations (target 5 of 6) |
| 02 Match | ~4 min | Four responses with a short voiced clip each, then diagnose 4 events one at a time |
| 03 Tell | ~5 min | The five-part update, two word choices, then write an update for a rush order |
| 04 The live shift | ~12 min | Run the simulation, 10 to 15 minutes (or the text version) |
| 05 Knowledge check | ~2 min | 5 questions, 4 correct to pass |
| 06 Action plan | ~3 min | Ask, Match, Tell prompts, Save my plan, calendar check-in and refreshers |

The island activity from the classroom session is not in this version: it is
a 15 minute opener there, and the 30 minutes here go to the three moves.

## Pictures, film and motion

- One visual world: a miniature of the production line on a dark studio
  ground (`assets/img/floor-*.webp`). The same line is on the cover, the
  condition cards, the response clips, the Tell page and the summary.
- Learner pages and narration call it a video, never a film (the client finds
  "film" too big a word). Internal ids keep the old name (`#film`, `film-1`,
  `.film`).
- The overview video plays on its own page only. The summary page links
  back to it; it used to embed a second player, which read as a mistake.
- `assets/video/overview.mp4` is the overview film (99 s, captions in
  `overview.vtt`, transcript on the film page). It was composed in the
  browser from the scene pictures, four generated clips, narration and
  music. Its voice lines are cut at the pauses and each phrase is placed on
  its picture cue, so a re-record keeps the picture in sync. The four clips also stand alone on the Match page as `stabilize`,
  `explore`, `simplify` and `test`: about 12 s each, with a voice that reads
  the response and its three steps, captions (`.vtt`) under the picture and
  a Captions button. The motion runs for the first 7 s and the last frame
  holds while the voice finishes. Caption timing was set from the pauses in
  the audio and has not been checked by ear.
- The cover plays a build clip once per visit (`assets/video/cover-build.webm`
  and `.mp4`, 8 s, no sound): the line assembles itself on the empty floor.
  When it ends, `cover-floor.webp` (the clip's last frame) takes over with a
  slow push-in. `cover-floor-start.webp` is the clip's first frame, used as
  its poster. Pause motion stops the clip and the push-in. Under reduced
  motion, or if the clip cannot play, the finished picture shows and nothing
  moves.
- The film, clips and narration are AI-generated. The line and the people
  in it are fictional, and the film page says so.

## The simulation

The Essentials course does not carry its own copy of the sim. The live shift
page opens `../vuca/sim/index.html?embed=1` in the same full-screen panel the
full course uses, so any fix to the sim reaches both courses. The sim must
stay published at `docs/vuca/sim/` for this course to work. No SCORM package
is built for Essentials.

The sim takes 10 to 15 minutes: the cause changes each run, the learner
types a five-part huddle, and the people speak (voices are optional and
every line is also on screen). Details are in `vuca/README.md`. The live
shift page, its narration clip (`apply-1`, re-recorded 2026-12-10) and the
"How this course works" page all say 10 to 15 minutes or about 12.

## Optional layers

- **Narration: on.** `narration/scripts.json` holds one script per page (21)
  and `assets/audio/narr/<page id>.mp3` holds the clips. Every voice in this
  course (page clips, sub clips, the four response clips and the overview
  film) is ElevenLabs direct: model `eleven_v4`, voice Bella
  `hpp4J3VqNfWAUOO0d1Us`. The first page clips and the film voice were made
  through Higgsfield's "Bella" preset, which is audibly a different voice;
  they were re-recorded on 2026-12-10 so the course has one narrator. The
  full course still uses the Higgsfield route. Clips are trimmed and leveled
  to -16 LUFS with the ffmpeg chain in the skill's
  `references/narration.md`.
- **Sub narration: on.** 33 more clips, one for each of the four condition
  cards and the feedback for every drill answer and pick (not the knowledge
  check; the four response clips carry their own voice). With Listen on, any move on an
  activity stops the page clip and the opened item's clip plays. Items carry
  `data-nar`; ids look like `name-f1`, `respond-r2`, `apply-d4`, `tell-p6`.
- **Calendar: on, through Outlook.** The action plan page has four Add to
  Outlook buttons: a check-in on day 7 that carries the learner's one action,
  and refreshers on days 2, 14 and 30 from `calendar/cues.json`. Each opens
  Outlook on the web in a new tab with an all-day entry filled in; the
  learner selects Save there. One link under them downloads a single
  `vuca-calendar.ics` with all four entries, for any other calendar.
  The Outlook link (`outlook.office.com/calendar/0/action/compose`, or
  `deeplink/compose` on a phone) is not documented by Microsoft and has not
  been tried here with a signed-in account. If a tenant blocks it, the file
  link still works.
- **Coach clips: on, five of them.** Arif, a fictional team leader, speaks to
  the camera for 28 to 43 seconds on the welcome page, at the head of Ask,
  Match and Tell, and on the summary page (`aside.coach`, files
  `assets/video/coach-<key>.mp4/.jpg/.vtt`). The narrator still reads each
  page; Arif adds one thing the page does not say. Each clip cuts between
  Arif and short scenes that show what he is describing (a stopped machine,
  a team huddle, a single test run), with the key words burned in as
  lower-third labels. The clips are optional, captioned, have a transcript,
  and are labelled as AI-generated. Playing one pauses the narration, and
  turning the page stops it. The picture was made on Higgsfield with Muse
  Video 2.0 (`muse_video_2_0`, 1 credit a second) from one still of Arif and
  a timed shot list per segment of 5 to 26 seconds.
- **Coach clips: the voice.** Muse speaks the lines itself, and its sound had
  a constant hiss and a voice that shifted where two segments join. So each
  clip's Muse sound was passed whole through the ElevenLabs voice changer
  (`eleven_voice_changer_v2`, voice "Joe - Warm, Conversational, &
  Reassuring") to give one clean voice that keeps the original timing, and
  so the lip sync. The result is mono, 85 Hz high-pass, loudness-normalized
  to about -17.5 LUFS. Three short phrases the changer garbled (two in
  Match, one in Tell) were spoken again as text-to-speech in the same
  voice, fitted to the original word times, passed through the same
  changer and spliced in. Match holds its last frame for 0.7 seconds so
  the last word is not cut.
  Checks: every clip was machine-transcribed and compared with its script,
  and a machine listening check was asked about hiss, glitches and voice
  changes. Ask, Match, Tell and Close match their scripts and passed the
  listening check. Nobody has checked the clips by ear, and the lip sync of
  the three re-spoken phrases was not judged in motion.
  Known differences: in the welcome clip the transcript hears "looks like a
  floor" for "looks like on the floor" (0:10), "on hard day" for "on a hard
  day" (0:17) and "when a clear message" for "and a clear message" (0:21);
  re-speaking those phrases made the voice change mid-clip, so the one
  consistent take was kept and the captions show the scripted words. In
  Tell the transcript hears "updates short" for "update short".
- **Printed summary: a designed two-page sheet.** `<template id="printTpl">`
  in `src/body.html` holds the layout. Page 1 is a reference card (three
  moves, four response cards with pictures and a floor example, the five-part
  update, protect safety and quality). Page 2 is the learner's own plan, team
  update, the 30-day timeline with real dates, and their results. Empty
  answers print as ruled lines to fill in by hand.
- **Partner mark: on.** `assets/partner-logo.png` and
  `assets/partner-logo-white.png` put the Redberry logo at the lower right
  of every page.
- **"Ask the course" helper: off** (no `chat/qa.json`).

## Type

Roboto Condensed for headlines and labels, Open Sans for body, matched to
entegris.com (Trade Gothic and Open Sans; Trade Gothic is licensed and is not
embedded). No italic emphasis anywhere.

## Finish (this course only)

`src/style.css` is shared with other courses and is not edited for this one.
`build.py` applies this course's finish when it builds:

- Spacing values are moved onto a 4px grid and type sizes onto one scale
  (`polish()` in `build.py`).
- `src/polish.css` is added on top. It keeps red for the main action and for
  where the learner is (the rule beside the section label, the current step),
  makes labels, numerals and card edges neutral, removes the red glow and the
  looping motion on the cover, and reduces the box styles to three.
- Each section title has one label. A label may carry one quiet note beside
  it, written as `<span class="lm">`, for example "Module B | Objective 1".
- Chinese, Japanese, Korean and Hebrew pages get their own line height and
  line breaking, and no letter-spacing.

The direction came from an audit with the `unslop` skill (in
`.claude/skills/unslop`, by Damir Sokolovsky, CC BY 4.0).

A second audit added, in `src/polish.css` under "second audit": the scroll hint is a strip of its
own above the bottom bar and never covers page text; quiz questions sit inside their box; the
belief statement holds the middle of its page; every control is at least 44px on a phone;
citation numbers are at least 12px; long lines stop near 75 characters. Keep these when the
page changes: a hint or label must never float over page text.

## Privacy

Progress is stored in `localStorage` under `vucaess-page` and
`vucaess-done-*` only. Typed answers are never stored. They leave the tab in
one case: Add to Outlook on day 7 puts the learner's one action into the
address of their own Outlook calendar, and the page says so. The calendar
file and the printed summary are built in the browser.

## Gate run (2026-12-10)

- axe a11y audit at 1440, 320 and reduced motion: 0 serious, 0 critical, no
  horizontal scroll.
- Copy gate (`gate.py`): 0 failures.
- Functional run (46 checks): film plays with captions under the picture and
  pauses on page turn, clips play muted, drills, picks, message builder 5 of
  5, quiz 5 of 5, Outlook links and calendar file valid, printed sheet (two pages at A4 and Letter), only the two
  progress keys stored, all pictures load.
- Narration: all 21 pages load their own clip with Listen on.
- Partner mark: present on all 21 pages at desktop and phone, over no content.
- Simulation: at desktop and phone widths the live shift page opens the
  rebuilt sim, the debrief shows, and the score comes back to the page, with
  no console errors.
- Sub narration (34 checks, desktop and phone): Listen off plays nothing;
  a flip stops the page clip and plays the card's clip; a second card
  replaces it; closing stops it; drill answers and picks play their
  feedback; typing and quiz answers stop the voice; the response clips play
  with their own voice and captions; every `data-nar` item has a script and
  a clip; no page or script mentions or links to another course.
- Sources: 11, each cited on a page. Kirkpatrick and Bloom entries removed.
- Not checked by ear: nobody has listened to the film narration or the page
  clips end to end.
