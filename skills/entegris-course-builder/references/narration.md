# Facilitator narration

Optional. A voice that sets up each screen the way a facilitator would in the
room: what the learner is looking at, what to do with it, and why it matters.
The reference build is `vuca/` (33 clips, about 13 minutes).

## Script voice

- One clip per page, keyed by the pager's page id (`<section>-<n>`). Store
  them in `narration/scripts.json` as `[{ "id": "...", "text": "..." }]`.
- First person, conversational, addressed to "you". The narrator is a guide
  who walks with the learner, so "Let's", "Here's", "Next" are fine.
- Set up the screen, then hand the work over. Name the controls by their
  exact visible labels ("select Check my answers"). Never name a control that
  is not a button: read the page before writing the line.
- Do not read the page aloud. Add the why, the one thing to notice, and the
  instruction. 40 to 90 words a page; 15 to 30 seconds.
- Open each section by naming it in a sentence ("Section one is Ask.") so
  audio-only listeners keep their place.
- Write every clip as whole spoken sentences, sub clips included. A label
  and a colon ("Stabilize: what changed, the priority, the checkpoint."), a
  one-word opener ("Volatility.") or a question answered by a fragment reads
  fine on screen and sounds like broken English when a voice reads it word
  for word. The page text can stay short; the spoken line cannot.
- Use the contractions a person would say ("it's", "you'll", "don't"), in
  every clip. A course that mixes "I'll" on one page and "It is" on the next
  sounds like two writers.
- The same copy rules as the page: no em or en dashes, no filler, no forced
  triads. Write numbers the way they should be spoken ("twelve", "seven out
  of eight").

## Voice

- Generate with ElevenLabs. If the ElevenLabs account has no credits, use
  Higgsfield's ElevenLabs engine: `generate_audio_batch` with
  `model: text2speech_v2`, `variant: elevenlabs`, `voice_type: preset`, and
  the voice id from `list_voices` (Bella:
  `eba85120-4ed5-5202-a6f6-696e2c6fe2b6`). Set `use_unlim` explicitly.
  About 1.2 credits a clip; at most 8 jobs at once.
- One course, one route. Record every clip of a course (pages, sub clips,
  video voice tracks) with the same provider, model and voice id. A voice
  with the same name on two providers is a different voice to the ear:
  Higgsfield's "Bella" preset and ElevenLabs direct Bella
  (`eleven_v4`, `hpp4J3VqNfWAUOO0d1Us`) do not match, and a learner noticed
  when one page was re-recorded on the other route. If one clip has to be
  redone on a new route, redo them all.
- Median pitch does not tell two similar voices apart (both Bellas sit at
  about 200 to 225 Hz). Only a listen does, so ask the course owner to play
  two pages back to back.

## Encoding

```
ffmpeg -nostdin -i raw.mp3 -af "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,adelay=150,apad=pad_dur=0.4,loudnorm=I=-16:TP=-1.5:LRA=11" -ac 1 -ar 44100 -b:a 64k assets/audio/narr/<id>.mp3
```

Use `-nostdin` inside shell loops, or ffmpeg eats the loop's input.

## Listen UI contract

- A **Listen** toggle button in the bottom bar (`#narBtn`, `aria-pressed`,
  `aria-controls="narPanel"`). Hidden until the script loads.
- A slim strip docked full width above the bar (`section#narPanel`,
  `aria-label="Narration"`): label "Narration · <page label>", Pause/Play,
  Replay, Show/Hide text (`aria-expanded`, collapsed by default), Stop, a
  progress line, and the transcript. Learners asked to see the screen while
  it plays, so the transcript stays one select away and never opens on its own.
- Nothing autoplays. Audio starts only from the learner's Listen click.
- While on, each `course:page` event loads and plays that page's clip.
  Opening a simulation or video pauses it.
- **Sub narration.** The voice never talks over the learner. Any move on an
  activity inside `main` (a click on a button, typing, a drag) pauses the
  page clip. When that move opens something with its own content (a flip
  card, a clip card, the feedback for an answer), that item's clip plays
  instead, and the strip shows its label and transcript. Mark the item with
  `data-nar="<id>"` (and `data-nar-label` for a name; feedback defaults to
  "Feedback"), add `{id, text}` to `scripts.json` and the clip at
  `assets/audio/narr/<id>.mp3`. The activity code calls `narSub(el)`, which
  sends `course:sub`; with no clip for that item the voice just stops.
  Closing a card stops its clip. Turning the page plays the next page clip.
  Do not give sub clips to a scored quiz that shows all its feedback at once.
- Stop returns focus to the Listen button.
- On a load error, append "(audio unavailable, text below)" to the label and
  open the transcript.
- The on/off state is not stored. The privacy promise (named localStorage
  keys only) still holds.
- The strip never overlays content: `fit()` writes its height to `--nar-h`
  and `html.nar-on main#main` moves its bottom edge up by that much. Reduced
  motion stops the playing pulse.

## Build

`build.py` reads `scripts.json`, injects it as `window.COURSE_NARR` (escape
`</` as `<\/`), stops if any clip is missing, and copies
`assets/audio/narr/` to the published folder.

## Checks

1. Transcribe every clip and compare it with its script. Look hardest at the
   company and product names; a TTS engine can say "Entegris" one way in one
   clip and another way in the next. Regenerate any clip that differs.
2. Playwright at 1440 and 375: Listen plays the current page; the next page
   plays its own clip; pause, replay, hide text and stop work; focus returns
   to Listen; the panel does not overflow; localStorage holds only the
   course's own keys; the console is clean.
3. axe with the panel open: 0 serious or critical.
4. Grep `scripts.json` for em and en dashes.
