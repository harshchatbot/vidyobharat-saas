"""Scene kit unit tests (no network, no render): python3 -m pytest jack/kit/test_kit.py"""
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
import make  # noqa: E402

EX = Path(__file__).parent / "examples/upi-demo/episode.json"


def test_example_episode_is_valid() -> None:
    assert make.validate(json.loads(EX.read_text())) == []


def test_validate_catches_bad_refs_icons_and_cast() -> None:
    ep = json.loads(EX.read_text())
    ep["scenes"][1]["params"]["nodes"][0]["icon"] = "nope"
    ep["scenes"][1]["params"]["nodes"][1]["at"] = "zz9@0.5"
    ep["lines"][0]["who"] = "stranger"
    ep["scenes"].append({"type": "hologram", "from": "h12"})
    probs = " | ".join(make.validate(ep))
    assert "icon 'nope'" in probs and "zz9@0.5" in probs and "unknown speaker stranger" in probs and "hologram" in probs


def test_split_phrases_and_pauses() -> None:
    ph = make.split_phrases("कभी सोचा है... दो second में ये पैसा कितना घूमता है?")
    assert len(ph) == 2 and ph[0].endswith("...")
    assert make.pause_after(ph[0]) > make.pause_after("ठीक है,")


def test_locked_voices() -> None:
    assert make.voice_for("harsh")["speaker"] == "rehan"
    assert make.voice_for("bit")["speaker"] == "aayan"
    assert make.voice_for("panditji")["speaker"] == "ratan"


def test_resolve_and_windows() -> None:
    tl = {"duration": 20.0, "outro": 18.0, "lines": [{"id": "a", "start": 1.0, "end": 3.0}, {"id": "b", "start": 4.0, "end": 8.0}]}
    assert make.resolve("b@0.5", tl) == 6.0 and make.resolve("a:end", tl) == 3.0 and make.resolve("outro", tl) == 18.0
    ep = {"scenes": [{"type": "street"}, {"type": "machine", "from": "b"}, {"type": "endcard", "from": "outro"}]}
    w = make.scene_windows(ep, tl)
    assert [round(x[0], 2) for x in w] == [0.0, 3.7, 17.7] and w[-1][1] == 20.0


def test_tighten_cuts_long_pauses_only() -> None:
    import numpy as np
    sr = 22050
    tone = (0.3*np.sin(np.arange(int(sr*.5))*2*np.pi*220/sr)).astype(np.float32)
    gap = np.zeros(int(sr*1.2), np.float32)
    short = np.zeros(int(sr*.15), np.float32)
    a = np.concatenate([tone, gap, tone, short, tone])
    out = make.tighten(a, sr)
    assert len(out)/sr < len(a)/sr - .8            # the 1.2 s gap shrank
    assert len(out)/sr > 1.5 + .15 - .05            # speech and the short pause survive
