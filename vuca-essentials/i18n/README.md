# Languages

English is the source. Each other language is one file here, `<lang>.json`
(`zh-CN.json`, `fr.json`, ...). `python3 build.py` writes `<lang>.html` beside
`index.html` and puts a language picker in the top bar of every page. Nothing
runs after the build: a language is plain files.

    python3 i18n.py extract        # rewrite source.json after the English changes
    python3 i18n.py check fr       # what fr.json is missing, has too much of, or has broken
    python3 build.py               # all pages

## The language file

```json
{
 "_lang": "fr", "_name": "Français", "_short": "FR",
 "page":     { "0a4470d6": "Aller au contenu", ... },
 "settings": { "6da13add": "Source", ... },
 "js":       { "Done": "Terminé", " of ": " sur ", ... },
 "css":      { ": off": " : non", ": on": " : oui" }
}
```

- `_lang` is the HTML language code and the file name. `_name` is what the
  picker lists, written in that language. `_short` is the few letters on the
  picker button. `"_dir": "rtl"` marks a right-to-left language.
- `page` and `settings`: every id in `source.json` needs a translation. The
  id is fixed by the English text, so when a sentence changes in English its
  id changes and the build stops until the new one is translated.
- `js`: keys are English string literals from `src/app.js` and `src/pager.js`,
  exactly as written between the quotes, spaces included. Use the same keys
  as `zh-CN.json`. A key that is not listed stays in English.
- `css`: the two words the stylesheet prints after the Captions button.

## Rules for a translation

1. Keep every tag, attribute, `{{token}}` and `&entity;` of the English
   string. Move them with the words they wrap. `check` compares them.
2. Plain, warm, professional. Short sentences a team leader can read on a
   phone. No en or em dashes, no italics, no exclamation unless the English
   has one. Address the learner directly.
3. Keep one word for one idea on every page. Fix the glossary first: the
   four conditions (volatility, uncertainty, complexity, ambiguity), the four
   responses (stabilize, explore, simplify, test), the three moves (ask,
   match, tell), team leader, huddle, team update, checkpoint, escalate,
   second shift, line 3, rush order.
4. Leave in English: Entegris, VUCA, GLP, SPC, Outlook, PDF, WCAG, the names
   of the Great Leader Profile and its four characteristics (a translation in
   brackets after each name is fine), book and article titles and authors in
   the source list, "the Science of Innovation".
5. People in the course are fictional. Names may be written in the local
   script. Keep Dana, Luis and Keisha as they are: the simulation shows them.
6. Do not say "English audio" anywhere: every video is dubbed. The only note
   that stays is one sentence at the end of the simulation paragraph saying
   the simulation is in English for now.
7. Write it the way a trainer in that country would write it, not the way the
   English is built. Each language is reviewed twice by a native editor: an
   edit for naturalness, then a blind back-translation into English compared
   with the source, a fresh read and a term sweep. A language is published
   only when the second review ends "ready".

## Pieces of sentences in `js`

The scripts build some sentences from pieces around a number or a name. Each
piece is its own key, and a key is swapped everywhere it appears, so translate
a piece so that it reads well in all of these:

