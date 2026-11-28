# QA report — 2026-11-27-save-story-v2

**FAIL** · score 10/100 · 1 errors · 26 warnings · 66.0s

Video: `/mnt/project-files/jack-runs/2026-11-27-save-story-v2/save-story-v2.mp4`  
Checked: 2026-11-27 16:17 · iterations: 3

## Self-correction loop

| Iter | Errors | Warnings | Score | Fixes applied |
|---|---|---|---|---|
| 0 | 1 | 29 | 1 | 5 CSS fixes: outline rew, outline who, shift cap, shift hookT, shift notif |
| 1 | 1 | 26 | 10 | reverted cap (fix caused a new problem) |
| 2 | 1 | 26 | 10 | — |

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🔴 |  | Video is 66.0s, limit is 30–45s | Cut 21.0s: merge or drop the weakest middle lines, tighten gaps between lines. | rewrite |
| 🟡 |  | Speech rate 4.3 words/s (max 3.6) | Shorter lines, more pauses. | rewrite |
| 🟡 | 0:00.3 | Hook line has 14 words (≤12 lands harder) | Ek chhota sa save... aur ek second mein sab kuch gaayab hone wala tha! | rewrite |
| 🟡 | 0:00.3 | 10-word phrase (≤8 keeps the voice punchy) | aur ek second mein sab kuch gaayab hone wala tha | rewrite |
| 🟡 | 0:05.6 | 9-word phrase (≤8 keeps the voice punchy) | Dost ke birthday ka poora lamba message likh liya | rewrite |
| 🟡 | 0:12.4 | 14-word phrase (≤8 keeps the voice punchy) | is chhote se Save button ko dabane ke baad asal mein hota kya hai | rewrite |
| 🟡 | 0:20.4 | 9-word phrase (≤8 keeps the voice punchy) | Tumhara message chhote-chhote tukdon mein bant jaata hai | rewrite |
| 🟡 | 0:20.4 | 14-word phrase (≤8 keeps the voice punchy) | Mujhe ek lock waale lifaafe mein band karke router ki taraf bheja jaata hai | rewrite |
| 🟡 | 0:20.4 | Jargon "router" not explained nearby | Tumhara message chhote-chhote tukdon mein bant jaata hai... aur unmein se ek main hoon. Mujhe ek lock waale lifaafe mein band karke router ki taraf bheja jaata hai. | rewrite |
| 🟡 | 0:31.4 | 9-word phrase (≤8 keeps the voice punchy) | Tumhare phone ne ek copy sambhaal kar rakhi thi | rewrite |
| 🟡 | 0:31.4 | 9-word phrase (≤8 keeps the voice punchy) | Wi-Fi aate hi usne mujhe dobara bhej diya | rewrite |
| 🟡 | 0:37.1 | 12-word phrase (≤8 keeps the voice punchy) | itni tez ki ek second mein dharti ke paanch chakkar laga loon | rewrite |
| 🟡 | 0:42.3 | 14-word phrase (≤8 keeps the voice punchy) | aur mujhe do alag-alag data centre ke servers mein save kar deta hai | rewrite |
| 🟡 | 0:49.8 | 12-word phrase (≤8 keeps the voice punchy) | Toh agli baar phone band karne se pehle yeh tick zaroor dekhna | rewrite |
| ⚪ |  | Facts section has no source links (fine for common knowledge; add links for numbers/records) |  |  |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:00.5–0:04.0 | Two text blocks overlap | clockLbl & hookT | manual |
| 🟡 | 0:12.5–0:14.0 | Low contrast text, hard to read (9× — also at 0:14.5, 0:50.5, 0:52.5, 0:54.5, 0:56.5 …) | contrast 1.15:1 — "TF" | manual: darker text or a solid label behind it |
| 🟡 | 0:20.0–0:30.0 | Character partly off-screen | 94% outside the frame | manual |
| 🟡 | 0:20.5–0:22.0 | Text sits under the Reels/Shorts UI (unsafe zone) (2× — also at 0:51.5) | chhote-chhote | manual: auto-fix reverted (caused a new problem) |
| 🟡 | 0:29.0–0:30.0 | Low contrast text, hard to read | contrast 2.98:1 — "Ha" | manual: darker text or a solid label behind it |
| 🟡 | 0:29.0–0:30.0 | Low contrast text, hard to read | contrast 2.44:1 — "hd" | manual: darker text or a solid label behind it |
| 🟡 | 0:29.0–0:30.0 | Low contrast text, hard to read | contrast 2.45:1 — "ay" | manual: darker text or a solid label behind it |
| 🟡 | 0:37.0–0:42.0 | Low contrast text, hard to read | contrast 2.22:1 — "2:00 AM" | manual: darker text or a solid label behind it |
| 🟡 | 0:39.5–0:42.5 | Low contrast text, hard to read | contrast 1.92:1 — "in 1 second" | manual: darker text or a solid label behind it |
| 🟡 | 1:02.5–1:04.0 | Text sits under the Reels/Shorts UI (unsafe zone) | MESSAGES · nowRiya: Thank you yaar!! Best wish ever ♥ | manual: auto-fix tried and did not clear it |
| 🟡 | 1:02.5–1:04.5 | Low contrast text, hard to read | contrast 2.66:1 — "♥" | manual: darker text or a solid label behind it |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:20.4–0:28.1 | Word(s) not heard clearly: लिफ़ाफ़े | script: तुम्हारा मैसेज छोटे-छोटे टुकड़ों में बँट जाता है... और उनमें से एक मैं हूँ। मुझे एक लॉक वाले लिफ़ाफ़े में बंद करके राउटर की तरफ़ भेजा जाता है। / heard: तुम्हारा मैसेज छोटे  | regen-voice |
| 🟡 | 0:42.3–0:49.3 | Voice may not say the script clearly (match 84%) | script: सर्वर पहचानता है कि ये तुम ही हो, और मुझे दो अलग इमारतों में सेव कर देता है। एक ख़राब भी हो जाए, तो दूसरी है ना! / heard: सर्वर पहचानता है कि ये तुम ही हो और मुझे दो अलग-अल | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.4 LUFS
    Threshold: -24.9 LUFS

  Loudness range:
    LRA:         3.1 LU
    Threshold: -34.8 LUFS
    LRA low:   -16.4 LUFS
    LRA high:  -13.3 LUFS

  True peak:
    Peak:       -3.1 dBFS
```

## Files

- `/mnt/project-files/jack-qa/reports/save-story-v2/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v2/review_keyframes_2.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v2/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
