#!/usr/bin/env python3
"""Build VUCA for Team Leaders, a web course, into vuca/index.html.

One HTML file with inline CSS, JS, fonts and logos, plus the cover video in
assets/video/. The build copies both to docs/vuca/ for GitHub Pages, then builds
the live simulation in vuca/sim/ (see vuca/sim/build.py).
Source lives in vuca/src/. Run: python3 vuca/build.py
"""
import json, base64, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
ROOT = os.path.dirname(HERE)
DOCS = os.path.join(ROOT, 'docs', 'vuca')

def read(*p, mode='r'):
    with open(os.path.join(*p), mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f:
        return f.read()

def b64(*p):
    return base64.b64encode(read(*p, mode='rb')).decode('ascii')

ICONS = {
    'arrow': '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    'flip': '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/></svg>',
    'people': '<svg class="ic ic-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2c3 .2 5.5 2.6 5.5 5.8"/></svg>',
    'print': '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8"/><path d="M6 14h12v7H6z"/></svg>',
    'check': '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    'bulb': '<svg class="ic ic-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1.1 2V16h5v-.2c.1-.8.5-1.5 1.1-2A6 6 0 0 0 12 3z"/></svg>',
    'reset': '<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
}

# [key, number, label] for every tracked section; drives the progress rail, dots and panel.
TRACKED = [
    ['experience', '01', 'Experience it'], ['name', '02', 'The four conditions'],
    ['self', '03', 'Know your pattern'], ['investigate', '04', 'Investigate'],
    ['respond', '05', 'Four responses'], ['apply', '06', 'The challenge'],
    ['quiz', '07', 'Knowledge check'], ['nextstep', '08', 'Your action plan'],
    ['resources', '09', 'Sources and glossary'],
]
STORE_PREFIX = 'vuca-'
PARTNER = 'Redberry'   # alt text for the partner logo on the cover; the mark shows only if the two logo files exist
TITLE = 'VUCA for Team Leaders | Entegris'
DESC = ('An Entegris web course for team leaders: diagnose volatility, uncertainty, complexity, '
        'and ambiguity, then choose the response that fits.')

FONTS = {
    'OS_400': 'open-sans-latin-400-normal.woff2',
    'OS_600': 'open-sans-latin-600-normal.woff2',
    'OS_700': 'open-sans-latin-700-normal.woff2',
    'RC_300': 'roboto-condensed-latin-300-normal.woff2',
    'RC_400': 'roboto-condensed-latin-400-normal.woff2',
    'RC_700': 'roboto-condensed-latin-700-normal.woff2',
}

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
           "%3Crect width='32' height='32' fill='%23fff'/%3E%3Ccircle cx='12' cy='16' r='8' fill='none' stroke='%23B31A1B' stroke-width='3'/%3E"
           "%3Ccircle cx='20' cy='16' r='8' fill='none' stroke='%23393630' stroke-width='3'/%3E%3C/svg%3E")

def cite(m):
    n = m.group(1)
    return f'<sup class="cite"><a href="#src-{n}" aria-label="Source {n}">{n}</a></sup>'

