import sys,json,base64,urllib.request,os
sys.path.insert(0,'.'); from lines import LINES
SPK={'bit':('aayan',1.1)}
os.makedirs('btakes',exist_ok=True)
def tts(text,spk,pace,tmp,out):
    body={"text":text,"target_language_code":"hi-IN","speaker":spk,"model":"bulbul:v3","pace":round(pace,3),"temperature":tmp,"speech_sample_rate":24000}
    req=urllib.request.Request("https://api.sarvam.ai/text-to-speech",data=json.dumps(body).encode(),headers={"api-subscription-key":"dummy","Content-Type":"application/json"})
    d=json.load(urllib.request.urlopen(req,timeout=60)); open(out,'wb').write(base64.b64decode(d['audios'][0]))
for lid,who,cap,dev in LINES:
    if who not in SPK: continue
    spk,pace=SPK[who]
    for k,(p,tmp) in enumerate([(pace,0.6),(pace*0.96,0.9)]):
        out=f'btakes/{lid}_{k}.wav'
        if not os.path.exists(out): tts(dev,spk,p,tmp,out); print(out,flush=True)
