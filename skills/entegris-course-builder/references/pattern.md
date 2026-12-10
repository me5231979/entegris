# Page architecture and interaction vocabulary

## Section spine (in page order)

| # | Section | Element | Pager key | Notes |
|---|---|---|---|---|
| | Cover | `section.cover` | `cover` | Motion Sites cover; the only `h1` |
| | Welcome | `section.hero.th-light` | `home` | plain h2, five Bloom objectives (`ul.outcomes`), length line, Start and Skip to quiz, how-to-move list |
| | Belief | `#start.manifesto.th-warm` + `.topics` marquee | `belief` | One creed sentence, cited |
| | Why this matters at Entegris | `#why.th-teal` | `why` | Company facts (cited to entegris.com) and the link to related Entegris courses (GLP for leader courses) |
| | How it works | `#how` | `how` | Four Kolb stops with minutes; adult-learning callout |
| 01 to 08 | Teaching sections | `section#<key>` with `.wrap` children | `<key>` | Each split into pages at `data-pg` markers; each ends with `.mark-done` and a `.bridge` |
| | Knowledge check | `#quiz` | `quiz` | Ten scenario questions over two pages, pass at 8, then score page with L1 rating |
| | Summary | `#summary.th-dark` | `summary` | Recap grid, one quoted source line |
| | Action plan | `#nextstep` | `nextstep` | Workbook prompts as `textarea[data-plan]`, print to PDF |
| | Sources and glossary | `#resources` | `resources` | `li#src-N` entries with "Used for:" lines; plain-language glossary |
| | Wrap-up | `section.cta.th-dark` + footer | `end` | Close lines, print summary, reset progress |

Tracked sections (the dots and Mark done) are the numbered teaching sections
plus quiz, action plan and sources. List them in `build.py` `TRACKED`.

## Section head

```html
<div class="sec-head">
  <span class="you-are">You are here: section 03 of 09, how you lead when work gets unpredictable.</span>
  <span class="eyebrow"><span class="tick" aria-hidden="true"></span><span class="mono">Know your pattern / 03</span></span>
  <h2>How do you lead under <em>pressure</em>?</h2>
  <p>Lead in second person, one or two sentences, cited where it draws on a source.{{c:1}}</p>
</div>
```

A new page starts at any direct child of `.wrap` carrying `data-pg="Label"`.

## Module head

`.module > .module-head` with `.mno` ("Module B · Objective 2"), an `h3` with
a plain headline, a sentence that starts "In this activity, you will...", and
`.lframe` chips (You'll do, Target, Time). Optional `.idea` callout
("The idea") and `.evidence` (quoted source).

## Interaction vocabulary (all wired in `app.js`)

| Pattern | Markup contract | Behavior |
|---|---|---|
| Flip card | `button.flip-btn[aria-expanded]` with front and back | Toggles `aria-expanded` and `.flipped` |
| Classify drill | `.drill[data-drill][data-opts="v:Label|u:Label"][data-target="7"]`, items `.drill-item[data-answer][data-why]` with `.drill-q`, empty `.opts`, `.fb` | Builds option buttons (`aria-pressed`), feedback "Correct" or "Not quite. The better answer is X", running score, target check, `drill:change` event |
| Single pick | `.pick[data-pick]` with `.opts` buttons carrying `data-ok` and `data-fb`; `data-open` for no right answer | Feedback in words |
| Sequencer | `[data-seq][data-order="a,b,c"]` with `ol.seq li[data-k] .st`, `[data-seq-check]`, `.fb`, `[data-seq-live]` | Drag by a grip handle (pointer events on `document`, so moving the row mid-drag keeps tracking; `touch-action:none` on the grip only, so the page still scrolls) plus a number `select` per row labeled "Rank for <item>". Each number is used once: picking a taken number swaps the two rows. Focus stays on the select, live announcement names both moves. `makeSeq(...).lock()` freezes it |
| Simulator | The island game (`#isle`): brief card with `#isleNext`, ranked `ol.seq#isleList`, and `.isle-foot` with `#isleNext2` under the list | Rank, receive a change, re-rank, summary of moves. The bottom Lock in locks the round, scrolls the brief into view and focuses `#isleTitle` (`tabindex=-1`); it hides when the game ends. Template for any "conditions keep changing" exercise |
| Save answers | After a group of `textarea[data-keep]`: `.save-row > button.save-ans[data-label] + p.save-st[role=status]`; in the action plan the button sits in `.btn-row` and the status follows it | Confirms the answers are in the course summary and says to select Next; empty group gets "Type at least one answer first."; editing resets it. Writes nothing to storage |
| Self-rating | `fieldset.rate[data-k]` with empty `.scale`, `#saShow` | Radios 1 to 5 with words, profile bars, strongest and weakest, tips |
| Tabs and diagnosis | `[role=tablist]` tabs, `.tabpanel[data-diag]` with empty `fieldset.checks`, `[data-diag-check]`, `.fb`, hidden `.reveal-box` | Arrow, Home, End keys; feedback on main condition; reveal of expert moves |
| Builder | `#msg` textareas `[data-msg]`, `#msgCheck li[data-c]`, `#msgPreview` | Live checklist (in words), preview, polite count announcement |
| Quiz | `fieldset.qz[data-ok][data-why]` radios, `#quizSubmit`, `#quizReset`, `#quizScore` | Needs all answers, per-question feedback, score with what to revisit, focus to score |
| L1 rating | `#rating` (empty), `#fbText`, `#fbCopy` | Copies a feedback text block for the post-course survey; nothing is sent |
| Print summary | `.print-btn`, optional `template#printTpl` | Fills the template's `[data-ps]` slots (or builds a plain list) in `#printSummary` from the learner's own entries with `textContent`, waits for its pictures, then prints |
| Calendar | `[data-cal]`, `[data-ics="all"]`, `#icsSt` | Add to Outlook opens a filled-in entry in a new tab and reports it in the status line; the file link downloads every entry |
| Narration | `#narBtn` in `.bb-ctl`, `section#narPanel.nar` before the bar | Optional; see `narration.md` |
| Ask the course | `#askBtn` in `.bb-ctl`, `dialog#askDlg.askdlg` | Optional; see `chat.md` |

## Progress and privacy contract

- `localStorage` keys `<prefix>page` and `<prefix>done-<key>` only.
- Typed text is never stored or sent; it lives in the tab until printed. Save buttons
  confirm it is in the summary; they do not write it anywhere.
- Add a `data-keep` key to the summary list in `buildPrint()` for every new
  reflection box, so Save is true when it says the answers are in the summary.
- Say so in the progress panel and footer; reset clears everything.
- No analytics, no third-party requests at runtime.
