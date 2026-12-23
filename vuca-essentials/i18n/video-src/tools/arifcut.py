"""arifcut.py build <lang> | splice <lang>
build : from tmp/<lang>/coach-*.pic.mp4 (label-free pictures on the language's timeline) cut every shot where the
        coach is on camera, join them into one video with the matching voice, and list one lip-sync segment per shot.
        -> cut/<lang>/arif.mp4, arif.mp3, manifest.json
splice: put the lip-synced frames (cut/<lang>/arif.synced.mp4) back into each picture -> sync/<lang>/coach-*.raw.mp4"""
import sys, json, os, subprocess, wave
import numpy as np, cv2
S = '/tmp/claude-0/s/718621499400/scratchpad/'
sys.path.insert(0, S + 'arif')
ARIF = {'coach-welcome': [0, 2, 4], 'coach-ask': [0, 2, 7], 'coach-match': [0, 3, 4, 9], 'coach-tell': [1, 2, 3, 5], 'coach-close': [0, 4, 7]}
FPS, PAD = 24, 12
W, H = 960, 540


def to_new(pts, t):
    for (d0, a0), (d1, a1) in zip(pts, pts[1:]):
        if t <= a1:
            return d0 + (t - a0) * (d1 - d0) / (a1 - a0)
    return pts[-1][0]


def frames(path):
    cap = cv2.VideoCapture(path); out = []
    while True:
        ok, f = cap.read()
        if not ok:
            break
        out.append(f)
    return out


def writer(path, crf=12):
    return subprocess.Popen(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', '%dx%d' % (W, H), '-r', str(FPS), '-i', '-',
                             '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path], stdin=subprocess.PIPE)


def cut_near(fr, k, win=4):
    """the frame index near k where the picture changes most (a shot cut): the first frame of the new shot"""
    if k <= 0:
        return 0
    if k >= len(fr) - 1:
        return len(fr)
    best, bk = -1, k
    for j in range(max(1, k - win), min(len(fr) - 1, k + win) + 1):
        d = float(np.mean(cv2.absdiff(cv2.resize(fr[j], (160, 90)), cv2.resize(fr[j - 1], (160, 90)))))
        if d > best:
            best, bk = d, j
    return bk if best > 12 else k


def build(lang):
    import face
    lm = face.landmarker(4)
    shots = json.load(open(S + 'arif/shots.json'))
    out = S + 'arif/cut/%s/' % lang
    os.makedirs(out, exist_ok=True)
    w = writer(out + 'arif.mp4')
    man, segs, pcm, c = [], [], [], 0
    for name, idx in ARIF.items():
        plan = json.load(open(S + 'video/tmp/%s/%s.plan.json' % (lang, name)))
        pts = [tuple(x) for x in plan['pts']]
        fr = frames(S + 'video/tmp/%s/%s.pic.mp4' % (lang, name))
        wv = wave.open(S + 'video/tmp/%s/%s-voice.wav' % (lang, name)); sr = wv.getframerate()
        au = np.frombuffer(wv.readframes(wv.getnframes()), dtype=np.int16)
        sh = shots[name.replace('coach-', '')]
        for i in idx:
            k0 = cut_near(fr, int(round(to_new(pts, sh[i]['s']) * FPS)))
            k1 = len(fr) if i == len(sh) - 1 else cut_near(fr, int(round(to_new(pts, sh[i]['e']) * FPS)))
            for f in fr[k0:k1]:
                w.stdin.write(f.tobytes())
            a = au[int(round(k0 / FPS * sr)):int(round(k1 / FPS * sr))]
            want = int(round((k1 - k0) / FPS * sr))
            pcm.append(np.concatenate([a, np.zeros(max(0, want - len(a)), np.int16)])[:want])
            pt, fn = None, None
            for fn in [min(24, (k1 - k0) // 2), 6, (k1 - k0) // 2, 2]:
                fs = face.faces(lm, fr[k0 + fn])
                if fs:
                    big = max(fs, key=lambda x: x['h']); pt = [int(big['lips'][0] * W), int(big['lips'][1] * H)]
                    break
            if pt is None:
                sys.exit('no face in %s %s shot %d' % (lang, name, i))
            segs.append({'start_time': round(c / FPS + 0.01, 3), 'end_time': round((c + k1 - k0) / FPS - 0.01, 3), 'active_speaker_detection': {'frame_number': fn, 'coordinates': pt}})
            man.append({'name': name, 'shot': i, 'k0': k0, 'k1': k1, 'c0': c, 'frames': len(fr)})
            c += k1 - k0
    last = fr[k1 - 1]
    for _ in range(PAD):
        w.stdin.write(last.tobytes())
    w.stdin.close(); w.wait()
    pcm.append(np.zeros(int((PAD + 6) / FPS * sr), np.int16))
    wo = wave.open(out + 'arif.wav', 'w'); wo.setnchannels(1); wo.setsampwidth(2); wo.setframerate(sr); wo.writeframes(np.concatenate(pcm).tobytes()); wo.close()
    subprocess.run(['ffmpeg', '-nostdin', '-y', '-v', 'error', '-i', out + 'arif.wav', '-c:a', 'libmp3lame', '-b:a', '192k', '-ar', '44100', '-ac', '1', out + 'arif.mp3'], check=True)
    json.dump({'shots': man, 'segments': segs, 'frames': c, 'pad': PAD, 'seconds': round((c + PAD) / FPS, 2)}, open(out + 'manifest.json', 'w'), indent=1)
    print(lang, 'shots', len(man), 'frames', c, 'seconds', round((c + PAD) / FPS, 2))


def splice(lang):
    out = S + 'arif/cut/%s/' % lang
    man = json.load(open(out + 'manifest.json'))
    syn, src = frames(out + 'arif.synced.mp4'), frames(out + 'arif.mp4')
    n = min(len(syn), man['frames'])
    # the synced frames must be the same frames in the same order: compare a corner the lip sync never touches
    worst = max(float(np.mean(cv2.absdiff(syn[i][:120, :160], src[i][:120, :160]))) for i in range(0, n, 3))
    print(lang, 'synced frames', len(syn), 'of', man['frames'] + man['pad'], ' worst corner difference %.1f' % worst)
    if worst > 6 or len(syn) < man['frames'] - 6:
        sys.exit('the lip-synced video does not line up with what was sent')
    os.makedirs(S + 'arif/sync/%s/' % lang, exist_ok=True)
    for name in ARIF:
        fr = frames(S + 'video/tmp/%s/%s.pic.mp4' % (lang, name))
        for m in man['shots']:
            if m['name'] != name:
                continue
            for j in range(m['k0'], m['k1']):
                ci = m['c0'] + (j - m['k0'])
                if ci < len(syn):
                    fr[j] = syn[ci]
        w = writer(S + 'arif/sync/%s/%s.raw.mp4' % (lang, name), crf=13)
        for f in fr:
            w.stdin.write(f.tobytes())
        w.stdin.close(); w.wait()
    print(lang, 'spliced')


if __name__ == '__main__':
    {'build': build, 'splice': splice}[sys.argv[1]](sys.argv[2])
