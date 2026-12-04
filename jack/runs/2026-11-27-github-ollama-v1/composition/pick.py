"""Pick best take per line by Whisper match. usage: python3 pick.py takes_dir out_dir [ids...]"""
import sys, glob, os, re, numpy as np, soundfile as sf
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
sys.path.insert(0, '.'); from lines import LINES
TD, OD = sys.argv[1], sys.argv[2]; os.makedirs(OD, exist_ok=True)
m = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^\w]', '', s.replace('़', ''))
for lid, who, cap, dev in LINES:
    takes = sorted(glob.glob(f'{TD}/{lid}_*.wav'))
    if not takes: continue
    best = None
    for p in takes:
        from scipy.signal import resample_poly
        x, r0 = sf.read(p, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x; x = resample_poly(x, 16000, r0).astype('float32')
        segs, _ = m.transcribe(x, language='hi', beam_size=3); hyp = ''.join(s.text for s in segs)
        sc = fuzz.ratio(norm(dev), norm(hyp))/100
        a, sr = sf.read(p, dtype='float32'); dur = len(a)/sr
        print(f'{lid} {os.path.basename(p)} match={sc:.2f} dur={dur:.2f} | {hyp}', flush=True)
        if best is None or sc > best[0] + .02: best = (sc, p)
    a, sr = sf.read(best[1], dtype='float32')
    if a.ndim > 1: a = a.mean(1)
    nz = np.where(np.abs(a) > .015)[0]; a = a[max(0, nz[0]-240): nz[-1]+480]
    sf.write(f'{OD}/{lid}.wav', a, sr); print('PICK', lid, os.path.basename(best[1]), round(best[0], 2), flush=True)
