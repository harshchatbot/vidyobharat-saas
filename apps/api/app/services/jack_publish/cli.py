"""JACK publish CLI.

In a video thread (after QA and the post pack):
  queue RUN_DIR [--slot "2026-12-01 19:00"] [--caption A|B]   upload + show the review summary
  approve ID --by NAME                                         only after the human says OK
  status [ID] | cancel ID | retry ID [--platform instagram|facebook|youtube]
  stats [--json]         post numbers at 24 h / 48 h / 7 days (saved by the worker)
  stats --refresh        (server) fetch current numbers for every post now, saved as the `latest` checkpoint
  extras [ID]            (server) retry failed first comments / YouTube thumbnails of posts from the last 7 days
  block 2026-11-28 2026-11-29 --note "scheduled by hand"       never queue onto these dates

On the prod server (one-time setup, secrets typed there, never in chat):
  instagram-token        paste the long-lived IG token (hidden input), verified and saved
  meta-token             paste a Meta System User token: derives the FB Page token, checks IG, saves both
  youtube-auth           sign in to the channel's Google account with a device code
  check                  show what is configured, missing Meta permissions and the IG publishing quota

Env: JACK_PUBLISH_STORE (gs://<bucket>/jack-publish or folder), see docs/jack-publish-setup.md.
"""
from __future__ import annotations

import argparse
import asyncio
import getpass
import json
import os
import re
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx

from . import facebook as fb_mod
from . import instagram as ig_mod
from . import post_pack
from . import youtube as yt_mod
from .models import IST, Approval, PlatformState, QueueItem, parse_slot, sha256_file
from .store import Store, blocked_dates, load_item, open_store, save_item
from .worker import state_dir

IG_MIN_S, IG_MAX_S = 3, 900
YT_SHORT_MAX_S = 180


class CliError(SystemExit):
    def __init__(self, msg: str) -> None:
        super().__init__(f"error: {msg}")


def probe(video: Path) -> dict[str, Any]:
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                          "format=duration:stream=codec_type,codec_name,width,height",
                          "-of", "json", str(video)], capture_output=True, text=True, check=True)
    data = json.loads(out.stdout)
    v: dict[str, Any] = next((s for s in data["streams"] if s["codec_type"] == "video"), {})
    a: dict[str, Any] = next((s for s in data["streams"] if s["codec_type"] == "audio"), {})
    return {"duration": float(data["format"]["duration"]), "width": v.get("width", 0), "height": v.get("height", 0),
            "vcodec": v.get("codec_name"), "acodec": a.get("codec_name")}


def validate_video(info: dict[str, Any], platforms: set[str] | None = None) -> list[str]:
    problems = []
    if platforms and "facebook" in platforms and info["duration"] > fb_mod.FB_REEL_MAX_S:
        problems.append(f"duration {info['duration']:.1f}s is over Facebook's {fb_mod.FB_REEL_MAX_S}s Reel limit "
                        "(queue with --platforms instagram,youtube)")
    if not IG_MIN_S <= info["duration"] <= IG_MAX_S:
        problems.append(f"duration {info['duration']:.1f}s outside Instagram's {IG_MIN_S}-{IG_MAX_S}s")
    if info["duration"] > YT_SHORT_MAX_S:
        problems.append(f"duration {info['duration']:.1f}s is over the {YT_SHORT_MAX_S}s Shorts limit")
    if info["height"] <= info["width"]:
        problems.append(f"video is {info['width']}x{info['height']}, not vertical")
    if info["vcodec"] not in ("h264", "hevc"):
        problems.append(f"video codec {info['vcodec']} (Instagram wants H.264/HEVC)")
    if info["acodec"] not in ("aac", None):
        problems.append(f"audio codec {info['acodec']} (Instagram wants AAC)")
    return problems


def _find(run_dir: Path, pattern: str, explicit: str | None) -> Path:
    if explicit:
        return Path(explicit)
    found = sorted(p for p in run_dir.glob(pattern) if p.is_file())
    if not found:
        raise CliError(f"no {pattern} in {run_dir}")
    return found[0]


