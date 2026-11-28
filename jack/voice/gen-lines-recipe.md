# Harsh / Bit voice recipe (IndicF5 clone), 2026-11-27

Setup (cloud): see indicf5-handoff.md (venv, pins `pyarrow<20 transformers<4.50 datasets<3.3`, torchaudio.load → soundfile monkeypatch in the scripts).

Reference: `harsh-clone-2026-11-27/harsh_reference_8s.wav` (the scripts call it `ref8.wav`, so copy it next to the script under that name).
ref_text (exact, Devanagari): `harsh-clone-2026-11-27/harsh_reference_8s.txt`
  हैव यू एवर वंडर्ड हाउ चैटजीपीटी अंडरस्टैंड्स योर क्वेश्चन्स? वेल, हियर्स द इंटरेस्टिंग पार्ट। चैटजीपीटी डज़न्ट थिंक एग्ज़ैक्टली लाइक अ ह्यूमन।

Generation:
- `gen-lines-part2-recipe.py lines.json`: what wifi-part2-v1 used. One take per whole line, `m.config.speed = 0.8`, seeds 100..102, Whisper check (openai/whisper-large-v3-turbo, language hi), keeps the best of up to 3 takes (stops at a match ≥ 0.9). lines.json = [["id", "Devanagari text"], ...]
- `gen-phrases-energetic.py lines.json outdir`: the newer energy version (rendering now for Part 2 v2 / Part 1 v3, not yet heard by the user). Splits each line into phrases, best of 2 takes by Whisper match + pitch range, inserts pauses (.12 s comma, .28 s ।!?, .4 s ...).
- Text rules: write English words in Devanagari; short punchy phrases with ! and ?; avoid lines under ~3 words alone.

Post-processing (ffmpeg):
- Part 2 v1 Bit: `rubberband=pitch=1.3:tempo=1.12,highpass=f=120,equalizer=f=3000:t=q:w=1:g=3`
- Part 2 v1 Harsh: none (raw clone output).
- New polish (v2/v3, untested by user): Harsh `rubberband=tempo=1.04,highpass=f=80,` + POL; Bit `rubberband=pitch=1.3:tempo=1.08,highpass=f=120,` + POL, where
  POL = `acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,equalizer=f=4000:t=q:w=1.2:g=3,equalizer=f=200:t=q:w=1:g=-2`
- Mix: music bed always on at ~0.09 under voice, loudness to -14 LUFS (two-pass gain + alimiter). See jack-runs/2026-11-27-wifi-part2-v1/composition/mix.py.
