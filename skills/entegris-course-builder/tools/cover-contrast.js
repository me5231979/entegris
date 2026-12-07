// Text-over-video contrast for the cinematic cover. axe cannot judge text over a moving
// image, so this samples the real frames: it hides the cover text, seeks the video to
// several times, screenshots, and reports the worst-case contrast of white text against
// the 98th-percentile brightest pixel under each label. Every label must reach 4.5:1
// (headline 3:1 as large text).
// Usage: node cover-contrast.js http://localhost:8765/   (needs playwright; uses python3 + Pillow)
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'); const os = require('os'); const path = require('path');
const URL = process.argv[2] || 'http://localhost:8765/';
const SEL = ['.cover-kicker', '.cover-meta', '.cover-course', '.cover-title', '.cover-vuca', '.cover-pause'];
(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cover-'));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto(URL); await p.waitForTimeout(2600);
  const boxes = await p.evaluate(sel => sel.filter(s => document.querySelector(s)).map(s => {
    const r = document.querySelector(s).getBoundingClientRect(); return [s, r.x, r.y, r.width, r.height]; }), SEL);
  await p.addStyleTag({ content: '.cover-top,.cover-body{visibility:hidden}' });
  const dur = await p.evaluate(() => { const v = document.querySelector('.cover video'); return v ? v.duration || 8 : 0; });
  const times = dur ? [0, dur * .25, dur * .5, dur * .75, dur * .95] : [0];
  const shots = [];
  for (const t of times) {
    await p.evaluate(t => { const v = document.querySelector('.cover video'); if (v) { v.pause(); v.currentTime = t; } }, t);
    await p.waitForTimeout(400); const f = path.join(dir, `f${shots.length}.png`); await p.screenshot({ path: f }); shots.push(f);
  }
  await b.close();
  const py = `
import json,sys
from PIL import Image
boxes=json.loads(sys.argv[1]); shots=json.loads(sys.argv[2]); bad=0
def L(c):
    c=[x/255 for x in c[:3]]; c=[x/12.92 if x<=0.03928 else ((x+0.055)/1.055)**2.4 for x in c]; return .2126*c[0]+.7152*c[1]+.0722*c[2]
for s,x,y,w,h in boxes:
    worst=99
    for f in shots:
        im=Image.open(f).convert('RGB').crop((int(x),int(y),int(x+w),int(y+h)))
        px=sorted(im.getdata(),key=L); worst=min(worst,1.05/(L(px[int(len(px)*.98)])+.05))
    need=3.0 if s=='.cover-title' else 4.5; ok=worst>=need; bad+=not ok
    print(('PASS' if ok else 'FAIL'),f'{s:16} worst {worst:.2f} (needs {need})')
sys.exit(1 if bad else 0)`;
  try { process.stdout.write(execFileSync('python3', ['-c', py, JSON.stringify(boxes), JSON.stringify(shots)]).toString()); }
  catch (e) { process.stdout.write((e.stdout || '').toString()); process.exit(1); }
})();
