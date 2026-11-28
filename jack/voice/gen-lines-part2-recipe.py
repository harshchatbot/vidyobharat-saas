import sys, json, difflib, numpy as np, soundfile as sf, torch, torchaudio
def _load(p,*a,**k):
    d,sr=sf.read(p,dtype='float32',always_2d=True); return torch.from_numpy(d.T.copy()),sr
torchaudio.load=_load
from transformers import AutoModel, pipeline
m=AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True); m.config.speed=0.8
asr=pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo")
DEV=open('/mnt/project-files/jack-voice/harsh-clone-2026-11-27/harsh_reference_8s.txt').read().strip()
norm=lambda s:''.join(c for c in s if c.isalnum())
L=json.load(open(sys.argv[1]))
for name,txt in L:
    best=(-1,None)
    for k in range(3):
        torch.manual_seed(100+k); a=m(txt, ref_audio_path="ref8.wav", ref_text=DEV)
        if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
        a=np.array(a,dtype=np.float32); hyp=asr({"raw":a,"sampling_rate":24000},generate_kwargs={"language":"hi","task":"transcribe"})["text"]
        sc=difflib.SequenceMatcher(None,norm(txt),norm(hyp)).ratio(); print(name,k,round(sc,2),hyp,flush=True)
        if sc>best[0]: best=(sc,a)
        if sc>=.9: break
    sf.write(name+".wav",best[1],24000)
