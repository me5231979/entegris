#!/usr/bin/env python3
"""Build the live simulation "Second shift, line 3" into vuca/sim/index.html.

Inlines CSS, JS, fonts and the white logo; pictures and voice lines stay in vuca/sim/assets/.
The page only offers a voice line when its mp3 exists in assets/audio/, so the list of
files there is written into the page as window.SIM_AUDIO.
Copies the page and its assets to docs/vuca/sim/ for GitHub Pages.
Run: python3 vuca/sim/build.py (vuca/build.py also runs it).
"""
import base64, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
VUCA = os.path.dirname(HERE)
DOCS = os.path.join(os.path.dirname(VUCA), 'docs', 'vuca', 'sim')
FONTS = {
    'OS_400': 'open-sans-latin-400-normal.woff2',
    'OS_600': 'open-sans-latin-600-normal.woff2',
    'OS_700': 'open-sans-latin-700-normal.woff2',
    'RC_300': 'roboto-condensed-latin-300-normal.woff2',
    'RC_400': 'roboto-condensed-latin-400-normal.woff2',
    'RC_700': 'roboto-condensed-latin-700-normal.woff2',
}
TITLE = 'Second shift, line 3 | Live simulation | VUCA for Team Leaders'
DESC = 'A live VUCA simulation for Entegris team leaders: lead a night shift through a drifting process.'
FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E"
           "%3Crect width='32' height='32' fill='%23fff'/%3E%3Ccircle cx='12' cy='16' r='8' fill='none' stroke='%23B31A1B' stroke-width='3'/%3E"
           "%3Ccircle cx='20' cy='16' r='8' fill='none' stroke='%23393630' stroke-width='3'/%3E%3C/svg%3E")

def read(*p, mode='r'):
    with open(os.path.join(*p), mode, **({} if 'b' in mode else {'encoding': 'utf-8'})) as f:
        return f.read()

def b64(*p):
    return base64.b64encode(read(*p, mode='rb')).decode('ascii')

def build():
    body = read(SRC, 'sim.html').replace('__LOGO_WHITE__', b64(VUCA, 'assets', 'entegris-logo-white.png'))
    css = read(SRC, 'sim.css')
    for key, fn in FONTS.items():
        css = css.replace(f'__FONT_{key}__', b64(VUCA, 'assets', 'fonts', fn))
    js = read(SRC, 'sim.js')
    adir = os.path.join(HERE, 'assets', 'audio')
    voices = sorted(n[:-4] for n in os.listdir(adir) if n.endswith('.mp3')) if os.path.isdir(adir) else []
    js = 'window.SIM_AUDIO=' + json.dumps(voices) + ';\n' + js
    left = re.findall(r'__[A-Z_]+__', body + css + js)
    if left:
        sys.exit(f'unresolved placeholders: {sorted(set(left))}')
    html = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{TITLE}</title>
<meta name="description" content="{DESC}">
<meta name="robots" content="noindex">
<link rel="icon" href="{FAVICON}">
<style>{css}</style>
</head>
<body>
{body}
<script>{js}</script>
</body>
</html>
'''
    with open(os.path.join(HERE, 'index.html'), 'w', encoding='utf-8') as f:
        f.write(html)
    if os.path.isdir(DOCS):
        shutil.rmtree(DOCS)
    os.makedirs(DOCS)
    shutil.copy(os.path.join(HERE, 'index.html'), DOCS)
    shutil.copytree(os.path.join(HERE, 'assets'), os.path.join(DOCS, 'assets'), ignore=shutil.ignore_patterns('.gitkeep'))
    print(f'built sim: {len(html) // 1024} KB page, {len(voices)} voice lines, copied to {os.path.relpath(DOCS, os.path.dirname(VUCA))}')
    import scorm  # vuca/sim/scorm.py: the SCORM 1.2 package for an LMS
    scorm.build()

if __name__ == '__main__':
    build()
