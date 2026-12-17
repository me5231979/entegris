"""excerpt.py <lang> <name> <phrase> [pad]: find the phrase in the timed transcript (ElevenLabs word timings),
cut that stretch of the recording and transcribe just it with the local Whisper model. Free."""
import sys, json, io, os, subprocess, numpy as np, sherpa_onnx, re
V = os.path.dirname(os.path.abspath(__file__)) + '/'
M = '/tmp/claude-0/s/718621499400/scratchpad/asr/model/sherpa-onnx-whisper-turbo/'
lang, name, phrase = sys.argv[1:4]; pad = float(sys.argv[4]) if len(sys.argv) > 4 else 0.25
D = V + 'tts/%s/' % lang
W = [w for w in json.load(io.open(D + name + '.words.json', encoding='utf-8'))['words'] if w.get('type', 'word') == 'word']
norm = lambda s: re.sub(r'[\W_]+', '', s.lower())
txt, idx = '', []
for i, w in enumerate(W):
    t = norm(w['text']); idx += [i] * len(t); txt += t
k = txt.find(norm(phrase))
if k < 0: print('phrase not in the timed transcript:', phrase); print('timed transcript:', ' '.join(w['text'] for w in W)[:600]); sys.exit()
a, b = idx[k], idx[k + len(norm(phrase)) - 1]
s, e = W[a]['start'] - pad, W[b]['end'] + pad
print('timed transcript has it at %.2f-%.2f s: %s' % (W[a]['start'], W[b]['end'], ' '.join(w['text'] for w in W[a:b+1])))
raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', '%.2f' % max(0, s), '-t', '%.2f' % (e - max(0, s)), '-i', D + name + '.mp3', '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout
x = np.frombuffer(raw, dtype=np.float32)
rec = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M + 'turbo-encoder.int8.onnx', decoder=M + 'turbo-decoder.int8.onnx', tokens=M + 'turbo-tokens.txt',
        language={'zh-CN': 'zh', 'zh-TW': 'zh'}.get(lang, lang), task='transcribe', num_threads=4)
for p in (pad, pad + 0.5):
    st = rec.create_stream(); st.accept_waveform(16000, x); rec.decode_stream(st); print('whisper on the excerpt:', st.result.text.strip()); break
if len(sys.argv) > 5: subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-ss','%.2f'%max(0,s),'-t','%.2f'%(e-max(0,s)),'-i',D+name+'.mp3',sys.argv[5]])
