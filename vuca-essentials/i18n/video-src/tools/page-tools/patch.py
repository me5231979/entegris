"""patch.py <lang> <patch.json>: merge corrections into i18n/<lang>.json.
patch.json = {"page": {id: text}, "settings": {id: text}, "js": {english key: text}, "css": {key: text},
              "captions": {"coach-ask": {"3": "new text for cue 3"}}}
Only existing ids/keys are accepted. Caption cue times are never changed."""
import sys, json, io, re, os
R = '/home/user/entegris/vuca-essentials/'
lang, pf = sys.argv[1], sys.argv[2]
p = json.load(io.open(pf, encoding='utf-8'))
path = R + 'i18n/%s.json' % lang
d = json.load(io.open(path, encoding='utf-8'))
n = 0
for part in ('page', 'settings', 'js', 'css'):
    for k, v in p.get(part, {}).items():
        if k not in d.get(part, {}): print('UNKNOWN', part, repr(k)[:60]); continue
        if d[part][k] != v: d[part][k] = v; n += 1
io.open(path, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, indent=1) + '\n')
c = 0
for name, cues in p.get('captions', {}).items():
    f = R + 'assets/video/%s/%s.vtt' % (lang, name.replace('.vtt', ''))
    blocks = io.open(f, encoding='utf-8').read().strip().split('\n\n')
    for num, text in cues.items():
        i = int(num)
        if i < 1 or i >= len(blocks): print('BAD CUE', name, num); continue
        lines = blocks[i].split('\n'); blocks[i] = lines[0] + '\n' + text.strip(); c += 1
    io.open(f, 'w', encoding='utf-8').write('\n\n'.join(blocks) + '\n')
print('changed', n, 'strings and', c, 'caption cues')
