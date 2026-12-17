#!/usr/bin/env python3
"""ov.py <lang> [--frames-only t1,t2,...]: render the overview video in one language.

Needs dub.py <lang> overview to have run (tmp/<lang>/overview-plan.json: the new timeline and the voice).
Writes film/comp/loc-<lang>.html (the composition with translated words and the new timing),
renders it frame by frame, mixes the voice with the music and writes out/<lang>/overview.mp4
and overview-poster.jpg.
"""
import os, sys, json, io, re, subprocess, shutil, time, urllib.request

S = '/tmp/claude-0/s/718621499400/scratchpad/'
V = S + 'video/'
COMP = S + 'film/comp/'
REPO = '/home/user/entegris/vuca-essentials/'
FONT = {'zh-CN': 'NotoSansSC', 'zh-TW': 'NotoSansTC', 'ja': 'NotoSansJP', 'ko': 'NotoSansKR', 'he': 'Heebo'}
PORT = 8791


def run(*a, **k):
    r = subprocess.run(a, capture_output=True, text=True, **k)
    if r.returncode:
        raise SystemExit('FAILED: %s\n%s' % (' '.join(a)[:300], (r.stderr or r.stdout)[-2500:]))
    return r


def server():
    try:
        urllib.request.urlopen('http://localhost:%d/index.html' % PORT, timeout=2)
        return
    except Exception:
        pass
    subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=COMP, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
    time.sleep(1.5)


INJECT = r'''
<style>
%(fontface)s
#stage, .eyebrow, .num, .step, .h1, .cond, .verb, .big, .tile .nm, .tile .chip, .track, .end .t1, .li span.n { font-family: %(stack)s; }
#stage { font-family: %(body)s; }
.h1, .body, .tile .q { text-wrap: balance; %(breaks)s }
%(extra)s
</style>
<script>
(function(){
var L = %(strings)s, PTS = %(pts)s, TOTAL = %(total)s, RTL = %(rtl)s, EN = %(en)s;
window.LOC = {missing: [], shrunk: [], overflow: []};
function toOld(t){ for(var i=1;i<PTS.length;i++){ var a=PTS[i-1], b=PTS[i]; if(t<=b[0]) return a[1]+(t-a[0])*(b[1]-a[1])/(b[0]-a[0]); } return PTS[PTS.length-1][1]; }
var base = window.render;
var stage = document.getElementById('stage');
window.TOTAL = TOTAL;
function box(el){ var r = el.getBoundingClientRect(); return {w: r.width, h: r.height, l: r.left, r: r.right}; }
function fs(el){ return parseFloat(getComputedStyle(el).fontSize); }
function lh(el){ var c = getComputedStyle(el), v = parseFloat(c.lineHeight); return isNaN(v) ? fs(el)*1.2 : v; }
var prep = window.ready.then(function(){
  if(EN) return;
  document.documentElement.lang = '%(lang)s';
  // the text boxes to fit, measured in English first
  var fit = [].slice.call(document.querySelectorAll('.el:not(.rule):not(.num), .tile .nm, .tile .q, .tile .chip, #track span, .end .t1, .end .t2'));
  var rows = [].slice.call(document.querySelectorAll('.row3'));
  fit = fit.filter(function(e){ return !e.closest('.row3') && e.id !== 'track'; });
  var m0 = fit.map(function(e){ var b = box(e); return {w: b.w, h: b.h, lines: Math.max(1, Math.round(b.h / lh(e))), f: fs(e)}; });
  var r0 = rows.map(function(r){ return r.scrollWidth; });
  // swap the words
  var w = document.createTreeWalker(stage, NodeFilter.SHOW_TEXT), n, todo = [];
  while((n = w.nextNode())) todo.push(n);
  todo.forEach(function(n){
    var k = n.textContent.replace(/\s+/g, ' ').trim();
    if(!k || /^\d+$/.test(k)) return;
    if(L[k] === undefined){ window.LOC.missing.push(k); return; }
    n.textContent = L[k];
  });
  if(RTL){
    stage.style.direction = 'rtl';
    var flip = document.createElement('div'); flip.style.cssText = 'position:absolute;inset:0;transform:scaleX(-1)';
    [].slice.call(document.querySelectorAll('.bg, #scrim, #flash')).forEach(function(e){ flip.appendChild(e); });
    stage.insertBefore(flip, stage.firstChild);
    [].slice.call(document.querySelectorAll('.el, .tile')).forEach(function(e){
      if(e.style.left && !e.style.right){ e.style.right = e.style.left; e.style.left = 'auto'; }
    });
  }
  // fit: one-line boxes stay on one line inside the text column; taller boxes keep their English height
  fit.forEach(function(e, i){
    var m = m0[i], inTile = !!e.closest('.tile'), cap;
    if(e.classList.contains('center') || e.closest('.end')){ cap = null; }
    else if(inTile){ cap = e.classList.contains('chip') ? 330 : 424; }
    else if(e.parentNode.id === 'track'){ cap = 260; }
    else { var off = parseFloat(e.style.left === 'auto' ? e.style.right : e.style.left) || 110; cap = Math.max(m.w, 800 - off); }
    if(m.lines === 1 && cap !== null && !(inTile && e.classList.contains('q'))) e.style.whiteSpace = 'nowrap';
    var f = m.f, floor = m.f * 0.56, k = 0;
    function bad(){ var b = box(e); return (cap !== null && e.style.whiteSpace === 'nowrap') ? Math.max(b.w, e.scrollWidth) > cap + 1 : b.h > Math.max(m.h, (inTile ? 2 : m.lines) * lh(e)) + 2; }
    while(bad() && f > floor){ f -= 1; e.style.fontSize = f + 'px'; k++; }
    if(k) window.LOC.shrunk.push((e.textContent||'').trim().slice(0, 40) + ' ' + m.f + '>' + f);
    if(bad()) window.LOC.overflow.push((e.textContent||'').trim().slice(0, 60));
  });
  rows.forEach(function(r, i){
    var kids = [].slice.call(r.children), f = fs(kids[0]), f0 = f;
    kids.forEach(function(k){ k.style.whiteSpace = 'nowrap'; });
    function wide(){ var a = kids[0].getBoundingClientRect(), b = kids[kids.length-1].getBoundingClientRect(); return Math.max(a.right, b.right) - Math.min(a.left, b.left); }
    while(wide() > 1700 && f > f0 * 0.4){ f -= 2; kids.forEach(function(k){ k.style.fontSize = f + 'px'; }); }
    if(f !== f0) window.LOC.shrunk.push('row ' + f0 + '>' + f);
  });
  var tr = document.getElementById('track');
  (function(){ var f = fs(tr), f0 = f; tr.style.whiteSpace = 'nowrap'; while(tr.getBoundingClientRect().width > 780 && f > 12){ f -= 1; tr.style.fontSize = f + 'px'; } if(f !== f0) window.LOC.shrunk.push('track ' + f0 + '>' + f); })();
  return document.fonts.ready;
});
window.ready = prep;
window.render = function(t){
  var p = base(toOld(t));
  if(RTL){
    [].slice.call(document.querySelectorAll('.el')).forEach(function(e){
      if(e.dataset.fx === 'pop') e.style.transformOrigin = 'right bottom';
      if(e.dataset.fx === 'wipe') e.style.transformOrigin = e.classList.contains('center') || !e.style.right ? 'center center' : 'right center';
    });
  }
  return p;
};
})();
</script>
'''


