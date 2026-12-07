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

## Before release

- `[EDIT]` in the footer: the L&D accessibility contact address.
- Post-course survey link for the L1 feedback text.
- SCORM wrapper once the content is final.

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

Cover video: Motion Sites background (red and black smoke), self-hosted,
hue-shifted toward Entegris red, looped forward and back, under 1.5 MB.
