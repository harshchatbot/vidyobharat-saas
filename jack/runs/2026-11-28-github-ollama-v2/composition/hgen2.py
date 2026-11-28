"""Harsh (IndicF5 clone) phrase-by-phrase, per-mood speed, 2 takes per phrase, keeps all takes. python hgen2.py"""
import sys, os, json, difflib, numpy as np, soundfile as sf, torch, torchaudio
def _load(p,*a,**k):
    d,sr=sf.read(p,dtype='float32',always_2d=True); return torch.from_numpy(d.T.copy()),sr
torchaudio.load=_load
sys.path.insert(0,'.'); from lines import LINES
from transformers import AutoModel
m=AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
DEV=open('/mnt/project-files/jack-voice/harsh-clone-2026-11-27/harsh_reference_8s.txt').read().strip()
SPEED={'tired':.68,'worried':.72,'setup':.8,'shock':.85,'panic':.9,'helpless':.7,'hmm':.55,'doubt':.72,'amazed':.82,'proud':.8,'friendly':.8,'excited':.88}
os.makedirs('htakes',exist_ok=True)
for lid,who,cap,dev,moods in LINES:
    if who!='harsh': continue
    for i,(ph,md) in enumerate(zip(dev.split('|'),moods.split('|'))):
        for k in range(2):
            out=f'htakes/{lid}__p{i}_{k}.wav'
            if os.path.exists(out): continue
            m.config.speed=SPEED[md]*(1,.94)[k]
            torch.manual_seed(300+k+7*i); a=m(ph, ref_audio_path="ref8.wav", ref_text=DEV)
            if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
            sf.write(out,np.array(a,dtype=np.float32),24000); print(out,flush=True)