def build():
    body = read(SRC, 'body.html')
    body = re.sub(r'\{\{c:(\d+)\}\}', cite, body)
    for k, v in ICONS.items():
        body = body.replace('{{%s}}' % k, v)
    left = re.findall(r'\{\{[^}]*\}\}|__[A-Z_]+__', body.replace('__LOGO_WHITE__', '').replace('__LOGO__', ''))
    if left:
        sys.exit(f'unresolved placeholders: {sorted(set(left))}')
    body = (body.replace('__LOGO_WHITE__', b64(HERE, 'assets', 'entegris-logo-white.png'))
                .replace('__LOGO__', b64(HERE, 'assets', 'entegris-logo.png')))
    css = read(SRC, 'style.css')
    for key, fn in FONTS.items():
        css = css.replace(f'__FONT_{key}__', b64(HERE, 'assets', 'fonts', fn))
    if re.search(r'__FONT_[A-Z_]+__', css):
        sys.exit('unresolved font placeholder in style.css')
    tracked = ','.join("['%s','%s','%s']" % tuple(t) for t in TRACKED)
    config = "window.COURSE_TRACKED=[%s];window.COURSE_STORE_PREFIX='%s';" % (tracked, STORE_PREFIX)
    # facilitator narration: page id -> transcript; audio lives in assets/audio/narr/<id>.mp3
    narr = {x['id']: x['text'] for x in json.load(open(os.path.join(HERE, 'narration', 'scripts.json'), encoding='utf-8'))}
    for nid in narr:
        if not os.path.isfile(os.path.join(HERE, 'assets', 'audio', 'narr', nid + '.mp3')):
            sys.exit('missing narration audio: ' + nid)
    config += 'window.COURSE_NARR=%s;' % json.dumps(narr, ensure_ascii=False).replace('</', '<\\/')
    # course chat helper: curated answers written from the course text (no AI service, nothing sent)
    qa = json.load(open(os.path.join(HERE, 'chat', 'qa.json'), encoding='utf-8'))
    qa_ids = {x['id'] for x in qa}
    for x in qa:
        bad = [n for n in x.get('next', []) if n not in qa_ids]
        if bad or (x.get('p') and x['p'] not in narr):
            sys.exit('chat/qa.json: bad link in %s: %s %s' % (x['id'], bad, x.get('p')))
    config += 'window.COURSE_QA=%s;' % json.dumps(qa, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    # partner mark (optional): assets/partner-logo.png (for light pages) and partner-logo-white.png (for dark pages)
    wm_l, wm_d = os.path.join(HERE, 'assets', 'partner-logo.png'), os.path.join(HERE, 'assets', 'partner-logo-white.png')
    if os.path.isfile(wm_l) and os.path.isfile(wm_d):
        config += 'window.COURSE_WM=%s;' % json.dumps({'name': PARTNER, 'light': 'data:image/png;base64,' + b64(wm_l), 'dark': 'data:image/png;base64,' + b64(wm_d)})
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{TITLE}</title>
<meta name="description" content="{DESC}" />
<meta name="theme-color" content="#393630" />
<meta name="robots" content="noindex" />
<link rel="icon" href="{FAVICON}" />
<link rel="preload" as="image" href="assets/img/cover-floor-start.webp" />
<script>document.documentElement.classList.add('paged');</script>
<style>
{css}
</style>
</head>
<body>
{body}
<script>{config}</script>
<script>
{read(SRC, 'pager.js')}
</script>
<script>
{read(SRC, 'app.js')}
</script>
</body>
</html>
'''
    out = os.path.join(HERE, 'index.html')
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    os.makedirs(os.path.join(DOCS, 'assets', 'video'), exist_ok=True)
    shutil.copyfile(out, os.path.join(DOCS, 'index.html'))
    vids = os.path.join(HERE, 'assets', 'video')
    for fn in (os.listdir(vids) if os.path.isdir(vids) else []):
        shutil.copyfile(os.path.join(vids, fn), os.path.join(DOCS, 'assets', 'video', fn))
    imgs = os.path.join(HERE, 'assets', 'img')   # pictures the page links to (the cover)
    if os.path.isdir(imgs):
        os.makedirs(os.path.join(DOCS, 'assets', 'img'), exist_ok=True)
        for fn in os.listdir(imgs):
            shutil.copyfile(os.path.join(imgs, fn), os.path.join(DOCS, 'assets', 'img', fn))
    narr_src = os.path.join(HERE, 'assets', 'audio', 'narr')
    os.makedirs(os.path.join(DOCS, 'assets', 'audio', 'narr'), exist_ok=True)
    for fn in os.listdir(narr_src):
        shutil.copyfile(os.path.join(narr_src, fn), os.path.join(DOCS, 'assets', 'audio', 'narr', fn))
    print(f'web  vuca/index.html  {len(html)/1024:.0f} KB  (+ assets/video, copied to docs/vuca/)')
    sys.path.insert(0, os.path.join(HERE, 'sim'))
    import build as sim_build  # vuca/sim/build.py: the live simulation linked from section 06
    sim_build.build()

if __name__ == '__main__':
    build()
