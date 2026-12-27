#!/usr/bin/env python3
"""JACK autopilot: the deterministic glue around the daily run (the creative steps are done by Claude, see RUNBOOK.md).

    python3 jack/autopilot/autopilot.py brief [--date 2026-12-01]     today's pillar, slot, run dir, topics to avoid
    python3 jack/autopilot/autopilot.py produce RUN_DIR               make.py all stages + QA gate (score >= qa_min)
    python3 jack/autopilot/autopilot.py queue RUN_DIR                 post pack check + queue for IG/FB/YT + gate policy
    python3 jack/autopilot/autopilot.py record RUN_DIR --status queued|posted|failed|skipped [--note ...]
    python3 jack/autopilot/autopilot.py history
    python3 jack/autopilot/autopilot.py learn                         per-post scorecard from the saved stats

State lives in JACK_AUTOPILOT_HOME (default /mnt/project-files/jack-autopilot): history.json (30-day topic memory)
and runs/<date>-<slug>/. Policy (approval gate, QA bars, platforms) is policy.json next to this file.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from typing import Any

HERE = Path(__file__).resolve().parent
REPO = HERE.parent.parent
API = REPO / "apps/api"
HOME = Path(os.environ.get("JACK_AUTOPILOT_HOME", "/mnt/project-files/jack-autopilot"))
IST = timezone(timedelta(hours=5, minutes=30))

# Channel playbook (27 Nov 2026): pillar rotation and IST slots.
PILLARS = {0: "explainer", 1: "free AI tool", 2: "GitHub repo of the week", 3: "system design with Bit",
           4: "free vs paid", 5: "explainer", 6: "Sunday recap"}
SLOTS = {5: "12:00", 6: "20:30"}  # Sat noon, Sun 8:30 PM, weekdays 7 PM
CTA = {"free AI tool": "Comment BRAIN", "GitHub repo of the week": "Comment BRAIN", "system design with Bit": "Comment PDF"}


def policy() -> dict[str, Any]:
    return json.loads((HERE / "policy.json").read_text())


def history() -> list[dict[str, Any]]:
    p = HOME / "history.json"
    return json.loads(p.read_text()) if p.exists() else []


def save_history(items: list[dict[str, Any]]) -> None:
    HOME.mkdir(parents=True, exist_ok=True)
    (HOME / "history.json").write_text(json.dumps(items, indent=1, ensure_ascii=False))


def learnings() -> tuple[str, str]:
    """(path, text) of the learnings file: the live copy in the project folder, else the repo seed."""
    for p in (HOME / "learnings.md", HERE / "LEARNINGS.md"):
        if p.exists():
            return str(p), p.read_text(encoding="utf-8")
    return "", ""


CHECKPOINT_ORDER = ("7d", "48h", "24h", "latest")  # 48h is the comparison point; 7d once a post is a week old


def _per_k(n: Any, views: Any) -> float | None:
    return round(1000 * n / views, 1) if isinstance(n, (int, float)) and isinstance(views, (int, float)) and views else None


def scorecard(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """One line per post from `jack_publish stats --json` rows: IG/FB/YT views, hold, saves/shares/comments per 1k,
    and views vs the channel median. Uses the most mature checkpoint each post has."""
    by_item: dict[str, dict[str, dict[str, dict[str, Any]]]] = {}
    for r in rows:
        by_item.setdefault(r["item"], {}).setdefault(r["checkpoint"], {})[r["platform"]] = r
    cards = []
    for item, cps in by_item.items():
        cp = next((c for c in CHECKPOINT_ORDER if c in cps), next(iter(cps)))
        plats = cps[cp]
        any_row = next(iter(plats.values()))
        ig, fb, yt = plats.get("instagram", {}), plats.get("facebook", {}), plats.get("youtube", {})
        dur = any_row.get("duration_s") or None
        watch = ig.get("ig_reels_avg_watch_time_s")
        views = ig.get("views")
        cards.append({
            "item": item, "slot": any_row["slot"], "title": any_row["title"], "checkpoint": cp, "duration_s": dur,
            "ig_views": views, "ig_reach": ig.get("reach"), "ig_avg_watch_s": watch,
            "ig_hold": round(watch / dur, 2) if isinstance(watch, (int, float)) and dur else None,
            "ig_saves_per_1k": _per_k(ig.get("saved"), views), "ig_shares_per_1k": _per_k(ig.get("shares"), views),
            "ig_comments_per_1k": _per_k(ig.get("comments"), views), "ig_likes_per_1k": _per_k(ig.get("likes"), views),
            "ig_shares": ig.get("shares"), "ig_likes": ig.get("likes"),
            "fb_views": fb.get("views"), "yt_views": yt.get("views"),
            "errors": {p: v.get("error") or v.get("insights_error") for p, v in plats.items()
                       if v.get("error") or v.get("insights_error")},
        })
    vals = sorted(c["ig_views"] for c in cards if isinstance(c["ig_views"], (int, float)))
    median = vals[len(vals) // 2] if vals else None
    for c in cards:
        c["ig_views_vs_median"] = round(c["ig_views"] / median, 2) if median and isinstance(c["ig_views"], (int, float)) else None
    return sorted(cards, key=lambda c: c["slot"])


def load_scorecard() -> tuple[list[dict[str, Any]], str]:
    r = _publish("stats", "--json")
    if r.returncode:
        return [], f"stats unavailable: {r.stderr.strip()[-200:]}"
    try:
        return scorecard(json.loads(r.stdout or "[]")), ""
    except (ValueError, KeyError) as exc:
        return [], f"stats unreadable: {exc}"


def side_cast_of(run: str) -> list[str] | None:
    """Side characters who speak or appear in a run's episode.json (None if the run can't be read)."""
    side = {c["id"] for c in json.loads((REPO / "jack/library/characters/cast/cast.json").read_text())["side"]}
    for cand in (Path(run), HOME / "runs" / Path(run).name):
        ep_p = cand / "episode.json"
        if ep_p.exists():
            ep = json.loads(ep_p.read_text())
            ids = {ln.get("who") for ln in ep.get("lines", [])}
            for sc in ep.get("scenes", []):
                ids |= {c if isinstance(c, str) else c.get("id") for c in sc.get("cast", []) or []}
            return sorted(i for i in ids if i in side)
    return None


def side_cast_plan(items: list[dict[str, Any]]) -> dict[str, Any]:
    """User, 5 Dec 2026: 5 of 6 videos were only Harsh + Anu + Bit. A side character comes in at least every second
    video, as the person who causes or argues the problem."""
    done = [h for h in items if h.get("status") in ("queued", "posted") and h.get("run")]
    last = [(h["date"], side_cast_of(h["run"])) for h in done[-4:]]
    known = [x for x in last if x[1] is not None]
    due = not known or not known[-1][1]
    used = [c for _, cs in known for c in cs or []]
    return {"side_cast_due": due, "recent_side_cast": last,
            "rule": "3+ speaking characters every video; side character (max 2) in most videos and required when due, "
                    "as the one who causes or argues the problem; rotate, prefer one not used in the last 4 videos"
                    + (" - DUE TODAY" if due else ""),
            "used_recently": sorted(set(used))}


def variety_plan() -> dict[str, Any]:
    """User, 26 Dec 2026: "we are usually using few selected animations only". What the last videos used, and what is rested."""
    sys.path.insert(0, str(REPO / "jack/kit"))
    import make  # noqa: E402  (jack/kit)
    recent = make.recent_use(HOME / "runs" / "9999-next")
    last3 = {k for r in recent["runs"][:3] for k in r}
    worn = sorted((k for k, n in recent["sfx"].items() if n >= 4), key=lambda k: -recent["sfx"][k])
    return {"rule": "use 2+ scene types from use_these, a scene order no recent video had, a different opener, 3+ kinds of "
                    "transition, a designed cover, 3+ action scenes (people doing things) with 3+ actions from do_these, at most 2 "
                    "text screens (phone, steps, versus, machine, tip, title), 1-3 line pops, and 2+ sounds that fit this story and are not in worn_out_sounds",
            "do_these": sorted(make.action_ids() - {"stand", "take"}, key=lambda k: (recent["actions"].get(k, 0), k)),
            "use_these": sorted(make.STYLE_SCENES - last3), "last_scene_orders": [" > ".join(r) for r in recent["runs"][:5]],
            "last_opener": recent["runs"][0][0] if recent["runs"] else None, "worn_out_sounds": worn,
            "unused_sounds": sorted(p.stem for p in (REPO / "jack/library/sfx/wav").glob("*.wav")
                                    if p.stem not in recent["sfx"] and not p.stem.startswith("super_mario"))}


def slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:40]


def gate_for(day: date, qa_score: float | None) -> tuple[str, str]:
    """Returns ('auto'|'ask', reason) from policy.json."""
    p = policy()
    mode = p.get("gate", "ask")
    if mode == "ask":
        return "ask", "policy: every video needs the user's OK"
    auto_from = p.get("auto_from")
    if mode == "ok_then_auto" and (not auto_from or day < date.fromisoformat(auto_from)):
        return "ask", f"policy: user OK on every video until {auto_from or 'the date is set'}"
    if qa_score is None or qa_score < p.get("auto_min", 80):
        return "ask", f"QA {qa_score} is below the auto-post bar {p.get('auto_min', 80)}"
    return "auto", f"QA {qa_score} >= {p.get('auto_min', 80)}, policy allows auto-post"


def cmd_brief(a: argparse.Namespace) -> None:
    now = datetime.now(IST)
    day = date.fromisoformat(a.date) if a.date else now.date()
    pillar = PILLARS[day.weekday()]
    slot = f"{day.isoformat()} {SLOTS.get(day.weekday(), '19:00')}"
    cutoff = (day - timedelta(days=30)).isoformat()
    recent = [h for h in history() if h.get("date", "") >= cutoff]
    lpath, ltext = learnings()
    cards, why = load_scorecard()
    shortlist = sorted((REPO / "jack/research").glob("*shortlist*.md")) + sorted(Path("/mnt/project-files/jack-research").glob("*shortlist*.md"))
    brief = {
        "date": day.isoformat(), "weekday": day.strftime("%A"), "pillar": pillar, "slot_ist": slot,
        "cta": CTA.get(pillar, "Follow karo"),
        "run_dir_hint": str(HOME / "runs" / f"{day.isoformat()}-<topic-slug>"),
        "avoid_topics_last_30_days": [h["topic"] for h in recent],
        "latest_shortlist": str(shortlist[-1]) if shortlist else None,
        "policy": policy(),
        "rules": str(REPO / "jack/library/PRODUCTION-RULES.md"),
        "learnings_file": lpath,
        "learnings": ltext,   # apply every rule under "In force" (RUNBOOK step 1-2)
        "recent_posts": cards[-7:] or why,
        "side_cast": side_cast_plan(history()),
        "variety": variety_plan(),
        "already_queued_today": [h for h in recent if h.get("date") == day.isoformat() and h.get("status") in ("queued", "posted")],
    }
    print(json.dumps(brief, indent=1, ensure_ascii=False))


def qa_result(run: Path) -> dict[str, Any]:
    p = run / "qa/qa_report.json"
    return json.loads(p.read_text()) if p.exists() else {}


REVIEW_CHECKS = ("faces_whole", "speaker_on_screen", "staging_makes_sense", "voice_clear", "captions_readable",
                 "new_toon_cast")


def review_result(run: Path) -> dict[str, Any]:
    """The vision review the session writes after watching the frames: {checks: {name: bool}, notes, ok}.
    QA scores audio/text/layout; it can't tell a missing head or an empty stage, so this gate is required."""
    p = run / "qa/signoff.json"
    if not p.exists():
        return {"ok": False, "missing": True}
    rv = json.loads(p.read_text())
    checks = rv.get("checks", {})
    rv["ok"] = all(checks.get(k) is True for k in REVIEW_CHECKS)
    return rv


