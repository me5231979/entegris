#!/usr/bin/env python3
"""Languages for an Entegris web course.

English is the source. Every string a learner can read or hear is pulled out
of src/body.html, src/app.js, src/pager.js and the build settings into
i18n/source.json. A language is one file, i18n/<lang>.json, that maps each
string's id to its translation. build.py then writes <lang>.html beside
index.html, with a language picker in both.

  python3 i18n.py extract          rewrite i18n/source.json from the English source
  python3 i18n.py check <lang>     list ids that <lang>.json is missing or no longer needs

A language file has three parts. "page" and "settings" map an id to the
translation; an id is the first 8 hex digits of the SHA-1 of the English
string, so a changed English sentence is a new id and the build stops and
names it instead of shipping a stale translation. "js" maps an English string
literal of src/app.js or src/pager.js, exactly as written between its quotes,
to the translation; only the literals listed there are swapped. "css" does
the same for the few words in src/style.css (content:'...'). i18n/README.md
explains the pieces of sentences in "js" and how they join.

Units in the page are whole runs of text with their inline tags (strong, a,
span and so on), so a translator can reorder a sentence. Keep every tag,
{{token}} and &entity; of the English string in the translation.
"""
import hashlib, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = os.path.join(HERE, 'i18n')

INLINE = {'a', 'strong', 'em', 'b', 'i', 'span', 'abbr', 'sup', 'sub', 'code', 'cite', 'br', 'kbd', 'small', 'mark', 'q', 'u', 'wbr'}
RAW = {'script', 'style'}                       # never translated in place
ATTRS = ('aria-label', 'alt', 'title', 'placeholder', 'data-why', 'data-fb', 'data-print', 'data-label', 'data-empty',
         'data-pg', 'data-step', 'data-revisit', 'data-nar-label')
OPTS = ('data-opts',)                           # key:Label|key:Label, the labels are translated
TOKEN = re.compile(r'<!--.*?-->|<[^>]+>', re.S)
LETTER = re.compile(r'[A-Za-z]{2,}')


def uid(text):
    return hashlib.sha1(text.encode('utf-8')).hexdigest()[:8]


def norm(text):
    return re.sub(r'\s+', ' ', text).strip()


def tagname(tok):
    m = re.match(r'</?\s*([a-zA-Z0-9-]+)', tok)
    return m.group(1).lower() if m else ''


def walk_html(html, tr=None, found=None):
    """Go through the page once. With tr (id -> translation) return the page
    translated; with found (a dict) collect id -> English string."""
    out, run, raw = [], [], None
    pos = 0
    toks = []
    for m in TOKEN.finditer(html):
        if m.start() > pos:
            toks.append(('text', html[pos:m.start()]))
        toks.append(('tag', m.group(0)))
        pos = m.end()
    if pos < len(html):
        toks.append(('text', html[pos:]))

    def has_words(text):
        return bool(LETTER.search(re.sub(r'<[^>]+>|\{\{[^}]*\}\}|&[a-z#0-9]+;', '', text)))

    def unit(joined):
        if not has_words(joined):
            return joined
        lead = re.match(r'\s*', joined).group(0)
        trail = re.search(r'\s*$', joined).group(0)
        key = norm(joined)
        if found is not None:
            found[uid(key)] = key
        if tr is None:
            return joined
        if uid(key) not in tr:
            raise KeyError(uid(key) + ' ' + key[:80])
        return lead + tr[uid(key)] + trail

    def process(items):
        """items: ('text', s) and ('tag', s) of one run. A run that is only
        whole elements side by side is taken one element at a time, so a row
        of links is a row of short strings and not one string full of tags."""
        parts, i = [], 0                      # top level: ('text', s) or ('el', open, inner items, close)
        while i < len(items):
            kind, tok = items[i]
            if kind == 'tag' and not tok.startswith('</') and not tok.endswith('/>') and tagname(tok) not in ('br', 'wbr'):
                depth, j = 1, i + 1
                while j < len(items) and depth:
                    k2, t2 = items[j]
                    if k2 == 'tag' and tagname(t2) == tagname(tok) and not t2.endswith('/>'):
                        depth += -1 if t2.startswith('</') else 1
                    j += 1
                if depth == 0:
                    parts.append(('el', tok, items[i + 1:j - 1], items[j - 1][1])); i = j; continue
            parts.append(('text', tok)); i += 1
        if any(p[0] == 'text' and has_words(p[1]) for p in parts) or not any(p[0] == 'el' for p in parts):
            return unit(''.join(t for _, t in items))
        return ''.join(p[1] if p[0] == 'text' else p[1] + process(p[2]) + p[3] for p in parts)

    def flush():
        if run:
            out.append(process(list(run)))
            del run[:]

    def attr_text(val):
        key = norm(val)
        if found is not None:
            found[uid(key)] = key
        if tr is None:
            return val
        if uid(key) not in tr:
            raise KeyError(uid(key) + ' ' + key[:80])
        return tr[uid(key)]

    def attrs(tok):
        def one(m):
            name, q, val = m.group(1), m.group(2), m.group(3)
            if name in OPTS:
                val = '|'.join(kv.split(':', 1)[0] + ':' + attr_text(kv.split(':', 1)[1]) for kv in val.split('|'))
            elif name in ATTRS and LETTER.search(val):
                val = attr_text(val)
            else:
                return m.group(0)
            return ' %s=%s%s%s' % (name, q, val.replace('"', '&quot;') if q == '"' else val.replace("'", '&#39;'), q)
        return re.sub(r'\s([a-zA-Z-]+)=(["\'])(.*?)\2', one, tok, flags=re.S)

    for kind, tok in toks:
        if raw:
            out.append(tok)
            if kind == 'tag' and tok.lower().startswith('</' + raw):
                raw = None
            continue
        if kind == 'text':
            run.append((kind, tok))
            continue
        name = tagname(tok)
        if tok.startswith('<!--') or tok.startswith('<!'):
            flush(); out.append(tok); continue
        tok = attrs(tok) if not tok.startswith('</') else tok
        if name in INLINE:
            run.append(('tag', tok))
            continue
        flush()
        out.append(tok)
        if name in RAW and not tok.startswith('</') and not tok.endswith('/>'):
            raw = name
    flush()
    return ''.join(out)


