"""SFX (synth + jack-library/sfx), synth music bed, narration -> mix.wav at -14 LUFS. python3 mix2.py"""
import json, subprocess, numpy as np, soundfile as sf
from scipy.signal import lfilter, butter, resample_poly
SR = 48000; rng = np.random.default_rng(11)
LIB = '/mnt/project-files/jack-library/sfx/wav/'
def lib(n):
    a, sr = sf.read(LIB + n + '.wav', dtype='float32'); a = a.mean(1) if a.ndim > 1 else a
    return a if sr == SR else resample_poly(a, SR, sr)
def env(n, a=.005, r=.2): t = np.arange(n)/SR; return np.minimum(1, t/a)*np.exp(-t/r)
def tone(f, n): return np.sin(2*np.pi*f*np.arange(n)/SR)
def sq(f, n): return np.sign(tone(f, n))
def filt(x, lo=None, hi=None):
    if lo and hi: b, a = butter(2, [lo/(SR/2), hi/(SR/2)], 'band')
    elif lo: b, a = butter(2, lo/(SR/2), 'high')
    else: b, a = butter(2, hi/(SR/2), 'low')
    return lfilter(b, a, x)
S = {}
def horn(f1, f2, d):
    n = int(d*SR); x = (sq(f1, n) + sq(f2, n))*.5; x = filt(x, 300, 2500); e = np.minimum(1, np.arange(n)/(.01*SR))*np.minimum(1, (n - np.arange(n))/(.03*SR)); return x*e*.5
S['horn_car'] = horn(415, 520, .55); S['horn_bus'] = horn(220, 277, .9); S['horn_bike'] = np.r_[horn(660, 830, .14), np.zeros(int(.07*SR)), horn(660, 830, .16)]
S['horn_auto'] = np.r_[horn(500, 600, .12), np.zeros(int(.05*SR)), horn(500, 600, .12), np.zeros(int(.05*SR)), horn(500, 600, .2)]
n = int(.7*SR); S['whoosh'] = filt(rng.standard_normal(n), 400, 3000)*np.hanning(n)*.5
n = int(2.2*SR); f = np.geomspace(200, 2200, n); S['whoosh_up'] = (filt(rng.standard_normal(n), 300, 4000)*.4 + .15*np.sin(2*np.pi*np.cumsum(f)/SR))*np.hanning(n)
n = int(1.8*SR); f = np.geomspace(1800, 160, n); S['whoosh_down'] = (filt(rng.standard_normal(n), 300, 4000)*.4 + .15*np.sin(2*np.pi*np.cumsum(f)/SR))*np.hanning(n)
n = int(.5*SR); S['sat_ping'] = (tone(1760, n) + .4*tone(3520, n))*env(n, .002, .12)*.35
n = int(.4*SR); S['plane'] = 0
for k in ['record_scratch_wut', 'mystery', 'digital_ping', 'deep_hit', 'ba_dun_tss', 'crowd_cheering_and_clapping', 'sparkle', 'comic_pop', 'short_whoosh', 'soft_impact', 'heartbeat', 'clock_ticking', 'riser', 'interface_click']:
    S[k] = lib(k)
TL = json.load(open('timeline.json')); L = {l['id']: l for l in TL['lines']}; D = TL['duration']
s = lambda i: L[i]['start']; e = lambda i: L[i]['end']; M = lambda i, f: s(i) + (e(i) - s(i))*f
FLY0 = M('b06_up', .55); DIVE0 = M('b10_found', .8); TD1 = e('b12_red') + .35; CLOSE1 = e('h13_redline') + .3; WM1 = M('b14_berlin', .38); ARR = e('b14_berlin') + .4
EV = [('horn_car', .12, .5), ('horn_bike', .95, .45), ('horn_bus', 1.95, .4), ('horn_auto', e('h01_jam') + .1, .45), ('clock_ticking', 0, .25),
      ('short_whoosh', s('r02_gali') - .3, .5), ('interface_click', M('r02_gali', .5), .5), ('digital_ping', M('r02_gali', .7), .4),
      ('short_whoosh', e('r02_gali') + .3, .4), ('heartbeat', M('h03_doubt', .3), .45), ('horn_car', e('h03_doubt') + .15, .35),
      ('record_scratch_wut', s('b04_ask') - .45, .4), ('comic_pop', s('b04_ask') - .3, .5), ('mystery', s('b04_ask') + .1, .25),
      ('whoosh_up', FLY0 - .2, .8), ('deep_hit', M('b07_sat', .45), .45),
      *[('sat_ping', s('b07_sat') + i*.18, .45) for i in range(4)], *[('sat_ping', s('b08_time') + .3 + i*.45, .3) for i in range(4)],
      ('riser', s('b09_dist'), .3), ('sparkle', M('b10_found', .4), .4), ('soft_impact', M('b10_found', .68), .5), ('digital_ping', M('b10_found', .7), .4),
      ('whoosh_down', DIVE0 - .1, .7), *[('digital_ping', s('b11_phones') + .3 + i*.25, .18) for i in range(5)], ('horn_car', M('b12_red', .55), .3),
      ('record_scratch_wut', TD1 - .05, .35), ('ba_dun_tss', e('h13_redline') + .05, .4),
      ('whoosh', CLOSE1 - .1, .5), ('short_whoosh', WM1 - .1, .45), ('horn_bike', M('b14_berlin', .8), .25), ('digital_ping', M('b14_berlin', .72), .35),
      ('crowd_cheering_and_clapping', ARR - .1, .22), ('comic_pop', s('b16_tip') - .2, .5), ('interface_click', M('b16_tip', .5), .5), ('sparkle', M('b16_tip', .85), .35),
      ('short_whoosh', e('h17_cta') + .4, .4), ('sparkle', e('h17_cta') + .55, .4)]
