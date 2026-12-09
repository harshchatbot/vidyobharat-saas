"""Place the voice lines on a timeline, write timeline.json (+ narration.wav when all audio exists).
Usage: python build_timeline.py <voice_dir> [--dummy]"""
import json, sys, os, numpy as np, soundfile as sf
VD = sys.argv[1]; DUMMY = '--dummy' in sys.argv
SR = 24000; FPS = 30
# id, who, caption (Roman Hinglish), gap BEFORE the line (s)
LINES = [
 ("q00_hook","bit",'Tumhari photo is waqt kahin nahi ja rahi... woh yahaan phansi hai!', 0.35),
 ("r01_happy","harsh",'Metro mein baith gaya! Chalo, Maa ko photo bhejta hoon... Send!', 2.0),
 ("r02_worried","harsh",'Arre! Network gaya! Aur yeh ghadi ka nishaan kya hai?', 0.5),
 ("q03_meet","bit",'Yaad hai kal maine poocha tha? Agar internet lauta hi nahi toh? Aaj wahi hua hai!', 0.55),
 ('r04_ask','harsh','Toh meri photo ka kya hoga?', 0.3),
 ('q05_show','bit','Chalo, andar chalkar dekhte hain!', 0.25),
 ("q06_outbox","bit",'Tumhari photo ke tukde, yaani hum... phone ke andar ek waiting room mein baith jaate hain! Ise kehte hain, outbox!', 1.0),
 ("q07_knock","bit",'Phone baar-baar darwaaza khatkhatata hai... network hai kya? Pehle jaldi-jaldi, phir ruk-ruk kar, taaki battery bache!', 0.35),
 ('r08_close','harsh','Aur agar maine app band kar diya toh?', 0.4),
 ("q09_memory","bit",'Fikr mat karo! Hum phone ki memory mein safe hain. App band karo, phone band karo... hum yahin rahenge!', 0.4),
 ("q10_delete","bit",'Bas ek galti mat karna! Bhejne se pehle app delete kiya... toh hum bhi gaye!', 0.35),
 ('q11_station','bit','Aur jaise hi station aaya, network lauta... hum sab ek saath, furrr!', 0.4),
 ("r12_tick","harsh",'Ghadi gayi... tick aa gaya!', 0.6),
 ("q13_takeaway","bit",'Toh yaad rakhna! Ghadi matlab intezaar. Tick matlab, pahunch gaya!', 0.35),
 ("q14_tease","bit",'Par server se tumhari photo, Maa ke phone tak kaise pahunchti hai?', 0.35),
 ('r15_cta','harsh','Part 3 ke liye follow karo!', 0.25),
]
OUTRO = 2.2
t = 0.0; lines = []; clips = []
for k_, (lid, who, cap, gap) in enumerate(LINES):
    t += gap*(0.8 if k_ == 1 else 0.7 if k_ > 1 else 1)
    p = os.path.join(VD, lid + '.wav')
    if os.path.exists(p):
        a, sr = sf.read(p, dtype='float32'); assert sr == SR, (p, sr)
        if a.ndim > 1: a = a.mean(1)
        nz = np.where(np.abs(a) > 0.02)[0]; a = a[max(0, nz[0]-240): nz[-1]+600]
    else:
        assert DUMMY, 'missing ' + p
        a = np.zeros(int(SR * len(cap) * 0.062), dtype=np.float32)
    dur = len(a) / SR
    lines.append({"id": lid, "who": who, "caption": cap, "start": round(t, 3), "end": round(t + dur, 3)})
    clips.append((who, t, a)); t += dur
outro = t + .3; D = round(outro + OUTRO, 3)
N = int(D * FPS) + 1
env = {"harsh": [0.0]*N, "bit": [0.0]*N}
out = np.zeros(int(D*SR) + SR, dtype=np.float32)
for who, st, a in clips:
    i0 = int(st*SR); out[i0:i0+len(a)] += a
    hop = SR // FPS
    for k in range(len(a)//hop):
        r = float(np.sqrt(np.mean(a[k*hop:(k+1)*hop]**2)))
        f = int(st*FPS) + k
        if f < N: env[who][f] = round(min(1.0, r*7), 3)
s01 = lines[1]["start"]; he = lines[0]["end"] + .45; byid = {l["id"]: l for l in lines}
# time of day: afternoon -> evening -> night time-lapse before Harsh speaks, night through the story, morning in the outro
tod = [[0, 0], [he + .3, 0], [s01 - .4, 2], [outro + .2, 2], [outro + 1.2, 3], [D, 3]]
json.dump({"fps": FPS, "duration": D, "outro": round(outro, 3), "tod": tod, "lines": lines, "env": env},
          open('timeline.json', 'w'), ensure_ascii=False)
if not DUMMY: sf.write('narration.wav', out[:int(D*SR)], SR)
print('duration', D)
