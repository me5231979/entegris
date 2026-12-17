"""coach_base.py: from the English coach build (../muse/build.py) write, for each clip, the clean picture
(no labels, no sound) and a JSON with the English timeline: label times and caption cue times."""
import os, re, sys, json
M = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'muse', 'build.py')
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'base')
src = open(M, encoding='utf-8').read()
a = src.index("    # 4. picture and sound"); b = src.index("    # 5. captions")
enc = '''    cmd = ['ffmpeg', '-nostdin', '-y', '-v', 'error']
    for gen, L in parts: cmd += ['-i', gen]
    fc = []
    for n, (gen, L) in enumerate(parts):
        fc.append('[%d:v]trim=0:%.3f,setpts=PTS-STARTPTS,fps=24,scale=%d:%d:flags=lanczos,setsar=1[v%d]' % (n, L, W, H, n))
    fc.append(''.join('[v%d]' % n for n in range(len(parts))) + 'concat=n=%d:v=1:a=0[base0]' % len(parts))
    cur = 'base0'
    if tail: fc.append('[base0]tpad=stop_mode=clone:stop_duration=%.3f[base0t]' % tail); cur = 'base0t'
    dst = os.path.join(BASE, 'coach-%s.mp4' % key)
    cmd += ['-filter_complex', ';'.join(fc), '-map', '[%s]' % cur, '-t', '%.3f' % end_len, '-an',
            '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', '-g', '24', dst]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode: raise SystemExit(r.stderr[-3000:])
'''
src = src[:a] + enc + src[b:]
a = src.index("    open(os.path.join(OUT, 'coach-%s.vtt' % key)"); 
dump = '''    json.dump({'len': end_len, 'pic_len': final_len, 'tail': tail, 'joins': joins, 'poster': POSTER[key], 'size': [W, H],
               'labels': [{'kicker': LABELS[key][n][0], 'text': LABELS[key][n][1], 's': round(s, 3), 'e': round(e, 3)} for n, (p, s, e, k) in enumerate(lab)],
               'cues': [{'s': round(max(0.0, s - 0.06), 3), 'e': round(e, 3), 'text': t} for s, e, t in rows]},
              open(os.path.join(BASE, 'coach-%s.json' % key), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(key, round(end_len, 2), len(lab), 'labels', len(rows), 'cues')
'''
src = src[:a] + dump
g = {'__file__': M, '__name__': '__main__', 'BASE': BASE}
sys.argv = [M]
exec(compile(src, M, 'exec'), g)
