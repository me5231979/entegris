# Ask the course: an offline chat helper

Optional. A chat panel that answers learner questions using only the course.
It needs no AI service and makes no network calls, so it works in an LMS, on
GitHub Pages, or offline, and nothing the learner types leaves the page. The
reference build is `vuca/` (`chat/qa.json`, the last block of `src/app.js`).

What it can and can't do: it finds and shows what the course already says.
It does not reason, summarize, or write new sentences. Say so in the panel
("Answers come only from this course. No AI service...") and in the "who are
you" answer.

## The answer chain

1. **Written answers** (`chat/qa.json`). Each entry:
   ```json
   { "id": "stabilize",
     "q": ["how do i stabilize", "what does stabilize mean", "..."],
     "k": "extra keywords that should point here",
     "a": "The answer. Lines starting \"- \" render as a list.",
     "p": "respond-2",
     "next": ["checkpoint", "update"],
     "req": ["optional: at least one of these words must be in the question"] }
   ```
   `p` is the page id (`<section>-<n>`) for "Go to this page"; `next` are
   follow-up questions shown as chips (their first phrasing is the label, so
   write it as a natural question).
2. **Course passages.** If no written answer fits, search the page text and
   quote the closest one or two passages with their page.
3. **Did you mean.** If unsure, offer up to three questions as chips.
4. **Not in this course.** Say so plainly and suggest topics.

## Writing the answers

- Every answer comes from the course text. Don't add facts, numbers, or
  advice the course doesn't contain.
- Cover, in this order: each condition or concept (what is X), each method
  (how do I X), the differences learners mix up, situations in the learner's
  own words ("the schedule keeps changing") mapped to a diagnosis and the
  course's response, course logistics (length, saving, scoring, privacy),
  glossary terms, and small talk (hello, thanks, who are you, help).
- 6 to 10 phrasings per entry, in the words a team leader would use, plus
  keywords. Situation entries need the most phrasings.
- Practice and quiz answers: don't reveal them. Have a `quiz-answers` entry
  with `req` words (quiz, question, correct, answer key...) that declines and
  offers to explain the topic instead. Leave practice-item answers out of the
  written answers too.
- Safety: an entry for "should I stop the line / someone could get hurt"
  that points to site procedures and escalation and makes no call itself.
- The same copy rules as the page: no em or en dashes, no filler.
- "What's this page about?" (`this-page`) reads the narration script for the
  current page, so it needs no answer text.

## Matching (in `app.js`)

- Tokenize: lowercase, fold curly quotes, map numbers to words, apply
  synonyms (volatile to volatility, SOP to procedure, hot to rush, try to
  test...), drop stop words and single letters, light suffix stemming
  (min stem 3).
- Spelling correction only for words of 7 letters or more not in the
  vocabulary (edit distance 1, or 2 from 9 letters), so real short words
  like "simple" aren't "corrected".
- BM25 over the written answers (phrasings plus keywords) and over the
  passages. Coverage = share of the question's weight that matched; words
  the course never uses count at the average weight, so off-topic questions
  fall through.
- Decide: answer when coverage is 0.6 or more, or 0.5 with at least two
  matched words; quote passages at 0.6 with at least two matched words;
  otherwise Did you mean (coverage 0.3 or more); otherwise not found. A
  small tie-break favors answers for the page the learner is on.
- Passages: block elements of each page; flip cards as one passage each
  (title, definition, back); skip quiz pages, the cover, buttons, answer
  options, feedback, practice items (`.drill-item`, `.pick`, `[data-k]`,
  `[data-c]`), screen-reader-only text, and anything marked
  `data-chat-skip`.

## UI contract

- **Ask** in the bottom bar (`#askBtn`, `aria-haspopup="dialog"`,
  `aria-expanded`), icon only on phones.
- `<dialog id="askDlg">` opened with `showModal()`: a side panel on
  desktop, full screen on phones. Title is a `p` (not a course headline),
  with a description that says where answers come from and that nothing is
  sent or saved.
- The log is `role="log"`, `aria-live="polite"`; each message has a
  screen-reader prefix ("You asked:", "Course helper:").
- Focus goes to the text box on open and stays there after each answer.
  Escape or Close returns focus to Ask. "Go to this page" closes the panel,
  turns to the page, and focuses it. The page-turn arrow keys are ignored
  while any dialog is open.
- Opening the panel pauses narration.
- Render answers with `textContent` only, never `innerHTML` from data.
- Nothing stored: the conversation lives in memory for the visit.

## Build

`build.py` injects `chat/qa.json` as `window.COURSE_QA` (escape `</`) and
fails if any `p` isn't a real page id or any `next` isn't a real entry.

## Checks

1. `tools/chat-eval.js <url> chat/eval.json`: a question set with accepted
   answers. Keep two groups: `tuned` (questions you adjusted the data for)
   and `fresh` (written afterwards and not tuned on). Report both; the fresh
   group is the honest accuracy figure. The tool exits 1 when a tuned
   question gets a wrong confident answer.
2. Include off-topic questions (weather, taxes, "the volatility of our
   stock"). None should get a real answer.
3. Playwright at 1440, 375 and 320: open, chips, typed question, Go to this
   page, Escape and focus return, arrow keys blocked, no bar overflow, no new
   localStorage keys, console clean.
4. axe on the open dialog: 0 serious or critical.
