---
name: entegris-course-builder
description: Build and maintain Entegris interactive web courses in the house design taken from the finished VUCA for Team Leaders course (condensed headlines and caps labels matched to entegris.com, no italic emphasis, book-mode pages with a fixed nav and bottom bar, cinematic cover) set in the Entegris brand (charcoal, red, teal). Use whenever the user asks to create, convert, restyle, or edit an Entegris course, training, learning module, onboarding, or workshop as a web page, wants a course to look like the VUCA course, or turns a facilitator deck or participant workbook into a self-paced course, even if they do not say "skill" or "template". Covers source extraction, learning design, copy rules, the design system and its components, optional narration, chat helper and simulation, the build, and the WCAG 2.2 AA and copy gates. Version 0.3.
---

# Entegris course builder (0.2)

Every Entegris course is a **web course**: one self-paced HTML page that
works in any browser, built from source files by `build.py`. The reference
implementation is **VUCA for Team Leaders** (`vuca/` in `me5231979/entegris`).
When a question about structure, styling, or behavior comes up, the answer is
whatever VUCA does. Read the source, not your memory of it. This skill's
`template/` folder is a copy of that source, and `references/screens/` shows
it. Every new course starts from the template and should be hard to tell
apart from VUCA in look and behavior; only the content and the cover video
change.

Four things are non-negotiable:

1. **The house design.** Roboto Condensed headlines and caps labels with
   Open Sans body (the open match for entegris.com's Trade Gothic and Open
   Sans), no italic emphasis, in the Entegris palette only, on
   the book-mode screen with its fixed nav and bottom bar. See
   `references/design-system.md` (start here), `references/look.md` and
   `brand/ENTEGRIS-BRAND.md`.
2. **A cinematic cover built with the Motion Sites MCP.** No QR code, no
   classroom layer. See `references/cover.md`.
3. **Adult learning with measurable objectives and cited sources.** Every
   module has a play moment; every claim from a source carries a numbered
   citation. See `references/learning-and-copy.md`.
4. **WCAG 2.2 AA and the copy gate pass before anything ships.** See
   `references/accessibility-and-gates.md`.

## Starting a new course

1. **Read the sources fully.** Extract every slide, speaker note and workbook
   page to text first (python-pptx and python-docx work). Note the run of show,
   activities, scenarios, discussion prompts, and any timing. Leave out
   logistics, room details and named individuals from slide notes.
2. **Ask only what you cannot infer.** Typically: audience, length, and the
   "why this matters at Entegris" link (for leader courses, the Great Leader
   Profile course at `https://me5231979.github.io/entegris/`).
3. **Copy the template.** `cp -r template/ <course>/` in the repo; the
   folder name becomes the `docs/<course>/` path. Keep `pager.js`, `app.js`
   and `style.css` intact. Edit only `src/body.html`, the `PLAN` array at the
   top of `pager.js`, and the constants at the top of `build.py`
   (`TRACKED`, `STORE_PREFIX`, `TITLE`, `DESC`). The template carries VUCA's
   content as the worked example: replace all of it, and remove the
   simulation block on the challenge page unless you build a simulation.
4. **Map the course to the section spine** in `references/pattern.md`:
   cover, welcome and objectives, belief, why this matters at Entegris, how
   it works, then 4 to 8 numbered teaching sections, knowledge check, summary,
   action plan, sources and glossary, wrap-up.
5. **Write the copy** section by section with the rules in
   `references/learning-and-copy.md`.
6. **Build the activities** from the interaction vocabulary in
   `references/pattern.md`. Every one already has keyboard and screen reader
   behavior in `app.js`. Do not invent a new interaction without writing that
   behavior first. Follow the layout rules in `references/design-system.md`
   section 3: nothing floats over the content, every typed answer gets a
   Save, long lists repeat their action at the bottom, ranking is drag or
   number.
7. **Make the cover** with Motion Sites (`references/cover.md`).
   Optional: add a live simulation for practice under pressure, with SCORM
   tracking (`references/simulation.md`).
   Optional: add facilitator narration with a Listen button
   (`references/narration.md`).
   Optional: add an "Ask the course" chat helper that answers only from the
   course, with no AI service (`references/chat.md`).
   Each optional layer switches on when its data file exists; VUCA's are in
   `template/examples/` as worked examples to copy and rewrite.
