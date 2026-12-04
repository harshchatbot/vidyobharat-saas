import time, numpy as np, soundfile as sf, sys
from transformers import AutoModel
import torch, torchaudio
def _load(p,*a,**k):
    d,sr=sf.read(p,dtype='float32',always_2d=True); return torch.from_numpy(d.T.copy()),sr
torchaudio.load=_load
t=time.time()
m=AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
print("load",time.time()-t,flush=True)
REF="/home/user/f5dl/PAN_F_HAPPY_00001.wav"
RT="ਭਹੰਪੀ ਵਿੱਚ ਸਮਾਰਕਾਂ ਦੇ ਭਵਨ ਨਿਰਮਾਣ ਕਲਾ ਦੇ ਵੇਰਵੇ ਗੁੰਝਲਦਾਰ ਅਤੇ ਹੈਰਾਨ ਕਰਨ ਵਾਲੇ ਹਨ, ਜੋ ਮੈਨੂੰ ਖੁਸ਼ ਕਰਦੇ  ਹਨ।"
lines={"hi_1":"दो घंटे की मेहनत के बाद तुमने असाइनमेंट पूरा किया। तुमने सेव दबाया। अगले एक सेकंड में तय होगा कि वो बचेगा या नहीं।",
"hi_2":"तभी वाई-फ़ाई चला गया। मैं अटक गया। क्या तुम्हारा काम गया? बिल्कुल नहीं। तुम्हारे फ़ोन ने एक कॉपी रखी थी।"}
for k,txt in lines.items():
    t=time.time(); a=m(txt, ref_audio_path=REF, ref_text=RT)
    if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
    sf.write(k+".wav",np.array(a,dtype=np.float32),24000); print(k,time.time()-t,len(a)/24000,flush=True)
