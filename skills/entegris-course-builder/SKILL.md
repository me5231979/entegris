---
name: entegris-course-builder
description: Build and maintain Entegris interactive web courses in the house design taken from the finished VUCA for Team Leaders course (serif headline with one italic word, condensed caps labels, book-mode pages with a fixed nav and bottom bar, cinematic Motion Sites cover) set in the Entegris brand (charcoal, red, teal). Use whenever the user asks to create, convert, restyle, or edit an Entegris course, training, learning module, onboarding, or workshop as a web page, wants a course to look like the VUCA course, or turns a facilitator deck or participant workbook into a self-paced course, even if they do not say "skill" or "template". Covers source extraction, learning design, copy rules, the design system and its components, optional narration, chat helper and simulation, the build, and the WCAG 2.2 AA and copy gates. Version 0.2.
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

1. **The house design.** Libre Caslon headlines with exactly one italic
   word, Antonio caps labels, Inter body, in the Entegris palette only, on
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
`--eyebrow`, `--focus`, `--btn-bg`), never raw hex. Headlines: Libre Caslon
Display, one Libre Caslon Text italic word in `--strong`, ending in a period.
Labels: Antonio 700 caps. Body: Inter. Square corners, red ticks, Entegris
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
- `tools/`: `gate.py`, `a11y-audit.js`, `cover-contrast.js`, `example-roundtrip-vuca.js` (a Playwright round-trip to adapt per course), `chat-eval.js` (scores the chat helper against a question set), and for simulations `sim-a11y-audit.js`, `sim-captions.py` and `example-roundtrip-sim.js`.

## Open items to finalize

- Confirm the Libre Caslon, Antonio and Inter type choice with Entegris brand owners (Trade Gothic is the site face but cannot be redistributed).
- Add the L&D accessibility contact address to the footer `[EDIT]` comment.
- Decide the course SCORM wrapper (completion = quiz passed at 8 of 10, or all sections done) before the first LMS release. The simulation already packages and tracks itself (`references/simulation.md`).
- Decide whether to keep a library of approved Motion Sites cover videos per course family.
