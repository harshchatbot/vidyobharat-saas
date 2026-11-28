import time, numpy as np, soundfile as sf, torch, torchaudio
def _load(p,*a,**k):
    d,sr=sf.read(p,dtype='float32',always_2d=True); return torch.from_numpy(d.T.copy()),sr
torchaudio.load=_load
from transformers import AutoModel
m=AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
REF="ref8.wav"
EN="Have you ever wondered how ChatGPT understands your questions? Well, here's the interesting part. ChatGPT doesn't think exactly like a human."
DEV="हैव यू एवर वंडर्ड हाउ चैटजीपीटी अंडरस्टैंड्स योर क्वेश्चन्स? वेल, हियर्स द इंटरेस्टिंग पार्ट। चैटजीपीटी डज़न्ट थिंक एग्ज़ैक्टली लाइक अ ह्यूमन।"
H1="दो घंटे की मेहनत के बाद तुमने असाइनमेंट पूरा किया। तुमने सेव दबाया। अगले एक सेकंड में तय होगा कि वो बचेगा या नहीं।"
H2="तभी वाई-फ़ाई चला गया। मैं अटक गया। क्या तुम्हारा काम गया? बिल्कुल नहीं। तुम्हारे फ़ोन ने एक कॉपी रखी थी।"
for name,rt,txt in [("A_hi1",EN,H1),("B_hi1",DEV,H1),("A_hi2",EN,H2)]:
    t=time.time(); a=m(txt, ref_audio_path=REF, ref_text=rt)
    if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
    sf.write(name+".wav",np.array(a,dtype=np.float32),24000); print(name,round(time.time()-t),len(a)/24000,flush=True)