8. **Build and run the gates** (`references/accessibility-and-gates.md`).
   Fix and rerun until all pass, then look at every changed page at 375px
   and 320px. Record the run in the course README.
9. **Publish**: commit to the working branch; `docs/<course>/` is what GitHub
   Pages serves once merged to `main`. Publish a private Claude artifact for
   an immediate share link when asked.

## The look in one paragraph

Charcoal `#393630`, white, Entegris red `#B31A1B`, teal `#2A6A83`, warm
neutrals. Sections alternate scopes (`th-light`, `th-warm`, `th-dark`,
`th-teal`) and components read only scope variables (`--tx`, `--strong`,
`--eyebrow`, `--focus`, `--btn-bg`), never raw hex. Headlines: Roboto
Condensed, plain, ending in a period; emphasis by weight or `--strong`,
never italics. Labels: Roboto Condensed 700 caps. Body: Open Sans. Square corners, red ticks, Entegris
ring outlines as the only motif. State is never shown by color alone.

The screen has three fixed layers: a white nav with a teal top rule, one
page at a time in `main`, and a charcoal bottom bar with a red top rule
(section label, Mark done, dots, Ask, Listen, page count, prev and next).
Only dialogs may cover the page; anything persistent docks and moves
`main`'s edge. Full catalog and the rules behind it:
`references/design-system.md`.

## Navigation: book mode

`pager.js` regroups the page into `.page` articles at `data-pg` markers, one
visible at a time, routed by `#p/<section>/<n>`. A fixed top nav carries the
logo, section links and a progress button; a bottom bar carries the section
label, Mark done, one dot per tracked section, a page count and prev/next.
Arrow keys and swipes turn pages. Without JS the page falls back to a normal
scroll layout. Progress is `localStorage` only (`<prefix>page`,
`<prefix>done-<key>`), stated plainly to the learner and resettable in the
footer. Nothing typed is stored or sent. API: `window.coursePager`
(`go`, `goToKey`, `goToEl`, `current`, `count`) and a `course:page` event.

## Added with VUCA Essentials (the 30-minute course)

These are in the shared engine (`template/src/app.js`, `style.css`) and switch
on from markup or files. `vuca-essentials/` in the course repo is the worked
example.

- **Film player** (`figure.film`): the course's own controls sit under the
  picture (Play, progress, clock, Captions), captions print in a line under
  the picture, and a transcript sits in `details.film-tx`. Add `data-silent`
  for short looping clips that never pause narration. Native video controls
  are not used, because they cover the picture.
- **Scene pictures** (`figure.scene`, `.fcard.has-img`, `.recap.has-img`):
  one visual world for the whole course. Put files in `assets/img/`; the
  build copies them.
