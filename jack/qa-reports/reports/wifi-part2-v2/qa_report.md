# QA report — 2026-11-27-wifi-part2-v2

**PASS** · score 85/100 · 0 errors · 5 warnings · 54.2s

Video: `/mnt/project-files/jack-runs/2026-11-27-wifi-part2-v2/wifi-part2-v2.mp4`  
Checked: 2026-11-27 18:00 · iterations: 0

## Script

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 |  | Speech rate 4.1 words/s (max 3.6) | Shorter lines, more pauses. | rewrite |
| 🟡 | 0:17.9 | 10-word phrase (≤8 keeps the voice punchy) | phone ke andar ek waiting room mein baith jaate hain | rewrite |
| ⚪ |  | Facts section has no source links (fine for common knowledge; add links for numbers/records) |  |  |
| ⚪ | 0:23.3 | Retry timing simplified | Apps retry with growing gaps; 1s/2s/4s/8s is illustrative | manual: fine for an explainer |

## Visuals

| Sev | Time | Problem | Detail | Fix |
|---|---|---|---|---|
| 🟡 | 0:00.0–0:04.0 | Low contrast text, hard to read (4× — also at 0:18.0, 0:31.0, 0:40.0) | contrast 2.74:1 — "NETWORK" | manual: darker text or a solid label behind it |
| 🟡 | 0:17.5–0:18.5 | Character partly off-screen | 47% outside the frame | manual |
| 🟡 | 0:34.0–0:36.0 | Low contrast text, hard to read | contrast 1.64:1 — "Hum yahin safe hain" | manual: darker text or a solid label behind it |
| ⚪ | 0:12.0 | Metro now has passengers | Library people (person*.png) seated and standing, on phones | manual: none |
| ⚪ | 0:37.5 | NETWORK sign no longer overlaps the delete banner (fixed in v2) | doorSign hidden during the delete warning | manual: none |
| ⚪ | 0:41.1 | Station rush now lands on the line (fixed in v2) | Pieces stream out to the network door while Bit says 'station aaya' | manual: none |

## Caption / voice sync

No issues found.

## Audio

No issues found.

## Audio stats

```
Summary:

  Integrated loudness:
    I:         -14.3 LUFS
    Threshold: -24.5 LUFS

  Loudness range:
    LRA:         1.5 LU
    Threshold: -34.4 LUFS
    LRA low:   -15.1 LUFS
    LRA high:  -13.6 LUFS

  True peak:
    Peak:       -3.4 dBFS
```

## Files

- `/mnt/project-files/jack-qa/reports/wifi-part2-v2/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/wifi-part2-v2/review_keyframes_2.jpg`
- `/mnt/project-files/jack-qa/reports/wifi-part2-v2/qa_flagged_frames.jpg` (flagged frames, red = problem, cyan = safe zone)
