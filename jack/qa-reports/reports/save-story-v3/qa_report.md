# QA report — 2026-11-27-save-story-v3

**PASS** · score 52/100 · 0 errors · 16 warnings · 62.9s

Video: `/mnt/project-files/jack-runs/2026-11-27-save-story-v3/save-story-v3.mp4`  
Checked: 2026-11-27 18:02 · iterations: 0

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 |  | Speech rate 4.3 words/s (max 3.6) | Shorter lines, more pauses. | rewrite |
| 🟡 | 0:00.3 | Hook line has 14 words (≤12 lands harder) | Ek chhota sa save... aur ek second mein, sab kuch gaayab hone wala tha! | rewrite |
| 🟡 | 0:18.6 | 9-word phrase (≤8 keeps the voice punchy) | Tumhara message chhote-chhote tukdon mein bant jaata hai | rewrite |
| 🟡 | 0:18.6 | Jargon "router" not explained nearby | Tumhara message chhote-chhote tukdon mein bant jaata hai... aur unmein se ek, main hoon! Mujhe ek lock waale lifaafe mein band karke, router ki taraf bheja jaata hai! | rewrite |
| 🟡 | 0:28.9 | 9-word phrase (≤8 keeps the voice punchy) | Tumhare phone ne ek copy sambhaal kar rakhi thi | rewrite |
| 🟡 | 0:34.7 | 10-word phrase (≤8 keeps the voice punchy) | ki ek second mein dharti ke paanch chakkar laga loon | rewrite |
| 🟡 | 0:39.8 | 14-word phrase (≤8 keeps the voice punchy) | Aur mujhe do alag-alag data centre ke servers mein save kar deta hai | rewrite |
| ⚪ |  | Facts section has no source links (fine for common knowledge; add links for numbers/records) |  |  |
| ⚪ | 0:00.0 | Hinglish reads naturally | No bookish words; banter flows Harsh-Bit-Harsh | manual: none |
| ⚪ | 0:34.7 | Light-speed claim simplified | Light in a vacuum circles Earth about 7.5 times a second; in fibre it is about 5 times, so 'paanch chakkar' is right for a cable | manual: fine |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:12.5–0:14.0 | Low contrast text, hard to read (9× — also at 0:14.5, 0:48.5, 0:50.5, 0:52.5, 0:54.5 …) | contrast 1.15:1 — "TF" | manual: darker text or a solid label behind it |
| 🟡 | 0:17.5–0:18.5 | Character partly off-screen | 32% outside the frame | manual |
| 🟡 | 0:26.5–0:27.5 | Low contrast text, hard to read | contrast 2.68:1 — "hd" | manual: darker text or a solid label behind it |
| 🟡 | 0:26.5–0:27.5 | Low contrast text, hard to read | contrast 2.64:1 — "ay" | manual: darker text or a solid label behind it |
| 🟡 | 0:30.0–0:34.0 | Low contrast text, hard to read | contrast 1.15:1 — "COPY" | manual: darker text or a solid label behind it |
| 🟡 | 0:37.0–0:38.0 | Low contrast text, hard to read (2× — also at 0:38.5) | contrast 2.12:1 — "in 1 second" | manual: darker text or a solid label behind it |
| 🟡 | 1:00.0–1:02.0 | Text sits under the Reels/Shorts UI (unsafe zone) | MESSAGES · nowRiya: Thank you yaar!! Best wish ever ♥ | auto-css |
| 🟡 | 1:00.0–1:02.0 | Low contrast text, hard to read | contrast 2.71:1 — "♥" | manual: darker text or a solid label behind it |
| ⚪ | 0:09.9 | Close-ups crop the top of Harsh's hair | camera at about 1.8x on Harsh | manual: acceptable |
| ⚪ | 0:47.5 | Tick was too small to see (fixed) | The tick on the phone was hidden under the caption | manual: Big 'Saved on server' tick card added above Harsh and re-rendered |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:18.6–0:25.8 | Word(s) not heard clearly: तरफ़ | script: तुम्हारा मैसेज छोटे-छोटे टुकड़ों में बँट जाता है... और उनमें से एक, मैं हूँ! मुझे एक लॉक वाले लिफ़ाफ़े में बंद करके, राउटर की तरफ़ भेजा जाता है! / heard: तुम्हारा मैसेज छोट | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.3 LUFS
    Threshold: -24.6 LUFS

  Loudness range:
    LRA:         2.3 LU
    Threshold: -34.5 LUFS
    LRA low:   -15.7 LUFS
    LRA high:  -13.4 LUFS

  True peak:
    Peak:       -3.6 dBFS
```

## Files

- `/mnt/project-files/jack-qa/reports/save-story-v3/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v3/review_keyframes_2.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v3/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
