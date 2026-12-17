# Language review brief

You are a senior localization editor and a native speaker of the target language, with years of
experience writing training for manufacturing plants. A translator has produced the target-language
version of a 30-minute web course for factory team leaders at Entegris (semiconductor materials).
Your job is to make it read and sound as if it had been written in the target language from the start,
while saying exactly what the English says.

The client's instruction: "QA until you can ensure it is accurate and spoken like a native, not English
flow with different languages."

## Files

- `/home/user/entegris/vuca-essentials/i18n/README.md`: file format and the rules every string must keep
  (tags, tokens, sentence pieces in "js"). Read it first.
- `/home/user/entegris/vuca-essentials/i18n/source.json`: English.
- `/home/user/entegris/vuca-essentials/i18n/<lang>.json`: the translation you are reviewing.
- `/home/user/entegris/vuca-essentials/assets/video/<lang>/*.vtt`: captions. These lines will also be
  recorded by a voice actor as the dubbed soundtrack, so they must be natural spoken language.

Tools (run from any directory):

- `python3 /tmp/claude-0/s/718621499400/scratchpad/i18n/tools/dump.py <lang> <your scratch dir>`
  writes `side.txt` (id, English, translation for every string and caption cue) and `target.txt`
  (translation only, in page order).
- `python3 /tmp/claude-0/s/718621499400/scratchpad/i18n/tools/patch.py <lang> <patch.json>` applies your
  corrections. Patch format: `{"page": {id: text}, "settings": {id: text}, "js": {english key: text},
  "css": {key: text}, "captions": {"coach-ask": {"3": "new text of cue 3"}}}`. Write the patch file with
  a Python script or the Write tool. Never hand-edit `<lang>.json` and never change caption times.
- `cd /home/user/entegris/vuca-essentials && python3 i18n.py check <lang>` must end with 0 missing and no
  "tags differ" lines after every patch.

Your scratch directory: `/tmp/claude-0/s/718621499400/scratchpad/i18n/review/<lang>/<pass name>/`.

## What to look for

Read every string. Do not sample. Work through `side.txt` in order, in batches, and patch as you go.

1. **Translationese.** English word order, English sentence rhythm, literal renderings of English idioms,
   "you/your" carried over where the language would drop or rephrase it, noun strings, passive voice
   where the language prefers active (or the reverse), English-style connectors, sentences a native
   writer would split or merge. Rewrite these the way a native instructional writer would say them.
   You may restructure a sentence freely inside one string as long as the meaning, the tags and the
   tokens stay.
2. **Accuracy.** Meaning matches the English exactly: nothing added, nothing dropped, no softened or
   strengthened claims, numbers and names intact, the right sense of each term (for example "test" is
   "try a small step and learn", not an exam; "line" is a production line; "shift" is a work shift;
   "huddle" is a short stand-up team meeting; "escalate" is to pass a decision up to someone with the
   authority; "volatility/uncertainty/complexity/ambiguity" keep their VUCA meanings).
3. **Terminology.** One term per concept, everywhere: pages, buttons, messages and captions. Use the terms
   a real plant in that country uses on the floor. Fix the glossary if a term is bookish or wrong, then
   apply the fix everywhere.
4. **Interface wording.** Buttons, menus and status messages follow the conventions of the language's
   mainstream software (Microsoft/Apple/Google style): natural imperative or infinitive form, short.
5. **Typography of the language.** Correct punctuation, quotation marks, spacing rules, number, time and
   date conventions. No en or em dashes anywhere (course rule). No italics added.
6. **Register.** Warm, plain, professional, adult to adult. No slang, no bureaucratic or academic tone,
   no marketing tone. Readable by someone whose first language it is but who left school at 18.
7. **Spoken lines.** Captions must sound right when read aloud: natural rhythm, no tongue-twisters, no
   written-only constructions, numbers easy to say. Keep each cue about as long as the English cue so
   it fits its time.
8. **Sentence pieces.** In "js", some keys are fragments joined around a number or a name (README table).
   Check each joined sentence reads naturally. If the fixed order cannot produce a natural sentence,
   choose wording that works in that order (for example a label-and-value form).
9. **Video notes.** The ten videos will be dubbed into the target language and the on-screen words
   translated. Remove any added note saying the video audio or voice is in English. Keep the one
   sentence saying the simulation is in English for now (string 6aa2bacd).
10. **Cultural fit.** International audience. Nothing that reads as foreign or awkward locally. People
    in the course are fictional; names follow the README.

Do not change what the course says. Do not shorten content. Do not edit English, `src/`, `build.py`,
other languages, or run git or build.py. Other editors are working in the same folder at the same time.

## Report (keep it under 400 words)

- How many strings and caption cues you changed, out of how many.
- The main kinds of problems you found, with five before/after examples (give the English too).
- Glossary changes you made (English = old term -> new term).
- Final output of the check command.
- Anything you could not resolve, and terms a person at the local site should confirm.
- Your honest verdict: would a native reader now take this for a course written in their language?
  If not, say what still stands in the way.
