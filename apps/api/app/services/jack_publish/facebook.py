"""Facebook Page Reels publishing (Graph API ``/{page-id}/video_reels``).

Three calls per Reel:
  1. ``upload_phase=start``   -> video_id + upload URL
  2. upload the bytes to rupload.facebook.com (or hand it a hosted ``file_url``)
  3. ``upload_phase=finish``  with ``video_state=PUBLISHED`` and the description

The worker uploads ~15 min before the slot and calls ``finish`` at the slot, the
same timing as Instagram, so both go live together at 7 PM IST.

Auth: a Page access token with pages_show_list, pages_read_engagement and
pages_manage_posts. ``cli meta-token`` takes a System User (or long-lived user)
token, derives the Page token from it and saves both; a Page token derived from
a non-expiring System User token does not expire either. The same System User
token also drives Instagram when ``JACK_IG_API=facebook``.
"""
from __future__ import annotations

import json
import os
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx

API_VERSION = "v21.0"
GRAPH = f"https://graph.facebook.com/{API_VERSION}"
RUPLOAD = f"https://rupload.facebook.com/video-upload/{API_VERSION}"
FB_REEL_MIN_S, FB_REEL_MAX_S = 3, 90
FB_DESCRIPTION_MAX = 2200


class FacebookError(RuntimeError):
    def __init__(self, message: str, recoverable: bool = True) -> None:
        super().__init__(message)
        self.recoverable = recoverable


@dataclass
class FBConfig:
    page_id: str
    page_token: str


def _raise(resp: httpx.Response, what: str) -> dict[str, Any]:
    try:
        data: dict[str, Any] = resp.json()
    except ValueError:
        data = {"raw": resp.text[:300]}
    if resp.status_code >= 400 or (isinstance(data.get("error"), dict) and data["error"]):
        err = data.get("error", {}) if isinstance(data.get("error"), dict) else {}
        code = err.get("code")
        # 190 = bad/expired token, 10/200/368 = permission or policy block: a human must fix those.
        recoverable = code not in (190, 10, 200, 368) and resp.status_code not in (401, 403)
        raise FacebookError(f"{what} failed ({resp.status_code}, code {code}): {err.get('message') or data}",
                            recoverable)
    return data


class FacebookClient:
    def __init__(self, cfg: FBConfig, http: httpx.AsyncClient) -> None:
        self.cfg, self.http = cfg, http

    def _p(self, **kw: Any) -> dict[str, Any]:
        return {**{k: v for k, v in kw.items() if v is not None}, "access_token": self.cfg.page_token}

    async def start_upload(self) -> str:
        r = await self.http.post(f"{GRAPH}/{self.cfg.page_id}/video_reels", data=self._p(upload_phase="start"))
        return str(_raise(r, "reel upload start")["video_id"])

    async def upload_from_url(self, video_id: str, file_url: str) -> None:
        r = await self.http.post(f"{RUPLOAD}/{video_id}", timeout=600, headers={
            "Authorization": f"OAuth {self.cfg.page_token}", "file_url": file_url})
        _raise(r, "reel upload (hosted url)")

    async def upload_bytes(self, video_id: str, video: Path) -> None:
        size = video.stat().st_size
        r = await self.http.post(f"{RUPLOAD}/{video_id}", content=video.read_bytes(), timeout=600, headers={
            "Authorization": f"OAuth {self.cfg.page_token}", "offset": "0", "file_size": str(size)})
        _raise(r, "reel upload (bytes)")

    async def finish(self, video_id: str, description: str) -> None:
        r = await self.http.post(f"{GRAPH}/{self.cfg.page_id}/video_reels", data=self._p(
            upload_phase="finish", video_id=video_id, video_state="PUBLISHED", description=description))
        d = _raise(r, "reel publish")
        if d.get("success") is False:
            raise FacebookError(f"reel publish returned success=false: {d}")

    async def status(self, video_id: str) -> dict[str, Any]:
        """``status`` block: video_status, uploading_phase, processing_phase, publishing_phase."""
        r = await self.http.get(f"{GRAPH}/{video_id}", params=self._p(fields="status,permalink_url"))
        return _raise(r, "reel status")

    async def comment(self, video_id: str, message: str) -> str:
        r = await self.http.post(f"{GRAPH}/{video_id}/comments", data=self._p(message=message))
        return str(_raise(r, "comment").get("id", ""))

    async def page_name(self) -> str:
        r = await self.http.get(f"{GRAPH}/{self.cfg.page_id}", params=self._p(fields="name"))
        return str(_raise(r, "page lookup").get("name", ""))