def comp(lang):
    plan = json.load(open(V + 'tmp/%s/overview-plan.json' % lang))
    en = lang == 'en'
    strings = {} if en else json.load(io.open(os.environ.get('OV_STRINGS') or (REPO + 'i18n/video/%s.json' % lang), encoding='utf-8'))
    fam = FONT.get(lang)
    fontface, stack, body, breaks, extra = '', 'RC, sans-serif', 'OS, sans-serif', '', ''
    if fam:
        os.makedirs(COMP + 'fonts', exist_ok=True)
        if not os.path.exists(COMP + 'fonts/%s.ttf' % fam):
            shutil.copy(V + 'fonts/%s.ttf' % fam, COMP + 'fonts/%s.ttf' % fam)
        fontface = "@font-face{font-family:'LF';font-weight:100 900;src:url(fonts/%s.ttf) format('truetype');}" % fam
        stack, body = "RC, LF, sans-serif", "OS, LF, sans-serif"
    if lang == 'ja':
        breaks = 'word-break: auto-phrase; line-break: strict;'
    elif lang == 'ko':
        breaks = 'word-break: keep-all;'
    elif lang in ('zh-CN', 'zh-TW'):
        breaks = 'line-break: strict;'
    if lang in ('zh-CN', 'zh-TW', 'ja', 'ko'):
        extra = '.eyebrow, .track, .tile .nm, .step { letter-spacing: .06em; } .h1 { font-weight: 400; } .cond { font-weight: 400; }'
    if lang == 'he':
        stack = body = 'LF, RC, sans-serif'
        extra = ('.eyebrow, .track, .tile .nm, .step, .tile .chip, .eyebrow b { letter-spacing: 0; } .eyebrow b { margin-right: 0; margin-left: 16px; } '
                 '.tile .chip { right: auto; left: 16px; } .h1, .cond { font-weight: 400; } .scrim { }')
    html = io.open(COMP + 'index.html', encoding='utf-8').read()
    if lang != 'en': extra += ' .h1, .body, .cond { text-shadow: 0 1px 2px rgba(0,0,0,.5), 0 0 16px rgba(0,0,0,.55); }'
    inj = INJECT % dict(fontface=fontface, stack=stack, body=body, breaks=breaks, extra=extra, lang=lang,
                        strings=json.dumps(strings, ensure_ascii=False), pts=json.dumps(plan['pts']), total=plan['total'],
                        rtl='true' if lang == 'he' else 'false', en='true' if en else 'false')
    html = html.replace('</body></html>', inj + '</body></html>')
    io.open(COMP + 'loc-%s.html' % lang, 'w', encoding='utf-8').write(html)
    return plan


