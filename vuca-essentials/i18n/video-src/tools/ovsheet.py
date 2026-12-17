"""ovsheet.py <lang> [n]: n frames (default 15) across the overview -> tmp/ovsheet-<lang>.jpg"""
import sys, os, subprocess, io
from PIL import Image
V = os.path.dirname(os.path.abspath(__file__)) + '/'
lang = sys.argv[1]; N = int(sys.argv[2]) if len(sys.argv) > 2 else 15; W = 480; C = 5
f = V + 'out/%s/overview.mp4' % lang
d = float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f],capture_output=True,text=True).stdout)
ims = []
for i in range(N):
    t = d * (i + 0.5) / N
    raw = subprocess.run(['ffmpeg','-nostdin','-v','error','-ss','%.2f'%t,'-i',f,'-frames:v','1','-vf','scale=%d:-2'%W,'-f','image2pipe','-c:v','mjpeg','-'],capture_output=True).stdout
    ims.append(Image.open(io.BytesIO(raw)).convert('RGB'))
h = ims[0].height; R = (N + C - 1) // C
sheet = Image.new('RGB', (W * C, h * R), 'black')
for i, im in enumerate(ims): sheet.paste(im, ((i % C) * W, (i // C) * h))
out = V + 'tmp/ovsheet-%s.jpg' % lang; sheet.save(out, quality=82); print(out, sheet.size)
