"""mkvtt.py <lang> <cue text file>: write assets/video/<lang>/<name>.vtt with the English cue times."""
import sys, re, os, io
V = '/home/user/entegris/vuca-essentials/assets/video/'
lang, src = sys.argv[1], sys.argv[2]
cur, data = None, {}
for line in io.open(src, encoding='utf-8'):
    line = line.rstrip('\n')
    if line.startswith('== '): cur = line[3:].strip(); data[cur] = []
    elif line.strip(): data[cur].append(line.strip())
os.makedirs(V + lang, exist_ok=True)
bad = 0
for name, cues in data.items():
    en = io.open(V + name + '.vtt', encoding='utf-8').read()
    times = re.findall(r'^(\d\d:\d\d:\d\d\.\d+ --> \d\d:\d\d:\d\d\.\d+)', en, re.M)
    if len(times) != len(cues): print('COUNT', name, len(times), len(cues)); bad += 1; continue
    out = 'WEBVTT\n\n' + '\n\n'.join(t + '\n' + c for t, c in zip(times, cues)) + '\n'
    io.open(V + lang + '/' + name + '.vtt', 'w', encoding='utf-8').write(out)
print(len(data), 'files', 'problems', bad)