- **Cover with a scene picture** (`section.cover.cover-scene` with
  `.cover-floor`): use it when the course has its own imagery, so the cover
  matches the pages. The smoke video cover stays for courses without one.
  For an animated cover, wrap the picture in `.cf-in` and add
  `<video id="coverVideo" class="cover-build" data-build muted playsinline>`
  after the `img`: the clip plays once per visit, then the picture (use the
  clip's last frame) fades in over it. Make the clip from a start frame and
  an end frame with a locked camera, so the hand-off does not jump. Pause
  motion, reduced motion and a failed load all fall back to the picture.
- **Three-move strip** (`ol.amt`, `ol.amt.amt-side` with `aria-current`):
  shows the course's few key points on the welcome, section heads and
  summary. Build a course around three points a learner must still know in a
  month.
- **One-at-a-time drills** (`[data-drill][data-step="Event"]`).
- **Message builder heading** (`#msg[data-print]`) for the printed summary.
- **Calendar** (`[data-cal="action"]`, `[data-cal="0"]` and up): one Add to
  Outlook button per entry. Each opens Outlook on the web with the entry
  filled in, because a downloaded file alone reads as "nothing happened" on a
  phone. The check-in is seven days out and carries the learner's action;
  refreshers come from `calendar/cues.json` (`[[days, title, text], ...]`).
  Keep `[data-ics="all"]` as a one-file fallback for other calendars, and say
  on the page that the action goes to the learner's own Outlook.
- **Coach card** (`aside.coach` holding a `figure.film.film-sm`): an optional
  30 to 40 second talking-head clip that adds one thing the page does not
  say, while the narrator keeps reading the pages. Use it at section heads,
  five at most. Give the person a different voice from the narrator, film
  them where their mouth is visible (not in a cleanroom mask), label a
  generated presenter as fictional and AI-generated, and never generate a
  real person's likeness. Each card needs captions and a transcript. Check
  it with `tools/example-coach.js`. To make the clip teach, cut between the
  presenter and short scenes of what they describe, and burn the key words
  in as lower-third labels large enough to read at 340 px wide. A video
  model that re-voices the lines can change or drop words: transcribe every
  generated segment, compare it with the script, and remake any that differ
  before timing captions from the transcript.
- **Printed summary sheet** (`<template id="printTpl">`, classes `.ps-*`):
  if the template exists the engine clones it and fills `[data-ps]` slots
  (`date`, `plan`, `update`, `results`, `partner`) and `[data-ps-day="N"]`
  dates. Page 1 is a reference card with pictures and one floor example per
  idea; page 2 is the learner's own words. Without a template the engine
  prints a plain list. Render it to PDF at A4 and Letter before shipping.
- **Partner mark**: put `assets/partner-logo.png` (for light pages) and
  `assets/partner-logo-white.png` (for dark pages) in the course and set
  `PARTNER` in `build.py`. One small logo then sits at the lower right of
  every page, inside the page's bottom margin, so it never covers content.

## Reference files

- `references/design-system.md`: start here for the look. The screen layout, layout rules learned from learners, component catalog, optional layers, breakpoints, and how to start a course from the design.
- `references/screens/`: screenshots of the finished design at desktop and phone sizes.
- `brand/ENTEGRIS-BRAND.md`: palette from entegris.com with computed contrast, type, scopes, motif, logo, voice, CSS tokens.
- `references/look.md`: how the VU look maps onto Entegris, component classes, motion rules.
- `references/pattern.md`: section spine, page markers, the interaction vocabulary with markup contracts, progress and privacy contract.
- `references/cover.md`: the Motion Sites cover workflow, markup contract, video encoding, contrast check.
- `references/learning-and-copy.md`: adult learning design, Bloom objectives, Kirkpatrick, citations, copy rules.
- `references/accessibility-and-gates.md`: WCAG 2.2 AA contract and the four gates with commands.
- `references/narration.md`: facilitator narration, script voice, voice generation, encoding, Listen UI contract, and checks.
- `references/chat.md`: the offline course chat helper: answer data, matching, guardrails, UI contract, and the question-set check.
- `references/simulation.md`: the live simulation pattern, Higgsfield media workflow, SCORM 1.2 and 2004 tracking, and sim gates.
- `template/`: the working engine, the cover video, and VUCA content as the worked example; `template/examples/` holds VUCA's chat answers, chat question set, and narration scripts.
- `tools/`: `gate.py`, `a11y-audit.js`, `cover-contrast.js`, `example-roundtrip-vuca.js` (a Playwright round-trip to adapt per course), `chat-eval.js` (scores the chat helper against a question set), and for simulations `sim-a11y-audit.js`, `sim-captions.py`, `example-roundtrip-sim.js` and `example-usability-sim.js` (the first-time-learner checks).

## Open items to finalize

- Ask Entegris for a Trade Gothic web licence if they want the exact site face; until then courses use Roboto Condensed and Open Sans.
- Add the L&D accessibility contact address to the footer `[EDIT]` comment.
- Decide the course SCORM wrapper (completion = quiz passed at 8 of 10, or all sections done) before the first LMS release. The simulation already packages and tracks itself (`references/simulation.md`).
- Decide whether to keep a library of approved Motion Sites cover videos per course family.
