# Video sources for the language versions

Everything needed to rebuild the ten videos in any language without paying
for a new recording. Nothing here is loaded by the course. The course only
uses `assets/video/<lang>/`.

## What is here

| Folder | Contents |
|---|---|
| `voice/<lang>/` | One recorded voice track per video (`<name>.mp3`), its word timings (`<name>.words.json`), the exact text sent for recording (`prompts.json`) and a cost record (`ledger.json`). `*.take1.*` files are first takes that were replaced. |
| `base/` | The five coach clips without burned-in labels, plus the cut list for each (`coach-*.json`). |
| `lipsync/<lang>/` | For each lip-synced language (`en`, `zh-CN` so far): the five coach clips, still without labels, on the timeline of that language's voice and with the coach's lips re-rendered to it, plus the timeline itself (`coach-*.plan.json`). Those clips are built from these. |
| `overview/` | The 99-second overview as an HTML composition: `index.html` (English), `loc-<lang>.html` (one per language), pictures in `img/`. |
| `tools/` | The scripts that assemble the videos and check them. |
| `tools/page-tools/` | The scripts that test a built language page. |
| `REVIEW.md`, `REVIEW2.md` | Notes from the two review passes on each translation, including the terms each site should confirm. |

On-screen words and captions for each language live one level up, in
`i18n/video/<lang>.json`.

## Voices

`tools/voices.json` lists the ElevenLabs voice used for the coach and for the
narrator in each language. `tools/VOICE.md` records how the recordings were
made and what each step costs.

## Rebuilding a video

The scripts were written to run from a working folder, and the paths at the
top of each one point to it. To reuse them, copy `tools/` to a working
folder, put `voice/` beside it as `tts/` and `base/` as `base/`, and change
the folder path at the top of each script.

1. `python3 dub.py <lang> [names]` re-times each picture to the recorded
   voice, draws the translated labels and writes the mp4, the captions and
   the poster picture.
2. `python3 ov.py <lang>` renders the overview video from
   `overview/loc-<lang>.html`.
3. `python3 sheet.py <lang>` and `python3 ovsheet.py <lang>` make contact
   sheets to check the labels by eye.
4. `python3 listen.py <lang>` transcribes each recording with a local speech
   recognizer and `python3 heard.py <lang>` lists where it differs from the
   script. `python3 excerpt.py <lang> <name> <phrase>` checks one phrase.
5. Copy the finished files into `assets/video/<lang>/` and run
   `python3 build.py`.

## Fonts

The label and overview fonts are not stored here. Download them before
running the scripts: Noto Sans SC, Noto Sans TC, Noto Sans JP, Noto Sans KR
and Heebo (all from Google Fonts), plus the Latin faces the English overview
uses (Antonio, Inter, Open Sans, Roboto Condensed, Libre Caslon).

## Changing a line

To change what a voice says, edit the text in `voice/<lang>/prompts.json`,
record that one clip again with the voice in `tools/voices.json`, save the
new mp3 and word timings over the old ones, then run steps 1 to 5 for that
clip. One 12-second clip costs about 30 ElevenLabs credits. The 99-second
overview costs 200 to 700, depending on the language.
