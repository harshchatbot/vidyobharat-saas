"""Place voice lines on the timeline -> timeline.json (+ narration.wav). Usage: python build_timeline.py <voice_dir> [--dummy]"""
import json, sys, os, numpy as np, soundfile as sf
sys.path.insert(0, '/home/user/gs'); from lines import LINES as LL
VD = sys.argv[1]; DUMMY = '--dummy' in sys.argv
SR = 24000; FPS = 30
GAP = {'q00_hook': .3, 'r01_bet': 1.7, 'r02_shock': .9, 'q03_ask': .7, 'r04_no': .3, 'q05_show': .25, 'q06_crawl': 1.0,
       'q07_index': .45, 'q08_wow': .4, 'q09_travel': .5, 'q10_race': .45, 'q11_top': .35, 'r12_win': .5, 'q13_tip': .55, 'r14_cta': .35}
OUTRO = 2.0
t = 0.0; lines = []; clips = []
for lid, who, cap, phr in LL:
    t += GAP[lid]
    p = os.path.join(VD, lid + '.wav')
    if os.path.exists(p):
        a, sr = sf.read(p, dtype='float32'); assert sr == SR, (p, sr)
        if a.ndim > 1: a = a.mean(1)
        nz = np.where(np.abs(a) > 0.02)[0]; a = a[max(0, nz[0]-240): nz[-1]+600]
    else:
        assert DUMMY, 'missing ' + p
        a = np.zeros(int(SR * len(cap) * 0.07), dtype=np.float32)
    dur = len(a) / SR
    lines.append({"id": lid, "who": who, "caption": cap, "start": round(t, 3), "end": round(t + dur, 3)})
    clips.append((who, t, a)); t += dur
outro = t + .3; D = round(outro + OUTRO, 3)
N = int(D * FPS) + 1
env = {"harsh": [0.0]*N, "bit": [0.0]*N}
out = np.zeros(int(D*SR) + SR, dtype=np.float32)
hop = SR // FPS
for who, st, a in clips:
    i0 = int(st*SR); out[i0:i0+len(a)] += a
    for k in range(len(a)//hop):
        r = float(np.sqrt(np.mean(a[k*hop:(k+1)*hop]**2))); f = int(st*FPS) + k
        if f < N: env[who][f] = round(min(1.0, r*7), 3)
    if DUMMY:  # fake lip-flap
        for f in range(int(st*FPS), min(N, int((st+len(a)/SR)*FPS))): env[who][f] = round(.5 + .5*np.sin(f*1.9), 3)
json.dump({"fps": FPS, "duration": D, "outro": round(outro, 3), "lines": lines, "env": env}, open('timeline.json', 'w'), ensure_ascii=False)
if not DUMMY: sf.write('narration.wav', out[:int(D*SR)], SR)
print('duration', D)
