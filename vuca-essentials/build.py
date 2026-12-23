#!/usr/bin/env python3
"""Build an Entegris web course into <course>/index.html.

One HTML file with inline CSS, JS, fonts and logos, plus the cover video in
assets/video/. The build copies the page and its media to docs/<course>/ for
GitHub Pages. Source lives in <course>/src/. Run: python3 <course>/build.py

Optional features switch on when their data is present:
  narration/scripts.json + assets/audio/narr/<id>.mp3   Listen button (references/narration.md)
  chat/qa.json                                          Ask the course (references/chat.md)
  calendar/cues.json                                    spaced refreshers for the calendar button
  sim/build.py                                          live simulation (references/simulation.md)
Worked examples of each data file are in examples/. Copy and rewrite them;
never ship the VUCA answers or scripts in another course.
"""
import json, base64, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, 'src')
ROOT = os.path.dirname(HERE)
SLUG = os.path.basename(HERE)  # the course folder name, e.g. 'vuca'
DOCS = os.path.join(ROOT, 'docs', SLUG)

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
    ['name', '01', 'Ask: the four conditions'], ['respond', '02', 'Match: four responses'],
    ['tell', '03', 'Tell: the team update'], ['apply', '04', 'The live shift'],
    ['quiz', '05', 'Knowledge check'], ['nextstep', '06', 'Your action plan'],
]
STORE_PREFIX = 'vucaess-'
PARTNER = 'Redberry'   # alt text for the partner logo on the cover; the mark shows only if the two logo files exist
TITLE = 'VUCA for Team Leaders: Essentials | Entegris'
DESC = ('A 30-minute Entegris web course for team leaders: ask what makes a situation difficult, match '
        'the response, tell your team, and lead a live second shift.')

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

def settings_strings():
    """English strings that live in this file and in calendar/cues.json, by id (see i18n.py)."""
    import i18n
    out = [TITLE, DESC, 'Source', 'Language'] + [t[2] for t in TRACKED]
    cues = os.path.join(HERE, 'calendar', 'cues.json')
    if os.path.isfile(cues):
        for days, title, text in json.load(open(cues, encoding='utf-8')):
            out += [title, text]
    return {i18n.uid(x): x for x in out}

GLOBE = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" '
         'stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>')
# the language picker: a native select laid over a small button, so it works with a keyboard, a screen reader and a phone
PICK_CSS = (
    '.lang-pick{ position:relative; display:inline-flex; align-items:center; gap:8px; min-height:44px; padding:8px 12px; border:1px solid #A9A6A2; '
    'background:#fff; color:#393630; font-size:.85rem; font-weight:600; white-space:nowrap; }\n'
    '.lang-pick:hover{ border-color:#393630; }\n'
    '.lang-pick select{ position:absolute; inset:0; width:100%; height:100%; opacity:0; cursor:pointer; font-size:16px; }\n'
    '.lang-pick:focus-within{ outline:2px solid var(--focus,#2A6A83); outline-offset:3px; }\n'
    '@media (max-width:420px){ .lang-pick{ padding:8px 8px; } .lang-pick svg{ display:none; } }\n'
    '@media print{ .lang-pick{ display:none; } }\n')
# Chinese, Japanese and Korean pages: the brand fonts have no such glyphs, so name the system fonts and drop the Latin letter-spacing
CJK_FONTS = {
    'zh-CN': "'PingFang SC','Microsoft YaHei','Noto Sans SC','Noto Sans CJK SC','Hiragino Sans GB'",
    'zh-TW': "'PingFang TC','Microsoft JhengHei','Noto Sans TC','Noto Sans CJK TC'",
    'ja': "'Hiragino Sans','Yu Gothic','Meiryo','Noto Sans JP','Noto Sans CJK JP'",
    'ko': "'Apple SD Gothic Neo','Malgun Gothic','Noto Sans KR','Noto Sans CJK KR'",
}

