# JACK QA: automated quality gate and self-correction loop

Every JACK video goes through this before the user sees a draft. It checks the **script**, the
**visuals**, **caption/voice sync** and the **audio**, fixes what it can by itself, re-checks (max 3
rounds), and writes a QA report that goes with the draft.

Files in `jack-library/qa/`:

| File | What it is |
|---|---|
| `jack_qa.py` | The CLI: `script`, `check`, `loop` |
| `dom_probe.mjs` | Playwright probe that steps the composition (`window.__draw(t)`) and measures every visible text/character box |
| `qa_config.json` | All thresholds and word lists (length limits, safe zones, LUFS target, bookish words, jargon, banned names) |
| `requirements.txt` | Python deps (`pip install -r requirements.txt`); Whisper model downloads from Hugging Face on first run (~1.6 GB) |

## Where it sits in the pipeline

| Pipeline step | Run | Gate |
|---|---|---|
| 1. Script written (timeline built with `--dummy`) | `jack_qa.py script --run <run> --script <script.md>` | No errors before voicing. Rewrite and re-run, max 3 rounds |
| 2. Voice lines generated | `jack_qa.py check --run <run> --stages audio` | Lines flagged `mispronounced` / `word_unclear` get re-generated (best-of-3) |
| 3. Composition built, before the full render | `jack_qa.py loop --run <run> --stages visual --apply` | CSS auto-fixes, re-probe, no errors before the 6-minute render |
| 4. Render + mix done | `jack_qa.py loop --run <run> --script <script.md>` | Full check, loudness auto-fix, then the vision review (below) |
| 5. Draft to the user | attach `qa/qa_report.md` + `qa/qa_flagged_frames.jpg` | User sees the draft with its report |

`<run>` is a standard run folder: `<run>/<name>.mp4` and `<run>/composition/{index.html, timeline.json, voice/*.wav}`.
Output goes to `<run>/qa/` (or `--out`).

## What it checks

**Script** (from `timeline.json` + the script `.md` table)
- Length 30–45 s (error above 45 s), speech rate ≤ 3.6 words/s
- Hook: first words by 0.5 s, ≤ 12 words, has a question / stakes / number
- Story format: Harsh's real moment → doubt → Bit's "kabhi socha hai?" question → "chalo andar" → takeaway → CTA last; ≥ 4 Harsh↔Bit switches; CTA after the takeaway
- Phrases ≤ 8 words (voice energy rule), bookish/translated Hindi (`surakshit` → `safe`, …), jargon not explained nearby (`yaani / matlab / kehte hain`)
- Numbers, records and "sabse…" claims need a source link in the script's Facts/Sources section
- Banned: any rangmanchai mention

**Visuals**
- DOM probe every 0.5 s: text off the 1080×1920 frame, text cut by its container, text overflowing its box, text under the Reels/Shorts UI (safe zone: y 200–1600, right button column x > 940 below y 1050), two text blocks overlapping, caption/label contrast (measured against the real pixels behind the text), characters more than 20 % off-screen, missing assets, broken images, fonts that failed, JS errors
- Problems must last ≥ 0.75 s to count, so camera moves and transitions don't trigger false alarms. Signs that are part of a scene (inside `.scene`) may slide off-screen; overlays may not
- MP4 frames: 1080×1920, audio present, black / blank frames, nothing moving for > 2.5 s, longest stretch without a cut
- Caption ↔ timeline: every voice line has its caption on screen, the caption matches the line, no stale caption after the line ends

**Audio**
- Integrated loudness −14 LUFS ± 1, true peak ≤ −1 dBTP, clipped samples
- Dead air (no music bed) ≥ 0.5 s, voice vs bed balance (6–30 dB), lines ≥ 6 dB louder/quieter than the rest
- Voice ↔ caption sync: each `voice/<id>.wav` is cross-correlated against the final mix; > 120 ms drift is flagged
- Pronunciation: Whisper large-v3-turbo transcribes each line (Hindi), compared phonetically with the Devanagari voice text from the script (or the Roman caption); low match or missing words → `regen-voice`

## The self-correction loop (`loop`)

```
check → auto-fix → re-check   (until nothing auto-fixable is left, max --max-iter 3)
```
- **auto-css**: text that overflows / is cut / runs off-frame → smaller font for that element; text under the Reels UI → moved up into the safe zone; low-contrast text → dark outline + shadow. Written to `qa/qa_fixes.css`, verified by re-probing. `--apply` copies it into the composition and links it from `index.html`; `--render-cmd "…"` then re-renders.
- **auto-audio**: two-pass loudnorm to −14 LUFS / −1.5 dBTP + limiter → `qa/<name>.qa-audio.mp4` (video stream copied, no re-render).
- Everything else is listed in the report with its fix type: `rewrite` (script), `regen-voice` (voice line), `manual` (composition change). The video thread does those, then runs `loop` again. Hard stop after 3 full rounds: send the draft with the report and say what is still open.

## Vision + script review (semantic checks)

No vision API key is in the cloud env, so the Claude running the video thread is the reviewer:
1. `check`/`loop` writes `qa/review_prompt.md` and `qa/review_keyframes_*.jpg` (one tile per voice line with the planned scene under it).
2. Read the sheets, check semantic match (metro needs passengers, tunnel must be dark), characters on model, typos, boring frames, brand, Hinglish naturalness, hook, fact accuracy.
3. Write `qa/review.json` (format in the prompt) and re-run with `--review qa/review.json` so it joins the report and score.

## Report

`qa/qa_report.md` (PASS/FAIL, score /100, one table per stage with time, problem, detail, fix), `qa/qa_report.json`,
`qa/qa_flagged_frames.jpg` (red box = problem, cyan = safe zone), `qa/asr.json` (what Whisper heard per line).
Score: 100 − 12 per error − 3 per warning. **PASS = no errors AND score ≥ 75** (production bar, `release.min_score` in qa_config.json, user rule 28 Nov 2026). A 0-error video at 60 is a FAIL: fix warnings until it reaches 75+. Attach the report to every draft.

Tune anything in `qa_config.json`; don't edit thresholds inside the code.
