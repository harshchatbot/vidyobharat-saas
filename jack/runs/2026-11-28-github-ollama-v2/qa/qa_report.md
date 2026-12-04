# QA report — run2

**PASS** · score 85/100 · 0 errors · 5 warnings · 63.5s

Video: `/root/work/run2/github-ollama-v2.mp4`  
Checked: 2026-11-28 06:10 · iterations: 0

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| ⚪ | 0:50.1 | 8 GB RAM claim | True for small models like llama3.2 3B (2.0 GB, ollama.com/library/llama3.2). | manual: none |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:02.0–0:04.5 | Low contrast text, hard to read (2× — also at 0:55.0) | contrast 1.35:1 — "EXAM9 AM!!😱" | manual: darker text or a solid label behind it |
| ⚪ | 0:02.0 | Harsh keeps sunglasses on his head at 2 AM | Signature prop. | manual: none |
| ⚪ | 0:26.8–0:41.0 | Longest stretch without a hard cut: 14.2s |  |  |
| ⚪ | 0:46.0 | Sallu gag reads well | Camera frames Sallu sitting up with the Shhh bubble; Bit's shocked face sells the beat. | manual: none |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:00.2–0:04.1 | Word(s) not heard clearly: एग्ज़ाम | script: रात के दो बजे... कल एग्ज़ाम... और एआई बोलता है... लिमिट ख़त्म! / heard: रात के दो बजे, कल एक्जाम, और याई बोलता है, लिमिट खत्म. | regen-voice |
| 🟡 | 0:08.0–0:12.2 | Word(s) not heard clearly: तुम्हारे | script: कभी सोचा है... एआई तुम्हारे लैपटॉप के अंदर ही चले? बिना इंटरनेट... बिल्कुल फ़्री? / heard: कभी सोचा है, AI तुमाए लाप्टॉप के अंदर ही चले, बिना इंटरनेट, बल्कुल फ्री, | regen-voice |
| 🟡 | 0:17.7–0:21.0 | Voice may not say the script clearly (match 83%) | script: बस एक कमांड लिखो... ओलामा रन, लामा थ्री पॉइंट टू। / heard: बस एक कमांड लिखो,  ulama run, lama 3.2. | regen-voice |
| 🟡 | 0:43.7–0:48.3 | Word(s) not heard clearly: बातें | script: श्श्श... नक्को मियाँ! लैपटॉप से बातें बाद में... सो जा! / heard: शुष नकोमिया लैपटाप से बाते बाद में सोजा | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.3 LUFS
    Threshold: -24.7 LUFS

  Loudness range:
    LRA:         3.5 LU
    Threshold: -34.6 LUFS
    LRA low:   -16.4 LUFS
    LRA high:  -12.9 LUFS

  True peak:
    Peak:       -3.8 dBFS
```

## Files

- `/root/work/run2/qa/review_keyframes_1.jpg`
- `/root/work/run2/qa/review_keyframes_2.jpg`
- `/root/work/run2/qa/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
