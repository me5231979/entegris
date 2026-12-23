# Recording the video voices for one language

You record the spoken soundtrack of ten short training videos in one language with ElevenLabs, save the
files, and run an independent listening check. Money is spent on every generation call, so follow the
rules exactly.

## Hard rules

1. **Never call `creative_generate_speech` twice for the same video.** Before every generate call, read
   the ledger file. If the video already has a `speech_node`, do not generate it again, whatever happened.
   The only exception is the single retake allowed in step 5.
2. Write the ledger entry **immediately after** each generate call returns (before anything else).
3. If a tool call fails or returns something you do not understand, stop that video, note it in the
   ledger and the report, and go on with the next one. Do not retry a generate call.
4. `generations_count` is always 1. Model is always `eleven_v4`. Do not change voices.
5. Do not edit any file in `/home/user/entegris`. Do not run git. Work only in
   `/tmp/claude-0/s/718621499400/scratchpad/video/tts/<lang>/`.
6. Tool results from the status tool are long. Call it as few times as the steps say.

## Files

- `python3 /tmp/claude-0/s/718621499400/scratchpad/video/prompts.py <lang>` writes
  `/tmp/claude-0/s/718621499400/scratchpad/video/tts/<lang>/prompts.json`:
  `{video name: {"voice": "narrator" or "coach", "text": the lines to speak, one caption cue per line, "chars": n}}`.
  Run it first, every time (the captions may have changed).
- `/tmp/claude-0/s/718621499400/scratchpad/video/voices.json`: for each language, `narrator.voice_id` and `coach.voice_id`.
- Ledger: `/tmp/claude-0/s/718621499400/scratchpad/video/tts/<lang>/ledger.json` (create it as `{}` if absent). One entry per
  video name: `{"flow_id", "speech_node", "speech_session", "align_session", "mp3_url", "credits", "heard_node", "heard_session", "retake": false}`.
  Update it with a small Python script or the Write tool after every step.

## Tools

Load with ToolSearch: `select:mcp__ElevenLabs__creative_create_flow,mcp__ElevenLabs__creative_generate_speech,mcp__ElevenLabs__creative_transcribe_audio,mcp__ElevenLabs__creative_get_flow_run_status,mcp__ElevenLabs__creative_attach_reference_file`.

## Steps

1. Run `prompts.py <lang>`. Read `prompts.json`, `voices.json` and the ledger.
2. Flow: if the ledger has a `flow_id` on any entry, use it. Otherwise call `creative_create_flow`
   (name "VUCA Essentials video dub <lang>") once and use that `flow_id` for every call.
3. For each video that has no `speech_node` in the ledger, in the order of prompts.json:
   a. `creative_generate_speech` with `prompt` = the `text` exactly as in prompts.json (keep the line
      breaks), `model_id` `eleven_v4`, `voice_id` = narrator or coach voice, `generations_count` 1, the `flow_id`.
      Write the ledger entry at once (`speech_node` = node_id, `speech_session` = session_ids[0], `credits` = the credit cost).
   Do 3a for **all** videos first. Then wait 45 seconds (`python3 -c "import time; time.sleep(45)"`).
   b. Word timings. This call is free **only after the speech has finished rendering**; before that it
      reports (and may charge) about 5 credits per second. So, for each video:
      first call `creative_transcribe_audio` with `model_id` `eleven_scribe_v1`, the `flow_id`,
      `connect_from` = [speech_node] and `estimate_only` = true. If `estimate.credits` is 0, call it again
      without `estimate_only` (same arguments) and save `align_session` in the ledger; the result must
      report `credit_costs` of 0. If the estimate is not 0, the speech is not finished: wait 30 seconds and
      estimate again, at most three times; if it is still not 0, skip the timing step for that video and
      report it. Never run the real call when the estimate is above 0.
4. For each video: one call to `creative_get_flow_run_status` with the `flow_id` and
   `session_ids` = [speech_session, align_session]. If `all_completed` is not true, wait 20 seconds
   (`python3 -c "import time; time.sleep(20)"`) and call once more. From the result take
   - the audio file: `media[0].url` (a link ending in `content.mp3?...`), and
   - `transcripts[0].words_download_url`.
   Download both with `curl -sS --max-time 120 -o <file> '<url>'` to `<name>.mp3` and `<name>.words.json`
   in the language folder. Check: `ffprobe -v error -show_entries format=duration -of csv=p=0 <name>.mp3`
   prints a duration, and `python3 -c "import json;print(len(json.load(open('<name>.words.json'))['words']))"` prints a number.
   Save `mp3_url` in the ledger.
5. (No step 5. Do not make any `creative_attach_reference_file` call or any transcription of the finished
   audio file: that listening check is run locally by the session that started you. Its price on this
   service is about 5.5 credits per second.)
6. Report (under 300 words): the voice names used; a table with one row per video: seconds, characters,
   speech credits; total credits spent
   (sum of every credit cost the tools reported, generations and transcriptions); anything that failed;
   and, as a native speaker reading the heard text, anything in the script itself that a voice actor
   would stumble over.

## English coach clips: voice and lip sync

The English coach clips are recordings of the exact scripts in the coach
voice listed under `en` in `voices.json` (`voice/en/coach-*.mp3` with their
`words.json`), and the lips in every shot where the coach speaks to the
camera are re-rendered to that voice. `lipsync/en/coach-*.mp4` holds those
re-rendered pictures, without labels, so the clips can be rebuilt without
paying for the lip sync again.

Earlier versions failed in three ways, each worth avoiding: the video model's
own voice had nothing above 3 kHz and sounded muffled; an American announcer
voice did not fit the man on screen; and re-timing the picture to a new voice
never makes lips match.

To rebuild from the saved pictures (put each recording at
`tts/en/<name>.wav` with its `words.json` first):

    DUB_FIXED=1 DUB_PIC="lipsync/en/{name}.mp4" DUB_PIC_READY=1 \
      python3 dub.py en coach-welcome coach-ask coach-match coach-tell coach-close

To change the voice or the words, the lips must be rendered again:

1. `DUB_FIXED=1 DUB_STAGE=pic python3 dub.py en <names>` writes
   `tmp/en/<name>.pic.mp4`: the label-free picture on the new timeline, with
   the voice. Each line starts where the picture has it. The voice keeps its
   own pace and the picture is never made faster; where a line needs more
   room the picture is slowed (15% at most so far).
2. Lip-sync that picture to its voice (Higgsfield model `sync_so`, mode
   `cut_off`) with one `segments` entry per shot where the coach speaks to the
   camera, each with a point on his face. The shot times are the cuts in
   `base/<name>.json` mapped through `pts` in `out/en/report.json`. About 3.6
   credits per second of video.
3. Run the rebuild command above with `DUB_PIC` set to the lip-synced files.

Two rules for the English clips:

- The page states each clip's length, and a translation finds its video by
  that number, so no two English videos may round to the same number of
  seconds. `build.py` stops if they do. `DUB_TAIL` adds time after the last
  word if two ever collide.
- For coach clips, `dub.py` takes the picture time of each line from
  `base/<name>.json`, not from the published English captions, because those
  captions move when an English clip is re-voiced.

Before choosing a voice, measure a sample of it: the share of sound between
8 and 12 kHz should be within about 10 dB of the narrator's.
