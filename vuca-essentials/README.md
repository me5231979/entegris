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
- Build: `python3 vuca-essentials/build.py` writes `vuca-essentials/index.html`
  and copies it, with `assets/video`, `assets/img` and `assets/audio/narr`,
  to `docs/vuca-essentials/`.
- Source: `src/body.html` (content), `src/style.css`, `src/pager.js`
  (book mode), `src/app.js` (shared engine, identical to the full course and
  the skill template).

## Timing (about 30 minutes, 21 pages)

| Part | Time | What the learner does |
|---|---|---|
| Welcome and film | ~3 min | Watch the 99 second overview film (Ask. Match. Tell.) |
| 01 Ask | ~4 min | Flip the four condition cards, then sort 6 shop-floor situations (target 5 of 6) |
| 02 Match | ~4 min | Four responses with a 5 second clip each, then diagnose 4 events one at a time |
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
- `assets/video/overview.mp4` is the overview film (99 s, captions in
  `overview.vtt`, transcript on the film page). It was composed in the
  browser from the scene pictures, four generated clips, narration and
  music. The four clips also stand alone as `stabilize`, `explore`,
  `simplify` and `test` (5 s each, no sound).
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
  and `assets/audio/narr/<page id>.mp3` holds the clips, in the same
  ElevenLabs voice (Bella, via Higgsfield) as the full course. Clips are
  trimmed and leveled to -16 LUFS with the ffmpeg chain in the skill's
  `references/narration.md`.
- **Calendar files: on.** The action plan page downloads a check-in seven
  days out, and three refreshers (days 2, 14, 30) from `calendar/cues.json`.
- **Partner mark: on.** `assets/partner-logo.png` and
  `assets/partner-logo-white.png` put the Redberry logo at the lower right
  of every page.
- **"Ask the course" helper: off** (no `chat/qa.json`).

## Type

Roboto Condensed for headlines and labels, Open Sans for body, matched to
entegris.com (Trade Gothic and Open Sans; Trade Gothic is licensed and is not
embedded). No italic emphasis anywhere.

## Privacy

Progress is stored in `localStorage` under `vucaess-page` and
`vucaess-done-*` only. Typed answers are never stored or sent. Calendar
files are built in the browser and downloaded.

## Gate run (2026-12-10)

- axe a11y audit at 1440, 320 and reduced motion: 0 serious, 0 critical, no
  horizontal scroll.
- Copy gate (`gate.py`): 0 failures.
- Functional run (38 checks): film plays with captions under the picture and
  pauses on page turn, clips play muted, drills, picks, message builder 5 of
  5, quiz 5 of 5, calendar files valid, print summary, only the two
  progress keys stored, all pictures load.
- Narration: all 21 pages load their own clip with Listen on.
- Partner mark: present on all 21 pages at desktop and phone, over no content.
- Simulation: at desktop and phone widths the live shift page opens the
  rebuilt sim, the debrief shows, and the score comes back to the page, with
  no console errors.
- Not checked by ear: nobody has listened to the film narration or the page
  clips end to end.
