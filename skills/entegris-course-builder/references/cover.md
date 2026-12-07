# The cinematic cover (Motion Sites)

Page 1 of every course is a full-bleed cover: a looping background video,
an oversized Libre Caslon headline anchored low with its letters rising in,
an elliptical reveal of the video, the Entegris rings drawing on, and a
single red call to action. The layout comes from the Motion Sites
"Cinematic Landing Page" (`cinematic-landing-page`). No QR code.

## 1. Pick the layout and video with the Motion Sites MCP

1. `my_account`: confirm the plan includes premium background videos.
2. `remix_site` with a brief: the course title, audience, the mood ("cinematic
   dark hero, editorial serif headline with one italic word"), `theme: dark`,
   and `video_style` such as `abstract`, `nature`, `tech`. Ignore its font
   suggestion: Entegris courses keep Libre Caslon, Antonio and Inter.
3. `get_prompt` for the layout id to read the structure and animation values.
4. `list_backgrounds` (kind `background`) to browse alternatives. The
   thumbnails are watermarked previews; judge the subject, not the quality.
   Pick abstract footage that carries the course's idea in Entegris colors.
   Avoid scenery, trees, people and landscapes. VUCA uses turbulent red and
   black smoke (`do16qh3ozj`) for volatility; it was hue-shifted toward
   Entegris red. Build a contact sheet of the previews (one frame each with
   ffmpeg) to compare options side by side.
5. `get_background_video` for the chosen id. It returns either a direct MP4
   (CloudFront) or an HLS `.m3u8` (Mux). Prefer an MP4 source; Mux streams may
   refuse direct download.

## 2. Self-host the video

Never hotlink. Download and re-encode into `<course>/assets/video/`:

```bash
# short clips: play forward then reversed for a seamless loop; hue= nudges color toward brand red
ffmpeg -i source.mp4 -filter_complex "[0:v]hue=h=12:s=0.95,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]" -map "[v]" -an -c:v libx264 -preset slow -crf 24 -pix_fmt yuv420p -movflags +faststart cover.mp4
ffmpeg -i cover.mp4 -an -c:v libvpx-vp9 -b:v 0 -crf 38 -row-mt 1 cover.webm
ffmpeg -ss 4 -i cover.mp4 -frames:v 1 -q:v 4 cover.jpg
```

Target under 2 MB per file. Strip audio. The JPG is the poster and the
reduced-motion background. If the cloud session cannot reach the video host,
add the exact host to the environment's allowed hosts (the user approves).

## 3. Markup contract

See the `section.cover` block at the top of `template/src/body.html`:

- `.cover-media` (aria-hidden) holds `video#coverVideo` (muted, loop,
  playsinline, poster, webm then mp4 sources), `.cover-shade` and the
  `svg.cover-rings` with two ellipses using `pathLength="1"`.
- `.cover-top`: kicker ("Entegris · Team leader development") and meta
  ("Web course · about N minutes").
- `.cover-body`: course name (`.cover-course`), the only `h1` on the page as
  `<span class="sr">Full sentence.</span><span class="ct" aria-hidden="true"
  data-split>Words with one <em>italic</em> word.</span>`, then `.cover-foot`
  with a four-item concept row and `.cover-cta` (a red `btn-cover` linking
  to `#p/home/1` and `button#coverPause`).
- `app.js` splits `[data-split]` into word and letter spans with `--i`
  indexes, sets `--n` (letter count) and `--k` per concept item, plays the
  video only while the cover page is current, and wires Pause motion (also
  stops the ring spin via `.cover.still`).
- `pager.js` PLAN starts with `{ sel:'section.cover', key:'cover', ... }`.

## 4. Look rules

- Video keeps its color under a charcoal gradient and a red radial glow
  from the lower left. Tune `.cover-shade` alphas until contrast passes.
- One italic word in the headline, white, with a red underline that skips
  descenders.
- Entrance (only without reduced motion): ellipse reveal 1.2s, ring draw
  1.6s, letters rise 0.8s at 30ms stagger, then the foot fades up.
- Reduced motion: no video, poster image as background, no entrance.

## 5. Contrast check (blocks publish)

`node tools/cover-contrast.js http://localhost:8765/` seeks the video to five
points, hides the text, and measures white against the brightest 2% of pixels
under each label. Every label 4.5:1, headline 3:1. VUCA's worst case is 7.1:1 (headline).
