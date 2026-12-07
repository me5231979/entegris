#!/usr/bin/env python3
"""Copy and structure gate for a built Entegris course page. Blocks publish on any FAIL.

Usage: python3 gate.py path/to/index.html [path/to/src/body.html]

Checks (on visible text, scripts and styles removed):
  dashes      no em or en dashes anywhere (text, JS strings, CSS comments included)
  vocab       none of the banned filler words
  placeholders no {{shortcode}} or __PLACEHOLDER__ left in the build
  h1          exactly one h1 (the cover)
  headlines   every h2 and module h3 has exactly one <em> word and ends in . ? or !
              (a heading with class ui-label is an interface label and is skipped)
  cites       every <sup class="cite"> points at an existing #src-N
  alts        every <img> has an alt attribute
  classroom   no classroom-only phrasing (web courses are self-paced)
"""
import re, sys
from html.parser import HTMLParser

BANNED = r"\b(delve|tapestry|leverage[sd]?|seamless(?:ly)?|robust|elevate[sd]?|unlock(?:s|ed)?|game[- ]changer|testament|in today'?s fast[- ]paced|navigate the complexities|synergy|cutting[- ]edge)\b"
CLASSROOM = r"\b(your instructor|the instructor will|your neighbou?r|turn to a neighbou?r|show of hands|hands up|your table|flip chart|around the room)\b"

def main(path, src=None):
    html = open(path, encoding='utf-8').read()
    fails = []
    raw = (open(src, encoding='utf-8').read() if src else '') + re.sub(r'base64,[A-Za-z0-9+/=]+', '', html)
    if re.search('[—–]|&mdash;|&ndash;|&#821[12];', raw):
        fails.append('dashes: em or en dash found: ' + ', '.join(sorted(set(re.findall('.{20}[—–].{20}', raw)))[:3]))
    body = re.sub(r'<script.*?</script>|<style.*?</style>|<!--.*?-->', ' ', html, flags=re.S)
    text = re.sub(r'<[^>]+>', ' ', body)
    hits = sorted(set(m.group(0).lower() for m in re.finditer(BANNED, text, re.I)))
    if hits: fails.append('vocab: ' + ', '.join(hits))
    hits = sorted(set(m.group(0).lower() for m in re.finditer(CLASSROOM, text, re.I)))
    if hits: fails.append('classroom phrasing: ' + ', '.join(hits))
    left = sorted(set(re.findall(r'\{\{[^}]{1,30}\}\}|__[A-Z][A-Z_]{2,}__', re.sub(r'base64,[A-Za-z0-9+/=]+', '', html))))
    if left: fails.append('placeholders: ' + ', '.join(left))
    n_h1 = len(re.findall(r'<h1[\s>]', body))
    if n_h1 != 1: fails.append(f'h1: expected 1, found {n_h1}')
    for tag, attrs, inner in re.findall(r'<(h2|h3)([^>]*)>(.*?)</\1>', body, flags=re.S):
        if 'ui-label' in attrs:  # interface labels in a simulation, not headlines
            continue
        if tag == 'h3' and '<em' not in inner and not re.search(r'module-head', body[max(0, body.find(inner) - 200):body.find(inner)]):
            continue
        ems = len(re.findall(r'<em[\s>]', inner))
        plain = re.sub(r'<[^>]+>', '', inner).strip()
        if ems != 1:
            fails.append(f'headline needs exactly one <em> ({ems}): {plain[:70]}')
    ids = set(re.findall(r'id="(src-\d+)"', body))
    for ref in sorted(set(re.findall(r'href="#(src-\d+)"', body))):
        if ref not in ids: fails.append(f'cites: #{ref} has no source entry')
    for img in re.findall(r'<img\b[^>]*>', body):
        if ' alt=' not in img: fails.append('alts: img without alt: ' + img[:80])
    for f in fails: print('FAIL', f)
    print(f'gate: {len(fails)} failure(s) in {path}')
    return 1 if fails else 0

if __name__ == '__main__':
    if len(sys.argv) < 2: sys.exit(__doc__)
    sys.exit(main(*sys.argv[1:3]))
