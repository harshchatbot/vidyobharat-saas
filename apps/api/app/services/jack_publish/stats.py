"""Post analytics: Instagram, Facebook and YouTube numbers for each posted video at 24 h, 48 h and 7 days.

The worker calls ``collect`` on finished items; the numbers are saved on the queue item (``item.stats``), so the
weekly strategy review can read them with ``cli stats --json`` from any session that can open the store.

Permissions: Instagram media insights need ``instagram_manage_insights`` and Facebook Reel insights need
``read_insights`` on the Meta token; YouTube views/likes/comments work with the upload sign-in. A missing permission
is recorded as an error on that platform and never blocks posting.
"""
from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any

import httpx

from .models import PlatformState, QueueItem

logger = logging.getLogger("jack_publish.stats")

CHECKPOINTS: dict[str, timedelta] = {"24h": timedelta(hours=24), "48h": timedelta(hours=48), "7d": timedelta(days=7)}
STALE_AFTER = timedelta(days=3)   # don't back-fill a checkpoint that was missed by more than this
POSTED = {PlatformState.PUBLISHED, PlatformState.SCHEDULED}

IG_METRICS = ("views", "reach", "likes", "comments", "saved", "shares", "total_interactions",
              "ig_reels_avg_watch_time", "ig_reels_video_view_total_time")
# Facebook Reels video_insights. One bad name fails the whole call with "(#100) The value must be a valid insights
# metric" (every FB reading failed that way 29 Nov - 2 Dec 2026), so on that error each metric is asked for on its own
# and the names Facebook rejects are listed under ``invalid_metrics`` instead of losing the rest.
FB_METRICS = ("blue_reels_play_count", "fb_reels_total_plays", "fb_reels_replay_count", "post_impressions_unique",
              "post_video_avg_time_watched", "post_video_view_time", "post_video_followers")
FB_MS_METRICS = ("post_video_avg_time_watched", "post_video_view_time")


def _metric_value(m: dict[str, Any]) -> Any:
    if "total_value" in m:
        return m["total_value"].get("value")
    vals = m.get("values") or [{}]
    return vals[0].get("value")


def _err(exc: Exception | str) -> dict[str, str]:
    return {"error": str(exc)[:200]}


async def instagram_stats(ig: Any, media_id: str) -> dict[str, Any]:
    r = await ig.http.get(f"{ig.cfg.base}/{media_id}/insights", params=ig._p(metric=",".join(IG_METRICS)))
    if r.status_code >= 400:
        return _err(f"instagram insights {r.status_code}: {r.text[:150]}")
    out = {m["name"]: _metric_value(m) for m in r.json().get("data", [])}
    # Meta reports watch time in ms
    for k in ("ig_reels_avg_watch_time", "ig_reels_video_view_total_time"):
        if isinstance(out.get(k), (int, float)):
            out[k + "_s"] = round(out.pop(k) / 1000, 1)
    return out


async def _fb_insights(fb: Any, video_id: str, metrics: tuple[str, ...]) -> tuple[int, dict[str, Any], str]:
    from .facebook import GRAPH
    r = await fb.http.get(f"{GRAPH}/{video_id}/video_insights", params=fb._p(metric=",".join(metrics)))
    if r.status_code >= 400:
        return r.status_code, {}, r.text[:150]
    return r.status_code, {m["name"]: _metric_value(m) for m in r.json().get("data", [])}, ""


