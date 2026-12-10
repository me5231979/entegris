# Entegris brand for learning courses

The style reference for every Entegris course built on the VU course-builder
pattern and its look (condensed headlines and caps labels matched to entegris.com) (book-mode pager, alternating theme scopes, module vocabulary,
WCAG 2.2 AA gate). The **structure** comes from the VU pattern; the **look and
voice** come from this file. Where the two disagree, this file wins for color,
type, logo, and voice, and the VU pattern wins for layout, navigation,
interaction, and accessibility.

Source of truth: `https://www.entegris.com/en/home/about-us/corporate-overview.html`
and its stylesheet `https://www.entegris.com/static/assets/css/app.css`, read
7 December 2026. Hex values below are the ones the live CSS actually uses,
ranked by how often they appear. Nothing here is guessed; where the site is
silent, the rule says "course decision".

---

## 1. Palette

### Core brand colors (from entegris.com CSS)

| Token | Hex | Where the site uses it | Uses in CSS |
|---|---|---|---|
| `--eg-charcoal` | `#393630` | Body text, primary button fill, footer links | 241 |
| `--eg-teal` | `#2A6A83` | Link hover, secondary links, outline-button hover fill, spinners | 192 |
| `--eg-red` | `#B31A1B` | **All headings h1 to h6**, links, blockquotes, primary tabs, the hero ring outline | 132 |
| `--eg-white` | `#FFFFFF` | Page ground, text on bands | 171 |

The logo carries its own two inks: wordmark warm grey `#6F635A` and ring red
`#BD2227`. Use the logo file as supplied; never rebuild it from CSS colors.

### Warm neutrals (from entegris.com CSS)

| Token | Hex | Role |
|---|---|---|
| `--eg-warm-50` | `#F7F5F5` | Alternate section ground ("warm" scope) |
| `--eg-warm-75` | `#F5F1EB` | Card fill on warm grounds |
| `--eg-warm-100` | `#ECE9E7` | Panels, dividers on dark, secondary text on charcoal |
| `--eg-rule` | `#E8E8E8` | Hairline rules (`hr` on the site) |
| `--eg-stone` | `#BFB6AF` | Tertiary text on charcoal only |
| `--eg-grey-400` | `#A9A6A2` | Decorative only; fails as text on white |
| `--eg-grey-600` | `#72706D` | Smallest legal secondary text on white and `#F7F5F5` |

### Course-only extensions (course decision)

| Token | Hex | Why |
|---|---|---|
| `--eg-red-deep` | `#870608` | Already in the site CSS (3 uses); pressed/hover state for red |
| `--eg-teal-deep` | `#1F5266` | Darker teal for teal-on-warm text where `#2A6A83` gets tight |

No green, amber, or other state colors. Correct and incorrect feedback is
carried by **words and icons** ("Correct", "Not quite", a check or a cross),
never by color alone. This matches the VU rule and keeps the palette honest.

### Verified contrast (WCAG 2.2, computed)

Text pairings allowed (4.5:1 or better):

| Text | Ground | Ratio |
|---|---|---|
| `#393630` charcoal | `#FFFFFF` | 12.04 |
| `#B31A1B` red | `#FFFFFF` | 6.82 |
| `#2A6A83` teal | `#FFFFFF` | 6.02 |
| `#72706D` grey | `#FFFFFF` | 4.94 |
| `#393630` | `#F7F5F5` | 11.08 |
| `#B31A1B` | `#F7F5F5` | 6.28 |
| `#2A6A83` | `#F7F5F5` | 5.54 |
| `#72706D` | `#F7F5F5` | 4.54 |
| `#FFFFFF` | `#393630` | 12.04 |
| `#ECE9E7` | `#393630` | 9.96 |
| `#BFB6AF` | `#393630` | 6.03 |
| `#FFFFFF` | `#2A6A83` | 6.02 |
| `#ECE9E7` | `#2A6A83` | 4.98 |
| `#FFFFFF` | `#B31A1B` | 6.82 |

Banned as text: red or teal on charcoal (1.77, 2.00), red on teal (1.13),
`#A9A6A2` on white (2.42), `#72706D` on `#ECE9E7` (4.08). Red and teal may
appear on charcoal only as **decoration** (rules, rings, ticks), never as
words or as the only signal of state.

---

## 2. Typography

What the site declares:

| Role | Site font | Weight / style |
|---|---|---|
| Headings h1 to h6 | **Trade Gothic LT Std** (also its Condensed cut) | 300 light, red `#B31A1B`, h1 line-height 1.1 |
| Body | **Open Sans** | 400, line-height 1.5, charcoal |
| Buttons | **Open Sans Condensed** | 700, uppercase |
| Labels, dates, timeline years | **Trade Gothic LT Std Condensed 20** (bold condensed) | 700, uppercase |
| Footer links | Trade Gothic LT Std Bold 2 | |

Trade Gothic is a licensed Linotype face and cannot be redistributed in a
course file.