def summary(item: QueueItem) -> str:
    slot = item.slot_dt.astimezone(IST).strftime("%a %d %b %Y, %I:%M %p IST")
    platforms = [p for p, st in (("Instagram Reel", item.instagram), ("Facebook Reel", item.facebook),
                                 ("YouTube Short", item.youtube))
                 if st.state != PlatformState.SKIPPED]
    lines = [f"# Ready for approval: {item.id}", "", f"**When:** {slot}", f"**Where:** {', '.join(platforms)}",
             f"**Video:** {item.duration_s:.1f}s  ·  sha {item.video_sha256[:12]}", "",
             "## Instagram / Facebook caption", item.ig_caption, "", "## YouTube title", item.yt_title, "",
             "## YouTube description", item.yt_description]
    if item.first_comment:
        lines += ["", "## First comment (pin it by hand)", item.first_comment]
    lines += ["", f"Status: {item.status}" + (f", approved by {item.approval.by}" if item.approval else "")]
    return "\n".join(lines)


async def cmd_queue(a: argparse.Namespace, store: Store) -> None:
    run_dir = Path(a.run_dir)
    pack = post_pack.parse((run_dir / "post-pack.md").read_text(encoding="utf-8"))
    video, cover = _find(run_dir, "*.mp4", a.video), _find(run_dir, "cover.jpg", a.cover)
    info = probe(video)
    platforms = set(a.platforms.split(","))
    unknown = platforms - {"instagram", "facebook", "youtube"}
    if unknown:
        raise CliError(f"unknown platform(s): {', '.join(sorted(unknown))}")
    problems = validate_video(info, platforms)
    if problems:
        raise CliError("video not publishable: " + "; ".join(problems))
    if cover.stat().st_size > 2 * 1024 * 1024:
        print("warning: cover over 2 MB; YouTube will reject it as a thumbnail", file=sys.stderr)
    now = datetime.now(timezone.utc)
    items = [i for i in [await load_item(store, x) for x in await store.list_ids()] if i]
    blocked = await blocked_dates(store)
    taken = {i.slot_dt.astimezone(IST).date().isoformat() for i in items if i.status != "cancelled"} | set(blocked)
    slot = parse_slot(a.slot, now, taken)
    day = slot.date().isoformat()
    if slot <= now:
        raise CliError(f"slot {slot.isoformat()} is in the past")
    if day in blocked:
        raise CliError(f"{day} is blocked: {blocked[day]}")
    if day in taken and not a.allow_same_day:
        raise CliError(f"{day} already has a queued post (use --allow-same-day to add another)")
    slug = re.sub(r"[^a-z0-9]+", "-", run_dir.name.lower()).strip("-")[:48]
    item = QueueItem(
        id=f"{day}-{slug}", slot=slot.isoformat(), source_dir=str(run_dir),
        ig_caption=pack.ig_caption(a.caption), yt_title=pack.yt_title, yt_description=pack.yt_description,
        yt_tags=pack.yt_tags(), first_comment="" if a.no_comment else pack.pinned_comment,
        video_sha256=sha256_file(video), cover_sha256=sha256_file(cover), duration_s=info["duration"],
        created_at=now.isoformat())
    if "instagram" not in platforms:
        item.instagram.state = PlatformState.SKIPPED
    if "facebook" not in platforms:
        item.facebook.state = PlatformState.SKIPPED
    if "youtube" not in platforms:
        item.youtube.state = PlatformState.SKIPPED
    if await load_item(store, item.id):
        raise CliError(f"{item.id} already exists; cancel it first or pick another slot")
    await store.put_file(f"{item.id}/video.mp4", video, "video/mp4")
    await store.put_file(f"{item.id}/cover.jpg", cover, "image/jpeg")
    item.note(f"queued from {run_dir}", now)
    await save_item(store, item)
    print(summary(item))


async def _get(store: Store, item_id: str) -> QueueItem:
    item = await load_item(store, item_id)
    if not item:
        raise CliError(f"no item {item_id}")
    return item


async def cmd_approve(a: argparse.Namespace, store: Store) -> None:
    item = await _get(store, a.id)
    if item.status != "awaiting_approval":
        raise CliError(f"{item.id} is {item.status}, not awaiting approval")
    if item.slot_dt <= datetime.now(timezone.utc):
        raise CliError("slot already passed; re-queue with a new --slot")
    item.approval = Approval(by=a.by, at=datetime.now(timezone.utc).isoformat(), content_hash=item.content_hash(),
                             note=a.note or "")
    item.status = "approved"
    item.note(f"approved by {a.by}")
    await save_item(store, item)
    print(summary(item))


