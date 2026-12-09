"""QA v2 checks (29 Nov 2026): sign-off in the score, gaps inside lines, SFX placement. python3 -m pytest jack/library/qa/test_jack_qa_v2.py"""
import json
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.path.insert(0, str(Path(__file__).parent))
import jack_qa as q  # noqa: E402


def test_bar_is_90() -> None:
    assert q.min_score() == 90


def test_signoff(tmp_path: Path) -> None:
    assert [i.severity for i in q.signoff_qa(str(tmp_path))] == ["info"]
    (tmp_path / "qa").mkdir()
    checks = {k: True for k in q.SIGNOFF_CHECKS}
    (tmp_path / "qa/signoff.json").write_text(json.dumps({"checks": checks}))
    assert q.signoff_qa(str(tmp_path)) == []
    checks["faces_whole"] = False
    (tmp_path / "qa/signoff.json").write_text(json.dumps({"checks": checks}))
    bad = q.signoff_qa(str(tmp_path))
    assert len(bad) == 1 and bad[0].severity == "error" and q.verdict(bad) == "FAIL"


def _tone(sec: float, sr: int = 24000) -> np.ndarray:
    return (0.3 * np.sin(np.arange(int(sr * sec)) * 2 * np.pi * 220 / sr)).astype(np.float32)


def test_gap_in_line(tmp_path: Path) -> None:
    sr = 24000
    (tmp_path / "voice").mkdir()
    sf.write(tmp_path / "voice/a.wav", np.concatenate([_tone(.5), np.zeros(int(sr * .8), np.float32), _tone(.5)]), sr)
    sf.write(tmp_path / "voice/b.wav", np.concatenate([_tone(.5), np.zeros(int(sr * .15), np.float32), _tone(.5)]), sr)
    lines = [{"id": "a", "start": 0, "end": 1.8, "caption": "a"}, {"id": "b", "start": 2, "end": 3.2, "caption": "b"}]
    got = q.voice_gap_qa(lines, str(tmp_path))
    assert [i.target for i in got] == ["a"]


def test_sfx_missing_and_accent(tmp_path: Path) -> None:
    (tmp_path / "cues.json").write_text(json.dumps([{"t": 1.0, "id": "digital_ping", "register": "subtle"}]))
    (tmp_path / "beats.json").write_text(json.dumps([
        {"t": 1.0, "beat": "reveal", "sfx": "digital_ping"},   # placed: ok
        {"t": 5.0, "beat": "hook", "sfx": "riser"},            # asked for, not in the mix
        {"t": 9.0, "beat": "scene_change"}]))                  # silent cut
    codes = sorted(i.code for i in q.sfx_qa({"lines": []}, str(tmp_path)))
    assert codes == ["sfx_missing", "sfx_no_accent"]
