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


def test_scorecard_uses_most_mature_checkpoint_and_median() -> None:
    import autopilot
    rows = [
        {"item": "a", "slot": "2026-11-30T21:00:00+05:30", "title": "UPI", "checkpoint": "24h", "duration_s": 40,
         "platform": "instagram", "views": 400, "saved": 2, "ig_reels_avg_watch_time_s": 12.0},
        {"item": "a", "slot": "2026-11-30T21:00:00+05:30", "title": "UPI", "checkpoint": "48h", "duration_s": 40,
         "platform": "instagram", "views": 500, "saved": 5, "ig_reels_avg_watch_time_s": 14.0},
        {"item": "a", "slot": "2026-11-30T21:00:00+05:30", "title": "UPI", "checkpoint": "48h", "duration_s": 40,
         "platform": "facebook", "insights_error": "400: bad metric", "likes": 0},
        {"item": "b", "slot": "2026-12-01T19:00:00+05:30", "title": "Photo", "checkpoint": "24h", "duration_s": 44,
         "platform": "instagram", "views": 100, "saved": 0, "ig_reels_avg_watch_time_s": 6.6},
    ]
    a, b = autopilot.scorecard(rows)
    assert a["checkpoint"] == "48h" and a["ig_views"] == 500 and a["ig_hold"] == 0.35 and a["ig_saves_per_1k"] == 10.0
    assert a["errors"] == {"facebook": "400: bad metric"}
    assert b["ig_hold"] == 0.15 and b["ig_views_vs_median"] == 0.2 and a["ig_views_vs_median"] == 1.0


def test_brief_carries_learnings(tmp_path, monkeypatch, capsys) -> None:  # type: ignore[no-untyped-def]
    import autopilot
    monkeypatch.setattr(autopilot, "HOME", tmp_path)
    monkeypatch.setattr(autopilot, "load_scorecard", lambda: ([], "stats unavailable: test"))
    (tmp_path / "learnings.md").write_text("## In force\n1. panic beats tool\n")
    autopilot.main(["brief", "--date", "2026-12-03"])
    brief = json.loads(capsys.readouterr().out)
    assert "panic beats tool" in brief["learnings"] and brief["learnings_file"].endswith("learnings.md")
    assert brief["recent_posts"] == "stats unavailable: test"


def test_side_cast_due_every_second_video(tmp_path, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr(autopilot, "HOME", tmp_path)

    def run(name: str, who: list[str]) -> str:
        d = tmp_path / "runs" / name
        d.mkdir(parents=True)
        (d / "episode.json").write_text(json.dumps({"lines": [{"who": w} for w in who], "scenes": []}))
        return f"/elsewhere/runs/{name}"      # history paths can point at another mount; falls back to HOME/runs

    items = [{"date": "2026-12-01", "status": "queued", "run": run("a", ["harsh", "sallu"])},
             {"date": "2026-12-02", "status": "queued", "run": run("b", ["harsh", "anu", "bit"])}]
    plan = autopilot.side_cast_plan(items)
    assert plan["side_cast_due"] is True and plan["used_recently"] == ["sallu"]
    items.append({"date": "2026-12-03", "status": "posted", "run": run("c", ["harsh", "patelsir"])})
    assert autopilot.side_cast_plan(items)["side_cast_due"] is False


def test_brief_lists_rested_scenes_and_worn_sounds(tmp_path, monkeypatch) -> None:  # type: ignore[no-untyped-def]
    monkeypatch.setattr(autopilot, "HOME", tmp_path)
    for k in range(4):
        d = tmp_path / f"runs/2026-12-2{k}-x"
        (d / "composition").mkdir(parents=True)
        (d / "episode.json").write_text(json.dumps({"scenes": [{"type": "set"}, {"type": "machine"}]}))
        (d / "composition/cues.json").write_text(json.dumps([{"id": "mystery"}]))
    v = autopilot.variety_plan()
    assert "machine" not in v["use_these"] and "evidence" in v["use_these"]
    assert v["worn_out_sounds"] == ["mystery"] and "stamp_thud" in v["unused_sounds"] and v["last_opener"] == "set"