JS_LIT = re.compile(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"")
JS_CODE = re.compile(r'^[\s.#\[\]a-z0-9_\-:,>*="()+~/%@|]+$')


def js_candidates(src):
    """String literals that look like words a learner might read."""
    seen = {}
    for m in JS_LIT.finditer(src):
        t = m.group(1) if m.group(1) is not None else m.group(2)
        if not LETTER.search(t) or JS_CODE.match(t):
            continue
        if ' ' in t.strip() or re.match(r'^[A-Z][A-Za-z]+[.!?:]?$', t.strip()):
            seen[uid(t)] = t
    return seen


def js_translate(src, tr):
    """Swap each string literal that has a translation. tr maps the English
    literal, exactly as it is written between the quotes, to plain text."""
    def one(m):
        q = m.group(0)[0]
        t = m.group(1) if m.group(1) is not None else m.group(2)
        v = tr.get(t)
        if v is None:
            return m.group(0)
        return q + v.replace('\\', '\\\\').replace(q, '\\' + q).replace('\n', '\\n') + q
    return JS_LIT.sub(one, src)


def js_unused(tr):
    """Keys of the js part that match no literal any more."""
    have = set()
    for fn in ('pager.js', 'app.js'):
        for m in JS_LIT.finditer(open(os.path.join(HERE, 'src', fn), encoding='utf-8').read()):
            have.add(m.group(1) if m.group(1) is not None else m.group(2))
    return [k for k in tr if k not in have]


def load(lang):
    """A language file: _lang, _name, _short, then page and settings (id ->
    text), js (English literal -> text) and, once recorded, narration (clip id -> text)."""
    with open(os.path.join(DIR, lang + '.json'), encoding='utf-8') as f:
        d = json.load(f)
    for part in ('page', 'settings', 'js', 'css'):
        d.setdefault(part, {})
    return d


def languages():
    if not os.path.isdir(DIR):
        return []
    return sorted(f[:-5] for f in os.listdir(DIR) if f.endswith('.json') and f != 'source.json')


def source(settings):
    """Everything translatable, by part. settings: id -> English string from build.py."""
    src = {'page': {}, 'js': {}, 'settings': dict(settings)}
    walk_html(open(os.path.join(HERE, 'src', 'body.html'), encoding='utf-8').read(), found=src['page'])
    for fn in ('pager.js', 'app.js'):
        src['js'].update(js_candidates(open(os.path.join(HERE, 'src', fn), encoding='utf-8').read()))
    return src


if __name__ == '__main__':
    sys.path.insert(0, HERE)
    import build
    src = source(build.settings_strings())
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'extract'
    if cmd == 'lengths':     # seconds of every video, per language, for the lengths the page states (needs ffprobe)
        import subprocess
        vdir, out = os.path.join(HERE, 'assets', 'video'), {}
        for lang in ['en'] + languages():
            d = vdir if lang == 'en' else os.path.join(vdir, lang)
            if not os.path.isdir(d):
                continue
            out[lang] = {}
            for fn in sorted(os.listdir(d)):
                if fn.endswith('.mp4'):
                    sec = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0',
                                          os.path.join(d, fn)], capture_output=True, text=True).stdout.strip()
                    out[lang][fn[:-4]] = round(float(sec), 1)
        with open(os.path.join(DIR, 'video', 'lengths.json'), 'w', encoding='utf-8') as f:
            json.dump(out, f, indent=1, sort_keys=True)
        print('wrote i18n/video/lengths.json for', ', '.join(out))
        sys.exit(0)
    if cmd == 'extract':
        os.makedirs(DIR, exist_ok=True)
        with open(os.path.join(DIR, 'source.json'), 'w', encoding='utf-8') as f:
            json.dump(src, f, ensure_ascii=False, indent=1)
        print('i18n/source.json  page %d  js %d (candidates)  settings %d' % (len(src['page']), len(src['js']), len(src['settings'])))
    elif cmd == 'check':
        tr = load(sys.argv[2])
        missing = [(p, k) for p in ('page', 'settings') for k in src[p] if k not in tr[p]]
        marks = lambda t: sorted(re.findall(r'<[^>]+>|\{\{[^}]*\}\}', t))
        for k, en in src['page'].items():      # a translation keeps every tag and {{token}} of its English string
            if k in tr['page'] and marks(en) != marks(tr['page'][k]):
                print('tags differ', k, '\n   ', en[:150], '\n   ', tr['page'][k][:150]); missing.append(('tags', k))
        if re.search(r'[\u2013\u2014]', json.dumps(tr, ensure_ascii=False)):
            print('an en or em dash is in the file; the course uses none'); missing.append(('dash', ''))
        extra = [(p, k) for p in ('page', 'settings') for k in tr[p] if k not in src[p]]
        for p, k in missing:
            if p in src: print('missing', p, k, src[p][k][:90].replace('\n', ' '))
        gone = js_unused(tr['js'])
        for k in gone:
            print('js literal not in the source any more:', repr(k)[:90])
        print('%s: %d missing, %d no longer used, %d js strings (%d stale)' % (sys.argv[2], len(missing), len(extra), len(tr['js']), len(gone)))
        sys.exit(1 if missing else 0)