def upload_phase(status: dict[str, Any]) -> str:
    return str(status.get("status", {}).get("uploading_phase", {}).get("status", ""))


def publish_state(status: dict[str, Any]) -> tuple[str, str]:
    """(state, detail) where state is one of: published, processing, error."""
    st = status.get("status", {})
    video_status = str(st.get("video_status", ""))
    phases = {k: st.get(k, {}) for k in ("uploading_phase", "processing_phase", "publishing_phase")}
    for name, ph in phases.items():
        if isinstance(ph, dict) and ph.get("status") == "error":
            errs = ph.get("errors") or []
            return "error", f"{name}: {errs[0].get('message') if errs else 'error'}"
    if video_status == "error":
        return "error", "video_status error"
    pub = phases["publishing_phase"]
    if isinstance(pub, dict) and pub.get("status") == "complete" and video_status in ("ready", "published", ""):
        return "published", ""
    return "processing", video_status


# ------------------------------------------------------------------ token
# What each permission on the System User token is for. Posting works without the last four, but then the first
# comment (the CTA) and the analytics silently go missing, so `cli check` lists any that are not granted.
REQUIRED_PERMISSIONS: dict[str, str] = {
    "pages_show_list": "find the Page", "pages_read_engagement": "read the Page",
    "pages_manage_posts": "post Page Reels", "business_management": "business assets",
    "instagram_basic": "read IG", "instagram_content_publish": "post IG Reels",
    "instagram_manage_comments": "IG first comment", "pages_manage_engagement": "FB first comment",
    "instagram_manage_insights": "IG analytics", "read_insights": "FB analytics",
}


async def missing_permissions(http: httpx.AsyncClient, user_token: str) -> dict[str, str]:
    """Permissions from REQUIRED_PERMISSIONS that the token was not granted."""
    r = await http.get(f"{GRAPH}/me/permissions", params={"access_token": user_token})
    granted = {p["permission"] for p in _raise(r, "permissions lookup").get("data", []) if p.get("status") == "granted"}
    return {p: why for p, why in REQUIRED_PERMISSIONS.items() if p not in granted}


def token_path(state_dir: Path) -> Path:
    return state_dir / "meta_token.json"


def save_tokens(state_dir: Path, user_token: str, page_id: str, page_token: str) -> None:
    state_dir.mkdir(parents=True, exist_ok=True)
    p = token_path(state_dir)
    p.write_text(json.dumps({"user_token": user_token, "page_id": page_id, "page_token": page_token,
                             "saved_at": int(time.time())}))
    os.chmod(p, 0o600)


def _saved(state_dir: Path) -> dict[str, Any]:
    p = token_path(state_dir)
    return json.loads(p.read_text()) if p.exists() else {}


def saved_user_token(state_dir: Path) -> str:
    """System User token, used by Instagram when JACK_IG_API=facebook."""
    return str(_saved(state_dir).get("user_token", ""))


def load_config(state_dir: Path) -> FBConfig | None:
    saved = _saved(state_dir)
    page_id = os.environ.get("JACK_FB_PAGE_ID", "") or str(saved.get("page_id", ""))
    token = str(saved.get("page_token", "")) or os.environ.get("JACK_FB_PAGE_TOKEN", "")
    if not (page_id and token):
        return None
    return FBConfig(page_id=page_id, page_token=token)


async def derive_page_token(http: httpx.AsyncClient, user_token: str, page_id: str) -> tuple[str, str]:
    """Return (page_token, page_name) for ``page_id`` using a System User / user token."""
    r = await http.get(f"{GRAPH}/{page_id}", params={"fields": "access_token,name", "access_token": user_token})
    d = _raise(r, "page token lookup")
    if not d.get("access_token"):
        raise FacebookError("token has no access to that Page (give the System User the Page asset)", False)
    return str(d["access_token"]), str(d.get("name", ""))
