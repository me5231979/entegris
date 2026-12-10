# Live simulation (optional, per course)

A course can add one live, timed scenario where the learner practices the
course's moves under pressure. The VUCA course's "Second shift, line 3" is
the worked example: `vuca/sim/`. Treat it as the template for any new sim.

## What makes it work

- **A real Entegris setting.** Research what the site actually makes and
  dress the scene to match. VUCA uses clean injection molding of FOUP door
  frames (Entegris molds FOUPs and wafer carriers in clean manufacturing
  plants such as Kulim and Colorado Springs).
- **Scored on the course's own moves.** The moves panel, the goals panel and
  the debrief all use the course's framework (VUCA: Ask, Match, Tell, plus
  Protect for safety and quality). The learner should never have to learn a
  second vocabulary to play.
- **The cause changes each run.** Write two or three causes that share the
  same opening. Each cause sets the chart history, the event log, one or
  two character lines and the approved fix. One cause should make the
  confident person right, so "check before you act" is the lesson and not
  "the loud one is always wrong". Accept `?cause=` for tests.
- **The learner writes the message.** The target behavior (VUCA: the
  five-part team update) is typed, part by part. Show a hint under every
  part while writing, offer a "Start it for me" opener, and judge only after
  sending. Judge each part against its hint with plain word lists and a
  time parser, quote the learner's words back, and give one reason per
  part. Typed text stays in memory and is never stored or sent; say so next
  to every text box.
