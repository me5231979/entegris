"""heard.py <lang>: compare what the independent transcript heard in each recording with the script.
Reads tts/<lang>/prompts.json and tts/<lang>/<name>.heard.txt. Prints a match ratio and every difference."""
import sys, json, io, os, re, difflib, unicodedata
V = os.path.dirname(os.path.abspath(__file__)) + '/'
lang = sys.argv[1]
P = json.load(io.open(V + 'tts/%s/prompts.json' % lang, encoding='utf-8'))
cjk = lang in ('zh-CN', 'zh-TW', 'ja')
zh = None
if lang in ('zh-CN', 'zh-TW'):
    import opencc; zh = opencc.OpenCC('t2s')     # the recognizer writes either script: compare in one
def norm(s):
    s = unicodedata.normalize('NFKC', s).lower()
    if zh: s = zh.convert(s)
    s = re.sub(r'[\u0591-\u05C7]', '', s)                      # Hebrew points
    s = re.sub(r'[^\w\s]|_', ' ', s, flags=re.U)
    return list(re.sub(r'\s+', '', s)) if cjk else s.split()
res = {}
def compare(a, b):
    sm = difflib.SequenceMatcher(None, a, b, autojunk=False)
    return sm.ratio(), [(i1, i2, b[j1:j2]) for op, i1, i2, j1, j2 in sm.get_opcodes() if op != 'equal']
for name, p in P.items():
    fs = [f for f in (V + 'tts/%s/%s.heard%s.txt' % (lang, name, x) for x in ('', '2', '3')) if os.path.exists(f)]
    if not fs:
        print('%-14s NO TRANSCRIPT' % name); continue
    a = norm(p['text']); j = '' if cjk else ' '
    runs = [compare(a, norm(io.open(f, encoding='utf-8').read())) for f in fs]
    # the recognizer drops or invents a stretch now and then, differently on each run (each run cuts the sound
    # at other places): a script position counts as doubtful only when every run heard something else there
    bad = [set() for _ in runs]
    for k, (r, ds) in enumerate(runs):
        for i1, i2, heard in ds:
            bad[k].update(range(i1, max(i2, i1 + 1)))
    both = set.intersection(*bad)
    best = max(r for r, ds in runs)
    r0, ds0 = runs[0]
    diffs = ['%s [script: %s | heard: %s] %s' % (j.join(a[max(0, i1 - 4):i1]), j.join(a[i1:i2]) or '-', ' / '.join(j.join(h) or '-' for h in
             [heard] + [hh for rr, dd in runs[1:] for x1, x2, hh in dd if x1 < max(i2, i1 + 1) and max(x2, x1 + 1) > i1][:2]), j.join(a[i2:i2 + 4]))
             for i1, i2, heard in ds0 if set(range(i1, max(i2, i1 + 1))) & both]
    res[name] = round(best, 3)
    print('%-14s best match %.3f (%d run%s)  %d differences in every run' % (name, best, len(runs), 's' if len(runs) > 1 else '', len(diffs)))
    for d in diffs:
        print('      ' + d)
json.dump(res, open(V + 'tts/%s/heard.json' % lang, 'w'))
