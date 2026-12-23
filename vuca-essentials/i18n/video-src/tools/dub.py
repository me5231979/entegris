#!/usr/bin/env python3
"""dub.py <lang> [video names...]: build the language version of the course videos.

For each video: take the recorded voice (tts/<lang>/<name>.mp3), find where each caption cue is spoken
(from the pauses), re-time the clean picture cue by cue so that it follows the new voice, put the
translated on-screen labels on it, and write <name>.mp4, <name>.vtt and (coach clips) <name>.jpg to
out/<lang>/.  The overview video is rendered from its HTML composition (see ov.py); this script
gives it the timeline and the sound.

lang "en" is a self-test: it uses the sound of the published English videos as the "dub".
"""
import os, re, sys, json, subprocess, io, math
from PIL import Image, ImageDraw, ImageFont

S = '/tmp/claude-0/s/718621499400/scratchpad/'
V = S + 'video/'
REPO = '/home/user/entegris/vuca-essentials/'
COACH = ['coach-welcome', 'coach-ask', 'coach-match', 'coach-tell', 'coach-close']
CLIPS = ['stabilize', 'explore', 'simplify', 'test']
ALL = COACH + CLIPS + ['overview']
FONT = {'zh-CN': 'NotoSansSC', 'zh-TW': 'NotoSansTC', 'ja': 'NotoSansJP', 'ko': 'NotoSansKR', 'he': 'Heebo'}
F_LATIN = S + 'muse/fonts/roboto-condensed-latin-700-normal.ttf'