| English on screen | Pieces (keys) |
|---|---|
| `3 of 6 sections complete.` | number, `" of "`, number, `" sections complete."` |
| `Ask: the four conditions marked done. 1 of 6 sections complete.` | section name, `" marked done. "` or `" marked not done. "`, then as above |
| `2 of 6 answered` / `5 of 6 correct · target met` / `· target is 5, try again` | `" of "`, `" answered"`, `" correct"`, `" · target met"`, `" · target is "`, `", try again"` |
| `Event 2 of 4. That was the last one.` | step word (`"Event"`), `" of "`, `". That was the last one."` |
| button `Next event` | `"Next "` + the step word in lower case |
| `Not quite` The better answer is **Explore**. reason | `'<span class="no-t">Not quite</span>The better answer is <b>'`, answer, `"</b>. "` (not a key: stays) |
| `4 of 5 elements in place. Your message covers all five.` | number, `" of 5 elements in place."`, `" Your message covers all five."` |
| read-aloud update | `"Here’s where we are. "`, `"What we don’t know yet: "`, `"Our priority right now: "`, `"Next: "`, `"I’ll update you "`, each followed by what the learner typed |
| `Answer all five first: 2 left.` | `"Answer all "`, `"five"`, `" first: "`, number, `" left."` |
| `Close. Four correct meets the objectives.` | `"Close. "`, `"Four"`, `" correct meets the objectives."` |
| `Answer all five questions and select Check my answers. ...` | `"<p>Answer all "`, `"five"`, `" questions and select Check my answers. Your score appears here.</p>"` |
| `To review: Q2 (01 Ask); Q4 (02 Match). Feedback is under ...` | `"<p>To review: "`, list (built per language by `CODE_WORDS` in `build.py`), `". Feedback is under each question; ...</p>"` |
| copied feedback | course name, `" feedback\nUsefulness: "`, `4`, `" of 5"` or `"not rated"`, `"\nComment: "`, text or `"(none)"`, `"\nKnowledge check: "`, `4/5` |
| `Printed 12/17/2026. Nothing on this page ...` | `"Printed "`, date, `". Nothing on this page was stored or sent; ..."` |
| printed result `4 of 5 correct (objectives met).` | `" of "`, `" correct"`, `" (objectives met)."` |
| `Your run: 82 of 100, line 3 back in control. Run it again ...` | `"<b>Your run: "`, `" of 100</b>, "`, outcome, `". Run it again anytime, ..."` |
| `Narration · Welcome` | `"Narration · "` + page name |
| `Outlook opened in a new tab with the day 14 refresher. Check it ...` | `"Outlook opened in a new tab with the "`, then `"day "`, number, `" refresher"` or `"day 7 check-in, with your action in it"`, then `". Check it there, ..."` |
| `Saved to your course summary (2 of 3 answered). Select Next ...` | `"Saved to your course summary ("`, `" of "`, `" answered). Select Next when ..."` |
| `You changed an answer. Select Save my plan again.` | `"You changed an answer. Select "`, button label, `" again."` |
| page label `Ask: Sort the shop floor (page 2 of 3)` | `" (page "`, `" of "` |

In the keys, `\n` is written as backslash and n, as in the script. In a
translation, write a real line break (`\n` in JSON).

## Videos

Each language has its own ten videos in `assets/video/<lang>/`, under the same
file names as the English ones: the dubbed `.mp4`, its poster `.jpg` and its
captions `.vtt`. The build points a language page at them when they exist and
falls back to the English file when they do not.

- The captions are the voice script, one cue per line spoken. Captions and the
  transcript on the page must match word for word.
- `i18n/video/source.json` lists the words shown inside the videos (labels,
  step names, the overview's titles). `i18n/video/<lang>.json` holds their
  translations as `{"English": "translation"}`, using the same terms as the
  page. These files are for the video tooling, not the page build.
- A dub is the same picture re-timed, cue by cue, to a voice recorded in that
  language, with the on-screen words replaced. The coach's lips still move in
  English: it is a voice-over, as in dubbed television.
- A dubbed video runs as long as its voice, so its length differs by language.
  The build changes every length the page states ("99 seconds", "28 seconds")
  to that language's video, from `i18n/video/lengths.json`. After adding or
  replacing a video, run `python3 i18n.py lengths` (needs ffprobe), then build.
- The voice recordings, their word timings, the coach clips without labels,
  the overview composition and the scripts that assemble and check the videos
  are in `i18n/video-src/` (see its README). Nothing there is published with
  the course.

## Words the build adds

A few words come from `build.py`, not from the language file: the done
button, the question labels in the knowledge-check review, list and sentence
punctuation (`CODE_WORDS`), bare figures such as `~9,000` (`NUMBERS`), the
date format (the page language) and, for right-to-left languages, the
mirrored stylesheet and arrows. A new language needs a row in `CODE_WORDS`.

## Narration

When a language is recorded, add `"narration": { clip id: text }` with every
id of `narration/scripts.json`, and put the audio in
`assets/audio/narr/<lang>/<id>.mp3`. Until both are complete the Listen button
stays hidden on that language's page.
