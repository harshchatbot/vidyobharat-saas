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


def test_clone_voice_needs_devanagari_and_refs_exist() -> None:
    ep = json.loads(EX.read_text())
    h01 = next(ln for ln in ep["lines"] if ln["id"] == "h01")
    del h01["voice_clone"]                      # voice text has Latin "scan"
    assert any("cloned voice needs all-Devanagari" in p for p in make.validate(ep))
    ep["clone_voices"] = False                  # opt-out = Sarvam for everyone, no rule
    assert make.validate(ep) == []
    for wav, txt in make.CLONE.values():
        assert (make.JACK / wav).exists() and (make.JACK / txt).read_text().strip()


def test_clone_takes_batch_and_missing_engine(tmp_path, monkeypatch) -> None:
    lines = [{"id": "h01", "who": "harsh", "voice": "स्कैन कर रहा हूँ।"}, {"id": "a02", "who": "anu", "voice": "सुन ना!"}]
    monkeypatch.setenv("JACK_F5_PYTHON", str(tmp_path / "nope"))
    got, problem = make.clone_takes(tmp_path, lines, 2)
    assert got == {} and "not found" in problem
    fake = tmp_path / "fakepy"                  # stands in for the IndicF5 venv: writes every job's wav
    fake.write_text("#!/usr/bin/env python3\nimport json,sys,numpy as np,soundfile as sf\n"
                    "for j in json.load(open(sys.argv[2])): sf.write(j['out'], np.full(2400,.1,np.float32), 24000)\n")
    fake.chmod(0o755)
    monkeypatch.setenv("JACK_F5_PYTHON", str(fake))
    got, problem = make.clone_takes(tmp_path, lines, 2)
    assert problem == "" and sorted(got) == ["a02", "h01"] and all(len(v) == 2 for v in got.values())
    jobs = json.loads((tmp_path / ".clone_jobs.json").read_text())
    assert jobs[0]["speed"] == .8 and jobs[1]["speed"] == .75 and "anu_reference_B" in jobs[2]["ref_wav"]


def test_energize_keeps_length_and_scores() -> None:
    import numpy as np
    import voice_energy
    sr = 24000
    t = np.arange(int(1.5*sr))/sr
    f0 = 140 + 30*np.sin(2*np.pi*1.5*t)                          # a gliding "voice"
    a = (.3*np.sin(2*np.pi*np.cumsum(f0)/sr)*(.6 + .4*np.sin(2*np.pi*4*t))).astype("float32")
    y = voice_energy.energize(a, sr, "bit")
    assert abs(len(y)/len(a) - 1/1.06) < .05 and np.abs(y).max() <= 1.0
    assert voice_energy.energy_score(y, sr) > 0


def test_voice_override() -> None:
    ep = {"voices": {"bit": {"speaker": "aayan_hi_conversational", "model": "bulbul:v4-flash"}}}
    v = make.voice_for("bit", ep)
    assert v["speaker"] == "aayan_hi_conversational" and v["model"] == "bulbul:v4-flash" and v["pace"] == 1.1


def test_spoken_warnings() -> None:
    ep = {"lines": [{"id": "h01", "voice": "कृपया अपने फ़ोन की सेटिंग्स में जाकर स्टोरेज वाले ऑप्शन को खोलिए और देखिए"},
                    {"id": "b02", "voice": "अरे! देखो, ये तो डबल है!"}]}
    w = " | ".join(make.spoken_warnings(ep))
    assert "h01" in w and "without a pause" in w and "कृपया" in w and "b02" not in w


def test_natural_pauses_opens_comma_gap() -> None:
    import numpy as np
    import voice_energy
    sr = 24000
    tone = lambda s: (.3*np.sin(2*np.pi*150*np.arange(int(s*sr))/sr)).astype("float32")  # noqa: E731
    a = np.concatenate([tone(.8), np.zeros(int(.04*sr), np.float32), tone(.8)])   # "word word" with a tiny dip
    y = voice_energy.natural_pauses(a, sr, "अरे यार, देखो तो")
    assert len(y) - len(a) > int(.1*sr)                 # the comma got a real breath
