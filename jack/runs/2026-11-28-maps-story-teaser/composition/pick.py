import re,os,shutil,soundfile as sf,numpy as np
from scipy.signal import resample_poly
from faster_whisper import WhisperModel
from rapidfuzz import fuzz
from indic_transliteration import sanscript
from indic_transliteration.sanscript import transliterate
from lines import LINES
m=WhisperModel("deepdml/faster-whisper-large-v3-turbo-ct2",device="cpu",compute_type="int8")
def rom(s): return re.sub(r'[^a-z ]','',transliterate(s,sanscript.DEVANAGARI,sanscript.ITRANS).lower())
os.makedirs('voice',exist_ok=True)
for lid,who,cap,dev in LINES:
  best=None
  for k in range(2):
    f=f'takes/{lid}_{k}.wav'; y,sr=sf.read(f,dtype='float32')
    t=' '.join(s.text for s in m.transcribe(resample_poly(y,16000,sr).astype('float32'),language='hi',beam_size=3)[0])
    sc=fuzz.token_set_ratio(rom(t),rom(dev))/100
    print(lid,k,round(sc,2),round(len(y)/sr,2),t)
    if best is None or sc>best[0]: best=(sc,f)
  shutil.copy(best[1],f'voice/{lid}.wav')
