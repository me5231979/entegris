# Live simulation (optional, per course)

A course can add one live, timed scenario where the learner practices the
course's moves under pressure. The VUCA course's "Second shift, line 3" is
the worked example: `vuca/sim/`. Treat it as the template for any new sim.

## What makes it work

- **A real Entegris setting.** Research what the site actually makes and
  dress the scene to match. VUCA uses clean injection molding of FOUP door
  frames (Entegris molds FOUPs and wafer carriers in clean manufacturing
  plants such as Kulim and Colorado Springs). People wear white hooded
  cleanroom coveralls, masks, safety glasses and nitrile gloves, with the
  Entegris logo small on the left chest. Pass the logo file as an image
  reference so it renders correctly.
- **A clock that only runs while the learner looks at the floor.** Every
  move costs shift time, shown on its button. Dialogs pause the clock.
- **Hidden state the learner never sees directly**: process drift, team
  anxiety, parts made, parts caught, parts escaped. The learner reads it
  through the chart, the people and the toasts.
- **A diagnose step first.** Before acting, the learner names which
  condition each clue on the floor shows, using the course's own
  diagnosis (VUCA: volatility, uncertainty, complexity, ambiguity). It costs
  no clock time and feeds the Explore score, so the sim tests the course's
  first move, not only its responses.
- **Evidence cards** the learner collects (facts, assumptions, questions)
  and sorts with feedback.
- **One moves panel** mapped to the course's framework (Stabilize, Explore,
  Simplify, Test) plus two moves that are always allowed: stop the line and
  end the shift.
- **A debrief**: an outcome (A, B or C), five scores out of 20 with one line
  of feedback each, what a strong run looks like, and the learner's own
  timeline.

## Media (Higgsfield MCP)

1. Generate one master scene (16:9, `gpt_image_2_6`, high, 2k) with the
   logo as an `image_references` input. Pick the variant whose logo and
   attire read best.
2. Generate state stills (huddle, stopped, resolved), close-ups (tag, work
   instruction, radio) and 1:1 portraits with the master's job ID plus the
   logo as references. Keep any text the copy relies on (lot numbers, WI
   numbers, limits) legible in the image, and then make the copy match what
   the image actually shows.
3. Video: `seedance_2_5`, `mode: omni_reference`, `start_image` = the master
   or a state still, 720p, 6 s (8 s for the intro), `generate_audio: true`.
   Put the exact line in quotes in the prompt. Masks hide lips, so sync
   is forgiving.
4. Verify every spoken line with `video_analysis_create`, then write VTT
   cues from the verified timings (`tools/sim-captions.py`). Re-encode to
   1280 wide, crf 24, AAC 96k, faststart, with a JPG poster.
5. Every clip gets captions and a transcript in the dialog, and plays only
   when the learner opens it.
6. Clips have no native `controls`. `video()` in `sim.js` adds a `.vbar`
   under the picture with Play/Pause/Replay and a Captions toggle
   (`aria-pressed`); clicking the video also toggles play. At the end the
   last frame stays clean and the button reads Replay.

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

- `tools/sim-a11y-audit.js`: axe across intro, live, every dialog, stopped
  and debrief, at 1440 and 320 and with reduced motion. 0 serious or
  critical.
- `tools/example-roundtrip-sim.js`: strong run (A), idle (C), violation (C),
  stop only (B), plus the console.
- `gate.py` skips `ui-label` headings (panel labels), so the headline checks do not apply to them.
- Copy: the same rules as the course. Keep dialog copy short: one or two
  sentences of lead, then the choices.