def run(*a):
    r = subprocess.run(a, capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('FAILED: %s\n%s' % (' '.join(a)[:400], r.stderr[-2500:]))
    return r


def dur(path):
    return float(run('ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path).stdout.strip())


def ts(x):
    x = max(0, x)
    return '%02d:%02d:%06.3f' % (int(x // 3600), int(x % 3600 // 60), x % 60)


def tsec(t):
    h, m, s = t.split(':')
    return int(h) * 3600 + int(m) * 60 + float(s)


def read_vtt(path):
    txt = io.open(path, encoding='utf-8').read()
    return [(tsec(a), tsec(b), c.strip()) for a, b, c in re.findall(r'(\d\d:\d\d:\d\d\.\d+) --> (\d\d:\d\d:\d\d\.\d+)[^\n]*\n(.+)', txt)]


def letters(s):
    return len(re.sub(r'[\W_]+', '', s, flags=re.U)) or 1


# ---------------------------------------------------------------- where each cue is spoken
def silences(audio, noise='-38dB', d='0.09'):
    err = subprocess.run(['ffmpeg', '-nostdin', '-hide_banner', '-i', audio, '-af', 'silencedetect=noise=%s:d=%s' % (noise, d), '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    ss = [float(x) for x in re.findall(r'silence_start: ([-\d.]+)', err)]
    se = [float(x) for x in re.findall(r'silence_end: ([-\d.]+)', err)]
    return list(zip(ss, se + [None] * (len(ss) - len(se))))


def split(audio, texts):
    """Cue boundaries in a recording of the cue texts read in order. Returns the list of
    {seg_s, seg_e, sp_s, sp_e} (the piece of sound for the cue, and where its speech starts and ends)."""
    D = dur(audio)
    sil = [(a, (b if b is not None else D)) for a, b in silences(audio)]
    lead = sil[0][1] if sil and sil[0][0] <= 0.06 else 0.0
    trail = sil[-1][0] if sil and sil[-1][1] >= D - 0.03 else D
    inner = [(max(a, 0.0), b) for a, b in sil if a > lead + 0.05 and b < trail - 0.02]
    N = len(texts)
    T = trail - lead
    w = [letters(t) for t in texts]
    pause = min(0.45, T / (3.0 * N))
    rate = max(0.01, (T - pause * N) / sum(w))
    exp = [x * rate + pause for x in w]
    k = T / sum(exp)
    exp = [x * k for x in exp]
    warn = []
    if N == 1:
        cuts = []
    elif len(inner) < N - 1:
        warn.append('only %d pauses for %d cues: boundaries estimated' % (len(inner), N))
        cuts = []
        acc = lead
        for i in range(N - 1):
            acc += exp[i]
            cuts.append((acc - 0.02, acc + 0.02))
    else:
        M = len(inner)
        mid = [(a + b) / 2 for a, b in inner]
        INF = 1e9
        # best[k][j]: cost of putting boundary k (after cue k) at pause j
        best = [[INF] * M for _ in range(N - 1)]
        back = [[-1] * M for _ in range(N - 1)]
        for j in range(M):
            best[0][j] = abs((mid[j] - lead) - exp[0]) - 0.9 * min(inner[j][1] - inner[j][0], 1.0)
        for kk in range(1, N - 1):
            for j in range(kk, M):
                bonus = 0.9 * min(inner[j][1] - inner[j][0], 1.0)
                for i in range(kk - 1, j):
                    if best[kk - 1][i] >= INF:
                        continue
                    c = best[kk - 1][i] + abs((mid[j] - mid[i]) - exp[kk]) - bonus
                    if c < best[kk][j]:
                        best[kk][j] = c
                        back[kk][j] = i
        j = min(range(M), key=lambda j: best[N - 2][j] + abs((trail - mid[j]) - exp[N - 1]))
        pick = [j]
        for kk in range(N - 2, 0, -1):
            j = back[kk][j]
            pick.append(j)
        pick.reverse()
        cuts = [inner[j] for j in pick]
    out = []
    for i in range(N):
        sp_s = lead if i == 0 else cuts[i - 1][1]
        sp_e = trail if i == N - 1 else cuts[i][0]
        seg_s = max(0.0, lead - 0.05) if i == 0 else (cuts[i - 1][0] + cuts[i - 1][1]) / 2
        seg_e = min(D, trail + 0.25) if i == N - 1 else (cuts[i][0] + cuts[i][1]) / 2
        out.append({'seg_s': seg_s, 'seg_e': seg_e, 'sp_s': sp_s, 'sp_e': sp_e})
    # sanity: speaking rate of each cue against the whole
    rates = [(o['sp_e'] - o['sp_s']) / x for o, x in zip(out, w)]
    med = sorted(rates)[len(rates) // 2]
    for i, r in enumerate(rates):
        if w[i] >= 6 and (r > med * 2.2 or r < med / 2.2):
            warn.append('cue %d rate %.2fx median: %s' % (i + 1, r / med, texts[i][:30]))
    return out, warn


def nchars(s):
    return re.sub(r'[\W_]+', '', s.lower(), flags=re.U)


def split_words(audio, texts, words):
    """As split(), from a machine transcript with word times (ElevenLabs Scribe words.json).
    Also returns how much of the script the transcript matches (0..1): the listening check."""
    import difflib
    if isinstance(words, dict):
        words = words.get('words', words)
    D = dur(audio)
    tc, tt = [], []          # transcript characters and their times
    for w in words:
        if w.get('type', 'word') not in ('word',):
            continue
        t = nchars(w.get('text', ''))
        if not t:
            continue
        a, b = float(w['start']), float(w['end'])
        for k, ch in enumerate(t):
            tc.append(ch)
            tt.append((a + (b - a) * k / len(t), a + (b - a) * (k + 1) / len(t)))
    sc, owner = [], []       # script characters and the cue each belongs to
    for i, t in enumerate(texts):
        for ch in nchars(t):
            sc.append(ch)
            owner.append(i)
    sm = difflib.SequenceMatcher(None, sc, tc, autojunk=False)
    t0, t1 = [None] * len(sc), [None] * len(sc)
    same = 0
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            t0[a + k], t1[a + k] = tt[b + k]
        same += n
    match = round(same / max(1, len(sc)), 3)
    N = len(texts)
    first, last = [None] * N, [None] * N
    for k, i in enumerate(owner):
        if t0[k] is not None:
            if first[i] is None:
                first[i] = t0[k]
            last[i] = t1[k]
    warn = []
    if match < 0.85:
        warn.append('transcript matches only %d%% of the script' % round(match * 100))
    sil = [(a, (b if b is not None else D)) for a, b in silences(audio)]
    for i in range(N):       # a cue the transcript missed takes the gap between its neighbours
        if first[i] is None:
            prev = next((last[j] for j in range(i - 1, -1, -1) if last[j] is not None), 0.0)
            nxt = next((first[j] for j in range(i + 1, N) if first[j] is not None), D)
            first[i], last[i] = prev + 0.05, max(prev + 0.1, nxt - 0.05)
            warn.append('cue %d not heard in the transcript: %s' % (i + 1, texts[i][:30]))
    out = []
    cuts = []
    for i in range(N - 1):   # cut in the pause between two cues, at a detected silence if there is one
        lo, hi = last[i], first[i + 1]
        if hi < lo:
            lo = hi = (lo + hi) / 2
        cand = [(a, b) for a, b in sil if b > lo - 0.12 and a < hi + 0.12]
        if cand:
            a, b = max(cand, key=lambda ab: min(ab[1], hi + 0.12) - max(ab[0], lo - 0.12))
            cuts.append((a, b))
        else:
            cuts.append((lo, hi))
    lead = sil[0][1] if sil and sil[0][0] <= 0.06 else 0.0
    trail = sil[-1][0] if sil and sil[-1][1] >= D - 0.03 else D
    for i in range(N):
        sp_s = lead if i == 0 else cuts[i - 1][1]
        sp_e = trail if i == N - 1 else cuts[i][0]
        seg_s = max(0.0, lead - 0.05) if i == 0 else (cuts[i - 1][0] + cuts[i - 1][1]) / 2
        seg_e = min(D, trail + 0.25) if i == N - 1 else (cuts[i][0] + cuts[i][1]) / 2
        out.append({'seg_s': seg_s, 'seg_e': seg_e, 'sp_s': sp_s, 'sp_e': max(sp_e, sp_s + 0.05)})
    return out, warn, match


# ---------------------------------------------------------------- the new timeline
TAIL = float(os.environ.get('DUB_TAIL', '0'))   # extra seconds held after the last word (two English clips must not round to the same length: the page states each length)

def plan(en, vlen, ph, fmin, fmax, max_tempo=1.12):
    """en: English cues (s, e, text); vlen: English video length; ph: from split().
    Returns D (new picture anchor of each cue start, plus the new end), pieces (where each piece of
    sound goes and its tempo) and the new caption times."""
    N = len(en)
    A = [c[0] for c in en] + [vlen]
    T = max(0.0, A[0] - (ph[0]['sp_s'] - ph[0]['seg_s']))
    pieces, Dn, caps = [], [], []
    for i in range(N):
        ln = A[i + 1] - A[i]
        if i < N - 1:
            nat = ph[i]['seg_e'] - ph[i]['seg_s']
        else:
            nat = (ph[i]['sp_e'] - ph[i]['seg_s']) + max(0.5, vlen - en[-1][1]) + TAIL
        tempo = 1.0
        n = nat
        if nat > fmax * ln:
            tempo = min(max_tempo, nat / (fmax * ln))
            n = nat / tempo if i < N - 1 else (ph[i]['sp_e'] - ph[i]['seg_s']) / tempo + max(0.5, vlen - en[-1][1])
        n = max(n, fmin * ln)
        pre = (ph[i]['sp_s'] - ph[i]['seg_s']) / tempo
        Dn.append(T + pre)
        sp_len = (ph[i]['sp_e'] - ph[i]['sp_s']) / tempo
        pieces.append({'at': T, 'a': ph[i]['seg_s'], 'b': ph[i]['seg_e'], 'tempo': tempo})
        caps.append([T + pre, T + pre + sp_len])
        T += n
    Dn.append(T)
    for i in range(N):
        s, e = caps[i]
        nxt = caps[i + 1][0] - 0.06 if i + 1 < N else Dn[-1]
        caps[i] = [max(0.0, s - 0.06), max(s + 0.5, min(e + 0.4, nxt))]
    return A, Dn, pieces, caps


FIXED = os.environ.get('DUB_FIXED') == '1'        # coach clips: leave the picture's timing alone and put each line of the voice where the picture has it (the lips are then re-rendered to the voice)
PIC = os.environ.get('DUB_PIC')                    # coach clips: a picture to use in place of base/<name>.mp4, e.g. the lip-synced one ("{name}" is replaced)
STAGE = os.environ.get('DUB_STAGE', '')            # "pic": write only tmp/<lang>/<name>.pic.mp4 (the picture on the new timeline, no labels, with the voice) for the lip-sync render
PIC_READY = os.environ.get('DUB_PIC_READY') == '1'  # DUB_PIC is already on the new timeline (it is the lip-synced tmp/<lang>/<name>.pic.mp4): do not re-time it again
PLAN = os.environ.get('DUB_PLAN')                  # with DUB_PIC_READY: the plan saved when that picture was made ("{name}" is replaced); default tmp/<lang>/<name>.plan.json
GREEDY = os.environ.get('DUB_GREEDY') == '1'       # the first fixed plan (used for the English clips); the default now spreads any slow-down evenly


def plan_fixed(en, vlen, ph, soft=0.12, late_max=0.4):
    """Coach clips with re-rendered lips. The voice keeps its own pace; the picture is never made faster.
    Each line starts where the picture has it. If the voice needs longer than the picture gives a line,
    the picture is slowed there (up to `soft` without anything else giving), and beyond that the next
    line may start up to `late_max` seconds after its picture; if the voice needs less, it waits.
    Returns P (new time of each line's picture start), pieces, caption times and the total length."""
    N = len(en)
    A = [c[0] for c in en] + [vlen]
    P, Vs = [A[0]], [A[0]]
    for i in range(N - 1):
        slot = A[i + 1] - A[i]
        nat = ph[i + 1]['sp_s'] - ph[i]['sp_s']
        if Vs[i] + nat <= P[i] + slot:
            P.append(P[i] + slot)
            Vs.append(P[-1])
        else:
            excess = Vs[i] + nat - (P[i] + slot)
            late = min(late_max, max(0.0, excess - soft * slot))
            Vs.append(Vs[i] + nat)
            P.append(Vs[-1] - late)
    total = max(P[-1] + (vlen - A[N - 1]), Vs[-1] + (ph[-1]['sp_e'] - ph[-1]['sp_s']) + 0.5) + TAIL
    pieces, caps = [], []
    for i in range(N):
        a = max(ph[i]['seg_s'], ph[i]['sp_s'] - 0.08)
        b = min(ph[i]['seg_e'], ph[i]['sp_e'] + 0.15)
        pieces.append({'at': max(0.0, Vs[i] - (ph[i]['sp_s'] - a)), 'a': a, 'b': b, 'tempo': 1.0})
        caps.append([Vs[i], Vs[i] + (ph[i]['sp_e'] - ph[i]['sp_s'])])
    for i in range(N):
        s, e = caps[i]
        nxt = caps[i + 1][0] - 0.06 if i + 1 < N else total
        caps[i] = [max(0.0, s - 0.06), max(s + 0.5, min(e + 0.4, nxt))]
    return P, pieces, caps, total


def plan_even(en, vlen, ph, tail=0.5, tries=((0.35, 0.45, 1.0), (0.6, 0.7, 1.0), (0.6, 0.7, 1.03), (0.6, 0.7, 1.06), (0.6, 0.7, 1.09)), fine=1.22):
    """Coach clips with re-rendered lips, for a voice that needs more room than the picture has.
    The picture is never made faster. Where the voice needs more time the picture is slowed, and the
    slow-down is spread so that no stretch of picture is slowed more than it has to be: a line may start
    a little before its picture or a little after. `tries` are (seconds early, seconds late, voice tempo),
    used in order until no stretch of picture is slowed by more than `fine`: first the lines are allowed
    further from their pictures, and only then is the voice sped up a little.
    Returns P (new time of each line's picture start), pieces, caption times and the total length."""
    N = len(en)
    A = [c[0] for c in en] + [vlen]
    slot = [A[i + 1] - A[i] for i in range(N)]

    def solve(early, late, tempo):
        dur = [(ph[i]['sp_e'] - ph[i]['sp_s']) / tempo for i in range(N)]
        gap = [min(max((ph[i + 1]['sp_s'] - ph[i]['sp_e']) / tempo, 0.2), 0.45) for i in range(N - 1)]
        need = [dur[i] + gap[i] for i in range(N - 1)]

        def dmax(F):                       # how late each line may start and the rest still fit
            m = [0.0] * N
            m[N - 1] = min(late, F * slot[N - 1] - dur[N - 1] - tail - TAIL)
            for i in range(N - 2, -1, -1):
                m[i] = min(late, m[i + 1] - need[i] + F * slot[i])
            return m

        def ok(F):
            m = dmax(F)
            return m[0] >= 0 and all(x >= -early for x in m)
        lo, hi = 1.0, 4.0
        if ok(1.0):
            hi = 1.0
        else:
            for _ in range(40):
                mid = (lo + hi) / 2
                lo, hi = (lo, mid) if ok(mid) else (mid, hi)
        F = hi + (0.0 if hi == 1.0 else 1e-4)
        m = dmax(F)
        P, Vs, d = [A[0]], [A[0]], 0.0
        for i in range(N - 1):
            st = max(slot[i], d + need[i] - min(m[i + 1], 0.15))            # first choice: start the next line on its picture, or nearly
            if st > 1.1 * slot[i]:                                          # too slow for that: let the line start later instead
                st = max(1.1 * slot[i], d + need[i] - m[i + 1])
            st = min(F * slot[i], max(st, slot[i]))
            d = min(m[i + 1], max(d + need[i] - st, min(0.0, m[i + 1]), -early))
            P.append(P[i] + st)
            Vs.append(P[i + 1] + d)
        total = max(P[-1] + slot[N - 1], Vs[-1] + dur[N - 1] + tail) + TAIL
        return F, P, Vs, dur, total
    for early, late, tempo in tries:
        F, P, Vs, dur, total = solve(early, late, tempo)
        if F <= fine:
            break
    pieces, caps = [], []
    for i in range(N):
        a = max(ph[i]['seg_s'], ph[i]['sp_s'] - 0.08)
        b = min(ph[i]['seg_e'], ph[i]['sp_e'] + 0.15)
        pieces.append({'at': max(0.0, Vs[i] - (ph[i]['sp_s'] - a) / tempo), 'a': a, 'b': b, 'tempo': tempo})
        caps.append([Vs[i], Vs[i] + dur[i]])
    for i in range(N):
        s, e = caps[i]
        nxt = caps[i + 1][0] - 0.06 if i + 1 < N else total
        caps[i] = [max(0.0, s - 0.06), max(s + 0.5, min(e + 0.4, nxt))]
    return P, pieces, caps, total


PLANNER = plan_fixed if GREEDY else plan_even


def warp_points(A, Dn):
    """Pairs (new time, English time), from 0 to the end."""
    pts = [(0.0, 0.0)]
    for a, d in zip(A, Dn):
        if d > pts[-1][0] + 0.02 and a > pts[-1][1] + 0.02:
            pts.append((d, a))
        elif a >= pts[-1][1] and len(pts) == 1 and a < 0.05:
            pass
    return pts


def to_new(pts, t):
    for (d0, a0), (d1, a1) in zip(pts, pts[1:]):
        if t <= a1:
            return d0 + (t - a0) * (d1 - d0) / (a1 - a0)
    return pts[-1][0]


# ---------------------------------------------------------------- sound
def voice_track(src, pieces, total, dst, rate=44100):
    cmd = ['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', src]
    fc = []
    for k, p in enumerate(pieces):
        f = '[0:a]atrim=%.3f:%.3f,asetpts=PTS-STARTPTS,aresample=%d,pan=mono|c0=c0' % (p['a'], p['b'], rate)
        if abs(p['tempo'] - 1) > 0.005:
            f += ',atempo=%.4f' % p['tempo']
        L = (p['b'] - p['a']) / p['tempo']
        f += ',afade=t=in:st=0:d=0.012,afade=t=out:st=%.3f:d=0.02,adelay=%d:all=1[p%d]' % (max(0, L - 0.02), int(round(p['at'] * 1000)), k)
        fc.append(f)
    fc.append(''.join('[p%d]' % k for k in range(len(pieces))) + 'amix=inputs=%d:normalize=0:duration=longest,apad=whole_dur=%.3f[o]' % (len(pieces), total))
    run(*(cmd + ['-filter_complex', ';'.join(fc), '-map', '[o]', '-t', '%.3f' % total, '-ar', str(rate), '-ac', '1', dst]))


# ---------------------------------------------------------------- labels
def font(lang, size):
    name = FONT.get(lang)
    if not name:
        return ImageFont.truetype(F_LATIN, size)
    f = ImageFont.truetype(V + 'fonts/%s.ttf' % name, size)
    try:
        f.set_variation_by_axes([700])
    except Exception:
        pass
    return f


def wrap(d, text, ft, maxw, lang):
    # text may carry no-break spaces (French « », ? !): never break there, and draw them as ordinary spaces
    plain = text.replace('\u00a0', ' ')
    if d.textlength(plain, font=ft) <= maxw:
        return [plain]
    if ' ' in text.strip():
        words = [w.replace('\u00a0', ' ') for w in text.split(' ') if w]
        cands = [(' '.join(words[:i]), ' '.join(words[i:])) for i in range(1, len(words))]
    else:   # no spaces (Chinese, Japanese): break after punctuation if there is any, else in the middle
        idx = [i + 1 for i, c in enumerate(text[:-1]) if c in '，。、？！：；,.?!」』”'] or list(range(2, len(text) - 1))
        cands = [(text[:i], text[i:]) for i in idx]
    best = min(cands, key=lambda ab: max(d.textlength(ab[0], font=ft), d.textlength(ab[1], font=ft)))
    return list(best)


def label_png(kicker, text, path, lang, W, H):
    rtl = lang == 'he'
    kw_dir = dict(direction='rtl', language='he') if rtl else {}
    latin = lang not in FONT
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    KS = 28 if latin else 26
    fk = font(lang, KS)
    track = 2.0 if latin else 0.0
    if latin:
        kicker = kicker.upper()
    padx, pady, stripe, margin = 24, 16, 10, 30
    maxw = W - 2 * margin - stripe - 2 * padx
    lines, size = [], (52 if latin else 46)
    floor1, floor2 = (44, 34) if latin else (38, 30)
    ft = font(lang, size)
    if text:
        while d.textlength(text.replace('\u00a0', ' '), font=ft, **kw_dir) > maxw and size > floor1:
            size -= 2
            ft = font(lang, size)
        lines = wrap(d, text, ft, maxw, lang)
        while max(d.textlength(l, font=ft, **kw_dir) for l in lines) > maxw and size > floor2:
            size -= 2
            ft = font(lang, size)
            lines = wrap(d, text, ft, maxw, lang)
    if latin:
        kw = sum(d.textlength(c, font=fk) + track for c in kicker)
    else:
        kw = d.textlength(kicker, font=fk, **kw_dir)
    tw = max([d.textlength(l, font=ft, **kw_dir) for l in lines] or [0])
    lh = int(size * (1.12 if latin else 1.25))
    kh = KS + (4 if latin else 10)
    box_h = pady + kh + (8 + lh * len(lines) if lines else 0) + pady
    bw = stripe + padx + max(tw, kw) + padx
    y1 = H - margin
    y0 = y1 - box_h
    if rtl:     # the label sits on the right, stripe on the outside edge
        x1 = W - margin
        x0 = x1 - bw
        d.rectangle([x0, y0, x1, y1], fill=(31, 29, 26, 232))
        d.rectangle([x1 - stripe, y0, x1, y1], fill=(179, 26, 27, 255))
        xr = x1 - stripe - padx
        d.text((xr, y0 + pady), kicker, font=fk, fill=(236, 230, 224, 255), anchor='ra', **kw_dir)
        yy = y0 + pady + kh + 8
        for l in lines:
            d.text((xr, yy), l, font=ft, fill=(255, 255, 255, 255), anchor='ra', **kw_dir)
            yy += lh
    else:
        x0 = margin
        x1 = x0 + bw
        d.rectangle([x0, y0, x1, y1], fill=(31, 29, 26, 232))
        d.rectangle([x0, y0, x0 + stripe, y1], fill=(179, 26, 27, 255))
        x = x0 + stripe + padx
        y = y0 + pady - (0 if latin else 6)
        if latin:
            for c in kicker:
                d.text((x, y), c, font=fk, fill=(236, 230, 224, 255))
                x += d.textlength(c, font=fk) + track
        else:
            d.text((x, y), kicker, font=fk, fill=(236, 230, 224, 255))
        yy = y0 + pady + kh + (8 if latin else 0)
        for l in lines:
            d.text((x0 + stripe + padx, yy), l, font=ft, fill=(255, 255, 255, 255))
            yy += lh
    im.save(path)
    return max(tw, kw) > maxw + 1


# ---------------------------------------------------------------- one video
def sources(lang, name):
    """(voice file, cue texts)"""
    en = read_vtt(REPO + 'assets/video/%s.vtt' % name)
    if name in COACH:      # picture times of each line, from the label-free picture's record
        en = [(c['s'], c['e'], c['text']) for c in json.load(io.open(V + 'base/%s.json' % name, encoding='utf-8'))['cues']]
    if lang == 'en':
        a = V + 'tts/en/%s.wav' % name
        if not os.path.exists(a):
            os.makedirs(os.path.dirname(a), exist_ok=True)
            run('ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', REPO + 'assets/video/%s.mp4' % name, '-vn', '-ac', '1', '-ar', '44100', a)
        return a, [c[2] for c in en], en
    loc = read_vtt(REPO + 'assets/video/%s/%s.vtt' % (lang, name))
    if len(loc) != len(en):
        raise SystemExit('%s %s: %d cues, English has %d' % (lang, name, len(loc), len(en)))
    a = V + 'tts/%s/%s.mp3' % (lang, name)
    if not os.path.exists(a):
        raise SystemExit('no voice recording: ' + a)
    return a, [c[2] for c in loc], en


def clean_text(s):
    return s.replace('\u00a0', ' ').replace('\u202f', ' ')


def build(lang, name, strings, report):
    out = V + 'out/%s/' % lang
    tmp = V + 'tmp/%s/' % lang
    os.makedirs(out, exist_ok=True)
    os.makedirs(tmp, exist_ok=True)
    voice, texts, en = sources(lang, name)
    coach = name in COACH
    if coach:
        meta = json.load(io.open(V + 'base/%s.json' % name, encoding='utf-8'))
        pic, vlen, (W, H) = V + 'base/%s.mp4' % name, meta['len'], meta['size']
        fmin, fmax = 0.8, 1.3
    elif name == 'overview':
        vlen, fmin, fmax = 99.0, 0.7, 1.6
    else:
        pic = REPO + 'assets/video/%s.mp4' % name      # no words in the picture, so the published file is the clean picture
        vlen, fmin, fmax = float(run('ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', pic).stdout.strip()), 0.75, 1.6
    wp = os.path.splitext(voice)[0] + '.words.json'
    if os.path.exists(wp):
        ph, warn, match = split_words(voice, texts, json.load(io.open(wp, encoding='utf-8')))
    else:
        ph, warn = split(voice, texts)
        match = None
    if coach and PIC:
        pic = PIC.replace('{name}', name)
    plan_file = PLAN.replace('{name}', name) if PLAN else tmp + name + '.plan.json'
    if coach and FIXED:
        if PIC and PIC_READY and os.path.isfile(plan_file):
            # the lip-synced picture was rendered on this exact timeline: use it, never work it out again
            saved = json.load(io.open(plan_file, encoding='utf-8'))
            pieces, caps, total, pts = saved['pieces'], saved['caps'], saved['total'], [tuple(x) for x in saved['pts']]
        else:
            if PIC and PIC_READY:
                sys.exit('no saved plan for %s (%s): the lip-synced picture cannot be lined up without it' % (name, plan_file))
            Dn, pieces, caps, total = PLANNER(en, vlen, ph)
            pts = [(0.0, 0.0)]
            for a, d in zip([c[0] for c in en], Dn):
                if d > pts[-1][0] + 0.02 and a > pts[-1][1] + 0.02:
                    pts.append((d, a))
            pts.append((total, vlen))
            if STAGE == 'pic':
                json.dump({'pieces': pieces, 'caps': caps, 'total': total, 'pts': pts, 'voice_tempo': max(p['tempo'] for p in pieces)},
                          io.open(tmp + name + '.plan.json', 'w', encoding='utf-8'), indent=1)
    else:
        A, Dn, pieces, caps = plan(en, vlen, ph, fmin, fmax)
        total = Dn[-1]
        pts = warp_points(A, Dn)
        if pts[-1][1] < vlen - 0.02:
            pts.append((total, vlen))
    vt = tmp + name + '-voice.wav'
    voice_track(voice, pieces, total, vt)
    vtt = 'WEBVTT\n\n' + ''.join('%s --> %s\n%s\n\n' % (ts(s), ts(min(e, total)), t) for (s, e), t in zip(caps, texts))
    io.open(out + name + '.vtt', 'w', encoding='utf-8').write(vtt)
    factors = [(d1 - d0) / (a1 - a0) for (d0, a0), (d1, a1) in zip(pts, pts[1:])]
    rep = {'spoken_match': match, 'len': round(total, 2), 'english_len': round(vlen, 2), 'factor_min': round(min(factors), 2), 'factor_max': round(max(factors), 2),
           'tempo_max': round(max(p['tempo'] for p in pieces), 3), 'warnings': warn}
    if name == 'overview':
        json.dump({'pts': pts, 'total': total, 'voice': vt}, open(tmp + 'overview-plan.json', 'w'))
        report[name] = rep
        return
    rep['pts'] = [[round(d, 3), round(a, 3)] for d, a in pts]
    rep['pieces'] = [[round(p['at'], 3), round(p['a'], 3), round(p['b'], 3)] for p in pieces]
    # picture, re-timed segment by segment
    cmd = ['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', pic]
    fc, segs = [], list(zip(pts, pts[1:]))
    if coach and PIC and PIC_READY:
        segs = [((0.0, 0.0), (total, total))]
    if coach and STAGE == 'pic':
        fc.append(''.join('[0:v]trim=%.3f:%.3f,setpts=(PTS-STARTPTS)*%.5f[s%d];' % (a0, a1, (d1 - d0) / (a1 - a0), k) for k, ((d0, a0), (d1, a1)) in enumerate(segs))
                  + ''.join('[s%d]' % k for k in range(len(segs))) + 'concat=n=%d:v=1:a=0,fps=24,tpad=stop_mode=clone:stop_duration=2[base]' % len(segs))
        run(*(cmd + ['-i', vt, '-filter_complex', fc[0], '-map', '[base]', '-map', '1:a', '-t', '%.3f' % total, '-c:v', 'libx264', '-preset', 'medium', '-crf', '14',
                     '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', tmp + name + '.pic.mp4']))
        report[name] = rep
        return
    for k, ((d0, a0), (d1, a1)) in enumerate(segs):
        fc.append('[0:v]trim=%.3f:%.3f,setpts=(PTS-STARTPTS)*%.5f[s%d]' % (a0, a1, (d1 - d0) / (a1 - a0), k))
    fc.append(''.join('[s%d]' % k for k in range(len(segs))) + 'concat=n=%d:v=1:a=0,fps=24,tpad=stop_mode=clone:stop_duration=%.2f[base]' % (len(segs), max(1.0, total - pts[-1][0] + 1.0)))
    cur, nin, wide = 'base', 1, []
    if coach:
        lab = []
        for n, L in enumerate(meta['labels']):
            s, e = to_new(pts, L['s']), to_new(pts, L['e'])
            if lab:
                s = max(s, lab[-1][2])
            if L['text']:
                e = max(e, s + 1.7)
            e = min(max(e, s + 0.5), total - 0.05)
            kicker = clean_text(strings.get(L['kicker'], L['kicker']) if lang != 'en' else L['kicker'])
            text = (strings.get(L['text'], L['text']) if (lang != 'en' and L['text']) else L['text']).replace('\u202f', '\u00a0')
            p = tmp + '%s-l%d.png' % (name, n)
            if label_png(kicker, text, p, lang, W, H):
                wide.append(text or kicker)
            lab.append((p, s, e, L['kicker']))
        for p, s, e, k in lab:
            cmd += ['-loop', '1', '-t', '%.3f' % (total + 1), '-i', p]
        for n, (p, s, e, k) in enumerate(lab):
            same_prev = n > 0 and lab[n - 1][3] == k and abs(lab[n - 1][2] - s) < 0.05
            same_next = n + 1 < len(lab) and lab[n + 1][3] == k and abs(lab[n + 1][1] - e) < 0.05
            f = '[%d:v]format=rgba' % (nin + n)
            if not same_prev:
                f += ',fade=t=in:st=%.3f:d=0.18:alpha=1' % s
            if not same_next:
                f += ',fade=t=out:st=%.3f:d=0.18:alpha=1' % (e - 0.18)
            fc.append(f + '[l%d]' % n)
            fc.append("[%s][l%d]overlay=0:0:enable='between(t,%.3f,%.3f)'[b%d]" % (cur, n, s, e, n))
            cur = 'b%d' % n
        nin += len(lab)
        if meta.get('tail'):
            fc.append('[%s]fade=t=out:st=%.3f:d=0.3[vend]' % (cur, total - 0.3))
            cur = 'vend'
        rep['labels_too_wide'] = wide
    cmd += ['-i', vt]
    fc.append('[%d:a]highpass=f=80,loudnorm=I=-16:TP=-2.0:LRA=11,aresample=44100[a]' % nin)
    dst = out + name + '.mp4'
    if coach:
        venc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-maxrate', '1100k', '-bufsize', '2200k']
    else:
        venc = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '900k', '-bufsize', '1800k']
    cmd += ['-filter_complex', ';'.join(fc), '-map', '[%s]' % cur, '-map', '[a]', '-t', '%.3f' % total] + venc + [
        '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-g', '48', '-movflags', '+faststart', '-ac', '1', '-c:a', 'aac', '-b:a', '112k', dst]
    run(*cmd)
    if coach:
        run('ffmpeg', '-nostdin', '-y', '-v', 'error', '-ss', '%.2f' % to_new(pts, meta['poster']), '-i', dst, '-frames:v', '1', '-q:v', '4', out + name + '.jpg')
    rep['kb'] = os.path.getsize(dst) // 1024
    report[name] = rep


if __name__ == '__main__':
    lang = sys.argv[1]
    names = sys.argv[2:] or ALL
    strings = {}
    sp = REPO + 'i18n/video/%s.json' % lang
    if os.path.exists(sp):
        strings = json.load(io.open(sp, encoding='utf-8'))
    rp = V + 'out/%s/report.json' % lang
    report = json.load(open(rp)) if os.path.exists(rp) else {}
    for n in names:
        build(lang, n, strings, report)
        r = report[n]
        print('%-14s %6.2fs (en %6.2f)  picture x%.2f..%.2f  tempo %.2f  %s %s' % (
            n, r['len'], r['english_len'], r['factor_min'], r['factor_max'], r['tempo_max'],
            ('WIDE ' + '; '.join(r['labels_too_wide'])) if r.get('labels_too_wide') else '', ('WARN ' + ' | '.join(r['warnings'])) if r['warnings'] else ''))
    os.makedirs(os.path.dirname(rp), exist_ok=True)
    json.dump(report, open(rp, 'w'), indent=1, ensure_ascii=False)
