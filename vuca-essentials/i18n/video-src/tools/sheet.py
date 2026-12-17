"""sheet.py <lang> [names]: contact sheet of frames from the dubbed videos (one row per video) -> tmp/sheet-<lang>.jpg"""
import sys, os, subprocess, io
from PIL import Image
V = os.path.dirname(os.path.abspath(__file__)) + '/'
lang = sys.argv[1]; names = sys.argv[2:] or ['coach-welcome','coach-ask','coach-match','coach-tell','coach-close','stabilize','explore','simplify','test']
N = 6; W = 400
rows = []
for n in names:
    f = V + 'out/%s/%s.mp4' % (lang, n)
    d = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
    ims = []
    for i in range(N):
        t = d * (i + 0.5) / N
        raw = subprocess.run(['ffmpeg','-nostdin','-v','error','-ss','%.2f'%t,'-i',f,'-frames:v','1','-vf','scale=%d:-2'%W,'-f','image2pipe','-c:v','mjpeg','-'],capture_output=True).stdout
        ims.append(Image.open(io.BytesIO(raw)).convert('RGB'))
    rows.append(ims)
h = rows[0][0].height
sheet = Image.new('RGB', (W * N, h * len(rows)), 'black')
for r, ims in enumerate(rows):
    for c, im in enumerate(ims): sheet.paste(im.resize((W, h)), (c * W, r * h))
out = V + 'tmp/sheet-%s%s.jpg' % (lang, '-' + names[0] if len(sys.argv) > 2 else '')
sheet.save(out, quality=82); print(out, sheet.size)
