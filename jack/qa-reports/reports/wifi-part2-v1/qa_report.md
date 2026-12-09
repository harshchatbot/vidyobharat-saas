# QA report — 2026-11-27-wifi-part2-v1

**FAIL** · score 43/100 · 1 errors · 15 warnings · 57.3s

Video: `/mnt/project-files/jack-runs/2026-11-27-wifi-part2-v1/wifi-part2-v1.mp4`  
Checked: 2026-11-27 16:13 · iterations: 3

## Self-correction loop

| Iter | Errors | Warnings | Score | Fixes applied |
|---|---|---|---|---|
| 0 | 1 | 21 | 25 | 8 CSS fixes: outline hookT, outline rew, outline who, shift cap, shift hookT, shift notif, shift rew, shift take |
| 1 | 1 | 17 | 37 | reverted cap, hookT (fix caused a new problem) |
| 2 | 1 | 15 | 43 | — |

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🔴 |  | Video is 57.3s, limit is 30–45s | Cut 12.3s: merge or drop the weakest middle lines, tighten gaps between lines. | rewrite |
| 🟡 |  | Speech rate 4.1 words/s (max 3.6) | Shorter lines, more pauses. | rewrite |
| 🟡 | 0:19.6 | 12-word phrase (≤8 keeps the voice punchy) | phone ke andar ek waiting room mein line lagakar baith jaate hain | rewrite |
| 🟡 | 0:33.9 | Bookish word "surakshit" (natural Hinglish: "safe") | Fikr mat karo! Hum phone ki memory mein surakshit hain. App band karo, phone band karo... hum yahin rahenge. | rewrite |
| 🟡 | 0:33.9 | Bookish word "सुरक्षित" (natural Hinglish: "सेफ़") | Fikr mat karo! Hum phone ki memory mein surakshit hain. App band karo, phone band karo... hum yahin rahenge. | rewrite |
| 🟡 | 0:50.4 | 12-word phrase (≤8 keeps the voice punchy) | Par server se tumhari photo Maa ke phone tak kaise pahunchti hai | rewrite |
| ⚪ |  | Facts section has no source links (fine for common knowledge; add links for numbers/records) |  |  |
| ⚪ |  | Facts check out | Local outbox, retry with growing gaps (exponential backoff), survives app close/restart, lost on uninstall/clear data: all correct for WhatsApp-type apps | manual |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:00.5–0:04.0 | Text sits under the Reels/Shorts UI (unsafe zone) | Photo bheji...par gayi kahan? | manual: auto-fix reverted (caused a new problem) |
| 🟡 | 0:00.5 | Hook title sits on top of the OUTBOX sign and clock | 'Photo bheji... par gayi kahan?' collides with the sign; also inside the top Reels UI band | manual: move the room props down ~150px during the hook or put the title on a dark band |
| 🟡 | 0:01.8 | Hook room is bright, script asks for a dim waiting room | Cold open should feel stuck/urgent; the room is the same bright pastel as later | manual: darken room + vignette for the hook only |
| 🟡 | 0:06.7 | Metro carriage has no other passengers | Scenes 1-4, 8, 12-15: a metro at afternoon with only Harsh looks empty and unreal | manual: add 2-3 library people (real-world-v1 person, person_on_phone, crowd_on_phones) in the background seats |
| 🟡 | 0:18.0–0:19.0 | Character partly off-screen | 31% outside the frame | manual |
| 🟡 | 0:26.0–0:28.5 | Text sits under the Reels/Shorts UI (unsafe zone) (2× — also at 0:35.5) | darwaaza | manual: auto-fix reverted (caused a new problem) |
| 🟡 | 0:28.7 | 'Network hai?' bubble covers the NETWORK door sign | bubble and sign read as one jumble | manual: place the bubble left of Bit |
| 🟡 | 0:40.6 | Red 'App DELETE = sab gaya!' banner overlaps OUTBOX sign and clock |  | manual: hide sign/clock under the red wash or move the banner lower |
| 🟡 | 0:44.0 | 'Station aaya' shows an empty outbox room, no pieces rushing out | Script: train reaches station, bars return, door flies open, pieces rush out. Frame: empty bench, tiny Bit at the door | manual: show the pieces streaming through the door with motion trails |
| ⚪ | 0:22.6 | Photo-piece labels (Ph, ot, Ma…) are too small to read on a phone | 26px letters | manual: bigger pieces or drop the letters |
| ⚪ | 0:36.3 | Vault labels 'App band ✓ Phone band ✓' are pale on pale | hard to read at phone size | manual: darker green text on a white chip |

## Caption / voice sync

No issues found.

## Audio

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:46.1–0:47.1 | Voice may not say the script clearly (match 83%) | script: घड़ी गई, टिक आ गया! / heard: घरी गई टिका गया | regen-voice |

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.4 LUFS
    Threshold: -24.9 LUFS

  Loudness range:
    LRA:         2.5 LU
    Threshold: -34.8 LUFS
    LRA low:   -16.0 LUFS
    LRA high:  -13.6 LUFS

  True peak:
    Peak:       -3.4 dBFS
```

## Files

- `/mnt/project-files/jack-qa/reports/wifi-part2-v1/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/wifi-part2-v1/review_keyframes_2.jpg`
- `/mnt/project-files/jack-qa/reports/wifi-part2-v1/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