def cjk_css(lang):
    f = CJK_FONTS.get(lang)
    if not f:
        return ''
    return (":root{ --sans:'Open Sans',%s,system-ui,sans-serif; --head:'Roboto Condensed',%s,sans-serif; --label:'Roboto Condensed',%s,sans-serif; }\n"
            "html *, .cover-course{ letter-spacing:0 !important; }\nbody{ line-break:strict; line-height:1.7; }\n"
            "h1, h2, h3, .cover-title, .bigq{ line-height:1.3; }\n%s" % (f, f, f, "body{ word-break:keep-all; overflow-wrap:anywhere; }\n" if lang == 'ko' else ''))

# This course's own finish on the shared stylesheet. src/style.css is shared with other courses and
# is not edited here; the differences are made at build time.
TYPE_SCALE = (.75, .8125, .875, .9375, 1, 1.125, 1.25, 1.5, 1.75, 2, 2.5, 3)
_SPACING = re.compile(r'(?<![\w-])((?:margin|padding)(?:-(?:top|right|bottom|left|inline|block)(?:-(?:start|end))?)?|(?:row-|column-)?gap)(\s*:\s*)([^;{}]+)')
_PX = re.compile(r'(?<![\w.#])(-?)(\d+(?:\.\d+)?)px')
_REM = re.compile(r'(font-size\s*:\s*)(\d*\.?\d+)rem')

def polish(css):
    """Spacing on a 4px grid, type sizes on one scale, then src/polish.css on top."""
    def px(m):
        v = float(m.group(2))
        return m.group(0) if v < 4 else '%s%dpx' % (m.group(1), max(4, int(round(v / 4.0)) * 4))
    css = _SPACING.sub(lambda m: m.group(1) + m.group(2) + _PX.sub(px, m.group(3)), css)
    def rem(m):
        v = float(m.group(2))
        return m.group(0) if v > 3.2 else '%s%srem' % (m.group(1), ('%g' % min(TYPE_SCALE, key=lambda x: abs(x - v))))
    css = _REM.sub(rem, css)
    extra = os.path.join(SRC, 'polish.css')
    return css + ('\n' + read(SRC, 'polish.css') if os.path.isfile(extra) else '')

RTL_FONTS = {'he': "'Segoe UI','Arial Hebrew','Noto Sans Hebrew',Arial"}
RTLCSS_DIRS = [os.path.join(HERE, 'node_modules'), os.environ.get('NODE_PATH', '')]

def rtl_css(css):
    """The stylesheet mirrored for a right-to-left language (Hebrew). Made once with the rtlcss
    package (npm i rtlcss) and kept in i18n/style.rtl.css, so a normal build needs no Node."""
    import hashlib, subprocess
    stamp = '/* mirrored from src/style.css %s by rtlcss. Do not edit. */\n' % hashlib.sha1(css.encode('utf-8')).hexdigest()
    path = os.path.join(HERE, 'i18n', 'style.rtl.css')
    if os.path.isfile(path):
        old = open(path, encoding='utf-8').read()
        if old.startswith(stamp):
            return old[len(stamp):]
    env = dict(os.environ, NODE_PATH=os.pathsep.join(x for x in RTLCSS_DIRS if x))
    js = "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>process.stdout.write(require('rtlcss').process(s)))"
    try:
        out = subprocess.run(['node', '-e', js], input=css.encode('utf-8'), capture_output=True, env=env, check=True).stdout.decode('utf-8')
    except Exception as e:
        sys.exit('src/style.css changed and i18n/style.rtl.css is out of date. Install rtlcss (npm i rtlcss) and build again. ' + str(e)[:200])
    with open(path, 'w', encoding='utf-8') as f:
        f.write(stamp + out)
    return out

def rtl_extra(lang):
    f = RTL_FONTS.get(lang, "'Segoe UI',Arial")
    return (":root{ --sans:'Open Sans',%s,system-ui,sans-serif; --head:'Roboto Condensed',%s,sans-serif; --label:'Roboto Condensed',%s,sans-serif; }\n"
            "html *, .cover-course{ letter-spacing:0 !important; }\n"
            "svg.ic-dir, #pgPrev svg, #pgNext svg{ transform:scaleX(-1); }\n"
            "video, .film, .hf, .coach-clip video{ direction:ltr; }\n"
            "sup.cite{ unicode-bidi:isolate; }\n"
            "h1, h2, h3, .cover-title, .bigq{ line-height:1.2; }\n"
            "@media print{ #printSummary .ps-do::before{ content:'\\2190'; } }\n" % (f, f, f))