async def cmd_status(a: argparse.Namespace, store: Store) -> None:
    ids = [a.id] if a.id else await store.list_ids()
    for item_id in ids:
        item = await _get(store, item_id)
        if a.id:
            print(summary(item))
            print("\nLog:\n" + "\n".join(item.log))
            print(json.dumps({"instagram": item.instagram.__dict__, "facebook": item.facebook.__dict__,
                              "youtube": item.youtube.__dict__}, indent=1))
        else:
            when = item.slot_dt.astimezone(IST).strftime("%d %b %H:%M")
            print(f"{item.id:44} {when} IST  {item.status:18} ig={item.instagram.state:10} "
                  f"fb={item.facebook.state:10} yt={item.youtube.state}")


async def cmd_stats(a: argparse.Namespace, store: Store) -> None:
    """Numbers saved by the worker at 24 h / 48 h / 7 days after each post (see stats.py)."""
    from . import stats as stats_mod
    if a.refresh:   # needs the server's tokens: run on the server
        import tempfile

        from .worker import server_context
        now = datetime.now(timezone.utc)
        async with httpx.AsyncClient(timeout=60) as http:
            with tempfile.TemporaryDirectory() as tmp:
                ctx = server_context(store, http, Path(tmp))
                for item_id in await store.list_ids():
                    item = await load_item(store, item_id)
                    if item is not None and await stats_mod.refresh(ctx, item, now):
                        await save_item(store, item)
    rows = []
    for item_id in await store.list_ids():
        item = await load_item(store, item_id)
        if item is not None and item.stats:
            rows += stats_mod.flat(item)
    if a.json:
        print(json.dumps(rows, indent=1, ensure_ascii=False))
        return
    if not rows:
        print("no stats yet (first numbers arrive 24 h after a post)")
        return
    keys = ("views", "reach", "likes", "comments", "saved", "shares", "ig_reels_avg_watch_time_s",
            "post_video_avg_time_watched_s", "error", "insights_error", "invalid_metrics")
    for r in sorted(rows, key=lambda r: (r["slot"], r["checkpoint"], r["platform"])):
        vals = "  ".join(f"{k}={r[k]}" for k in keys if r.get(k) is not None)
        print(f"{r['slot'][:10]} {r['checkpoint']:>6} {r['platform']:9} {vals}  | {r['title'][:50]}")


async def cmd_extras(a: argparse.Namespace, store: Store) -> None:
    """Retry first comments / YouTube thumbnails that failed, e.g. after adding a permission to the Meta token.
    Covers posts from the last 7 days, including ones posted before extras were tracked."""
    import tempfile

    from .worker import EXTRA_WINDOW, server_context, try_extra
    now = datetime.now(timezone.utc)
    async with httpx.AsyncClient(timeout=60) as http:
        with tempfile.TemporaryDirectory() as tmp:
            ctx = server_context(store, http, Path(tmp))
            ids = [a.id] if a.id else await store.list_ids()
            for item_id in ids:
                item = await load_item(store, item_id)
                if item is None or item.status not in ("done", "failed") or now - item.slot_dt > EXTRA_WINDOW:
                    continue
                wanted = []
                if item.first_comment and item.instagram.state == PlatformState.PUBLISHED and ctx.ig:
                    wanted.append("instagram_comment")
                if item.first_comment and item.facebook.state == PlatformState.PUBLISHED and ctx.fb:
                    wanted.append("facebook_comment")
                if item.youtube.state in (PlatformState.SCHEDULED, PlatformState.PUBLISHED) and ctx.yt:
                    wanted.append("youtube_thumbnail")
                todo = [n for n in wanted if item.extras.get(n, {}).get("state") != "done"]
                for name in todo:
                    await try_extra(ctx, item, name, now)
                    rec = item.extras[name]
                    print(f"{item.id} {name}: {rec['state']}" + (f"  ({rec.get('hint')})" if rec["state"] != "done" else ""))
                if todo:
                    await save_item(store, item)


async def cmd_cancel(a: argparse.Namespace, store: Store) -> None:
    item = await _get(store, a.id)
    live = [n for n, st in (("Instagram", item.instagram), ("Facebook", item.facebook))
            if st.state == PlatformState.PUBLISHED]
    if live:
        raise CliError(f"{' and '.join(live)} post is already live; delete it in the app")
    item.status = "cancelled"
    item.note("cancelled" + (" (YouTube upload exists: delete it in Studio)" if item.youtube.remote_id else ""))
    await save_item(store, item)
    print(f"cancelled {item.id}" + (f"; YouTube video {item.youtube.url} still exists, delete it in Studio"
                                     if item.youtube.remote_id else ""))


