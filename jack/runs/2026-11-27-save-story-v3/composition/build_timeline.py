"""Place the voice lines on a timeline, write timeline.json (+ narration.wav when all audio exists).
Usage: python build_timeline.py <voice_dir> [--dummy]"""
import json, sys, os, numpy as np, soundfile as sf
VD = sys.argv[1]; DUMMY = '--dummy' in sys.argv
SR = 24000; FPS = 30
# id, who, caption (Roman Hinglish), gap BEFORE the line (s)
LINES = [
 ("b00_hook","bit",'Ek chhota sa save... aur ek second mein, sab kuch gaayab hone wala tha!', .35),
 ("s01_happy","harsh",'Bas, ho gaya! Dost ke birthday ka poora message likh liya... Save!', 2.3),
 ("s02_doubt","harsh","Ek minute... kya yeh save hua bhi, ya nahi?", .45),
 ("b03_meet","bit",'Arre Harsh! Kabhi socha hai? Is chhote se Save button ke peeche, asal mein hota kya hai?', .55),
 ("s04_curious","harsh",'Umm... nahi toh, kabhi socha hi nahi!', .3),
 ("b05_show","bit","Chalo, main dikhata hoon!", .25),
 ("b06_inside","bit",'Tumhara message chhote-chhote tukdon mein bant jaata hai... aur unmein se ek, main hoon! Mujhe ek lock waale lifaafe mein band karke, router ki taraf bheja jaata hai!', 1.0),
 ("b07_drop","bit","Tabhi... Wi-Fi chala gaya!", .35),
 ("s07_worried","harsh","Arre yaar! Mera message gaya?", .5),
 ("b08_copy","bit",'Tension mat lo! Tumhare phone ne ek copy sambhaal kar rakhi thi. Wi-Fi aate hi, usne mujhe dobara bhej diya!', .35),
 ("b09_light","bit",'Ab main roshni bankar cable mein daudta hoon! Itni tez, ki ek second mein dharti ke paanch chakkar laga loon!', .55),
 ("b10_server","bit",'Server pehchaanta hai, ki yeh tum hi ho! Aur mujhe do alag-alag data centre ke servers mein save kar deta hai. Ek kharaab bhi ho jaaye, toh doosra hai na!', .45),
 ("b11_tick","bit",'Aur yeh chhota sa tick? Matlab main sahi-salaamat pahunch gaya! Toh agli baar phone band karne se pehle, yeh tick zaroor dekhna!', .5),
 ("s12_amazed","harsh",'Waah! Itna sab kuch... bas ek second mein?', .3),
 ("b13_tease","bit",'Par agar Wi-Fi kabhi lauta hi nahi, toh?', .3),
 ("s13_cta","harsh","Part 2 ke liye follow karo!", .25),
]
OUTRO = 4.6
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
