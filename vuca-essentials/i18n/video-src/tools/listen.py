"""listen.py <lang> [names]: independent listening check, run locally and free.
Transcribes every recording in tts/<lang>/ with Whisper large-v3-turbo (sherpa-onnx, from GitHub releases;
a different maker's model than the voice) and writes <name>.heard.txt. Then run heard.py <lang>."""
import sys, json, io, os, subprocess
import numpy as np, sherpa_onnx
V = os.path.dirname(os.path.abspath(__file__)) + '/'
M = '/tmp/claude-0/s/718621499400/scratchpad/asr/model/sherpa-onnx-whisper-turbo/'
lang = sys.argv[1]; only = sys.argv[2:]
CUT = float(os.environ.get('CUT', '7'))
HARD = float(os.environ.get('HARD', '22'))   # longest piece; Whisper drops text past ~6 tokens a second, so dense speech needs short pieces
GAP = float(os.environ.get('GAP', '0.2'))
SUF = os.environ.get('SUF', '')        # second run with another cut length: SUF=2 CUT=11
code = {'zh-CN': 'zh', 'zh-TW': 'zh'}.get(lang, lang)
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M + 'turbo-encoder.int8.onnx', decoder=M + 'turbo-decoder.int8.onnx',
        tokens=M + 'turbo-tokens.txt', language=code, task='transcribe', num_threads=4)
D = V + 'tts/%s/' % lang
P = json.load(io.open(D + 'prompts.json', encoding='utf-8'))
for name in P:
    if only and name not in only: continue
    mp3 = D + name + '.mp3'
    if not os.path.exists(mp3): print(name, 'no recording'); continue
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
    a = np.frombuffer(raw, dtype=np.float32); dur = len(a) / 16000
    words = [w for w in json.load(io.open(D + name + '.words.json', encoding='utf-8'))['words'] if w.get('type', 'word') == 'word']
    cuts, start = [0.0], 0.0            # cut at pauses so each piece fits Whisper's 30 second window
    for w, nx in zip(words, words[1:]):
        gap = nx['start'] - w['end']; mid = (w['end'] + nx['start']) / 2
        if (mid - start >= CUT and gap >= GAP) or mid - start >= HARD:
            cuts.append(mid); start = mid
    cuts.append(dur)
    out = []
    for s, e in zip(cuts, cuts[1:]):
        st = rec.create_stream(); st.accept_waveform(16000, a[int(max(0, s - 0.1) * 16000):int(min(dur, e + 0.1) * 16000)])
        rec.decode_stream(st); out.append(st.result.text.strip())
    io.open(D + name + '.heard%s.txt' % SUF, 'w', encoding='utf-8').write('\n'.join(out) + '\n')
    print('%-14s %5.1fs  %d pieces' % (name, dur, len(out)), flush=True)
