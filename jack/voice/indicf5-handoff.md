# IndicF5 Hindi voice: handoff (2026-11-27)
- Model: ai4bharat/IndicF5 (MIT, gated). User accepted terms and saved an HF token in the Default cloud environment (network secret for huggingface.co, or HF_TOKEN). Only sessions started after 13:59 IST pick it up.
- Network: Default env allows huggingface.co, cdn-lfs.huggingface.co, cdn-lfs-us-1.huggingface.co, cas-bridge.xethub.hf.co. download.pytorch.org is BLOCKED: install torch from PyPI.
- Install (works, ~6 GB venv, ~5 min): python3 -m venv f5env && f5env/bin/pip install git+https://github.com/ai4bharat/IndicF5.git
- Check access: curl -s -o /dev/null -w "%{http_code}" https://huggingface.co/ai4bharat/IndicF5/resolve/main/config.json  (expect 200/302, not 401)
- Usage: AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True); audio = model(text, ref_audio_path=..., ref_text=...); write at 24000 Hz. Zero-shot: needs a clean 10-15 s reference clip + its exact transcript every time.
- transformers 5.x got installed; if remote code breaks, pin transformers<4.50.
- Goal: Hindi test with a sample voice (Hindi script from /mnt/project-files/jack-runs/2026-11-27-save-to-server-hindi/composition/), then the user records their own clip for Harsh.

## Update 2026-11-27 (thread "Test IndicF5 Hindi voice") — WORKING
- Token works in cloud (config.json 200). Model cached in ~/.cache/huggingface (~1.4 GB).
- Extra pins needed on Python 3.13 after the git install: pip install "pyarrow<20" "transformers<4.50" "datasets<3.3".
- torchaudio.load needs torchcodec: instead monkeypatch torchaudio.load with soundfile (see jack-voice/indicf5-test-2026-11-27/run.py).
- Speed on 4-core CPU: ~165 s per 9 s of audio (~18x slower than real time). A 30 s script ≈ 9–10 min. No GPU.
- Test used the repo's female Punjabi prompt (prompts/PAN_F_HAPPY_00001.wav), so the voice is female. Output: jack-voice/indicf5-test-2026-11-27/indicf5_hindi_test.mp3.
- Recording guide for the user: jack-voice/record-your-reference-clip.md.
- AI4Bharat's model card now recommends "Indic-Speak" (bodhan-ai/indic-speak, 22 languages) as better than IndicF5. Not tested yet.

## Update 2026-11-27 later — user's own voice (Harsh)
- Reference: jack-voice/harsh-clone-2026-11-27/harsh_reference_8s.wav (0.7–9.0 s of user's Test_Talking_Head_Harsh.mp4, English speech) + transcript in Devanagari in harsh_reference_8s.txt.
- Write ref_text AND all English words in Devanagari. Latin ref_text made the model babble the reference first; Latin "ChatGPT" in target text came out garbled.
- Set m.config.speed=0.8: default speed rushes short lines. Very short lines (<6 words) are still the weakest.
- Check output with Whisper (openai/whisper-large-v3-turbo via transformers pipeline, language="hi").
- New Hinglish Save script: jack-scripts/save-hinglish-v1.md. Harsh's 5 lines rendered in save-hinglish-harsh-lines/.
