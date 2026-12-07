# The look: VU structure, Entegris skin

The VU course builder sets the page architecture and the typographic voice.
The Entegris brand file (`brand/ENTEGRIS-BRAND.md`) sets every color, the
logo, and the written voice. Where they disagree, the brand file wins for
color, logo and voice; the VU pattern wins for layout, navigation,
interaction and accessibility.

## Mapping

| VU element | Entegris version |
|---|---|
| Black `#1C1C1C` ground | Charcoal `#393630` (`th-dark`); cover uses `#1E1C19` under the video |
| Flat Gold accent | Entegris red `#B31A1B` on light grounds; on dark grounds red is decoration only (ticks, rings, underline), never words |
| Cream sections | Warm neutral `#F7F5F5` (`th-warm`) |
| (none) | One teal band `#2A6A83` (`th-teal`), used for "Why this matters at Entegris" |
| Libre Caslon headline, one italic word | Same faces; the italic word takes `--strong` (red on light, white with a 2px red underline on dark/teal) |
| Antonio eyebrows, gold | Antonio 700, red on light, `#ECE9E7` or white on dark |
| Inter body | Same |
| VU lockup | Entegris logo PNG as supplied (color on white nav, white version in footer) |
| Gold "Together" cards (classroom) | Not used: Entegris courses are web-only |

## Type settings

- `h1` (cover only): Libre Caslon Display, `clamp(3rem, 8.6vw, 9.4rem)`, line-height .94, tracking -.025em.
- `h2`: Libre Caslon Display, `clamp(1.7rem, 2.4vh + 1rem, 2.8rem)` in book mode, line-height 1.1.
- Module `h3`: same family, smaller. `h3` inside cards and fields: Inter 600.
- The italic word: `font-family: var(--serif-it); font-style: italic; font-weight: 400; color: var(--strong)`.
- Eyebrow: `<span class="eyebrow"><span class="tick"></span><span class="mono">Section name / 03</span></span>`.
- "You are here" line above each section head, Antonio, `--tx3`.

## Components (classes in `style.css`)

`.sec-head`, `.module`/`.module-head` with `.mno` and `.lframe` chips,
`.concept` ("The idea"), `.evidence` (quoted source with `.e-src`), `.bridge`
(next section, italic word), `.btn-primary`/`.btn-ghost`/`.btn-sm`,
`.flip-btn` cards, `.drill`, `.pick`, `.seq` (grip, number picker, label),
`.isle` (change simulator with `.isle-foot`), `.save-row`, `.rate` +
`.scale`, `.tabs`/`.tabpanel`, `.checks`, `.msg-grid` builder, `.qz` quiz,
`.stars`, `.recap-grid`, `.sources`, `.gloss`, `.cta` wrap-up, `.book-bar`,
`.nar` (narration strip), `.askdlg` (Ask drawer), `.simdlg`.

How these sit on the screen, the layout rules learners taught us, and
screenshots of each: `design-system.md`.

## Motion

- UI transitions 400ms or less, eased; page turns 350ms.
- The cover entrance is the one longer sequence (about 2 seconds, once per
  visit to the cover page). It is decorative and stops entirely under
  `prefers-reduced-motion: reduce`.
- Anything that moves for more than five seconds (cover video, ring spin,
  topic marquee) has a pause control or stops under reduced motion
  (WCAG 2.2.2).