RENDER = r'''
const {chromium}=require('playwright');
const [lang, outdir, total, only, W] = [process.argv[2], process.argv[3], +process.argv[4], process.argv[5], +process.argv[6]||4];
const FPS=24, N=Math.round(FPS*total);
(async()=>{const b=await chromium.launch();
const list = only && only!=='all' ? only.split(',').map(Number) : null;
await Promise.all([...Array(list?1:W).keys()].map(async w=>{
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  p.on('pageerror',e=>console.log('PAGEERR',e.message));
  await p.goto('http://localhost:%(port)d/loc-'+lang+'.html');await p.evaluate(()=>window.ready);
  if(w===0) console.log('LOC '+JSON.stringify(await p.evaluate(()=>window.LOC)));
  if(list){ for(const t of list){ await p.evaluate(t=>window.render(t),t); await p.screenshot({path:`${outdir}/t${String(t.toFixed(2)).padStart(6,'0')}.jpg`,type:'jpeg',quality:80}); } return; }
  for(let i=w;i<N;i+=W){await p.evaluate(t=>window.render(t),i/FPS);
    await p.screenshot({path:`${outdir}/f${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93});}
}));
await b.close();console.log('frames',list?list.length:N);})();
''' % {'port': PORT}


def main():
    lang = sys.argv[1]
    only = None
    if '--frames-only' in sys.argv:
        only = sys.argv[sys.argv.index('--frames-only') + 1]
    server()
    plan = comp(lang)
    total = plan['total']
    tmp = V + 'tmp/%s/' % lang
    fr = tmp + ('ovs/' if only else 'ovf/')
    shutil.rmtree(fr, ignore_errors=True)
    os.makedirs(fr)
    io.open(V + 'ov-render.js', 'w').write(RENDER)
    env = dict(os.environ, NODE_PATH=S + 'node_modules:' + subprocess.run(['npm', 'root', '-g'], capture_output=True, text=True).stdout.strip())
    r = run('node', V + 'ov-render.js', lang, fr, '%.3f' % total, only or 'all', '4', env=env)
    print(r.stdout.strip()[:3000])
    if only:
        return
    # sound: the voice over the music, ducked, the music faded to the new length
    mix = tmp + 'overview-mix.wav'
    fo = max(0.0, total - 3.8)
    fc = ("[0:a]aresample=48000,highpass=f=80,asplit=2[vo1][vo2];"
          "[1:a]aloop=loop=1:size=2e9,atrim=0:%.3f,volume=0.30,afade=t=in:st=0:d=0.3,afade=t=out:st=%.3f:d=3.6[m];"
          "[m][vo1]sidechaincompress=threshold=0.03:ratio=6:attack=40:release=450[md];"
          "[md][vo2]amix=inputs=2:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[a]") % (total, fo)
    run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', plan['voice'], '-i', S + 'film/music.mp3', '-filter_complex', fc, '-map', '[a]', '-ac', '2', '-t', '%.3f' % total, mix)
    out = V + 'out/%s/' % lang
    os.makedirs(out, exist_ok=True)
    run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-framerate', '24', '-i', fr + 'f%05d.jpg', '-i', mix, '-vf', 'scale=1280:720:flags=lanczos',
        '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-maxrate', '1000k', '-bufsize', '2000k', '-pix_fmt', 'yuv420p', '-profile:v', 'main', '-g', '48',
        '-movflags', '+faststart', '-c:a', 'aac', '-b:a', '112k', '-t', '%.3f' % total, out + 'overview.mp4')
    # poster: the same moment as the English poster (the title with the three moves)
    pt = None
    for (d0, a0), (d1, a1) in zip(plan['pts'], plan['pts'][1:]):
        if a0 <= 11.2 <= a1:
            pt = d0 + (11.2 - a0) * (d1 - d0) / (a1 - a0)
    run('ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', fr + 'f%05d.jpg' % int(round((pt or 11.2) * 24)), '-vf', 'scale=1280:720:flags=lanczos', '-q:v', '4', out + 'overview-poster.jpg')
    print('overview %s %.2fs %d KB' % (lang, total, os.path.getsize(out + 'overview.mp4') // 1024))
    shutil.rmtree(fr, ignore_errors=True)


if __name__ == '__main__':
    main()
