# The Entegris course design (from VUCA for Team Leaders)

VUCA for Team Leaders is the finished, learner-tested Entegris course. Its
design is the house design: every new Entegris course starts from it and
looks like it. `template/` is a copy of its source, and `screens/` shows it
at desktop and phone sizes. This file explains the screen, the components,
and the rules behind them. Several rules came from learners using the
course on their phones; each says why, so you can apply it to a component
that VUCA does not have.

Read `look.md` for colors, type and motion, and `pattern.md` for the section
spine and markup contracts. This file is about how the screen is put
together and how it behaves.

## Contents

1. What it looks like (screens)
2. The screen: three fixed layers
3. Layout rules learned from learners
4. Component catalog
5. Optional layers: narration, Ask, simulation
6. Breakpoints and phone checks
7. Starting a new course from the design

## 1. What it looks like

Look at these before you design anything. They are the target.

| File | Shows |
|---|---|
| `screens/desktop-cover.jpg` | Motion Sites cover: smoke video, red and white rings, condensed headline, caps eyebrow (this screenshot predates the December 2026 type change), VUCA letter row, red primary button, Pause motion |
| `screens/desktop-activity.jpg` | A teaching page: Module label, headline, lead, `.lframe` chips, a classify drill in a white card on the warm ground |
| `screens/desktop-island-narration.jpg` | The island game with the narration strip docked above the bottom bar |
| `screens/desktop-ask.jpg` | The Ask the course drawer with an answer, its source page, and suggestion chips |
| `screens/mobile-ranking.jpg` | Ranked list on a phone: grip, number picker, item, one line per row |
| `screens/mobile-save.jpg` | Reflection prompts with the Save my answers confirmation |

## 2. The screen: three fixed layers

```
┌ header.nav (fixed, white, 6px teal top rule) ─────────────────────────┐
│ logo | course name / subtitle      section links   [Knowledge check] [Progress n/9] │
├───────────────────────────────────────────────────────────────────────┤
│ main#main (fixed between nav and bar; one article.page visible)        │
│   the page scrolls inside itself; "Scroll for more" chip when it overflows │
├ #narPanel (only while Listen is on; docked, full width) ──────────────┤
├ .book-bar (fixed, charcoal, 3px red top rule) ────────────────────────┤
│ SECTION LABEL [✓ Mark done]     ○ ○ ● ○ ○ dots     [Ask] [Listen] 6/33 [<] [>] │
└───────────────────────────────────────────────────────────────────────┘
```

- `html.paged` sets `--nav-h` (90px, 74px under 640px) and `--bar-h` (64px,
  58px under 640px). `main#main` is `position:fixed; top:var(--nav-h);
  bottom:var(--bar-h)`. Anything else that docks changes these edges; it
  never floats over `main`.
- On phones the nav collapses to logo, progress count and a menu button; the
  bar hides the dots, and Ask, Listen and Mark done become icon buttons whose
  names stay available to screen readers.
- Dialogs (`<dialog>` with `showModal()`) are the only things allowed to
  cover the page: the Ask drawer, the simulation, the progress panel. They
  trap focus, close on Escape, and return focus to the opener. The pager's
  arrow keys stand down while any `dialog[open]` exists.

## 3. Layout rules learned from learners

**Nothing floats over the content.** A narration box in the corner hid the
activity the narration was describing, and a learner asked to hear it
"while I see the screen". Anything persistent docks at an edge and moves
`main`'s edge by its own height (`fit()` writes `--nar-h`; CSS sets
`html.paged.nar-on main#main{ bottom:calc(var(--bar-h) + var(--nar-h)) }`).
Optional detail, such as the transcript, starts collapsed behind a toggle.
The same goes for video: the browser's own controls left a play/pause
overlay on the picture that a learner had to click away, so sim clips use
no `controls` attribute and get a bar under the video instead.

