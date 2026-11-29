"""Phrase-by-phrase Sarvam takes with per-mood pace. python3 gen_sarvam.py"""
import sys, json, base64, urllib.request, os
sys.path.insert(0, '.'); from lines import LINES
SPK = {'bit': ('aayan', 1.1, 'hi-IN'), 'sallu': ('shubh', 1.0, 'te-IN')}
PACE = {'mystery': .9, 'curious': 1.0, 'tease': 1.05, 'excited': 1.15, 'setup': 1.0, 'reveal': .95, 'calm': .95, 'slow': .88, 'explain': .98, 'wow': 1.08, 'warm': .97, 'whisper': 1.05, 'sleepy': .8}
os.makedirs('ptakes', exist_ok=True)
def tts(text, spk, pace, tmp, out, lang='hi-IN'):
    body = {"text": text, "target_language_code": lang, "speaker": spk, "model": "bulbul:v3", "pace": round(pace, 3), "temperature": tmp, "speech_sample_rate": 24000}
    req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=json.dumps(body).encode(), headers={"api-subscription-key": "dummy", "Content-Type": "application/json"})
    d = json.load(urllib.request.urlopen(req, timeout=60)); open(out, 'wb').write(base64.b64decode(d['audios'][0]))
for lid, who, cap, dev, moods in LINES:
    if who not in SPK: continue
    spk, base, lang = SPK[who]
    for i, (ph, md) in enumerate(zip(dev.split('|'), moods.split('|'))):
        pace = base*PACE[md]
        for k, tmp in enumerate([.7, .85, 1.0]):
            out = f'ptakes/{lid}__p{i}_{k}.wav'
            if not os.path.exists(out): tts(ph, spk, pace*(1, .97, 1.03)[k], tmp, out, lang)
print('done')
