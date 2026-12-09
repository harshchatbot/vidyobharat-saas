"""Phrase-by-phrase energetic rendering. Usage: python phrase.py lines.json outdir"""
import sys, os, re, json, difflib, numpy as np, soundfile as sf, torch, torchaudio
def _load(p,*a,**k):
    d,sr=sf.read(p,dtype='float32',always_2d=True); return torch.from_numpy(d.T.copy()),sr
torchaudio.load=_load
from transformers import AutoModel, pipeline
m=AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True); m.config.speed=0.8
asr=pipeline("automatic-speech-recognition", model="openai/whisper-large-v3-turbo")
DEV=open('/mnt/project-files/jack-voice/anu-clone-2026-11-27/anu_reference_B_9s.txt').read().strip()
norm=lambda s:''.join(c for c in s if c.isalnum())
SR=24000
LEAK=['अंकल','टाइम पे','टेक्नोलॉजी','टेकनलोजी','काम आते']
def prange(a):
    a16=torchaudio.functional.resample(torch.from_numpy(a),SR,16000)
    f0=torchaudio.functional.detect_pitch_frequency(a16[None],16000,frame_time=.02,win_length=5).numpy()[0]
    f0=f0[(f0>70)&(f0<400)]
    if len(f0)<10: return 0.
    st=12*np.log2(f0/np.median(f0)); return float(np.percentile(st,90)-np.percentile(st,10))
def split(txt):
    parts=re.findall(r'[^,।!?…]+(?:\.\.\.|[,।!?…])*', txt.replace('...','…'))
    parts=[p.strip().replace('…','...') for p in parts if p.strip()]
    out=[]; buf=''
    for p in parts:
        buf=(buf+' '+p).strip()
        if len(norm(buf))>=9 or p is parts[-1]: out.append(buf); buf=''
    if buf: out.append(buf)
    if len(out)>1 and len(norm(out[-1]))<9:
        x=out.pop(); out[-1]=out[-1]+' '+x
    return out
def pause(ph):
    if ph.endswith('...'): return .4
    if ph[-1] in '।!?': return .28
    if ph[-1]==',': return .12
    return .15
L=json.load(open(sys.argv[1])); OUT=sys.argv[2]; os.makedirs(OUT,exist_ok=True)
for name,txt in L:
    if os.path.exists(f'{OUT}/{name}.wav'): continue
    segs=[]
    for ph in split(txt):
        best=None
        for k in range(2):
            torch.manual_seed(200+k); a=m(ph, ref_audio_path="/mnt/project-files/jack-voice/anu-clone-2026-11-27/anu_reference_B_9s.wav", ref_text=DEV)
            if a.dtype==np.int16: a=a.astype(np.float32)/32768.0
            a=np.array(a,dtype=np.float32)
            nz=np.where(np.abs(a)>0.02)[0]
            if len(nz): a=a[max(0,nz[0]-120):nz[-1]+360]
            hyp=asr({"raw":a,"sampling_rate":SR},generate_kwargs={"language":"hi","task":"transcribe"})["text"]
            sc=difflib.SequenceMatcher(None,norm(ph),norm(hyp)).ratio(); pr=prange(a)
            if any(w in hyp for w in LEAK) and not any(w in ph for w in LEAK): sc=0.0  # reference words bled in
            score=sc+.02*pr
            print(name,'|',ph,'|',k,round(sc,2),round(pr,1),flush=True)
            if best is None or (sc>=.85)>(best[1]>=.85) or ((sc>=.85)==(best[1]>=.85) and score>best[0]): best=(score,sc,a)
            if sc>=.85 and pr>=11: break
        segs.append(best[2]); segs.append(np.zeros(int(pause(ph)*SR),dtype=np.float32))
    sf.write(f'{OUT}/{name}.wav',np.concatenate(segs[:-1]),SR)