async def cmd_retry(a: argparse.Namespace, store: Store) -> None:
    item = await _get(store, a.id)
    for name in ([a.platform] if a.platform else ["instagram", "facebook", "youtube"]):
        st = getattr(item, name)
        if st.state == PlatformState.FAILED:
            st.state, st.attempts, st.last_error, st.container_id = PlatformState.PENDING, 0, {}, ""
            st.finished_at = ""
    if item.status == "failed":
        item.status = "approved" if item.approval_valid() else "awaiting_approval"
    item.note("retry requested")
    await save_item(store, item)
    print(summary(item))


async def cmd_block(a: argparse.Namespace, store: Store) -> None:
    blocked = await blocked_dates(store)
    for d in a.dates:
        datetime.strptime(d, "%Y-%m-%d")
        blocked[d] = a.note
    await store.write_json("_config/blocked.json", blocked)
    print(json.dumps(blocked, indent=1))


async def cmd_instagram_token(a: argparse.Namespace) -> None:
    token = getpass.getpass("Paste the Instagram access token (hidden): ").strip()
    user_id = os.environ.get("JACK_IG_USER_ID", "")
    flavour = os.environ.get("JACK_IG_API", "instagram")
    cfg = ig_mod.IGConfig(user_id or "me", token, flavour)
    async with httpx.AsyncClient(timeout=30) as http:
        r = await http.get(f"{cfg.base}/me", params={"fields": "user_id,username", "access_token": token})
        me = r.json()
        if r.status_code >= 400:
            raise CliError(f"token rejected: {me}")
    found = str(me.get("user_id") or me.get("id"))
    print(f"Token works for @{me.get('username')} (IG user id {found}).")
    if user_id and user_id != found:
        print(f"warning: JACK_IG_USER_ID is {user_id}; set it to {found}", file=sys.stderr)
    ig_mod.save_token(state_dir(), token)
    print(f"Saved to {ig_mod.token_path(state_dir())}. The worker refreshes it weekly.")


async def cmd_meta_token(a: argparse.Namespace) -> None:
    page_id = os.environ.get("JACK_FB_PAGE_ID", "")
    if not page_id:
        raise CliError("set JACK_FB_PAGE_ID in the server env first")
    user_token = getpass.getpass("Paste the Meta System User token (hidden): ").strip()
    async with httpx.AsyncClient(timeout=30) as http:
        try:
            page_token, name = await fb_mod.derive_page_token(http, user_token, page_id)
        except fb_mod.FacebookError as exc:
            raise CliError(str(exc)) from exc
        print(f"Page token works for the Facebook Page '{name}' ({page_id}).")
        ig_id = os.environ.get("JACK_IG_USER_ID", "")
        r = await http.get(f"{fb_mod.GRAPH}/{page_id}", params={"fields": "instagram_business_account{id,username}",
                                                                  "access_token": user_token})
        linked = r.json().get("instagram_business_account", {}) if r.status_code < 400 else {}
        if linked:
            print(f"Linked Instagram: @{linked.get('username')} (IG user id {linked.get('id')}).")
            if ig_id and ig_id != linked.get("id"):
                print(f"warning: JACK_IG_USER_ID is {ig_id}; set it to {linked.get('id')}", file=sys.stderr)
        else:
            print("warning: no Instagram account linked to this Page; IG must keep its own token", file=sys.stderr)
    fb_mod.save_tokens(state_dir(), user_token, page_id, page_token)
    print(f"Saved to {fb_mod.token_path(state_dir())}. Set JACK_IG_API=facebook to post IG with the same token.")


async def cmd_youtube_auth(a: argparse.Namespace) -> None:
    cid, secret = os.environ.get("JACK_YT_CLIENT_ID", ""), os.environ.get("JACK_YT_CLIENT_SECRET", "")
    if not (cid and secret):
        raise CliError("set JACK_YT_CLIENT_ID and JACK_YT_CLIENT_SECRET in the server env first")
    async with httpx.AsyncClient(timeout=30) as http:
        await yt_mod.device_auth(http, cid, secret, state_dir())