def rtl_js(pager_js, app_js):
    """Right-to-left reading: the next page is to the left, so the arrow keys and the swipe swap."""
    swaps = [(pager_js, "go(cur + (e.key === 'ArrowRight' ? 1 : -1));", "go(cur + (e.key === 'ArrowLeft' ? 1 : -1));"),
             (pager_js, "go(cur + (dx < 0 ? 1 : -1));", "go(cur + (dx > 0 ? 1 : -1));")]
    for src, a, b in swaps:
        if a not in src:
            sys.exit('rtl: pager.js no longer has ' + a)
        pager_js = pager_js.replace(a, b)
    a = "if(e.key === 'ArrowRight') j = (i + 1) % tabs.length; else if(e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;"
    if a not in app_js:
        sys.exit('rtl: app.js no longer has the tab arrow keys')
    app_js = app_js.replace(a, a.replace('ArrowRight', 'ArrowX').replace('ArrowLeft', 'ArrowRight').replace('ArrowX', 'ArrowLeft'))
    return pager_js, app_js

# Words and punctuation that script code builds outside the string literals a language file can key:
# (", done", ", not done", question label before the number, between number and section, after the section, list joiner, full stop after a bold answer)
# Bare figures in body.html (no words, so not in the language files): thousands separators per language.
NUMBERS = {'<b>~9,000</b>': {'fr': '<b>~9\u202f000</b>', 'de': '<b>~9.000</b>'}}

CODE_WORDS = {
    'zh-CN': ('，已完成', '，未完成', '第 ', ' 题（', '）', '；', '。'),
    'zh-TW': ('，已完成', '，未完成', '第 ', ' 題（', '）', '；', '。'),
    'ja':    ('、完了', '、未完了', '問', '（', '）', '、', '。'),
    'ko':    (', 완료', ', 미완료', '', '번 문항 (', ')', '; ', '. '),
    'ms':    (', selesai', ', belum selesai', 'Soalan ', ' (', ')', '; ', '. '),
    'de':    (', erledigt', ', nicht erledigt', 'Frage ', ' (', ')', '; ', '. '),
    'fr':    (', terminé', ', non terminé', 'Question ', ' (', ')', ' ; ', '. '),
    'he':    (', הושלם', ', לא הושלם', 'שאלה ', ' (', ')', '; ', '. '),
}

# The stepped drill's button, "Next event" (the course has one stepped drill, data-step="Event").
NEXT_STEP = {'fr': 'Événement suivant', 'ms': 'Kejadian seterusnya'}

def code_words(app_js, lang, done_word):
    """Swap those few words, and make dates follow the page language instead of the browser's."""
    w = CODE_WORDS.get(lang)
    swaps = [("toLocaleDateString(undefined,", "toLocaleDateString('%s'," % lang),
             ("toLocaleDateString()", "toLocaleDateString('%s')" % lang),
             # a section's button once it is marked: English drops the word "Mark"; other languages show the word for "Done"
             ("var doneTxt = label.replace(/^Mark /, ''); doneTxt = doneTxt.charAt(0).toUpperCase() + doneTxt.slice(1);",
              "var doneTxt = %s;" % json.dumps(done_word, ensure_ascii=False))]
    if w:
        swaps += [("(d ? ', done' : ', not done')", "(d ? %s : %s)" % (json.dumps(w[0], ensure_ascii=False), json.dumps(w[1], ensure_ascii=False))),
                  ("return 'Q' + (i+1) + ' (' + REVISIT[i] + ')'; }).join('; ')",
                   "return %s + (i+1) + %s + REVISIT[i] + %s; }).join(%s)" % tuple(json.dumps(x, ensure_ascii=False) for x in w[2:6])),
                  ("'</b>. ' + esc(why)", "'</b>%s' + esc(why)" % w[6]),
                  # the full stop the update builder adds after what the learner typed
                  ("(/[.!?]$/.test(v) ? '' : '.')", "(/[.!?。！？]$/.test(v) ? '' : %s)" % json.dumps(w[6].strip(), ensure_ascii=False)),
                  ("' (objectives met).' : '.')", "' (objectives met).' : %s)" % json.dumps(w[6].strip(), ensure_ascii=False))]
    if lang in NEXT_STEP:   # languages where "next" follows the noun: the whole button label, not two pieces
        swaps.append(("nxt.textContent = 'Next ' + word.toLowerCase();", "nxt.textContent = %s;" % json.dumps(NEXT_STEP[lang], ensure_ascii=False)))
    for a, b in swaps:
        if a not in app_js:
            sys.exit('code_words: app.js no longer has ' + a)
        app_js = app_js.replace(a, b)
    return app_js