**Every typed answer gets a Save.** A learner typed three reflections and
did not know whether to submit or just move on. Each group of textareas
ends with a Save my answers button (Save my plan for the action plan) and a
`role="status"` line that confirms the answers are in the course summary,
says to select Next, and tells the truth about storage ("stay in this tab
only, so download your summary before you close it"). An empty group gets
"Type at least one answer first." Editing after a save resets the button.
Saving writes nothing to storage, so the privacy promise holds.

**Put the action at both ends of anything long.** The island game's Lock in
button sat above a twelve-item list, so phone users ranked to the bottom
and had to scroll back up. A long list or form repeats its main action
below it. When the action changes something at the top (new information
for the next round), the bottom button scrolls that area into view and
moves focus to its heading (`tabindex="-1"`). The bottom copy hides when
the activity ends.

**Ranking is drag or number, never arrow buttons.** Up and down arrows made
every row two lines tall on a phone and took eleven taps to move an item
from the bottom to the top. Each row is grip, number picker, label, in one
line. Drag the grip, or pick a number; numbers are unique because picking a
taken number swaps the two rows. Screen readers use the picker.

**Say what to do next, in words, where the eye already is.** Hints sit
directly under the thing they explain (`.hinttxt`), not in a help page.
Feedback names the state ("Correct", "Not quite", "Saved", "Missing") so it
never depends on color.

**A Play button must give something to see and hear.** Four 5 second clips
labelled "no sound" drew "why play and why no sound, it provides no value".
A clip either has a voice (with captions and a "with voice" note) or it is
a picture with no Play button. The same goes for narration: with Listen on,
the page voice stops the moment the learner works on an activity, and the
card or feedback they opened is read instead (`references/narration.md`).

**Cite only what the learner sees.** The Sources page lists a source only
when a page states the fact or idea it supports and carries its marker.
Design-method sources (evaluation levels, objective taxonomies) stay out
of the course. The build fails nothing here, so check it: every source id
has at least one `{{c:N}}` outside the Sources page.

**One course at a time.** A short version never mentions or links to a
longer one unless the client asks for that. Learners are told this is the
course.

**Vary the pictures.** One scene repeated on many pages reads as the same
picture. Change the camera, crop to the detail that matters, or use a
different kind of graphic on some pages.

**Sound stops when the page turns.** Next and Back change the address with
`replaceState`, which fires no `hashchange`, so pause media on the pager's
`course:page` event. Test it by pressing the real Next and Back buttons
while a video plays; a test that changes the URL does not catch this.

**One video, one place.** Do not embed the same video on two pages. A
learner reads the second player as a mistake. Link back to it.

**Check every change on a phone.** Every rule above came from a phone
screenshot. Look at 375px and 320px before calling a change done.

## 4. Component catalog

The markup contracts are in `pattern.md`. This is the visual and behavioral
summary, with where each lives.

| Component | Looks like | Code |
|---|---|---|
| Section head | "You are here" line, red tick and caps eyebrow, Roboto Condensed h2 (no italics), Open Sans lead | `.sec-head` (style.css) |
| Module head | Caps `MODULE B` in red, Roboto Condensed h3, lead, `.lframe` chips (YOU'LL DO, TIME, TIP) | `.module-head`, `.lframe` |
| The idea / evidence | Left-ruled callout; quoted source with `.e-src` | `.concept`, `.evidence` |
| Card shell | White card, 1px rule, square corners, on warm ground | `.shell` |
| Classify drill | Numbered prompt, option buttons in a row, answered count top right | `.drill` + `makeDrill` in app.js |
| Ranked list | Grip, number picker (Roboto Condensed numerals), label, delta ("UP 2") | `ol.seq` + `makeSeq` |
| Change simulator | Brief card (round, title, news callout, progress dashes, Lock in, round log) beside the ranked list; a second Lock in under the list | `.isle` |
| Save row | Ghost button with check icon after saving, status line in bold | `.save-row`, `.save-ans`, `.save-st` |
| Buttons | Primary charcoal (red on the cover), ghost outlined, Roboto Condensed caps, square | `.btn-primary`, `.btn-ghost`, `.btn-sm` |
| Bridge | "Next" label and one plain sentence | `.bridge` |
| Mark done | Bottom-bar toggle, `aria-pressed`, fills white when done | `.bb-done` |
| Scroll chip | "SCROLL FOR MORE" on charcoal, bottom right, hides at the end of the page | pager.js |

## 5. Optional layers

Each switches on when its data exists; `build.py` reports which are on.

| Layer | Data | Look | Reference |
|---|---|---|---|
| Narration | `narration/scripts.json` + `assets/audio/narr/<page-id>.mp3` | Listen button in the bar; a 45px charcoal strip above the bar with a red progress line, label, Pause, Replay, Show text, Stop | `narration.md` |
| Ask the course | `chat/qa.json` | Ask button in the bar; right drawer `min(460px,100vw)` with a charcoal header and red top rule, red-ruled answer cards, a "Go to this page" button, suggestion chips | `chat.md` |
| Live simulation | `sim/build.py` | A launch block on the challenge page; full-screen dialog with a charcoal bar and "Close and return to the course" | `simulation.md` |

`examples/` holds VUCA's versions of these data files as worked examples.
Copy one into place and rewrite it for the new course; never ship VUCA's
answers or scripts in another course.

## 6. Breakpoints and phone checks

| Width | What changes |
|---|---|
| 1180px | Nav section links move into the menu button |
| 1100px | Flip, response and recap grids drop to two columns |
| 960px, 900px | Welcome grid stacks; two-column activities (island, message builder) stack |
| 760px | Bar hides the dots; Mark done, Ask and Listen show icons only (their names stay in `aria-label` or hidden text); narration buttons tighten |
| 640px | Nav and bar heights drop; the nav drops the course title |
| 520px | The simulation dialog hides its title and keeps Close |
| 420px | The narration strip hides its label and keeps the dot and buttons |

The phone check, before every commit: 375px and 320px, no sideways scroll,
no control under 24px (44px for primary actions), nothing covering the page
but a dialog, every action reachable without scrolling back up.

## 7. Starting a new course from the design

1. `cp -r template/ <course>/`. The folder name becomes the docs path.
2. Replace the content in `src/body.html` and the `PLAN` in `src/pager.js`;
   set `TRACKED`, `STORE_PREFIX`, `TITLE`, `DESC` in `build.py`.
3. Keep `style.css` and `app.js` as they are. If a course needs a new
   component, build it from these tokens and rules, add it to this catalog,
   and give it the same keyboard and screen reader care.
4. Replace the cover video with a new Motion Sites cover (`cover.md`).
5. Remove the simulation block from the challenge page unless you build a
   simulation; the build prints a note while the link points nowhere.
6. Run `python3 <course>/build.py`, then the gates.