async def cmd_check(a: argparse.Namespace) -> None:
    sdir = state_dir()
    print(f"publishing enabled: {os.environ.get('JACK_PUBLISH_ENABLED') == '1'}  (JACK_PUBLISH_ENABLED)")
    print(f"store: {os.environ.get('JACK_PUBLISH_STORE') or 'NOT SET'}")
    async with httpx.AsyncClient(timeout=30) as http:
        ig_cfg = ig_mod.load_config(sdir)
        if ig_cfg:
            try:
                q = await ig_mod.InstagramClient(ig_cfg, http).publishing_quota()
                print(f"instagram: ok, quota {q.get('data')}; token expires {ig_mod.token_expiry(sdir) or 'unknown'}")
            except ig_mod.InstagramError as exc:
                print(f"instagram: ERROR {exc}")
        else:
            print("instagram: not configured (JACK_IG_USER_ID + `cli meta-token` or `cli instagram-token`)")
        user_token = fb_mod.saved_user_token(sdir)
        if user_token:
            try:
                missing = await fb_mod.missing_permissions(http, user_token)
                print("meta permissions: " + ("all granted" if not missing else
                      "MISSING " + ", ".join(f"{p} ({why})" for p, why in missing.items())
                      + " -> generate a new System User token with them and run `cli meta-token`"))
            except fb_mod.FacebookError as exc:
                print(f"meta permissions: could not read ({exc})")
        fb_cfg = fb_mod.load_config(sdir)
        if fb_cfg:
            try:
                print(f"facebook: ok, Page '{await fb_mod.FacebookClient(fb_cfg, http).page_name()}'")
            except fb_mod.FacebookError as exc:
                print(f"facebook: ERROR {exc}")
        else:
            print("facebook: not configured (JACK_FB_PAGE_ID + `cli meta-token`)")
        yt_cfg = yt_mod.load_config(sdir)
        if yt_cfg:
            try:
                ch = await yt_mod.YouTubeClient(yt_cfg, http).my_channel_id()
                ok = not yt_cfg.channel_id or ch == yt_cfg.channel_id
                print(f"youtube: {'ok' if ok else 'WRONG CHANNEL'}, signed in as channel {ch}")
            except yt_mod.YouTubeError as exc:
                print(f"youtube: ERROR {exc}")
        else:
            print("youtube: not configured (JACK_YT_CLIENT_ID/SECRET + `cli youtube-auth`)")
    hb = sdir / "heartbeat"
    print(f"worker heartbeat: {hb.read_text() if hb.exists() else 'never'}")


def build_parser() -> argparse.ArgumentParser:
    p = argparse.ArgumentParser(prog="jack_publish", description=__doc__,
                                formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    q = sub.add_parser("queue")
    q.add_argument("run_dir")
    q.add_argument("--slot", help='IST, "YYYY-MM-DD" (7 PM) or "YYYY-MM-DD HH:MM"; default next free 7 PM')
    q.add_argument("--caption", default="A")
    q.add_argument("--platforms", default="instagram,facebook,youtube")
    q.add_argument("--video")
    q.add_argument("--cover")
    q.add_argument("--no-comment", action="store_true")
    q.add_argument("--allow-same-day", action="store_true")
    ap = sub.add_parser("approve")
    ap.add_argument("id")
    ap.add_argument("--by", required=True)
    ap.add_argument("--note")
    st = sub.add_parser("status")
    st.add_argument("id", nargs="?")
    sub.add_parser("cancel").add_argument("id")
    sp = sub.add_parser("stats")
    sp.add_argument("--json", action="store_true", help="one row per post, checkpoint and platform")
    sp.add_argument("--refresh", action="store_true", help="(server) fetch current numbers first, as `latest`")
    sub.add_parser("extras").add_argument("id", nargs="?")
    rt = sub.add_parser("retry")
    rt.add_argument("id")
    rt.add_argument("--platform", choices=["instagram", "facebook", "youtube"])
    bl = sub.add_parser("block")
    bl.add_argument("dates", nargs="+")
    bl.add_argument("--note", default="scheduled by hand")
    for name in ("instagram-token", "meta-token", "youtube-auth", "check"):
        sub.add_parser(name)
    return p


async def run(argv: list[str] | None = None) -> None:
    a = build_parser().parse_args(argv)
    if a.cmd == "instagram-token":
        return await cmd_instagram_token(a)
    if a.cmd == "meta-token":
        return await cmd_meta_token(a)
    if a.cmd == "youtube-auth":
        return await cmd_youtube_auth(a)
    if a.cmd == "check":
        return await cmd_check(a)
    store = open_store()
    handlers = {"queue": cmd_queue, "approve": cmd_approve, "status": cmd_status, "cancel": cmd_cancel,
                "retry": cmd_retry, "block": cmd_block, "stats": cmd_stats, "extras": cmd_extras}
    await handlers[a.cmd](a, store)


def main() -> None:
    asyncio.run(run())


if __name__ == "__main__":
    main()
