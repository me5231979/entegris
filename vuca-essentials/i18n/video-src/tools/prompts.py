"""prompts.py <lang>: the text to record for each video (caption cues, one per line) -> tts/<lang>/prompts.json"""
import sys, json, io, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dub import read_vtt, REPO, ALL, COACH, V
lang = sys.argv[1]
voices = json.load(open(V + 'voices.json'))[lang]
out = {}
tot = 0
for n in ALL:
    cues = read_vtt(REPO + 'assets/video/%s/%s.vtt' % (lang, n))
    text = '\n'.join(re.sub(r'\s+', ' ', c[2]).strip() for c in cues)
    out[n] = {'voice': 'coach' if n in COACH else 'narrator', 'text': text, 'chars': len(text), 'cues': len(cues)}
    tot += len(text)
os.makedirs(V + 'tts/%s' % lang, exist_ok=True)
json.dump(out, io.open(V + 'tts/%s/prompts.json' % lang, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(lang, 'chars', tot, {k: v['chars'] for k, v in out.items()})
print(json.dumps(voices, ensure_ascii=False)[:600])
