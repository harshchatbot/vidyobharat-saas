import json,base64,urllib.request,os,sys
from lines import LINES
V={'harsh':('rehan','hi-IN',1.0),'bit':('aayan','hi-IN',1.1),'sallu':('shubh','te-IN',1.1)}
os.makedirs('takes',exist_ok=True)
for lid,who,cap,dev in LINES:
  sp,lc,pace=V[who]
  for k in range(2):
    fn=f'takes/{lid}_{k}.wav'
    if os.path.exists(fn): continue
    body=json.dumps({"text":dev,"target_language_code":lc,"model":"bulbul:v3","speaker":sp,"pace":pace,"temperature":0.75,"speech_sample_rate":24000}).encode()
    r=urllib.request.Request("https://api.sarvam.ai/text-to-speech",body,{"api-subscription-key":"dummy","Content-Type":"application/json"})
    open(fn,'wb').write(base64.b64decode(json.load(urllib.request.urlopen(r,timeout=60))['audios'][0]))
print('ok')
