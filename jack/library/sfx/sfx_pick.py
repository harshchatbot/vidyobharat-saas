#!/usr/bin/env python3
"""JACK SFX picker: choose sound effects for scene beats from manifest.json.

Usage (audio step of a video thread):
  python3 sfx_pick.py beats.json --out cues.json [--txt sfx.txt] [--speech alignment.json]
  python3 sfx_pick.py beats.json --mix narration.wav --bgm bed.mp3 --out cues.json --mixout mix.wav

beats.json: a list of scene beats, e.g.
  [{"t": 0.0,  "beat": "hook",         "mood": "curious", "text": "Kabhi socha hai?"},
   {"t": 3.2,  "beat": "scene_change"},
   {"t": 7.9,  "beat": "error",        "text": "Upload fail ho gaya"},
   {"t": 12.4, "beat": "aha",          "mood": "relief"}]
  "beat" may be any word from the manifest's `uses`, a category, or free words;
  "text" (the line spoken at that beat, English or Hinglish) is also matched.
  Optional per-beat: "sfx": "<id>" to force one, "gain": 0.3 to override, "skip": true.

--speech: word timings ([{"start":s,"end":e},...] or {"words":[...]}) so that
  accent/meme sounds land only in pauses in the voice, and subtle ones are allowed under it.

Output cues: [{"t":..,"id":..,"file":abs path,"gain":..,"why":..}] plus optional
  sfx.txt lines "id time gain" (the format the earlier mix.py scripts read).
"""
from __future__ import annotations
import argparse, json, re, subprocess
from pathlib import Path

LIB = Path(__file__).resolve().parent
MANIFEST = json.loads((LIB / "manifest.json").read_text())
ITEMS = [i for i in MANIFEST["sfx"] if not i.get("blocked")]
RULES = MANIFEST["mix_rules"]

# free words (English / Hinglish) -> manifest uses
SYNONYMS = {
    "cut": "scene_change", "transition": "scene_change", "next": "scene_change", "enter": "object_enter",
    "zoom": "camera_move", "pan": "camera_move", "card": "card_enter", "list": "list_item", "text": "text_enter",
    "tap": "tap", "click": "click", "type": "typing_tick", "typing": "typing_tick", "button": "button",
    "notification": "notification", "message": "message", "msg": "message", "whatsapp": "message", "ping": "ping",
    "upload": "data_arrive", "download": "data_arrive", "send": "data_arrive", "packet": "data_packet", "data": "data_packet",
    "error": "error", "fail": "fail", "failed": "fail", "galat": "wrong", "wrong": "wrong", "bug": "glitch", "crash": "crash",
    "down": "system_down", "glitch": "glitch", "loading": "loading", "buffering": "loading", "wait": "waiting",
    "success": "success", "done": "success", "works": "fix_works", "fixed": "fix_works", "solved": "solution",
    "aha": "aha", "idea": "idea", "samjha": "aha", "reveal": "reveal", "secret": "reveal", "magic": "reveal",
    "question": "question", "kabhi socha": "kabhi_socha_hai", "socha": "kabhi_socha_hai", "why": "question", "kyun": "question", "kaise": "question",
    "hook": "hook", "mystery": "mystery", "suspense": "tension", "danger": "danger", "hack": "danger", "hacker": "danger",
    "deadline": "deadline", "time": "time_pressure", "jaldi": "time_pressure", "sad": "sad_moment", "lost": "data_lost", "delete": "data_lost",
    "joke": "joke", "pun": "pun", "funny": "joke", "what": "wait_what", "twist": "plot_twist", "kya": "wait_what",
    "oops": "oops", "fall": "fall", "jump": "jump", "pop": "pop_in", "bit": "character_enter", "harsh": "character_enter",
    "boom": "boom", "explode": "explosion", "stat": "big_stat", "number": "big_stat", "title": "title_hit", "save": "save",
    "screenshot": "screenshot", "photo": "snapshot", "win": "win", "outro": "outro", "follow": "outro", "awkward": "awkward_silence",
    "call": "call", "ring": "phone_call", "otp": "otp", "pin": "pin_entry", "bheja": "send", "bhejo": "share", "share": "share", "forward": "forward",
    "paisa": "money_flow", "refund": "refund", "wapas": "money_back", "passbook": "passbook", "darwaza": "door", "police": "police", "horn": "horn",
    "lock": "locked", "unlock": "unlock", "khul": "unlock", "purani": "old_photo", "tasveer": "old_photo", "scooter": "scooter", "auto": "auto",
    "nobody": "nobody_cares", "myth": "myth", "facepalm": "facepalm", "relief": "relief", "phew": "relief", "build": "build_up",
}
RECENT: dict[str, float] = {}   # id -> penalty for sounds the last videos already used (--recent)
FORCED_GAP_S = 0.55   # asked-for sounds may follow each other faster (a cut, then the stamp that lands)
REGISTER_PENALTY = {"subtle": 0.0, "bed": 0.6, "accent": 0.8, "meme": 1.6}


def _expand(blob: str) -> list[str]:
    found = [w for w in re.split(r"[^a-z_]+", blob.lower()) if w]
    found += [SYNONYMS[k] for k in SYNONYMS if " " in k and k in blob.lower()]
    return found + [SYNONYMS[w] for w in found if w in SYNONYMS]


def words_of(beat: dict) -> list[str]:
    """The beat label and mood count twice as much as the spoken text."""
    tagged = _expand(f"{beat.get('beat', '')} {beat.get('mood', '')}")
    return tagged * 2 + _expand(str(beat.get("text", "")))


