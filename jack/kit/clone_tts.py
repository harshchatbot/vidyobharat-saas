#!/usr/bin/env python3
"""IndicF5 zero-shot clone voices for Harsh and Anu (the user's and Anu's own voices).

Runs inside the IndicF5 venv (heavy torch deps stay out of make.py):

    $JACK_F5_PYTHON jack/kit/clone_tts.py jobs.json

jobs.json = [{"text": "...", "ref_wav": "...", "ref_text": "...", "out": "x.wav", "speed": 0.8}, ...]
The model loads once; each job writes a 24 kHz mono wav. Exit 0 if every job wrote its file.
Setup (cloud, ~10 min once per session): see jack/voice/indicf5-handoff.md.
"""
from __future__ import annotations

import json
import sys
import time
from typing import Any


def main(path: str) -> int:
    import numpy as np
    import soundfile as sf
    import torch
    import torchaudio

    def _load(p: str, *a: Any, **k: Any) -> tuple[Any, int]:   # torchaudio.load needs torchcodec; soundfile is enough
        d, sr = sf.read(p, dtype="float32", always_2d=True)
        return torch.from_numpy(d.T.copy()), sr

    torchaudio.load = _load
    from transformers import AutoModel
    model = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
    jobs = json.load(open(path, encoding="utf-8"))
    ok = 0
    for j in jobs:
        t = time.time()
        model.config.speed = float(j.get("speed", 0.8))   # default speed rushes short lines
        a = model(j["text"], ref_audio_path=j["ref_wav"], ref_text=j["ref_text"])
        a = np.asarray(a)
        if a.dtype == np.int16:
            a = a.astype(np.float32) / 32768.0
        sf.write(j["out"], a.astype(np.float32), 24000)
        ok += 1
        print(f"clone {j['out']} {len(a)/24000:.1f}s in {time.time()-t:.0f}s", flush=True)
    return 0 if ok == len(jobs) else 1


if __name__ == "__main__":
    sys.exit(main(sys.argv[1]))