- **People who can be told apart and who react.** Give each character a
  colour, a portrait, a name and a role label everywhere they appear. Their
  lines depend on the cause and on what the learner has done. Add one or
  two timed interruptions (a nudge, a manager's call) so the learner has to
  communicate upward as well.
- **A clock that only runs while the learner looks at the floor.** Every
  move costs shift time, shown on its button. Dialogs pause the clock.
- **Hidden state the learner reads through the floor**: process drift, team
  tension, parts made, caught and escaped. Do not reveal a hidden failure
  in the live score before the learner has found it.
- **Live goals and score.** A goals panel with a status per goal, a running
  score, and a shift bar that marks the update time the learner promised.
- **A measured debrief.** Outcome, score and rating; outcome measures with
  targets and Met or Not met; bars per move; one next step for the weakest
  move; the learner's own message marked up; the cause; a replay that picks
  a cause they have not seen.
- **Nothing floats over the floor.** Messages from the floor go in a docked
  feed bar with its own space, not in toasts over the content.
- **Voices, optional and off by one button.** One short mp3 per spoken line
  in `sim/assets/audio/`, named by the line's key. The build lists the
  files it finds, the page plays a voice only when its file exists, a
  Voices button in the header turns them off, and every line is also on
  screen as text. Give each character a different voice. A narrated intro
  over stills sets the scene and the goal in about 35 seconds, with a Skip
  button; captions change on fixed cue times taken from the recording.

## What a first-time learner needs

A walkthrough by someone who has never seen the sim found these, and each is
now a rule:

- **The clock waits for the first move** and runs slowly enough for a slow
  reader (VUCA: 0.1 shift minutes per real second). Say so on the first
  screen and in Help.
- **The next deadline is always on screen**, including on a phone: a chip
  in the feed bar with the clock and what is due ("Huddle by 22:25",
  "Update due 22:42", "Update overdue").
- **Warn before a promise is missed.** Three minutes before the update time
  the learner promised, post a reminder with a button that opens the update.
- **Read the time the learner meant.** A message can mention a past time
  ("the alarm went at 22:14") and a future one. Take the last time still
  ahead of the clock. Show a live example time in the hint, and when the
  time is missing say how to write it.
- **Judge strictly, explain kindly.** An opener alone is not an answer,
  "not sure" does not name what is unknown, and "keep running" is not a
  next step. A short good answer must still land.
- **The main button stays in reach.** Keep the action row sticky at the
  bottom of a long dialog, and put the learner's notes inside the dialog
  where they write, not behind it.
- **A weak attempt gets a usable breakdown.** For the call to Quality, show
  what landed and what missed against each thing she needs, keep the typed
  text for the next try, and offer the next move as a button.
- **The debrief ends on the job.** One next step that matches the most
  costly miss in this run, then one line the learner can use on their next
  shift. Explain the rating bands.
- **Plain words.** No shop jargon the course did not teach ("setpoint",
  "swing tech", "deviation"). Explain the two chart limits under the chart.
- **On a phone, show less.** Hide object hotspots on the scene (the moves
  panel has the same actions), keep people, use 16 px text fields so the
  page does not zoom, and check there is no sideways scroll.

## Media

1. Generate one master scene as a 3D miniature on a dark studio floor
   (Runway `generate_image`, `nano-banana-3`, 16:9, 2K). Ask for people who
   differ in build, height and colour: role-coloured hoods and shoulder
   panels read at any size. No logos or readable text in the picture.
2. Generate every other picture with the master as the reference
   (`referenceImages: [{taskId, tag}]`): scene states (stopped, good ending,
   hold ending) as edits that keep the camera, and 1:1 portraits of each
   person. Convert to WebP (1920x1080 scenes, 320 px portraits).
3. Draw documents the learner must read (tags, work instructions, logs) in
   HTML, not as pictures.
4. Voices are optional. One short mp3 per line in `assets/audio/`, a
   different voice per person. The build lists the files in
   `window.SIM_AUDIO` and the page offers a voice only when the file is
   there, always next to the written line.
5. The intro is a short narrated sequence built from the stills in code
   (slow moves over the scene, each person with a name label, captions on
   screen). It is skipped for reduced motion and on a replay.

## Tracking: SCORM and embedding

The page tracks itself; nothing else is needed in the LMS.

- It looks for `API_1484_11` (SCORM 2004) and then `API` (SCORM 1.2) in the
  parent frames and the opener.
- On start: Initialize, set incomplete, commit.
- On finish: score raw, min, max (scaled in 2004), one numeric interaction
  per domain, passed when the outcome is not C and the score is 70 or more,
  completed (2004), session time, commit, terminate.
- On leaving mid-run: session time, exit `suspend`, commit, terminate. The
  run restarts on relaunch.
- Always: `postMessage({type:'vuca-sim-result', outcome, score, scores})` to
  the parent, so any page that iframes the sim can read the result.
- In an LMS the "back to the course" links are hidden and the debrief says
  the result is saved.
- `vuca/sim/scorm.py` writes `dist/<name>-scorm12.zip` with an
  `imsmanifest.xml` (SCORM 1.2, mastery score 70). It runs as part of the
  sim build.

### Inside the course (one experience)

Open the sim in the course rather than sending the learner to another page:

- A `<dialog>` at the end of the body holds a bar (title and a "Close and
  return to the course" button) and an `<iframe>` that starts at
  `about:blank`.
- The start button is a real link to `sim/index.html`. The script cancels
  it, sets the iframe to `sim/index.html?embed=1`, opens the dialog with
  `showModal()` and locks page scroll. If `showModal` is missing, the link
  just navigates.
- `?embed=1` makes the sim skip the LMS scan and turns its "back to the
  course" links into `postMessage({type:'vuca-sim-close'})`.
- The course listens for messages from that iframe only
  (`e.source === iframe.contentWindow`). Close closes the dialog;
  result writes the score into a status line under the start button.
- Closing resets the iframe to `about:blank` (stops media) and returns
  focus to the start button.
- Keep the result in memory. Do not add storage keys the course's privacy
  note does not list.
- The standalone SCORM package still works for an LMS that wants the sim
  as its own item.

Test it with a mock LMS: a page that defines `window.API` or
`window.API_1484_11`, logs every call, and iframes the unzipped package.
Run one passing and one failing shift, and one mid-run exit, for both
versions.

## Gates

- `tools/sim-a11y-audit.js <sim url>`: axe across the intro, the line, every
  dialog, the typed-message results, the timed interruptions and the
  debrief, at 1440 and 320 and with reduced motion. 0 serious or critical.
- `tools/example-roundtrip-sim.js <sim url>`: the message judge and time
  parser, an ideal run for each cause (A, 90 or more), an unapproved wrong
  change (C), an idle shift with the interruptions (C), the result message
  to an embedding page, and the console.
- `tools/example-usability-sim.js <sim url>`: the checks behind "What a
  first-time learner needs": clock start and speed, the deadline chip, the
  reminder, the time parser, strict and fair judging, the sticky main
  button, the Quality breakdown, the debrief's on-the-job line, and the
  phone layout.
- A sim that opens inside a course also needs a check that the course page
  opens it, the debrief shows, and the score comes back to the page.
- `gate.py` skips `ui-label` headings (panel labels), so the headline checks do not apply to them.
- Copy: the same rules as the course. Keep dialog copy short: one or two
  sentences of lead, then the choices.
