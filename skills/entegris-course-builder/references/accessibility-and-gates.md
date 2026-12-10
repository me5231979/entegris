# Accessibility contract and the publish gates

Target: WCAG 2.2 Level AA. Nothing ships until all four gates pass.

## Contract

- Skip link; one `h1` (the cover); headings in order.
- Every control reachable by keyboard with a visible 2px focus ring in the
  scope's `--focus` color; no traps; Escape closes the menu and the progress
  panel and returns focus.
- Page turns move focus into the new page and mark the old one `aria-hidden`.
- Feedback, scores and moves are announced through `aria-live` regions; state
  is never shown by color alone.
- Text contrast 4.5:1 (3:1 for large text), only from the pairings in the
  brand file. Text over video is measured from frames (`cover-contrast.js`).
- Motion: everything decorative stops under `prefers-reduced-motion`; anything
  that moves longer than five seconds can be paused.
- Reflow at 320px wide and 200% zoom without horizontal scrolling.
- Targets at least 44px; inputs have visible labels.
- Footer carries the accessibility statement and a contact address.

## The gates

Serve the built course: `cd <course> && python3 -m http.server 8765`.

1. **Copy and structure:** `python3 tools/gate.py <course>/index.html <course>/src/body.html`
   (dashes, vocabulary, classroom phrasing, placeholders, one h1, no italic
   emphasis in headlines, citation targets, image alts).
2. **axe:** `npm i axe-core@4` in a scratch folder once, then from there
   `NODE_PATH=$PWD/node_modules:$(npm root -g) node tools/a11y-audit.js http://localhost:8765/`
   (Playwright is installed globally in cloud sessions)
   (every page at 1440x900, 320x640 and reduced motion; zero serious or
   critical; no overflow; no page errors).
3. **Cover contrast:** `node tools/cover-contrast.js http://localhost:8765/`.
4. **Round trip:** adapt `tools/example-roundtrip-vuca.js` to the course's
   modules and run it. Every module must answer, score, give feedback in words,
   and announce; progress must mark, persist across reload, and reset; storage
   must hold only the two key types; the console must stay clean.

Then a manual pass: keyboard only through one flow of each interaction type,
and a screen reader spot check (NVDA or VoiceOver) on the drill, sequencer,
quiz and cover.

Record the run (date, gate results, browser) in the course README.

## VUCA record (December 2026)

gate.py 0 failures; axe 0 serious or critical across 33 pages in three
conditions; cover contrast worst 5.64:1 (labels) and 6.55:1 (headline);
round trip 45 of 45 checks; no horizontal overflow at 320px.