# Videos whose length the page states. A dubbed video runs as long as its voice, so each
# language page states its own length (i18n/video/lengths.json, written by: python3 i18n.py lengths).
TIMED_VIDEOS = ('overview', 'coach-welcome', 'coach-ask', 'coach-match', 'coach-tell', 'coach-close')
TIMED_CLIPS = {'stabilize': 'Boxes arrive', 'explore': 'Fog hides', 'simplify': 'Everyone pulls', 'test': 'Two arrows'}


def video_lengths(tr, lang, body_src):
    """Copies of tr['page'] and tr['js'] with each stated video length changed to this language's video."""
    import i18n
    path = os.path.join(HERE, 'i18n', 'video', 'lengths.json')
    if not os.path.isfile(path):
        return tr['page'], tr['js'], {}
    with open(path, encoding='utf-8') as f:
        secs = json.load(f)
    en, mine = secs.get('en', {}), secs.get(lang, {})
    have = os.path.join(HERE, 'assets', 'video', lang)
    for name in list(TIMED_VIDEOS) + list(TIMED_CLIPS):
        if os.path.isfile(os.path.join(have, name + '.mp4')) and name not in mine:
            sys.exit('i18n/video/lengths.json has no length for %s/%s.mp4. Run: python3 i18n.py lengths' % (lang, name))
    page, js = dict(tr['page']), dict(tr['js'])
    english = {}
    i18n.walk_html(body_src, found=english)

    def swap(text, was, now, where):
        hits = re.findall(r'(?<!\d)%d(?!\d)' % was, text)
        if len(hits) != 1:
            sys.exit('video length: expected one "%d" in the %s translation of %s, found %d' % (was, lang, where, len(hits)))
        return re.sub(r'(?<!\d)%d(?!\d)' % was, str(now), text)

    rounded = [round(en[n]) for n in TIMED_VIDEOS if n in en]
    if len(set(rounded)) != len(rounded):      # each stated length is how a translation finds its video
        sys.exit('two English videos round to the same number of seconds (%s). Make one a little longer: see DUB_TAIL in i18n/video-src/tools/dub.py' % sorted(rounded))
    by_number = {round(en[n]): n for n in TIMED_VIDEOS if n in en and n in mine}
    for uid, text in english.items():
        for was, name in by_number.items():
            if re.search(r'(?<!\d)%d(?:-second| seconds)' % was, text) and round(mine[name]) != was:
                page[uid] = swap(page[uid], was, round(mine[name]), repr(text[:50]))
        for name, words in TIMED_CLIPS.items():
            if text.startswith('Clip with voice') and words in text and name in mine and round(mine[name]) != round(en[name]):
                page[uid] = swap(page[uid], round(en[name]), round(mine[name]), repr(text[:50]))
    for text in list(js):
        for was, name in by_number.items():
            if re.search(r'(?<!\d)%d(?:-second| seconds)' % was, text) and round(mine[name]) != was:
                js[text] = swap(js[text], was, round(mine[name]), repr(text[:50]))
    notes = {n: (round(en[n]), round(mine[n])) for n in TIMED_CLIPS if n in en and n in mine and round(en[n]) != round(mine[n])}
    return page, js, notes