**Course type: matched to entegris.com (course decision, December 2026).**
The site sets headings in Trade Gothic LT Std (a condensed grotesque), body
in Open Sans and buttons in Open Sans Condensed. Trade Gothic is a licensed
face and cannot be embedded in a course file, so courses use the closest
open faces. Both are OFL and embedded as base64 woff2, with no font CDN:

| Role | Course font | Setting |
|---|---|---|
| Headlines (h1, h2, module h3), big numerals, pull quotes | Roboto Condensed 400 (300 for very large lines) | line-height 1.05 to 1.1, tracking -.01em |
| Emphasis inside a headline | Same face, weight 700 or color `--strong` | never italic |
| Body, fields, sentence text | Open Sans 400 / 600 / 700 | 1.0625rem, line-height 1.65 |
| Eyebrows, labels, chips, buttons, bar text | Roboto Condensed 700 | uppercase, tracking .09em to .14em |

If Entegris supplies a Trade Gothic web licence, swap `--head` and `--label`
to it and keep everything else.

### Headline rule: no italics

Headlines are plain and end in a period or a question mark. Do not
italicize a word for emphasis anywhere in a course: it reads as generic AI
styling. Where one word must stand out, use weight or the scope's `--strong`
color (red `#B31A1B` on white and warm grounds, white on charcoal and teal).
A short red rule or tick sits with the eyebrow, the signature detail of
entegris.com headings. `<i>` is kept only for titles in the source list.

The earlier Libre Caslon, Antonio and Inter setting is retired; do not mix
the two.

---|---|---|
| Headlines (h1, h2, module h3), big numerals, pull quotes | Libre Caslon Display 400 | line-height 1.1, tracking -.01em |
| The one emphasized word | Libre Caslon Text italic 400 | color `--strong` (red on light, white on dark) |
| Body, fields, buttons' sentence text | Inter 400 / 500 / 600 | 1.0625rem, line-height 1.65 |
| Eyebrows, labels, chips, buttons, bar text | Antonio 700 | uppercase, tracking .09em to .14em |

### Headline rule: one italic word

Every headline italicizes exactly **one** word in Libre Caslon Text italic,
in the scope's `--strong` color: red `#B31A1B` on white and warm grounds,
white on charcoal and teal grounds, where it also carries a 2 px red
underline. The headline ends in a period (or a question mark). A short red
rule or tick sits with the eyebrow, the signature detail of entegris.com
headings.

The earlier Open Sans semi-condensed setting is retired; do not mix the two.

---

## 3. Theme scopes

Components read scope variables only (`--tx`, `--tx2`, `--tx3`, `--eyebrow`,
`--link`, `--strong`, `--focus`, `--btn-bg`, `--btn-tx`, `--btn-hv`,
`--card`, `--card2`, `--bd`, `--acc`). Never write a raw brand token into a
component.

| Scope | Ground | Text | Secondary | Eyebrow | Link | Focus | Button |
|---|---|---|---|---|---|---|---|
| `.th-light` | `#FFFFFF` | `#393630` | `#72706D` | `#B31A1B` | `#2A6A83` | `#2A6A83` | charcoal fill, white text; hover red |
| `.th-warm` | `#F7F5F5` | `#393630` | `#72706D` | `#B31A1B` | `#2A6A83` | `#2A6A83` | same as light |
| `.th-dark` | `#393630` | `#FFFFFF` | `#ECE9E7` | `#ECE9E7` | `#FFFFFF` underlined | `#FFFFFF` | white fill, charcoal text; hover `#ECE9E7` |
| `.th-teal` | `#2A6A83` | `#FFFFFF` | `#ECE9E7` | `#FFFFFF` | `#FFFFFF` underlined | `#FFFFFF` | white fill, teal text |

The VU "dark" sections (hero, mission, closing) map to `.th-dark` charcoal;
the VU cream sections map to `.th-warm`. Use `.th-teal` sparingly, for one
band per course (the "why this matters" section), as entegris.com does with
its teal bands.

---

## 4. Shape, line, motif

- **Corners:** square. Site buttons use `border-radius:0` (primary) or 2px.
  Course `--r: 2px`.
- **Buttons:** primary is a solid charcoal block with white uppercase
  condensed label; outline buttons get a teal fill on hover (`#2A6A83`), as
  on the site.
- **Rules:** 1px `#E8E8E8` hairlines; the short red heading rule; 3px red
  left border on "The idea" and evidence blocks.
- **Motif:** the interlocking rings of the logo and the thin red circle
  outlines of the site hero (`.hero-main .circle { border:1px solid #B31A1B }`).
  Courses draw them as SVG outline rings on hero and closing grounds, at low
  opacity, decorative and `aria-hidden`.
- **Imagery:** the site leads with technical photography (wafers, fabs,
  labs). Courses without licensed photography use the ring motif or the
  generative network-wave from the Great Leader Profile course. Never stock
  people photos with fake names.
- **Motion:** at or under 400ms, `cubic-bezier(.4,0,.2,1)`, all of it off
  under `prefers-reduced-motion`.

---

## 5. Logo

- File: `assets/entegris-logo.png` (full color: warm grey wordmark, red rings).
  Use on white or `#F7F5F5` only.