def score(item: dict, words: list[str], used: dict[str, int]) -> float:
    s = 0.0
    for w in words:
        if w in item["uses"]: s += 3
        if w == item["category"]: s += 2
        if w in item["moods"]: s += 1
    if s == 0: return 0.0
    return s - REGISTER_PENALTY[item["register"]] - 1.5 * used.get(item["id"], 0) - RECENT.get(item["id"], 0)


def load_speech(p: str | None) -> list[tuple[float, float]]:
    if not p: return []
    d = json.loads(Path(p).read_text())
    if isinstance(d, dict): d = d.get("words") or d.get("segments") or []
    return [(float(w["start"]), float(w["end"])) for w in d if "start" in w]


def in_speech(t: float, dur: float, speech: list[tuple[float, float]]) -> bool:
    return any(a < t + min(dur, 0.8) and t < b for a, b in speech)


def pick(beats: list[dict], speech: list[tuple[float, float]] | None = None) -> list[dict]:
    speech = speech or []
    by_id = {i["id"]: i for i in ITEMS}
    cues: list[dict] = []; used: dict[str, int] = {}; memes = 0
    asked = [float(b["t"]) for b in beats if b.get("sfx") in by_id and not b.get("skip")]   # keep room for sounds the script asked for
    for b in sorted(beats, key=lambda x: float(x["t"])):
        if b.get("skip"): continue
        t = float(b["t"])
        forced = b.get("sfx") in by_id   # asked for by the script/scene: keeps its place even in a busy stretch
        if cues and t - cues[-1]["t"] < (FORCED_GAP_S if forced else RULES["min_gap_s"]): continue
        if not forced and any(0 <= a - t < RULES["min_gap_s"] for a in asked): continue
        if not forced and sum(1 for c in cues if t - c["t"] < 10 and c["register"] != "bed") >= RULES["max_sfx_per_10s"]: continue
        if b.get("sfx") in by_id:
            item, why = by_id[b["sfx"]], "forced"
        else:
            ws = words_of(b)
            ranked = sorted(ITEMS, key=lambda i: -score(i, ws, used))
            item = None
            for cand in ranked:
                if score(cand, ws, used) <= 0: break
                reg = cand["register"]
                if reg == "meme" and (memes >= 1 or in_speech(t, cand["duration"], speech)): continue
                if reg == "accent" and speech and in_speech(t, cand["duration"], speech): continue
                item = cand; break
            if item is None: continue
            why = "matched " + ",".join(sorted(set(ws) & (set(item["uses"]) | set(item["moods"]) | {item["category"]})))
        memes += item["register"] == "meme"
        used[item["id"]] = used.get(item["id"], 0) + 1
        gain = min(float(b.get("gain", item["default_gain"])), 0.4)
        cues.append(dict(t=round(t, 2), id=item["id"], file=str(LIB / item["file"]), gain=gain,
                         duration=item["duration"], register=item["register"], why=why))
    return cues


def mix(voice: str, cues: list[dict], out: str, bgm: str | None = None, bgm_gain: float = 0.14) -> None:
    """voice at 1.0 + soft looped BGM (auto-ducked under voice) + SFX cues. Length follows the voice."""
    ins = ["-i", voice]; fl = ["[0:a]aresample=48000,aformat=channel_layouts=stereo,asplit=2[v][vk]"]
    mixin = ["[v]"]
    if bgm:
        ins += ["-stream_loop", "-1", "-i", bgm]
        fl.append(f"[1:a]aresample=48000,aformat=channel_layouts=stereo,volume={bgm_gain}[b]")
        fl.append("[b][vk]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[m]")
        mixin.append("[m]")
    else:
        fl.append("[vk]anullsink")
    off = 2 if bgm else 1
    for k, c in enumerate(cues):
        ins += ["-i", c["file"]]; ms = int(c["t"] * 1000)
        fade = f",afade=t=out:st={max(c['duration'] - 0.3, 0) if c['duration'] < 2.5 else 2.2}:d=0.3" + (",atrim=0:2.5" if c["duration"] > 2.5 and c["register"] != "bed" else "")
        fl.append(f"[{off + k}:a]aresample=48000,aformat=channel_layouts=stereo,volume={c['gain']}{fade},adelay={ms}|{ms}[s{k}]")
        mixin.append(f"[s{k}]")
    fl.append("".join(mixin) + f"amix=inputs={len(mixin)}:normalize=0:duration=first,alimiter=limit=0.95[o]")
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", *ins, "-filter_complex", ";".join(fl),
                    "-map", "[o]", out], check=True)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("beats"); ap.add_argument("--out", required=True); ap.add_argument("--txt")
    ap.add_argument("--speech"); ap.add_argument("--mix"); ap.add_argument("--bgm"); ap.add_argument("--mixout")
    ap.add_argument("--recent", help="json {id: times used in the last videos}; those sounds are picked less")
    a = ap.parse_args()
    if a.recent: RECENT.update({k: min(2.5, .5 * n) for k, n in json.loads(Path(a.recent).read_text()).items()})
    cues = pick(json.loads(Path(a.beats).read_text()), load_speech(a.speech))
    Path(a.out).write_text(json.dumps(cues, indent=1))
    if a.txt: Path(a.txt).write_text("".join(f"{c['id']} {c['t']} {c['gain']}\n" for c in cues))
    for c in cues: print(f"{c['t']:6.2f}s  {c['id']:<28} gain {c['gain']:.2f}  {c['why']}")
    if a.mix: mix(a.mix, cues, a.mixout or "mix.wav", a.bgm)
