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
    ep["clone_voices"] = True                   # clones are opt-in since 5 Dec 2026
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
    assert abs(len(y)/len(a) - 1/voice_energy.settings("bit")["tempo"]) < .05 and np.abs(y).max() <= 1.0
    assert voice_energy.energy_score(y, sr) > 0


def test_voice_override() -> None:
    ep = {"voices": {"bit": {"speaker": "aayan_hi_conversational", "model": "bulbul:v4-flash"}}}
    v = make.voice_for("bit", ep)
    assert v["speaker"] == "aayan_hi_conversational" and v["model"] == "bulbul:v4-flash" and v["pace"] == make.LOCKED["bit"]["pace"]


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
    assert len(y) - len(a) >= int(.05*sr)               # the comma got a short breath (kept minimal, 9 Dec)


def test_acts_validate_and_persona_swap() -> None:
    ep = json.loads(EX.read_text())
    ep["lines"][0]["act"] = "furious"
    ep["lines"][1]["shot"] = "nobody"
    ep["topic_tag"] = "this tag is far too long to read on a phone"
    probs = " | ".join(make.validate(ep))
    assert "unknown act 'furious'" in probs and "shot must be" in probs and "topic_tag" in probs
    # voices stay the locked ones by default (user 9 Dec); with "personas": true a heated line switches that
    # character (all their lines) to the v4 social persona; calm lines don't
    ep = {"lines": [{"id": "s1", "who": "sallu", "act": "angry"}, {"id": "p1", "who": "panditji", "act": "calm"}]}
    assert make.voice_for("sallu", ep)["speaker"] == "shubh"
    ep["personas"] = True
    assert make.voice_for("sallu", ep) == {**make.voice_for("sallu"), "speaker": "shubh_hi_stories_dramatic",
                                           "model": "bulbul:v4-flash"}
    assert make.voice_for("panditji", ep)["speaker"] == "ratan"
    assert make.voice_for("sallu", {**ep, "personas": False})["speaker"] == "shubh"
    assert make.voice_for("bit", ep)["speaker"] == "aayan"            # no persona for aayan: unchanged


def test_heated_gap_and_hook_warnings() -> None:
    prev = {"who": "harsh", "caption": "Kya!", "act": "angry"}
    assert make.default_gap(prev, {"who": "sallu", "act": "sarcastic"}) < make.default_gap(prev, {"who": "sallu"})
    w = " | ".join(make.hook_warnings({"lines": [{"id": "a"}]}))
    assert "topic_tag" in w and "act" in w
    good = {"topic_tag": "Bug ❌ Feature ✅",
            "lines": [{"id": "a", "who": "harsh", "act": "angry"}, {"id": "b", "who": "sallu"}, {"id": "c", "who": "bit"}],
            "scenes": [{"type": "street"}, {"type": "space"}, {"type": "set", "params": {"place": "shop"}}]}
    assert make.hook_warnings(good) == []
    one_place = {**good, "scenes": [{"type": "set", "params": {"place": "shop"}}, {"type": "machine"},
                                    {"type": "set", "params": {"place": "shop"}}]}
    two_people = {**good, "lines": good["lines"][:1] + good["lines"][2:]}
    assert "one place" in " ".join(make.hook_warnings(one_place))
    assert "speaking characters" in " ".join(make.hook_warnings(two_people))
    no_map = {**good, "scenes": [{"type": "street"}, {"type": "set", "params": {"place": "shop"}}]}
    assert "map" in " ".join(make.hook_warnings(no_map))


def test_sarvam_is_the_default_voice() -> None:
    assert make.CLONE_DEFAULT is False
    ep = {"lines": [{"id": "h1", "who": "harsh", "caption": "x", "voice": "Hello UPI"}], "scenes": [{"type": "set"}]}
    assert not any("voice_clone" in p for p in make.validate(ep))     # no Devanagari clone text needed any more


def test_heated_act_keeps_only_the_ellipsis_pause_and_lifts_register() -> None:
    import numpy as np
    import voice_energy
    sr = 24000
    tone = lambda s: (.3*np.sin(2*np.pi*150*np.arange(int(s*sr))/sr)).astype("float32")  # noqa: E731
    a = np.concatenate([tone(.8), np.zeros(int(.04*sr), np.float32), tone(.8)])
    calm = voice_energy.natural_pauses(a, sr, "अरे यार, देखो तो")
    rant = voice_energy.natural_pauses(a, sr, "अरे यार, देखो तो", scale=voice_energy.ACTS["angry"]["pause"])
    beat = voice_energy.natural_pauses(a, sr, "अरे यार... देखो तो", scale=voice_energy.ACTS["angry"]["pause"])
    assert len(rant) < len(calm) < len(beat) + 1                      # rant breath is short, "..." keeps its pause
    assert voice_energy.settings("harsh", "angry")["lift_st"] > voice_energy.settings("harsh")["lift_st"] + 2


def test_clone_ref_uses_act_clip_when_recorded(tmp_path, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr(make, "JACK", tmp_path)
    ln = {"id": "h1", "who": "harsh", "act": "angry"}
    assert make.clone_ref(ln) == make.CLONE["harsh"]
    d = tmp_path / "voice/harsh-acts"
    d.mkdir(parents=True)
    (d / "angry.wav").write_bytes(b"x")
    (d / "angry.txt").write_text("गुस्सा")
    assert make.clone_ref(ln) == ("voice/harsh-acts/angry.wav", "voice/harsh-acts/angry.txt")


def test_bit_is_never_sped_up_and_old_effect_scenes_exist() -> None:
    import voice_energy
    assert voice_energy.settings("bit", "excited")["tempo"] <= 1.0       # user 5 Dec: Bit too fast
    assert make.LOCKED["bit"]["pace"] <= 1.0
    ep = json.loads((Path(__file__).parent / "examples/gps-offline-skit/episode.json").read_text())
    assert make.validate(ep) == []
    assert {"space", "phone"} <= {s["type"] for s in ep["scenes"]}
    assert "gps_satellite" in make.ws_ids()
