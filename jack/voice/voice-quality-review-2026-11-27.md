# Voice quality: reference reel vs our cloned voice (2026-11-27)

Measured with speech recognition + pitch tracking on the user's reference reel (Video-3440, "4 Claudes judge my resume") and our renders.

| | Reference reel | Our Harsh (IndicF5 clone) | User's own real voice |
|---|---|---|---|
| Pitch range (10th–90th pct) | **13.1 semitones** | 8.0 | 13.1 |
| Speaking pace while talking | ~2.5–3 words/s, short punchy phrases with pauses | **5.3 words/s**, long sentences, few pauses | 3.9 words/s |
| Script style | fragments: "50 applications. 0 calls." "Ab samajh aaya kyun." | full sentences | — |

What this means:
1. **We are too fast.** The clone crams each long sentence into the time the model guesses. That is the main reason it sounds less clear.
2. **We are too flat.** The clone loses ~40% of the user's natural pitch movement, because the reference clip we copy from is a calm English explainer.
3. **Scripts read like sentences, the reference reads like punches.** Short phrases, numbers, a pause after each beat.

Fixes, in order of impact:
1. Write in punchy fragments (max ~8 words per phrase), and render each phrase separately with 0.25–0.5 s pauses between them.
2. Slow the clone (speed 0.8 → ~0.65) and keep the phrase short so it does not rush.
3. Record 3 Hindi emotion reference clips (happy / worried / curious): biggest win for expressiveness and for Hindi clarity (our current reference clip is English).
4. Voice polish chain: light compression + presence boost at 3–5 kHz + de-ess, like a podcast voice.
5. If still not enough: a commercial voice clone with emotion control (ElevenLabs Hindi, or Gemini TTS with emotion tags) needs an API key and costs money; or test AI4Bharat's newer Indic-Speak model (free).
