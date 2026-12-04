"""Per-phrase pick: Whisper match >= .8 first, then widest pitch range; joins phrases with mood pauses.
usage: pickp2.py <takes_dir> <who> [ids...]"""
import sys, glob, os, re, random, numpy as np, soundfile as sf, librosa
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
from indic_transliteration import sanscript
def deva(h): return re.sub(r'[A-Za-z]+', lambda w: sanscript.transliterate(w.group(0).lower(), sanscript.ITRANS, sanscript.DEVANAGARI), h)
sys.path.insert(0, '.'); from lines import LINES, pause
TD, WHO = sys.argv[1], sys.argv[2]; ONLY = sys.argv[3:]
m = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^\w]', '', s.replace('़', '').lower())
def load(p):
    a, sr = sf.read(p, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a
    if sr != 24000: a = resample_poly(a, 24000, sr).astype('float32')
    nz = np.where(np.abs(a) > .015)[0]; return a[max(0, nz[0]-200): nz[-1]+300]
def prange(a):
    f0, v, _ = librosa.pyin(a, fmin=70, fmax=450, sr=24000, frame_length=1024)
    f0 = f0[~np.isnan(f0)]
    if len(f0) < 8: return 0.
    st = 12*np.log2(f0/np.median(f0)); return float(np.percentile(st, 90) - np.percentile(st, 10))
random.seed(5); log = open(f'pick_{WHO}.txt', 'a')
for lid, who, cap, dev, moods in LINES:
    if who != WHO or (ONLY and lid not in ONLY): continue
    parts = []; phs = dev.split('|'); mds = moods.split('|')
    for i, ph in enumerate(phs):
        best = None
        for p in sorted(glob.glob(f'{TD}/{lid}__p{i}_*.wav')):
            a = load(p); x = resample_poly(a, 16000, 24000).astype('float32')
            hyp = ''.join(s.text for s in m.transcribe(x, language='hi', beam_size=3)[0])
            sc = max(fuzz.ratio(norm(ph), norm(hyp)), fuzz.ratio(norm(ph), norm(deva(hyp))))/100; pr = prange(a)
            if mds[i] == 'hmm': sc = 1.0 if 0.4 < len(a)/24000 < 1.6 else .5
            thr = .45 if re.search(r'[A-Za-z]', hyp) else .8
            key = (sc >= thr, min(sc, .9) if sc >= thr else sc, pr)
            print(f'{lid} p{i} {os.path.basename(p)} match={sc:.2f} range={pr:.1f} dur={len(a)/24000:.2f} | {hyp}', file=log, flush=True)
            if best is None or key > best[0]: best = (key, a, p, sc, pr)
        parts.append(best[1])
        if i < len(phs) - 1: parts.append(np.zeros(int((pause(ph, mds[i]) + random.uniform(-.04, .06))*24000), np.float32))
        print('PICK', lid, i, os.path.basename(best[2]), round(best[3], 2), round(best[4], 1), flush=True)
    sf.write(f'voice/{lid}.wav', np.concatenate(parts), 24000)