- On charcoal or teal grounds use the one-color white reversal
  (`assets/entegris-logo-white.png`, generated from the master by recoloring
  every opaque pixel to white). Never place the full-color logo on a dark
  ground.
- Minimum height 36px on screen; clear space equal to the ring height.
- Alt text: "Entegris".

---

## 6. Voice

What the company says about itself (verbatim, corporate overview page):

- Purpose line: **"Enabling the Technologies that Transform the World"**
- Positioning: **"At Entegris, we are the Science of Innovation."**
- Banner: **"Delivering Innovative Science-Based Solutions"**
- How it works: "Through the power of our award-winning solutions, our strong
  employee culture and our technology expertise, we provide customers with
  innovative, science based solutions to their toughest technology challenges."
- Core competencies: Materials Science and Analytics, Advanced Materials,
  Microcontamination Control, **Manufacturing Excellence** ("Ultraclean
  component and materials manufacturing", "Leading-edge quality control with
  integrated SPC", "Broad global manufacturing footprint").
- Facts as stated: founded 1966; about 9,000 employees; global headquarters
  Billerica, MA; about 4,400 active patents; celebrated 60 years in business
  in September 2026.

Internal culture language (from the Great Leader Profile course in this repo):
the seven GLP characteristics and the **PACE** values-driven culture.

Tone for courses:

- Plain, precise, practical. Science-and-manufacturing literate, never
  jargon for its own sake. Explain every term the first time and put it in
  the glossary.
- Safety and quality are non-negotiable and named as such whenever a course
  talks about speed, testing, or change.
- Second person, active voice, warm and direct. The reader is a working
  professional with real experience; respect it (adult learning).
- No em or en dashes anywhere. No marketing filler, no "not X, but Y"
  constructions, no rule-of-three padding, no hype words (crucial, pivotal,
  robust, seamless, delve, landscape, foster as filler).
- Unnamed people in scenarios are they/them.
- Every claim drawn from a source carries a numbered citation to the
  Sources page: internal documents by title and slide or page, research by
  author, year, and link.

---

## 7. CSS token block (copy into a course)

```css
:root{
  --eg-charcoal:#393630; --eg-teal:#2A6A83; --eg-teal-deep:#1F5266;
  --eg-red:#B31A1B; --eg-red-deep:#870608; --eg-white:#FFFFFF;
  --eg-warm-50:#F7F5F5; --eg-warm-75:#F5F1EB; --eg-warm-100:#ECE9E7;
  --eg-rule:#E8E8E8; --eg-stone:#BFB6AF; --eg-grey-600:#72706D;
  --r:2px; --ease:cubic-bezier(.4,0,.2,1);
  --sans:'Open Sans',system-ui,-apple-system,'Segoe UI',Arial,sans-serif;
  --head:'Roboto Condensed','Arial Narrow',Arial,sans-serif;
  --label:'Roboto Condensed','Arial Narrow',Arial,sans-serif;
}
.th-light{ background:#FFFFFF; --tx:#393630; --tx2:#4F4B45; --tx3:#72706D; --bd:#E8E8E8;
  --card:#FFFFFF; --card2:#F7F5F5; --eyebrow:#B31A1B; --link:#2A6A83; --strong:#B31A1B;
  --focus:#2A6A83; --acc:#B31A1B; --btn-bg:#393630; --btn-tx:#FFFFFF; --btn-hv:#B31A1B; }
.th-warm{ background:#F7F5F5; /* same vars as light */ --card:#FFFFFF; --card2:#FFFFFF; }
.th-dark{ background:#393630; --tx:#FFFFFF; --tx2:#ECE9E7; --tx3:#BFB6AF; --bd:rgba(255,255,255,.18);
  --card:#433F39; --card2:#4A463F; --eyebrow:#ECE9E7; --link:#FFFFFF; --strong:#FFFFFF;
  --focus:#FFFFFF; --acc:#B31A1B; --btn-bg:#FFFFFF; --btn-tx:#393630; --btn-hv:#ECE9E7; }
.th-teal{ background:#2A6A83; --tx:#FFFFFF; --tx2:#FFFFFF; --tx3:#ECE9E7; --bd:rgba(255,255,255,.28);
  --card:#245D73; --card2:#20546A; --eyebrow:#FFFFFF; --link:#FFFFFF; --strong:#FFFFFF;
  --focus:#FFFFFF; --acc:#FFFFFF; --btn-bg:#FFFFFF; --btn-tx:#2A6A83; --btn-hv:#ECE9E7; }
```

`--tx2:#4F4B45` is a darker step of charcoal (8.66:1 on white, 7.97:1 on
`#F7F5F5`) for long secondary copy; `#72706D` is reserved for short meta
lines. Card fills on dark scopes are lifts of the ground (`#433F39`, `#4A463F`; white 10.45 and 9.38, `#ECE9E7` 8.65 and 7.76, `#BFB6AF` 5.24 and 4.70). Card fills on teal are deeper teals (`#245D73`, `#20546A`; white 7.27 and 8.28, `#ECE9E7` 6.02 and 6.85). Lighter teal tints fail with `#ECE9E7` text, so never lift a teal card.
