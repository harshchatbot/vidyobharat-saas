"""Autopilot gate tests: python3 -m pytest jack/autopilot/test_autopilot.py"""
import json
import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).parent))
import autopilot  # noqa: E402


@pytest.fixture
def pol(monkeypatch: pytest.MonkeyPatch) -> dict:
    p: dict = {"gate": "ask", "auto_from": None, "qa_min": 75, "auto_min": 80}
    monkeypatch.setattr(autopilot, "policy", lambda: p)
    return p


def test_ask_always_asks(pol: dict) -> None:
    assert autopilot.gate_for(date(2026, 12, 20), 95)[0] == "ask"


def test_ok_then_auto(pol: dict) -> None:
    pol.update(gate="ok_then_auto", auto_from="2026-12-14")
    assert autopilot.gate_for(date(2026, 12, 13), 95)[0] == "ask"
    assert autopilot.gate_for(date(2026, 12, 14), 85)[0] == "auto"
    assert autopilot.gate_for(date(2026, 12, 14), 78)[0] == "ask"   # below the auto bar: ask


def test_auto_needs_score(pol: dict) -> None:
    pol.update(gate="auto")
    assert autopilot.gate_for(date(2026, 12, 1), None)[0] == "ask"
    assert autopilot.gate_for(date(2026, 12, 1), 80)[0] == "auto"


def test_policy_file_is_valid() -> None:
    p = json.loads((Path(autopilot.__file__).parent / "policy.json").read_text())
    assert p["gate"] in ("ask", "ok_then_auto", "auto") and p["qa_min"] >= 75
    assert set(p["platforms"].split(",")) <= {"instagram", "facebook", "youtube"}


def test_brief(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]) -> None:
    monkeypatch.setattr(autopilot, "HOME", tmp_path)
    (tmp_path / "history.json").write_text(json.dumps([{"date": "2026-11-20", "topic": "UPI", "status": "posted"},
                                                       {"date": "2026-09-01", "topic": "Old", "status": "posted"}]))
    autopilot.main(["brief", "--date", "2026-12-03"])  # Thursday
    b = json.loads(capsys.readouterr().out)
    assert b["pillar"] == "system design with Bit" and b["cta"] == "Comment PDF" and b["slot_ist"] == "2026-12-03 19:00"
    assert b["avoid_topics_last_30_days"] == ["UPI"]


def test_signoff_gate(tmp_path: Path) -> None:
    import autopilot as ap
    (tmp_path / "qa").mkdir()
    assert ap.review_result(tmp_path)["ok"] is False
    checks = {k: True for k in ap.REVIEW_CHECKS}
    (tmp_path / "qa/signoff.json").write_text(json.dumps({"checks": checks}))
    assert ap.review_result(tmp_path)["ok"] is True
    checks["faces_whole"] = False
    (tmp_path / "qa/signoff.json").write_text(json.dumps({"checks": checks}))
    assert ap.review_result(tmp_path)["ok"] is False
