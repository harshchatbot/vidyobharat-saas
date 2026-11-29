# QA report — run

**PASS** · score 55/100 · 0 errors · 15 warnings · 63.6s

Video: `/root/work/run/github-ollama-v1.mp4`  
Checked: 2026-11-27 22:07 · iterations: 0

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:29.7 | Jargon "ssd" not explained nearby | Yeh dimaag SSD se nikalkar... RAM mein baithta hai. | rewrite |
| 🟡 | 0:29.7 | Jargon "ram" not explained nearby | Yeh dimaag SSD se nikalkar... RAM mein baithta hai. | rewrite |
| ⚪ | 0:29.7 | SSD/RAM jargon | Explained visually on screen as 'SSD = almari', 'RAM = desk' during the line; QA text check cannot see this. | manual: none |
| ⚪ | 0:47.2 | 8 GB RAM claim | True for small models like llama3.2 3B (2.0 GB, ollama.com/library/llama3.2); bigger models need more. Script says 'chhote model se shuru karo'. | manual: none |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:02.0–0:04.5 | Low contrast text, hard to read (2× — also at 0:06.0) | contrast 2.46:1 — "EXAM9 AM!!😱" | manual: darker text or a solid label behind it |
| 🟡 | 0:06.0–0:08.5 | Two text blocks overlap | noNet & sticky | manual |
| 🟡 | 0:16.5–0:19.0 | Two text blocks overlap | rcard & starsN | manual |
| 🟡 | 0:19.0–0:22.5 | Two text blocks overlap (2× — also at 0:28.0) | cursor & term | manual |
| 🟡 | 0:20.5–0:29.0 | Two text blocks overlap | term & typed | manual |
| 🟡 | 0:28.0–0:29.0 | Two text blocks overlap | cursor & typed | manual |
| 🟡 | 0:34.5–0:39.5 | Two text blocks overlap | blank & sent | manual |
| 🟡 | 0:46.5–0:48.0 | Character partly off-screen | 96% outside the frame | manual |
| ⚪ | 0:02.0 | Harsh keeps sunglasses on his head at 2 AM | Signature prop, reads as style, not a glitch. | manual: set glasses off for night scenes if user dislikes |
| ⚪ | 0:16.4 | Star counter still mid-count at mid-line | Counter reaches 1,88,000+ by the end of the repo card; fine as motion. | manual: none |
| ⚪ | 0:28.0–0:43.0 | Longest stretch without a hard cut: 15.0s |  |  |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:00.3–0:03.8 | Word(s) not heard clearly: एग्ज़ाम | script: रात के दो बजे... कल एग्ज़ाम... और एआई बोलता है, लिमिट ख़त्म! / heard: रात के दो बजे कल एक्जाम और याई बोलता है लिमिट खत्म. | regen-voice |
| 🟡 | 0:08.4–0:12.7 | Word(s) not heard clearly: अंदर | script: कभी सोचा है... एआई तुम्हारे लैपटॉप के अंदर ही चले? बिना इंटरनेट, बिल्कुल फ़्री? / heard: कभी सोचा है, या ही तुम्हारे लापटॉप के अंबर ही चले, भीना इंटरनेट बिल्कुल फ्री, | regen-voice |
| 🟡 | 0:18.8–0:22.3 | Voice may not say the script clearly (match 83%) | script: बस एक कमांड लिखो... ओलामा रन, लामा थ्री पॉइंट टू। / heard: बस एक कमांड लिखो ओलामा रन लामा 3.2 | regen-voice |
| 🟡 | 0:29.7–0:32.5 | Word(s) not heard clearly: एसएसडी | script: ये दिमाग़ एसएसडी से निकलकर... रैम में बैठता है। / heard: ये दिमाग SSD से निकल कर RAM में बैठता है. | regen-voice |
| 🟡 | 0:47.2–0:50.4 | Voice may not say the script clearly (match 85%) | script: हाँ! आठ जीबी रैम काफ़ी है। छोटे मॉडल से शुरू करो। / heard: हाँ, 8GB RAM काफी है, छोटे model से शुरू करो. | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.4 LUFS
    Threshold: -25.2 LUFS

  Loudness range:
    LRA:         4.0 LU
    Threshold: -35.1 LUFS
    LRA low:   -17.1 LUFS
    LRA high:  -13.1 LUFS

  True peak:
    Peak:       -4.0 dBFS
```

## Files

- `/root/work/run/qa/review_keyframes_1.jpg`
- `/root/work/run/qa/review_keyframes_2.jpg`
- `/root/work/run/qa/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
