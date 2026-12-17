"""dump.py <lang> <outdir>: write review files for one language.
  <outdir>/side.txt    every string: id, English, translation (page, settings, js, captions)
  <outdir>/target.txt  translation only, in page order (read it as a learner would)
"""
import sys, json, io, os, re, glob
R = '/home/user/entegris/vuca-essentials/'
lang, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
src = json.load(io.open(R + 'i18n/source.json', encoding='utf-8'))
tr = json.load(io.open(R + 'i18n/%s.json' % lang, encoding='utf-8'))
side, tgt = [], []
for part in ('page', 'settings'):
    side.append('######## %s' % part)
    for k, en in src[part].items():
        t = tr.get(part, {}).get(k, '(MISSING)')
        side.append('[%s %s]\nEN: %s\n%s: %s\n' % (part, k, en, lang, t))
        tgt.append('[%s] %s' % (k, t))
side.append('######## js (key is the English text)')
for k, t in tr.get('js', {}).items():
    side.append('[js]\nEN: %s\n%s: %s\n' % (json.dumps(k, ensure_ascii=False), lang, json.dumps(t, ensure_ascii=False)))
    tgt.append('[js] ' + t.replace('\n', ' / '))
side.append('######## captions (spoken lines)')
for f in sorted(glob.glob(R + 'assets/video/*.vtt')):
    name = os.path.basename(f)
    en = re.findall(r'-->.*\n(.+)', io.open(f, encoding='utf-8').read())
    p = R + 'assets/video/%s/%s' % (lang, name)
    tt = re.findall(r'-->.*\n(.+)', io.open(p, encoding='utf-8').read()) if os.path.exists(p) else []
    side.append('---- ' + name)
    for i, e in enumerate(en):
        t = tt[i] if i < len(tt) else '(MISSING)'
        side.append('[%s #%d]\nEN: %s\n%s: %s\n' % (name, i + 1, e, lang, t))
        tgt.append('[%s #%d] %s' % (name, i + 1, t))
io.open(out + '/side.txt', 'w', encoding='utf-8').write('\n'.join(side))
io.open(out + '/target.txt', 'w', encoding='utf-8').write('\n'.join(tgt))
print('wrote', out + '/side.txt', len(side), 'entries;', out + '/target.txt')
