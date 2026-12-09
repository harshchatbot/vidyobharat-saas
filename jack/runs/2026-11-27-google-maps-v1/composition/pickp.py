"""Per-phrase best-of-N by Whisper match; joins phrases with a 0.45 s pause (the '...' beats). usage: pickp.py takes_dir out_dir"""
import sys, glob, os, re, numpy as np, soundfile as sf
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
sys.path.insert(0, '.'); from lines import LINES
TD, OD = sys.argv[1], sys.argv[2]; os.makedirs(OD, exist_ok=True)
m = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^\w]', '', s.replace('़', ''))
def load(p):
    a, sr = sf.read(p, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a
    if sr != 24000: a = resample_poly(a, 24000, sr).astype('float32')
    nz = np.where(np.abs(a) > .015)[0]; return a[max(0, nz[0]-200): nz[-1]+400]
log = open(f'{OD}/pick_log.txt', 'a')
for lid, who, cap, dev in LINES:
    phs = [p.strip() for p in dev.split('...') if p.strip()]
    if not glob.glob(f'{TD}/{lid}__p0_*.wav') or os.path.exists(f'{OD}/{lid}.wav'): continue
    parts = []
    for i, ph in enumerate(phs):
        best = None
        for p in sorted(glob.glob(f'{TD}/{lid}__p{i}_*.wav')):
            a = load(p); x = resample_poly(a, 16000, 24000).astype('float32')
            hyp = ''.join(s.text for s in m.transcribe(x, language='hi', beam_size=3)[0])
            sc = fuzz.ratio(norm(ph), norm(hyp))/100
            print(f'{lid} p{i} {os.path.basename(p)} {sc:.2f} | {hyp}', file=log, flush=True)
            if best is None or sc > best[0] + .02: best = (sc, a, p)
        parts += [best[1], np.zeros(int(.45*24000), np.float32)]
        print('PICK', lid, i, os.path.basename(best[2]), round(best[0], 2), flush=True)
    sf.write(f'{OD}/{lid}.wav', np.concatenate(parts[:-1]), 24000)