LANG_ORDER = ['zh-CN', 'zh-TW', 'ja', 'ko', 'ms', 'de', 'fr', 'he']   # order in the language picker, after English

def copy_tree(src, dst):
    """Copy a media folder and its language folders to docs/."""
    if not os.path.isdir(src):
        return
    for base, dirs, files in os.walk(src):
        out = os.path.join(dst, os.path.relpath(base, src))
        os.makedirs(out, exist_ok=True)
        for fn in files:
            shutil.copyfile(os.path.join(base, fn), os.path.join(out, fn))

def render(tr, langs):
    """Write one page: index.html for English (tr is None) or <lang>.html from a language file (see i18n.py)."""
    import i18n
    lang = tr['_lang'] if tr else 'en'
    rtl = bool(tr) and tr.get('_dir') == 'rtl'
    T = (lambda x: tr['settings'][i18n.uid(x)]) if tr else (lambda x: x)
    body = read(SRC, 'body.html')
    if tr:
        tr = dict(tr)
        tr['page'], tr['js'], clip_notes = video_lengths(tr, lang, body)
        try:
            body = i18n.walk_html(body, tr=tr['page'])
        except KeyError as e:
            sys.exit('i18n/%s.json has no translation for %s. Run: python3 i18n.py check %s' % (lang, e, lang))
        for name, (was, now) in clip_notes.items():      # the short note under each response clip is one shared string
            at = body.index('assets/video/%s.mp4' % name)
            m = re.compile(r'(<span class="film-note">)([^<]*)(</span>)').search(body, at)
            if not m or len(re.findall(r'(?<!\d)%d(?!\d)' % was, m.group(2))) != 1:
                sys.exit('video length: no "%d" in the note under the %s clip (%s)' % (was, name, lang))
            body = body[:m.start(2)] + re.sub(r'(?<!\d)%d(?!\d)' % was, str(now), m.group(2)) + body[m.end(2):]
    if tr:      # figures the page prints outside any sentence follow the language's number style
        for en, per in NUMBERS.items():
            if en not in body:
                sys.exit('NUMBERS: %r is no longer in body.html' % en)
            body = body.replace(en, per.get(lang, en))
    src_word = T('Source')
    body = re.sub(r'\{\{c:(\d+)\}\}', lambda m: '<sup class="cite"><a href="#src-%s" aria-label="%s %s">%s</a></sup>' % (m.group(1), src_word, m.group(1), m.group(1)), body)
    for k, v in ICONS.items():
        if rtl and k == 'arrow':      # arrows point the way the reading goes
            v = v.replace('class="ic"', 'class="ic ic-dir"', 1)
        body = body.replace('{{%s}}' % k, v)
    left = re.findall(r'\{\{[^}]*\}\}|__[A-Z_]+__', body.replace('__LOGO_WHITE__', '').replace('__LOGO__', ''))
    if left:
        sys.exit(f'unresolved placeholders: {sorted(set(left))}')
    body = (body.replace('__LOGO_WHITE__', b64(HERE, 'assets', 'entegris-logo-white.png'))
                .replace('__LOGO__', b64(HERE, 'assets', 'entegris-logo.png')))
    if langs:   # language picker, in the top bar of every page
        all_l = [('en', 'English', 'EN', 'index.html')] + [(x['_lang'], x['_name'], x.get('_short', x['_name']), x['_lang'] + '.html') for x in langs]
        opts = ''.join('<option value="%s" lang="%s"%s>%s</option>' % (f, c, ' selected' if c == lang else '', n) for c, n, sh, f in all_l)
        short = [sh for c, n, sh, f in all_l if c == lang][0]
        pick = ('<div class="lang-pick">%s<span aria-hidden="true">%s</span><select id="langPick" aria-label="%s">%s</select></div>\n        '
                % (GLOBE, short, T('Language'), opts))
        anchor = '<button type="button" class="prog-btn"'
        if anchor not in body:
            sys.exit('language picker: no progress button in the top bar to sit beside')
        body = body.replace(anchor, pick + anchor, 1)
    if tr:      # media made for this language (captions, dubbed video) replaces the English file
        def local(m):
            fn = m.group(1)
            return 'assets/video/%s/%s' % (lang, fn) if os.path.isfile(os.path.join(HERE, 'assets', 'video', lang, fn)) else m.group(0)
        body = re.sub(r'assets/video/([A-Za-z0-9_.-]+\.(?:mp4|vtt|jpg|webp))', local, body)
        body = re.sub(r'<track([^>]*?)srclang="en" label="English"([^>]*?src="assets/video/%s/[^>]*)>' % re.escape(lang),
                      lambda m: '<track%ssrclang="%s" label="%s"%s>' % (m.group(1), lang, tr['_name'], m.group(2)), body)
    css = polish(read(SRC, 'style.css'))
    if rtl:
        css = rtl_css(css)
    for key, fn in FONTS.items():
        css = css.replace(f'__FONT_{key}__', b64(HERE, 'assets', 'fonts', fn))
    if re.search(r'__FONT_[A-Z_]+__', css):
        sys.exit('unresolved font placeholder in style.css')
    for en, loc in (tr['css'].items() if tr else []):   # the few words the stylesheet prints
        if "content:'%s'" % en not in css:
            sys.exit('i18n css: no content:%r in style.css' % en)
        css = css.replace("content:'%s'" % en, "content:'%s'" % loc)
    if langs:
        css += '\n' + PICK_CSS
    css += cjk_css(lang)
    if rtl:
        css += rtl_extra(lang)
    tracked = ','.join("['%s','%s','%s']" % (t[0], t[1], T(t[2])) for t in TRACKED)
    config = "window.COURSE_TRACKED=[%s];window.COURSE_STORE_PREFIX='%s';window.COURSE_LANG='%s';" % (tracked, STORE_PREFIX, lang)
    # facilitator narration (optional): page id -> transcript; audio in assets/audio/narr/<id>.mp3,
    # or assets/audio/narr/<lang>/<id>.mp3 with the transcripts in the language file's "narration" part
    narr, narr_dir = {}, os.path.join(HERE, 'assets', 'audio', 'narr')
    narr_json = os.path.join(HERE, 'narration', 'scripts.json')
    if os.path.isfile(narr_json):
        narr = {x['id']: x['text'] for x in json.load(open(narr_json, encoding='utf-8'))}
        if tr:
            have = tr.get('narration') or {}
            done = all(k in have and os.path.isfile(os.path.join(narr_dir, lang, k + '.mp3')) for k in narr)
            narr = {k: have[k] for k in narr} if done else {}     # no recording yet: the Listen button stays hidden
        for nid in narr:
            if not os.path.isfile(os.path.join(narr_dir, lang if tr else '', nid + '.mp3')):
                sys.exit('missing narration audio: ' + nid)
        if narr:
            config += 'window.COURSE_NARR=%s;' % json.dumps(narr, ensure_ascii=False).replace('</', '<\\/')
    # course chat helper (optional): curated answers written from the course text (no AI service, nothing sent)
    qa_json = os.path.join(HERE, 'chat', 'qa.json')
    if os.path.isfile(qa_json) and not tr:
        qa = json.load(open(qa_json, encoding='utf-8'))
        qa_ids = {x['id'] for x in qa}
        for x in qa:
            bad = [n for n in x.get('next', []) if n not in qa_ids]
            if bad or (narr and x.get('p') and x['p'] not in narr):
                sys.exit('chat/qa.json: bad link in %s: %s %s' % (x['id'], bad, x.get('p')))
        config += 'window.COURSE_QA=%s;' % json.dumps(qa, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    # calendar refreshers (optional): [[days from today, title, text], ...] for the "Add refreshers" button
    cues_json = os.path.join(HERE, 'calendar', 'cues.json')
    if os.path.isfile(cues_json):
        cues = [[d, T(title), T(text)] for d, title, text in json.load(open(cues_json, encoding='utf-8'))]
        config += 'window.COURSE_CUES=%s;' % json.dumps(cues, ensure_ascii=False).replace('</', '<\\/')
    # partner mark (optional): assets/partner-logo.png (for light pages) and partner-logo-white.png (for dark pages)
    wm_l, wm_d = os.path.join(HERE, 'assets', 'partner-logo.png'), os.path.join(HERE, 'assets', 'partner-logo-white.png')
    if os.path.isfile(wm_l) and os.path.isfile(wm_d):
        config += 'window.COURSE_WM=%s;' % json.dumps({'name': PARTNER, 'light': 'data:image/png;base64,' + b64(wm_l), 'dark': 'data:image/png;base64,' + b64(wm_d)})
    if 'href="sim/index.html"' in body and not os.path.isfile(os.path.join(HERE, 'sim', 'build.py')):
        print('note: the page links to sim/index.html but there is no sim/ folder. Build one '
              '(references/simulation.md) or remove the simulation block from src/body.html.')
    pager_js, app_js = read(SRC, 'pager.js'), read(SRC, 'app.js')
    if tr:
        js_tr = dict(tr['js'])
        for word in ('Wrap-up',):      # a page label in pager.js that is also a string of the page
            js_tr.setdefault(word, tr['page'].get(i18n.uid(word), word))
        if narr:
            js_tr['assets/audio/narr/'] = 'assets/audio/narr/%s/' % lang
        app_js = code_words(app_js, lang, tr['js'].get('Done', 'Done'))     # before the literals are swapped
        pager_js, app_js = i18n.js_translate(pager_js, js_tr), i18n.js_translate(app_js, js_tr)
    if rtl:
        pager_js, app_js = rtl_js(pager_js, app_js)
    pick_js = ("<script>(function(){var s=document.getElementById('langPick');if(!s)return;var here=s.value;"
               "s.addEventListener('change',function(){location.href=s.value+location.hash;});"
               "window.addEventListener('pageshow',function(){s.value=here;});})();</script>\n") if langs else ''
    dir_attr = ' dir="rtl"' if rtl else ''
    html = f"""<!DOCTYPE html>
<html lang="{lang}"{dir_attr}>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>{T(TITLE)}</title>
<meta name="description" content="{T(DESC)}" />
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
{pager_js}
</script>
<script>
{app_js}
</script>
{pick_js}</body>
</html>
"""
    name = (lang + '.html') if tr else 'index.html'
    out = os.path.join(HERE, name)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    os.makedirs(DOCS, exist_ok=True)
    shutil.copyfile(out, os.path.join(DOCS, name))
    print(f'web  {SLUG}/{name}  {len(html)/1024:.0f} KB  (copied to docs/{SLUG}/)'
          f'  narration: {"on" if narr else "off"}  chat: {"on" if os.path.isfile(qa_json) and not tr else "off"}')

def build():
    import i18n
    names = i18n.languages()
    only = os.environ.get('COURSE_LANGS')        # e.g. COURSE_LANGS=zh-CN,he to build a subset while others are in work
    if only is not None:
        names = [n for n in names if n in only.split(',')]
    names.sort(key=lambda n: (LANG_ORDER.index(n) if n in LANG_ORDER else len(LANG_ORDER), n))
    langs = [i18n.load(l) for l in names]
    render(None, langs)
    for tr in langs:
        render(tr, langs)
    for kind in ('video', 'img'):          # media the pages link to
        copy_tree(os.path.join(HERE, 'assets', kind), os.path.join(DOCS, 'assets', kind))
    if os.path.isfile(os.path.join(HERE, 'narration', 'scripts.json')):
        copy_tree(os.path.join(HERE, 'assets', 'audio', 'narr'), os.path.join(DOCS, 'assets', 'audio', 'narr'))
    if os.path.isfile(os.path.join(HERE, 'sim', 'build.py')):
        sys.path.insert(0, os.path.join(HERE, 'sim'))
        import build as sim_build  # <course>/sim/build.py: the live simulation
        sim_build.build()

if __name__ == '__main__':
    sys.path.insert(0, HERE)
    build()
