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
n = int(.4*SR); pass
for k in ['incorrect', 'glitch_tick', 'record_scratch_wut', 'mystery', 'digital_ping', 'deep_hit', 'ba_dun_tss', 'crowd_cheering_and_clapping', 'sparkle', 'comic_pop', 'short_whoosh', 'soft_impact', 'heartbeat', 'clock_ticking', 'riser', 'interface_click']:
    S[k] = lib(k)
TL = json.load(open('timeline.json')); L = {l['id']: l for l in TL['lines']}; D = TL['duration']
s = lambda i: L[i]['start']; e = lambda i: L[i]['end']; M = lambda i, f: s(i) + (e(i) - s(i))*f
REPO0 = s('b05_repo') - .15; TERM0 = s('b06_cmd') - .3; INS0 = e('b08_in') - .05; ROOM2 = e('b11_local') + .45; MORN = s('h14_morning') - .5
GAG = e('h12_padhai') + .1
n = int(.06*SR); S['key'] = filt(rng.standard_normal(n), 2000, 8000)*env(n, .001, .015)*.6
EV = [('clock_ticking', 0, .3), ('interface_click', M('h01_limit', .42), .4), ('incorrect', M('h01_limit', .72), .35), ('glitch_tick', M('h02_wifi', .3), .5), ('soft_impact', M('h02_wifi', .32), .4),
      ('comic_pop', s('b03_ask') - .45, .5), ('sparkle', s('b03_ask') - .3, .35), ('mystery', s('b03_ask') + .2, .22),
      ('riser', REPO0 - 1.0, .3), ('deep_hit', REPO0, .45), ('sparkle', M('b05_repo', .5), .35), ('short_whoosh', TERM0 - .1, .4),
      *[('key', M('b06_cmd', .45) + i*(M('b06_cmd', .95) - M('b06_cmd', .45))/19, .5) for i in range(19)], ('interface_click', e('b06_cmd') + .05, .4),
      ('riser', s('b07_file') + .2, .25), ('digital_ping', M('b07_file', .62), .4), ('comic_pop', M('b07_file', .68), .4),
      ('whoosh_up', M('b08_in', .1), .6), ('soft_impact', INS0 + .3, .35), ('short_whoosh', M('b09_ram', .1), .4), ('digital_ping', M('b09_ram', .85), .35),
      ('glitch_tick', s('b10_guess'), .3), ('interface_click', M('b10_guess', .3), .3), ('record_scratch_wut', M('b10_guess', .45), .25), ('digital_ping', M('b10_guess', .62), .4),
      *[('comic_pop', M('b11_local', f), .35) for f in (0, .35, .7)], ('short_whoosh', ROOM2 - .1, .4),
      ('ba_dun_tss', GAG + .05, .35), ('comic_pop', s('b13_ram8') - .1, .4),
      ('whoosh', MORN - .2, .5), ('sparkle', MORN + .3, .3), ('deep_hit', s('b15_name') - .2, .3), ('sparkle', M('b15_name', .3), .3), ('comic_pop', s('h16_cta'), .35),
      ('short_whoosh', e('h16_cta') + .4, .4), ('sparkle', e('h16_cta') + .55, .4)]
for k in ['incorrect', 'glitch_tick']: S[k] = lib(k)
fx = np.zeros(int((D + 4)*SR))
for name, t, v in EV:
    a = S[name]; i = int(max(0, t)*SR); fx[i:i+len(a)] += a[:len(fx)-i]*v
N = int(D*SR); t = np.arange(N)/SR
amb = filt(rng.standard_normal(N), 80, 400)*.02   # room fan hum
# music bed: chord pads + soft pulse; sections
def pad(freqs, n): x = sum(np.sin(2*np.pi*f*np.arange(n)/SR + k) + .3*np.sin(2*np.pi*2*f*np.arange(n)/SR) for k, f in enumerate(freqs)); return x/len(freqs)
mus = np.zeros(N); beat = 60/96
CH = {'tense': [110, 130.8, 164.8], 'wonder': [130.8, 164.8, 196, 246.9], 'play': [146.8, 185, 220, 277.2], 'win': [174.6, 220, 261.6, 329.6]}
SEC = [(0, s('b03_ask') - .45, 'tense'), (s('b03_ask') - .45, INS0, 'play'), (INS0, ROOM2, 'wonder'), (ROOM2, MORN, 'play'), (MORN, D, 'win')]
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
vol = np.full(N, .09)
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
