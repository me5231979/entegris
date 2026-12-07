# Write WebVTT caption files from a cues JSON: {"clip": [[start, end, "<v Name>text"], ...]}.
# Usage: python3 sim-captions.py cues.json path/to/assets/video
import json, sys, os
OUT = sys.argv[2] if len(sys.argv) > 2 else 'assets/video'
CUES = json.load(open(sys.argv[1]))
def ts(s):
    m, s = divmod(s, 60); return f'00:{int(m):02d}:{s:06.3f}'
for name, cues in CUES.items():
    with open(os.path.join(OUT, name + '.vtt'), 'w') as f:
        f.write('WEBVTT\n\n')
        for i, (a, b, txt) in enumerate(cues, 1):
            f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{txt}\n\n')
print('wrote', len(CUES))
