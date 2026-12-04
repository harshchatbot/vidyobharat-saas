import json, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
K='/tmp/claude-0/-home-user/d8665a38-af9a-560a-a469-45369f90371b/scratchpad/kokoro/'
k=Kokoro(K+'kokoro-v1.0.onnx',K+'voices-v1.0.bin')
VOICE='hm_omega'
SEG=[("stakes","दो घंटे की मेहनत के बाद तुमने असाइनमेंट पूरा किया। तुमने सेव दबाया।",1.05,.15),
("gap","अगले एक सेकंड में तय होगा कि वो बचेगा या नहीं।",1.0,.2),
("meet","वो मैं हूँ। हाय, मैं बिट हूँ, तुम्हारे काम का एक छोटा सा टुकड़ा।",1.08,.15),
("trouble","मुझे एक बंद लिफ़ाफ़े में सील करके तुम्हारे राउटर तक भेजा जाता है।",1.1,.3),
("trouble","तभी वाई-फ़ाई चला गया। मैं अटक गया। क्या तुम्हारा काम गया?",0.9,.45),
("fix","बिल्कुल नहीं। तुम्हारे फ़ोन ने एक कॉपी रखी थी, और वो फिर से भेजता है। मैं रोशनी की चमक बनकर केबल में दौड़ता हूँ। सर्वर पहचानता है कि ये तुम ही हो, और मुझे दो अलग इमारतों में सेव कर देता है।",1.1,.4),
("wow","ये रोशनी इतनी तेज़ है कि एक सेकंड में धरती के पाँच चक्कर लगा सकती है।",1.0,.4),
("landing","स्क्रीन पर वो छोटा सा टिक? वो मैं हूँ, सही-सलामत घर पहुँचा।",0.95,.35),
("landing","पर अगर वाई-फ़ाई कभी लौटा ही नहीं तो? पार्ट टू के लिए फ़ॉलो करो।",1.0,.2)]
SR=24000; t=.15; words=[]; beats=[]; out=np.zeros(int(SR*80),dtype=np.float32)
for b,txt,sp,pa in SEG:
    a,sr=k.create(txt,voice=VOICE,speed=min(1.5,sp*1.3),lang='hi'); assert sr==SR
    nz=np.where(np.abs(a)>0.01)[0]; a=a[max(0,nz[0]-240):nz[-1]+480]          # trim leading/trailing silence
    dur=len(a)/SR; i0=int(t*SR); out[i0:i0+len(a)]+=a
    ws=txt.split(); wt=[len(w)+(6 if w[-1] in '।?,' else 0) for w in ws]; tot=sum(wt); c=t
    for w,x in zip(ws,wt): d=dur*x/tot; words.append({'word':w,'start':round(c,3),'end':round(c+d*.9,3)}); c+=d
    beats.append({'beat':b,'start':round(t,3),'end':round(t+dur,3),'text':txt}); t+=dur+pa
total=t+.3; out=out[:int(total*SR)]; sf.write('voice_raw.wav',out,SR)
json.dump({'words':words,'beats':beats,'duration':round(total,3)},open('alignment.json','w'),ensure_ascii=False,indent=1)
print(round(total,2)); [print(b['beat'],b['start'],b['end']) for b in beats]
