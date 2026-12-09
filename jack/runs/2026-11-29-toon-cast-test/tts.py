import json, base64, requests, sys, concurrent.futures as cf
L = json.load(open('lines.json'))
def go(l):
    r = requests.post('https://api.sarvam.ai/text-to-speech', headers={'api-subscription-key': 'dummy'}, json=dict(
        text=l['text'], target_language_code=l['lang'], model='bulbul:v3', speaker=l['speaker'], pace=l['pace'], temperature=0.75, speech_sample_rate=24000), timeout=90)
    r.raise_for_status()
    open(f"audio/{l['id']}.wav", 'wb').write(base64.b64decode(r.json()['audios'][0])); return l['id']
with cf.ThreadPoolExecutor(8) as ex:
    for x in ex.map(go, L): print('ok', x)
