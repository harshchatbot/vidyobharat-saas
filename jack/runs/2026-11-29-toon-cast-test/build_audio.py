import json, subprocess, numpy as np, soundfile as sf
L = json.load(open('lines.json')); SR = 24000
t = 0.5; tl = []
for l in L:
    subprocess.run(['ffmpeg', '-y', '-v', '0', '-i', f"audio/{l['id']}.wav", '-af',
        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,volume=1.15',
        '-ar', str(SR), '-ac', '1', f"audio/{l['id']}_t.wav"], check=True)
    y, _ = sf.read(f"audio/{l['id']}_t.wav"); d = len(y) / SR
    tl.append(dict(id=l['id'], who=l['who'], cap=l['cap'], start=round(t, 3), end=round(t + d, 3)))
    t += d + (0.45 if l['id'] in ('l4',) else 0.22)
END = t + 2.6
SFX = '/mnt/project-files/jack-library/sfx/wav/'
g = {x['id']: x for x in tl}
sfx = [('glitch_tick', g['l1']['start'] + 1.0, 0.5), ('comic_drop', g['l1']['end'] - 0.1, 0.45),
       ('ba_dun_tss', g['l2']['end'] + 0.02, 0.5), ('digital_ping', g['l3']['start'] + 0.05, 0.4),
       ('sparkle', g['l4']['start'] + 0.1, 0.45)]
for k in ('l5', 'l6', 'l7', 'l8'): sfx.append(('short_whoosh', g[k]['start'] - 0.3, 0.4))
sfx.append(('crowd_cheering_and_clapping', END - 2.5, 0.25))
mix = np.zeros(int(END * SR) + SR)
for x in tl:
    y, _ = sf.read(f"audio/{x['id']}_t.wav"); s = int(x['start'] * SR); mix[s:s + len(y)] += y
voice = mix.copy()
for name, at, vol in sfx:
    subprocess.run(['ffmpeg', '-y', '-v', '0', '-i', SFX + name + '.wav', '-ar', str(SR), '-ac', '1', '/tmp/claude-0/-home-user/868c32b4-f241-53ce-be08-0775ae75303d/scratchpad/s.wav'], check=True)
    y, _ = sf.read('/tmp/claude-0/-home-user/868c32b4-f241-53ce-be08-0775ae75303d/scratchpad/s.wav')
    if name.startswith('crowd'): y = y[:int(2.5 * SR)] * np.linspace(1, 0, min(len(y), int(2.5 * SR)))
    s = int(at * SR); y = y[:len(mix) - s]; mix[s:s + len(y)] += y * vol
sf.write('audio/raw_mix.wav', mix[:int(END * SR)], SR)
subprocess.run(['ffmpeg', '-y', '-v', '0', '-i', 'audio/raw_mix.wav', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000', 'audio/mix.wav'], check=True)
# per-frame talk envelope of the voice track (30 fps)
fr = SR // 30; env = [float(np.sqrt(np.mean(voice[i:i + fr] ** 2))) for i in range(0, len(voice), fr)]
m = max(env); env = [round(min(1, e / m * 2.2), 3) for e in env]
json.dump(dict(lines=tl, end=round(END, 2), sfx=sfx, talk=env), open('timeline.json', 'w'))
print(json.dumps(tl, indent=0), END)
