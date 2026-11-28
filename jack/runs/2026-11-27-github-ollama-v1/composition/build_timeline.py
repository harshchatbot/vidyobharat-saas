"""Place voice lines -> timeline.json (+ narration.wav). python3 build_timeline.py [--dummy]"""
import json, sys, os, numpy as np, soundfile as sf
sys.path.insert(0, '.'); from lines import LINES
DUMMY = '--dummy' in sys.argv; SR = 24000; FPS = 30
# gap BEFORE each line (s): slower on the concept beats, holds after the big ideas
GAP = {'h01_limit': .35, 'h02_wifi': .9, 'b03_ask': 1.1, 'h04_no': .5, 'b05_repo': .6, 'b06_cmd': 1.0,
       'b07_file': .9, 'b08_in': 1.0, 'b09_ram': 1.0, 'b10_guess': 1.0, 'b11_local': 1.4, 'h12_padhai': .8,
       'b13_ram8': 1.6, 'h14_morning': 1.5, 'b15_name': .7, 'h16_cta': .6}
OUTRO = 2.2
VD = {'harsh': 'voice', 'bit': 'voice'}
t = 0.0; lines = []; clips = []
for lid, who, cap, dev in LINES:
    t += GAP[lid]; p = os.path.join(VD[who], lid + '.wav')
    if os.path.exists(p):
        a, sr = sf.read(p, dtype='float32'); a = a.mean(1) if a.ndim > 1 else a; assert sr == SR, (p, sr)
        nz = np.where(np.abs(a) > 0.015)[0]; a = a[max(0, nz[0]-240): nz[-1]+480]
    else:
        assert DUMMY, 'missing ' + p; a = np.zeros(int(SR*len(cap)*0.065), np.float32)
    dur = len(a)/SR
    lines.append({"id": lid, "who": who, "caption": cap, "voice": dev, "start": round(t, 3), "end": round(t + dur, 3)})
    clips.append((who, t, a)); t += dur
outro = t + .3; D = round(outro + OUTRO, 3); N = int(D*FPS) + 1
env = {w: [0.0]*N for w in ('harsh', 'bit')}
out = np.zeros(int(D*SR) + SR, np.float32); hop = SR//FPS
for who, st, a in clips:
    i0 = int(st*SR); out[i0:i0+len(a)] += a
    for k in range(len(a)//hop):
        r = float(np.sqrt(np.mean(a[k*hop:(k+1)*hop]**2))); f = int(st*FPS) + k
        if f < N: env[who][f] = round(min(1.0, r*7), 3)
    if not a.any():
        for f in range(int(st*FPS), min(N, int((st + len(a)/SR)*FPS))): env[who][f] = round(.5 + .5*np.sin(f*1.9), 3)
json.dump({"fps": FPS, "duration": D, "outro": round(outro, 3), "lines": lines, "env": env}, open('timeline.json', 'w'), ensure_ascii=False)
sf.write('narration.wav', out[:int(D*SR)], SR)
print('duration', D, 'words', sum(len(l[2].split()) for l in LINES))