fx = np.zeros(int((D + 4)*SR))
for name, t, v in EV:
    a = S[name]
    if isinstance(a, int): continue
    i = int(max(0, t)*SR); fx[i:i+len(a)] += a[:len(fx)-i]*v
# traffic ambience bed (street scenes only)
N = int(D*SR); t = np.arange(N)/SR
amb = filt(rng.standard_normal(N), 60, 900)*.05*(1 + .4*np.sin(2*np.pi*.3*t)) + .03*filt(np.sign(np.sin(2*np.pi*22*t))*(rng.random(N)*.5 + .5), 40, 300)
street = ((t < FLY0 + .5) | ((t > TD1) & (t < CLOSE1))).astype(float); frz = (t > s('b04_ask') - .35) & (t < s('b06_up') + .5)
street[frz] = .15; amb *= np.convolve(street, np.ones(int(.2*SR))/int(.2*SR), 'same')
# music bed: chord pads + soft pulse; sections
def pad(freqs, n): x = sum(np.sin(2*np.pi*f*np.arange(n)/SR + k) + .3*np.sin(2*np.pi*2*f*np.arange(n)/SR) for k, f in enumerate(freqs)); return x/len(freqs)
mus = np.zeros(N); beat = 60/96
CH = {'tense': [110, 130.8, 164.8], 'wonder': [130.8, 164.8, 196, 246.9], 'play': [146.8, 185, 220, 277.2], 'win': [174.6, 220, 261.6, 329.6]}
SEC = [(0, s('b04_ask') - .35, 'tense'), (s('b04_ask') - .35, FLY0, 'tense'), (FLY0, DIVE0, 'wonder'), (DIVE0, ARR, 'play'), (ARR, D, 'win')]
for a, b, c in SEC:
    i0, i1 = int(a*SR), int(b*SR); n = i1 - i0; x = pad(CH[c], n)*.5
    tt = np.arange(n)/SR
    if c != 'wonder':  # soft kick + hat pulse
        k = np.zeros(n); kick = tone(55, int(.25*SR))*env(int(.25*SR), .002, .09)
        for st in np.arange(0, b - a, beat): j = int(st*SR); k[j:j+len(kick)] += kick[:n-j]
        hat = filt(rng.standard_normal(int(.05*SR)), 6000, 12000)*env(int(.05*SR), .001, .015)
        for st in np.arange(beat/2, b - a, beat): j = int(st*SR); k[j:j+len(hat)] += hat[:n-j]*.4
        x += k*(.9 if c != 'tense' else .6)
    x *= np.minimum(1, np.minimum(tt, (b - a) - tt)/.3)
    mus[i0:i1] += x
vol = np.full(N, .09); vol[frz] = .05
vol *= np.clip((D - t)/1.5, 0, 1); mus *= vol
nar, sr = sf.read('narration.wav', dtype='float32'); nar = resample_poly(nar, SR, sr)
out = np.zeros(N); out[:min(N, len(nar))] += nar[:N]; out += mus + amb + fx[:N]*.55
sf.write('mix_raw.wav', out.astype(np.float32), SR)
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'mix_raw.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float([l for l in m.splitlines() if l.strip().startswith('I:')][-1].split()[1]); g = -14 - I
for _ in range(3):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'mix_raw.wav', '-af', f'volume={g}dB,alimiter=limit=0.85:level=false', '-ar', '48000', '-ac', '2', 'mix.wav'], check=True)
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'mix.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    got = float([l for l in m.splitlines() if l.strip().startswith('I:')][-1].split()[1])
    if abs(got + 14) < .5: break
    g += -14 - got
print('LUFS', got)
