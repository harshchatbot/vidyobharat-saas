# QA report — 2026-11-27-google-maps-v1

**PASS** · score 73/100 · 0 errors · 9 warnings · 60.6s

Video: `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/google-maps-v1.mp4`  
Checked: 2026-11-27 17:46 · iterations: 1

## Self-correction loop

| Iter | Errors | Warnings | Score | Fixes applied |
|---|---|---|---|---|
| 0 | 0 | 9 | 73 | — |

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:41.9 | 10-word phrase (≤8 keeps the voice punchy) | Berlin mein ek banda 99 phone thele mein le gaya | rewrite |
| ⚪ | 0:03.3 | ASR 'unclear' words are English words heard in Latin script (Maps, GPS, offline, 99) | Not a pronunciation problem | manual: none |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:03.0–0:06.5 | Low contrast text, hard to read (2× — also at 0:14.5) | contrast 2.3:1 — "LIVECONCERT7 PM" | manual: darker text or a solid label behind it |
| 🟡 | 0:03.5–0:06.5 | Two text blocks overlap | poster & pscr | manual |
| 🟡 | 0:10.0–0:13.0 | Two text blocks overlap | freezeT & poster | manual |
| 🟡 | 0:18.0–0:20.5 | Two text blocks overlap | kmN & kmT | manual |
| ⚪ | 0:16.2–0:29.5 | Longest stretch without a hard cut: 13.2s |  |  |
| ⚪ | 0:48.9 | No ride through the gali before the concert gate | Script says they zoom through the gali; draft cuts straight from Berlin to the concert gate | manual: optional: 1 s top-down shot of the scooter pin running the blue route |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:03.3–0:05.9 | Word(s) not heard clearly: मैप्स | script: मैप्स बोल रहा है... लेफ़्ट वाली गली। / heard: Maps बोल रहा है,  Left वाली गली, | regen-voice |
| 🟡 | 0:17.2–0:19.8 | Word(s) not heard clearly: जीपीएस | script: बीस हज़ार किलोमीटर ऊपर... जीपीएस सैटेलाइट्स। / heard: बीस हजार किलो मेटर उपर, GPS सैटलाइट्स. | regen-voice |
| 🟡 | 0:41.9–0:46.4 | Word(s) not heard clearly: निन्यानवे | script: हाँ! बर्लिन में एक बंदा निन्यानवे फ़ोन ठेले में ले गया... खाली सड़क लाल! / heard: हाँ, बर्लिन में एक बंदा निम्यान में फोन ठेले में ले गया, खाली सडक लाल | regen-voice |
| 🟡 | 0:50.8–0:55.8 | Word(s) not heard clearly: ऑफ़लाइन, जीपीएस | script: टिप: ट्रिप से पहले ऑफ़लाइन मैप डाउनलोड करो। जीपीएस बिना इंटरनेट भी चलता है! / heard: चोटी सी टेप, ट्रिप से पहले ओफ्राइन मैप डाउनलोड करो.  GPS बिना इंटरनेप भी चलता है. | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.3 LUFS
    Threshold: -24.8 LUFS

  Loudness range:
    LRA:         3.1 LU
    Threshold: -34.8 LUFS
    LRA low:   -16.4 LUFS
    LRA high:  -13.3 LUFS

  True peak:
    Peak:       -3.9 dBFS
```

## Files

- `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/qa/review_keyframes_1.jpg`
- `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/qa/review_keyframes_2.jpg`
- `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/qa/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