def cmd_produce(a: argparse.Namespace) -> int:
    run = Path(a.run).resolve()
    cmd = [sys.executable, str(REPO / "jack/kit/make.py"), str(run)]
    if a.stages:
        cmd += ["--stages", a.stages]
    rc = subprocess.run(cmd).returncode
    if rc:
        print(f"make.py failed (exit {rc}); see {run / 'state.json'}", file=sys.stderr)
        return rc
    qa = qa_result(run)
    score, bar = qa.get("score"), policy().get("qa_min", 90)
    errors = [i for i in qa.get("issues", []) if i.get("severity") == "error"]
    ok = score is not None and score >= bar and not errors
    out = {"score": score, "verdict": qa.get("verdict"), "errors": len(errors), "qa_min": bar, "pass": ok}
    (run / "autopilot.json").write_text(json.dumps(out, indent=1))
    print(json.dumps(out))
    return 0 if ok else 4


def _publish(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run([sys.executable, "-m", "app.services.jack_publish", *args], cwd=API, capture_output=True, text=True)


def cmd_queue(a: argparse.Namespace) -> int:
    run = Path(a.run).resolve()
    ap = json.loads((run / "autopilot.json").read_text()) if (run / "autopilot.json").exists() else {}
    if not ap.get("pass") and not a.force:
        print("QA gate not passed; not queueing (use --force only with the user's OK)", file=sys.stderr)
        return 4
    rv = review_result(run)
    if not rv.get("ok") and not a.force:
        print("vision sign-off missing or failed (qa/signoff.json); watch the frames, fill the checklist, then queue",
              file=sys.stderr)
        return 5
    sys.path.insert(0, str(API))
    from app.services.jack_publish import post_pack  # noqa: E402
    pack = post_pack.parse((run / "post-pack.md").read_text(encoding="utf-8"))
    pack.ig_caption("A")
    day = date.fromisoformat(a.slot.split()[0]) if a.slot else datetime.now(IST).date()
    slot = a.slot or f"{day.isoformat()} {SLOTS.get(day.weekday(), '19:00')}"
    r = _publish("queue", str(run), "--slot", slot, "--platforms", policy().get("platforms", "instagram,facebook,youtube"))
    print(r.stdout)
    if r.returncode:
        print(r.stderr, file=sys.stderr)
        return r.returncode
    item_id = re.search(r"Ready for approval: (\S+)", r.stdout)
    mode, why = gate_for(day, ap.get("score"))
    result = {"item": item_id.group(1) if item_id else None, "gate": mode, "why": why, "slot": slot}
    if mode == "auto" and result["item"]:
        r2 = _publish("approve", result["item"], "--by", "autopilot", "--note", why)
        result["approved"] = r2.returncode == 0
        if r2.returncode:
            print(r2.stderr, file=sys.stderr)
    (run / "queue.json").write_text(json.dumps(result, indent=1))
    print(json.dumps(result))
    return 0


def cmd_record(a: argparse.Namespace) -> None:
    run = Path(a.run).resolve()
    ep = json.loads((run / "episode.json").read_text())
    ap = json.loads((run / "autopilot.json").read_text()) if (run / "autopilot.json").exists() else {}
    items = [h for h in history() if h.get("run") != str(run)]
    items.append({"date": a.date or datetime.now(IST).date().isoformat(), "topic": ep.get("title", ep["id"]),
                  "pillar": ep.get("pillar"), "run": str(run), "qa": ap.get("score"), "status": a.status, "note": a.note or ""})
    save_history(items)
    print(f"recorded {ep['id']} as {a.status}")


def cmd_learn(a: argparse.Namespace) -> int:
    cards, why = load_scorecard()
    if why:
        print(why, file=sys.stderr)
        return 3
    HOME.mkdir(parents=True, exist_ok=True)
    (HOME / "scorecard.json").write_text(json.dumps(cards, indent=1, ensure_ascii=False))
    if a.json:
        print(json.dumps(cards, indent=1, ensure_ascii=False))
        return 0
    for c in cards:
        hold = f"{c['ig_hold']:.0%}" if c["ig_hold"] is not None else "-"
        print(f"{c['slot'][:16]} {c['checkpoint']:>6}  IG {c['ig_views']!s:>5} views (x{c['ig_views_vs_median']}) "
              f"hold {hold:>4} saves/1k {c['ig_saves_per_1k']}  shares {c['ig_shares']}  likes/1k {c['ig_likes_per_1k']}  FB {c['fb_views']}  YT {c['yt_views']}  | {c['title'][:45]}")
    return 0


def cmd_history(a: argparse.Namespace) -> None:
    for h in history()[-40:]:
        print(f"{h['date']}  {h['status']:8} QA {h.get('qa')!s:5} {h['topic']}")


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    b = sub.add_parser("brief")
    b.add_argument("--date")
    pr = sub.add_parser("produce")
    pr.add_argument("run")
    pr.add_argument("--stages")
    q = sub.add_parser("queue")
    q.add_argument("run")
    q.add_argument("--slot", help='IST "YYYY-MM-DD HH:MM"; default: today\'s playbook slot')
    q.add_argument("--force", action="store_true")
    r = sub.add_parser("record")
    r.add_argument("run")
    r.add_argument("--status", required=True, choices=["queued", "posted", "failed", "skipped", "draft"])
    r.add_argument("--note")
    r.add_argument("--date")
    sub.add_parser("history")
    sub.add_parser("learn").add_argument("--json", action="store_true")
    a = p.parse_args(argv)
    fn = {"brief": cmd_brief, "produce": cmd_produce, "queue": cmd_queue, "record": cmd_record, "history": cmd_history,
          "learn": cmd_learn}[a.cmd]
    rc = fn(a)
    return int(rc or 0)


if __name__ == "__main__":
    sys.exit(main())