async def facebook_stats(fb: Any, video_id: str) -> dict[str, Any]:
    from .facebook import GRAPH
    out: dict[str, Any] = {}
    code, vals, text = await _fb_insights(fb, video_id, FB_METRICS)
    if code >= 400 and "(#100)" in text:   # one metric name rejected: ask one by one, keep the good ones
        invalid: list[str] = []
        for m in FB_METRICS:
            c, v, t = await _fb_insights(fb, video_id, (m,))
            if c < 400:
                vals.update(v)
            elif "(#100)" in t:
                invalid.append(m)
            else:
                text = t
        if invalid:
            out["invalid_metrics"] = invalid
        code = 200 if vals else code
    if code >= 400:
        out["insights_error"] = f"{code}: {text}"
    out.update(vals)
    for k in FB_MS_METRICS:   # Meta reports these in ms
        if isinstance(out.get(k), (int, float)):
            out[k + "_s"] = round(out.pop(k) / 1000, 1)
    # Same names as Instagram so the weekly review can compare platforms side by side.
    plays = out.get("blue_reels_play_count", out.get("fb_reels_total_plays"))
    if plays is not None:
        out["views"] = plays
    if out.get("post_impressions_unique") is not None:
        out["reach"] = out["post_impressions_unique"]
    r = await fb.http.get(f"{GRAPH}/{video_id}",
                          params=fb._p(fields="likes.summary(true).limit(0),comments.summary(true).limit(0)"))
    if r.status_code < 400:
        d = r.json()
        out["likes"] = d.get("likes", {}).get("summary", {}).get("total_count")
        out["comments"] = d.get("comments", {}).get("summary", {}).get("total_count")
    return out


async def youtube_stats(yt: Any, video_id: str) -> dict[str, Any]:
    r = await yt.http.get("https://www.googleapis.com/youtube/v3/videos",
                          params={"part": "statistics,status", "id": video_id}, headers=await yt._h())
    if r.status_code >= 400:
        return _err(f"youtube videos.list {r.status_code}: {r.text[:150]}")
    items = r.json().get("items", [])
    if not items:
        return _err("video not found")
    s, st = items[0].get("statistics", {}), items[0].get("status", {})
    return {"views": int(s.get("viewCount", 0)), "likes": int(s.get("likeCount", 0)),
            "comments": int(s.get("commentCount", 0)), "privacy": st.get("privacyStatus")}


def due(item: QueueItem, now: datetime) -> list[str]:
    if item.status not in ("done", "failed"):
        return []
    age = now - item.slot_dt
    return [cp for cp, after in CHECKPOINTS.items() if after <= age < after + STALE_AFTER and cp not in item.stats]


async def reading(ctx: Any, item: QueueItem, now: datetime) -> dict[str, Any]:
    """Current numbers for every platform the item went out on."""
    row: dict[str, Any] = {"at": now.isoformat()}
    for name, st, client, fn in (("instagram", item.instagram, ctx.ig, instagram_stats),
                                 ("facebook", item.facebook, ctx.fb, facebook_stats),
                                 ("youtube", item.youtube, ctx.yt, youtube_stats)):
        if st.state not in POSTED or not st.remote_id:
            continue
        if client is None:
            row[name] = _err("not configured")
            continue
        try:
            row[name] = await fn(client, st.remote_id)
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            row[name] = _err(exc)
    return row


async def collect(ctx: Any, item: QueueItem, now: datetime) -> bool:
    """Fetch the checkpoints that are due. Returns True if the item changed and must be saved."""
    todo = due(item, now)
    if not todo:
        return False
    row = await reading(ctx, item, now)
    for cp in todo:   # a late pass fills every due checkpoint with the same reading
        item.stats[cp] = row
    item.note(f"stats {', '.join(todo)} saved", now)
    return True


async def refresh(ctx: Any, item: QueueItem, now: datetime) -> bool:
    """On-demand reading saved as the ``latest`` checkpoint (``cli stats --refresh``), e.g. before the weekly review.
    Only for posts that went out; fixed checkpoints are never overwritten."""
    if item.status not in ("done", "failed") or now < item.slot_dt:
        return False
    item.stats["latest"] = await reading(ctx, item, now)
    return True


def flat(item: QueueItem) -> list[dict[str, Any]]:
    """One row per checkpoint and platform, for the weekly review."""
    rows = []
    for cp, row in item.stats.items():
        for plat in ("instagram", "facebook", "youtube"):
            if plat in row:
                rows.append({"item": item.id, "slot": item.slot, "title": item.yt_title, "checkpoint": cp,
                             "duration_s": item.duration_s, "platform": plat, **row[plat]})
    return rows
