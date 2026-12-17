# Second review: blind accuracy check, fresh native read, on-screen video words

Read `/tmp/claude-0/s/718621499400/scratchpad/i18n/REVIEW.md` first: the files, the tools, the rules and the
"What to look for" list all apply here too. A translator and then a first native editor have already
worked on this language. You are a different native-speaking editor seeing it fresh. Do not assume the
earlier passes were right. Your scratch directory is the pass name you were given.

Do these four jobs in order.

## 1. Blind back-translation (accuracy)

Run `dump.py`. Open ONLY `target.txt` (the translation without the English). For every line, write a
plain, literal English back-translation into `back.txt` in your scratch directory, one line per entry,
keeping the `[id]` prefix. Do not look at `side.txt` or `source.json` while you do this, so that your
back-translation shows what the translation really says, not what it was meant to say.

Then compare `back.txt` with the English (`side.txt`). List every entry where the meaning differs:
something added, dropped, softened, strengthened, a wrong sense of a word, a wrong number, a
mismatched term. Fix each one with `patch.py`.

## 2. Fresh native read (naturalness)

Re-dump, then read `target.txt` top to bottom the way a learner would, with the English closed.
Mark every sentence that still sounds translated, stiff, bookish, or like English with local words:
anything you would not expect from a good native instructional writer. Rewrite those. Then check the
captions once more by reading each video's lines aloud in your head as one continuous speech: they
will be recorded by a native voice actor and must flow as natural speech from one cue to the next.

## 3. Consistency sweep

Check that each key term has exactly one rendering across pages, buttons, messages and captions
(the four conditions, the four responses, the three moves, team leader, huddle, update, checkpoint,
escalate, shift, line, action plan, knowledge check). Use grep on `<lang>.json` and the caption
files. Fix stragglers.

## 4. On-screen video words

Translate `/home/user/entegris/vuca-essentials/i18n/video/source.json` (read its `_note`). Write
`/home/user/entegris/vuca-essentials/i18n/video/<lang>.json` as one flat JSON object
`{"English string": "translation", ...}` holding every string of both lists (`overview` and `coach`).
Use exactly the terms of the course and captions. These appear as large on-screen words, so keep them
as short as the English. Upper-case kicker lines such as "TEAM LEADER" or "1 OF 5": use the natural
form for the language (upper case only if the script has it and the language would use it there).
Build the file with a Python script that reads the keys from source.json so that no key is mistyped.

## Finish

Run `python3 i18n.py check <lang>` (0 missing, no "tags differ"). Report as REVIEW.md asks, and add:

- how many meaning differences the blind back-translation found (and the five most serious, with the
  English, the old translation and your fix),
- how many sentences you rewrote for naturalness in this pass,
- a clear statement: "ready" (a native reader would take it for a course written in their language,
  and you found only a handful of small things in this pass) or "needs another pass" (you were still
  finding many problems, say roughly how many per hundred strings).
