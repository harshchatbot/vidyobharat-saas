"""Synthesise SFX, place them from timeline.json, mix with narration + music, loudness to -14 LUFS.
Usage: python mix.py <music.mp3>  -> mix.wav"""
import json, sys, subprocess, numpy as np, soundfile as sf
SR = 48000
rng = np.random.default_rng(7)
def env(n, a=.005, r=.2):
    t = np.arange(n)/SR; e = np.minimum(1, t/a) * np.exp(-t/r); return e
def noise(n): return rng.standard_normal(n)
def lp(x, k):  # one-pole low-pass, k in 0..1 (smaller = darker)
    y = np.zeros_like(x); acc = 0.0
    for i, v in enumerate(x): acc += k*(v-acc); y[i] = acc
    return y
def tone(f, n, ph=0): t = np.arange(n)/SR; return np.sin(2*np.pi*f*t + ph)
def sweep(f0, f1, n): t = np.arange(n)/SR; f = np.geomspace(f0, f1, n); return np.sin(2*np.pi*np.cumsum(f)/SR)
S = {}
n = int(.18*SR); S['pop'] = sweep(900, 300, n)*env(n, .002, .05)*.7
n = int(.6*SR); S['whoosh'] = lp(noise(n), .08)*np.hanning(n)*1.6
n = int(1.0*SR); S['sparkle'] = sum(tone(f, n)*env(n, .002, .12+.05*i)*np.roll(np.r_[np.zeros(int(i*.07*SR)), np.ones(n)][:n], 0) for i, f in enumerate([1760, 2349, 2637, 3136, 3520]))*.18
n = int(.9*SR); S['ding'] = (tone(1318, n) + .5*tone(2637, n) + .25*tone(3951, n))*env(n, .002, .35)*.35
n = int(.05*SR); S['click'] = (noise(n)*env(n, .0005, .008) + tone(2200, n)*env(n, .0005, .01))*.5
n = int(.5*SR); g = noise(n)*(np.sign(tone(37, n))*.5+.5); S['glitch'] = (lp(g, .5) + .4*np.sign(tone(110, n)))*env(n, .002, .25)*.35
n = int(1.4*SR); S['riser'] = (lp(noise(n), .2)*.6 + .3*sweep(200, 1600, n))*np.linspace(0, 1, n)**2*.7
n = int(1.2*SR); S['boom'] = (sweep(120, 40, n)*.9 + lp(noise(n), .02)*.8)*env(n, .004, .35)
n = int(2.0*SR); S['tunnel'] = (lp(noise(n), .15)*.8 + .25*sweep(300, 900, n))*np.hanning(n)*.9
n = int(.4*SR); S['lock'] = (tone(600, n)*env(n, .001, .03) + np.r_[np.zeros(int(.09*SR)), (tone(900, n)*env(n, .001, .04))[:n-int(.09*SR)]])*.4
n = int(.7*SR); S['scan'] = sweep(500, 1500, n)*np.hanning(n)*.12
n = int(.35*SR); S['notif'] = np.r_[tone(1568, n//2)*env(n//2, .002, .08), tone(2093, n - n//2)*env(n - n//2, .002, .12)]*.35
n = int(1.1*SR); S['rewind'] = (lp(noise(n), .3)*.5 + .4*sweep(1800, 200, n))*np.hanning(n)*.8
TL = json.load(open('timeline.json')); L = {l['id']: l for l in TL['lines']}
s = lambda i: L[i]['start']; e = lambda i: L[i]['end']
D = TL['duration']; M = lambda i, f: s(i) + (e(i) - s(i))*f
he = e('q00_hook') + .4; dive = e('q05_show')
EV = [('riser', .0, .4), ('sparkle', .3, .4), ('boom', M('q00_hook', .65), .8), ('glitch', M('q00_hook', .66), .4),
      ('rewind', he, .8), ('whoosh', he + 1.1, .4),
      ('whoosh', M('r01_bet', .7), .6), *[('click', M('r01_bet', 1) + .25 + k*.1, .5) for k in range(8)], ('ding', s('r02_shock') - .2, .7),
      ('boom', s('r02_shock'), .5), ('whoosh', M('r02_shock', .5), .5),
      ('glitch', s('q03_ask') - .4, .3), ('pop', s('q03_ask') - .3, .9), ('sparkle', s('q03_ask') - .25, .6),
      ('riser', dive - .9, .6), ('tunnel', dive, .8), ('whoosh', dive + .6, .7),
      *[('pop', M('q06_crawl', f), .45) for f in (.1, .25, .4, .55, .7, .85)], ('scan', M('q06_crawl', .3), .6),
      ('whoosh', s('q07_index') - .2, .6), *[('click', M('q07_index', .05 + k*.04), .5) for k in range(8)], ('ding', M('q07_index', .58), .8),
      ('whoosh', s('q08_wow') - .15, .6), ('riser', M('q08_wow', .3), .6), ('boom', M('q08_wow', .8), .9), ('sparkle', M('q08_wow', .82), .6),
      ('tunnel', s('q09_travel'), .7), ('whoosh', M('q09_travel', .84), 1.0), ('boom', M('q09_travel', .86), .6),
      ('whoosh', s('q10_race') - .2, .6), *[('ding', M('q10_race', f), .5) for f in (.38, .62, .86)], *[('glitch', M('q10_race', f), .25) for f in (.4, .64)],
      ('pop', s('q11_top') + .05, .6), ('pop', s('q11_top') + .15, .6), ('pop', s('q11_top') + .25, .6), ('sparkle', M('q11_top', .3), .6), ('whoosh', M('q11_top', .5), .7),
      ('notif', e('q11_top') + .2, .8), ('ding', s('r12_win') + .1, .6), ('pop', s('q13_tip'), .7), ('pop', M('q13_tip', .75), .7), ('pop', M('q13_tip', .8), .7),
      ('whoosh', e('r14_cta') + .4, .5), ('sparkle', e('r14_cta') + .5, .6)]
fx = np.zeros(int((D+2)*SR))
for name, t, v in EV:
    a = S[name]; i = int(t*SR); fx[i:i+len(a)] += a[:len(fx)-i]*v
nar, sr = sf.read('narration.wav', dtype='float32')
nar = np.interp(np.arange(int(len(nar)*SR/sr))*sr/SR, np.arange(len(nar)), nar)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', sys.argv[1], '-t', str(D), '-ac', '1', '-ar', str(SR), 'music.wav'], check=True)
mus, _ = sf.read('music.wav', dtype='float32')
t = np.arange(len(mus))/SR
vol = np.full(len(mus), .06)
vol[(t > s('q08_wow')) & (t < e('q08_wow'))] = .035
vol[(t > s('q10_race')) & (t < e('q11_top'))] = .075
vol = np.convolve(vol, np.ones(int(.25*SR))/int(.25*SR), mode='same')
vol *= np.clip((D - t)/1.5, 0, 1)            # fade out
mus = mus*vol
N = int(D*SR); out = np.zeros(N)
out[:min(N, len(nar))] += nar[:N]*1.0; out[:min(N, len(mus))] += mus[:N]; out += fx[:N]*.5
sf.write('mix_raw.wav', out.astype(np.float32), SR)
# two-pass loudness: measure, then gain + limiter to -14 LUFS
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'mix_raw.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
I = float([l for l in m.splitlines() if l.strip().startswith('I:')][-1].split()[1])
g = -14 - I
for _ in range(3):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', 'mix_raw.wav', '-af', f'volume={g}dB,alimiter=limit=0.89:level=false', '-ar', '48000', '-ac', '2', 'mix.wav'], check=True)
    m = subprocess.run(['ffmpeg', '-hide_banner', '-i', 'mix.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    got = float([l for l in m.splitlines() if l.strip().startswith('I:')][-1].split()[1])
    if abs(got + 14) < .5: break
    g += -14 - got
print('measured', I, '->', [l.strip() for l in m.splitlines() if l.strip().startswith('I:')][-1])
