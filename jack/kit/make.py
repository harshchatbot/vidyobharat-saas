#!/usr/bin/env python3
"""JACK scene kit: one command from episode.json to a QA-checked Reel.

    python3 jack/kit/make.py RUN_DIR                       # all stages
    python3 jack/kit/make.py RUN_DIR --stages voice,timeline
    python3 jack/kit/make.py RUN_DIR --dummy-voice         # silent placeholder voice (layout checks, no API calls)
    python3 jack/kit/make.py RUN_DIR --preview 2,9.5,20    # render only these seconds to RUN_DIR/preview/

RUN_DIR holds episode.json (see jack/kit/README.md). Stages, each resumable (skips work already done):
  validate  check refs, cast, icons, scene types, length
  voice     Harsh + Anu: IndicF5 clones of their own voices (Sarvam fallback); others: locked Sarvam Bulbul v3
            voices, whole-line takes, best of 2 by Whisper -> composition/voice/ (+ engines.json)
  timeline  place lines with natural gaps -> composition/timeline.json + narration.wav (audio drives duration)
  mix       SFX (library picker, semantic beats) + music bed by scene mood + narration -> mix.wav at -14 LUFS
  compose   copy the engine, characters and assets into composition/
  render    Playwright frames -> <id>.mp4 (H.264 + AAC) + cover.jpg + script.md
  qa        jack_qa.py loop -> qa/qa_report.md (score must be 75+)
State and errors go to RUN_DIR/state.json in the project's error shape.
"""
from __future__ import annotations

import argparse
import base64
import difflib
import json
import os
import re
import shutil
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

KIT = Path(__file__).resolve().parent
JACK = KIT.parent
LIB = JACK / "library"
CAST = json.loads((LIB / "characters/cast/cast.json").read_text())
STAGES = ["validate", "voice", "timeline", "mix", "compose", "render", "qa"]
SR, FPS = 24000, 30
MAX_SECONDS, MIN_SECONDS = 45.0, 30.0
# Soft targets from post analytics (jack/autopilot/LEARNINGS.md, 2 Dec 2026): viewers leave at 6-14 s on 42-44 s
# videos, so aim shorter and land the first payoff early. Warnings only; the hard limit stays MAX_SECONDS.
TARGET_SECONDS, PAYOFF_BY_S = 38.0, 15.0
PAYOFF_BEATS = ("twist", "comedy", "reveal", "aha", "tip")
OUTRO = 2.4

# Locked Sarvam voices (user, 28 Nov 2026). For Harsh and Anu these are only the fallback for CLONE below.
LOCKED = {"harsh": {"speaker": "rehan", "target_language_code": "hi-IN", "pace": 1.05, "temperature": 0.7},
          "bit": {"speaker": "aayan", "target_language_code": "hi-IN", "pace": 0.98, "temperature": 0.7},
          "anu": {"speaker": "pooja", "target_language_code": "hi-IN", "pace": 1.05, "temperature": 0.7}}
# Cloned voices (user, 29 Nov 2026): Harsh and Anu always speak in their own IndicF5 clones; Sarvam is only the
# fallback when the clone engine is unavailable or fails. The fallback is recorded in voice/engines.json and state.json.
CLONE = {"harsh": ("voice/harsh-clone-2026-11-27/harsh_reference_8s.wav", "voice/harsh-clone-2026-11-27/harsh_reference_8s.txt"),
         "anu": ("voice/anu-clone-2026-11-27/anu_reference_B_9s.wav", "voice/anu-clone-2026-11-27/anu_reference_B_9s.txt")}
CLONE_SPEED = 0.8
# User, 5 Dec 2026: "lets use sarvam voice for now" - every character speaks in Sarvam by default (Harsh rehan, Anu
# pooja; same voices on every line, v4 social personas only with "personas": true, user 9 Dec 2026). "clone_voices": true in episode.json brings the IndicF5 clones back.
CLONE_DEFAULT = False
# Per-act clone references (user, 5 Dec 2026): the clone copies the mood of its reference clip, and Harsh's is a calm
# English explainer. Drop e.g. jack/voice/harsh-acts/angry.wav + angry.txt (transcript) to clone that mood.
CLONE_ACTS_DIR = "voice/{who}-acts"
# Sarvam bulbul:v4-flash "social" personas of our locked v3 voices. They speak in a raised, Reel-like register
# (measured 5 Dec 2026: rehan 131 -> 190 Hz, shubh 105 -> 141 Hz) and are used for every line of a character who has
# a heated acting line (voice_energy.HEATED) in the episode, so the voice stays the same within a video.
PERSONA = {"rehan": "rehan_hi_social", "ratan": "ratan_hi_social", "suhani": "suhani_hi_social",
           "shubh": "shubh_hi_stories_dramatic"}
# "natural" (user, 27 Dec 2026: "more natural ... the pace should be right so that people can understand"): the speaker's own
# pitch and timing, 2.6-3.25 words/s. "energetic" (4 Dec: wider pitch, faster) and "classic" stay as episode options.
VOICE_STYLE = "natural"
# Spoken-Hindi check (user, 4 Dec 2026: script still sounds read out in places). Bookish word -> what people say.
BOOKISH = {"सहेजना": "सेव करना", "सहेजें": "सेव करो", "प्रति": "हर", "अतः": "तो", "किन्तु": "पर", "किंतु": "पर",
           "परंतु": "लेकिन", "तथा": "और", "एवं": "और", "अर्थात": "मतलब", "उपयोग": "इस्तेमाल", "प्रयोग": "इस्तेमाल",
           "कृपया": "प्लीज़", "आवश्यक": "ज़रूरी", "केवल": "बस", "द्वारा": "से", "हेतु": "के लिए", "सहायता": "मदद",
           "पश्चात": "बाद", "प्रारंभ": "शुरू", "समाप्त": "ख़त्म", "उपलब्ध": "मिलता", "अत्यधिक": "बहुत ज़्यादा",
           "संभवतः": "शायद", "निःशुल्क": "फ़्री", "शीघ्र": "जल्दी", "प्राप्त": "मिल"}
LATIN = re.compile(r"[A-Za-z]")
TOON_DIR = {"harsh": "harsh", "anu": "anu", "riya": "riya", "panditji": "pandit", "patelsir": "patel", "moudi": "moudi", "sallu": "sallu", "aditi": "aditi", "neelu": "neelu"}
RIG_CHARS = {"harsh", "anu", "riya", "bit"}
SCENE_MOOD = {"set": "play", "street": "tense", "room": "tense", "phone": "tense", "machine": "wonder", "number": "wonder",
              "title": "wonder", "space": "wonder", "worldmap": "wonder", "steps": "play", "versus": "play", "tip": "win", "endcard": "win", "film": "wonder", "closeup": "tense", "evidence": "tense",
              "moneytrail": "tense", "cutaway": "wonder", "rail": "wonder", "restore": "win", "callsplit": "tense",
              "crowd": "wonder", "share": "win"}
# Sounds that belong to what the picture does (user, 26 Dec 2026: new SFX relevant to the content). Scene entry sound,
# then (path to a time ref in params, sound) for moments inside the scene. A scene's own "sfx" or a line's "sfx" wins.
SCENE_SFX = {"closeup": "dhol_hit", "evidence": "pin_board", "moneytrail": "swipe_up", "cutaway": "whoosh_deep", "rail": "scooter_start",
             "restore": "camera_flash", "callsplit": "phone_ring", "crowd": "whoosh_deep", "share": "swipe_up"}
# action scenes sound like what the first person does
ACTION_SFX = {"type": "typing", "ride": "scooter_start", "call": "phone_ring", "scan": "digital_ping", "search": "paper_swipe",
              "count": "cash_count", "give": "coins", "celebrate": "crowd_cheering_and_clapping", "inspect": "shimmer", "show": "sparkle",
              "run": "swipe_up", "sip": "short_whoosh", "walk": "short_whoosh", "sit": "short_whoosh"}
MOMENT_SFX = {"evidence": [("stamp.at", "stamp_thud"), ("cards.1.at", "pin_board"), ("cards.2.at", "pin_board")],
              "moneytrail": [("at", "cash_count"), ("gate.at", "pin_beeps"), ("until", "money_drain")],
              "cutaway": [("floors.1.at", "elevator_ding"), ("floors.2.at", "elevator_ding"), ("floors.3.at", "elevator_ding")],
              "rail": [("stops.1.at", "comic_pop"), ("stops.2.at", "comic_pop"), ("stops.3.at", "comic_pop")],
              "restore": [("at", "shimmer")], "crowd": [("at", "counter_ticks")], "share": [("at", "message_sent")],
              "action": [("sign.at", "elevator_ding"), ("actors.0.answer.at", "message_sent"), ("actors.0.at", "comic_pop")],
              "phone": [("items.0.at", "message_pop"), ("items.1.at", "message_pop"), ("items.2.at", "typing")],
              "worldmap": [], "closeup": [("at", "dhol_hit")]}
TRANSITION_SFX = {"wipe": "swipe_up", "iris": "comic_pop", "whip": "swipe_up", "drop": "whoosh_deep", "spin": "whoosh_deep", "split": "paper_swipe"}


sys.path.insert(0, str(KIT))
from voice_energy import ACTS, SPEED_CAP  # noqa: E402  (jack/kit)


class KitError(RuntimeError):
    def __init__(self, key: str, message: str, recoverable: bool, retry_action: str) -> None:
        super().__init__(message)
        self.payload = {"error": key, "message": message, "recoverable": recoverable, "retry_action": retry_action}


def heated_chars(ep: dict[str, Any] | None) -> set[str]:
    """Characters with at least one heated acting line (angry/excited/sarcastic) in the episode."""
    from voice_energy import HEATED
    return {ln["who"] for ln in (ep or {}).get("lines", []) if ln.get("act") in HEATED}


def voice_for(who: str, ep: dict[str, Any] | None = None) -> dict[str, Any]:
    # episode.json "voices": {"bit": {"speaker": "...", "model": "bulbul:v4-flash"}} overrides one voice (auditions)
    over = (ep or {}).get("voices", {}).get(who)
    if isinstance(over, dict) and over.get("speaker"):
        return {**LOCKED.get(who, {"target_language_code": "hi-IN", "pace": 1.0, "temperature": 0.7}), **over}
    v: dict[str, Any] | None = dict(LOCKED[who]) if who in LOCKED else None
    if v is None:
        for c in CAST["main"] + CAST["side"]:
            if c["id"] == who and isinstance(c.get("voice"), dict):
                cv = c["voice"]
                v = {k: cv[k] for k in ("speaker", "target_language_code", "pace", "temperature", "model") if k in cv}
                break
    if v is None:
        raise KitError("unknown_cast", f"no locked voice for '{who}'", False, "use a cast id from cast.json")
    if (ep or {}).get("personas", False) and v.get("speaker") in PERSONA and who in heated_chars(ep):
        v = {**v, "speaker": PERSONA[v["speaker"]], "model": "bulbul:v4-flash"}
    return v


# ------------------------------------------------------------------ validate
def load_episode(run: Path) -> dict[str, Any]:
    p = run / "episode.json"
    if not p.exists():
        raise KitError("no_episode", f"{p} not found", False, "write episode.json first")
    return json.loads(p.read_text(encoding="utf-8"))


def scene_sfx(sc: dict[str, Any]) -> str | None:
    """The entry sound that belongs to a scene: its own "sfx", else the sound of what happens in it."""
    actors = (sc.get("params") or {}).get("actors") or [{}]
    return sc.get("sfx") or (ACTION_SFX.get(actors[0].get("do", "")) if sc.get("type") == "action" else SCENE_SFX.get(sc["type"]))


def ref_line(ref: Any) -> str | None:
    if isinstance(ref, (int, float)) or ref in (None, "outro"):
        return None
    m = re.match(r"^([^@:]+)", str(ref))
    return m.group(1) if m else str(ref)


def _refs(obj: Any) -> list[Any]:
    out: list[Any] = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k in ("at", "from", "enter", "exit") and not isinstance(v, dict):
                out.append(v)
            else:
                out += _refs(v)
    elif isinstance(obj, list):
        for v in obj:
            out += _refs(v)
    return out


def _icons(obj: Any, pack_key: str = "icon") -> list[str]:
    out: list[str] = []
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == pack_key and isinstance(v, str):
                out.append(v)
            else:
                out += _icons(v, pack_key)
    elif isinstance(obj, list):
        for v in obj:
            out += _icons(v, pack_key)
    return out


def _keyed(obj: Any, keys: tuple[str, ...]) -> list[tuple[str, Any]]:
    """Every (key, value) pair with one of `keys`, at any depth."""
    if isinstance(obj, list):
        return [x for v in obj for x in _keyed(v, keys)]
    if not isinstance(obj, dict):
        return []
    return [(k, v) for k, v in obj.items() if k in keys and v] + [x for v in obj.values() for x in _keyed(v, keys)]


def object_ids() -> set[str]:
    """Hero objects drawn in engine/objects.mjs."""
    return set(re.findall(r"^  (\w+): (?:o|\(\)) =>", (KIT / "engine/objects.mjs").read_text(), re.M))


def action_ids() -> set[str]:
    """What people can do in an `action` scene (engine/rig.mjs)."""
    return set(re.findall(r"^  (\w+)\(c(?:, run = 0)?\) \{", (KIT / "engine/rig.mjs").read_text(), re.M))


def place_ids() -> set[str]:
    return {"road"} | set(re.findall(r"^  (\w+): `", (KIT / "engine/scenes/set.mjs").read_text(), re.M))


def action_problems(ep: dict[str, Any]) -> list[str]:
    """Mistakes in action scenes, signs and line pops that would render as something odd."""
    probs, does, places = [], action_ids(), place_ids()
    for i, sc in enumerate(ep.get("scenes", [])):
        p = sc.get("params") or {}
        if p.get("sign") and not 1 <= len(str(p["sign"].get("text", ""))) <= 26:
            probs.append(f"scene {i}: sign text must be 1-26 characters")
        if sc.get("type") != "action":
            continue
        actors = p.get("actors") or []
        if not 1 <= len(actors) <= 3:
            probs.append(f"scene {i}: action needs 1-3 actors")
        if p.get("place") and p["place"] not in places:
            probs.append(f"scene {i}: unknown place '{p['place']}' ({', '.join(sorted(places))})")
        for a in actors:
            if a.get("do", "stand") not in does:
                probs.append(f"scene {i}: unknown action '{a.get('do')}' ({', '.join(sorted(does))})")
            for who in filter(None, (a.get("who", "?"), a.get("passenger"))):
                if not (LIB / f"characters/toon-cast/{TOON_DIR.get(who, who)}/heads/heads.json").exists():
                    probs.append(f"scene {i}: '{who}' has no action head (toon-cast/cut_heads.py)")
        if any(a.get("do") == "give" for a in actors) and not any(a.get("do") == "take" for a in actors):
            probs.append(f"scene {i}: 'give' needs a second actor with do: take")
    for ln in ep.get("lines", []):
        if ln.get("pop") and not 1 <= len(str(ln["pop"].get("text", ""))) <= 16:
            probs.append(f"line {ln.get('id')}: pop text must be 1-16 characters")
    return probs


def validate(ep: dict[str, Any]) -> list[str]:
    probs: list[str] = []
    ids = [ln["id"] for ln in ep.get("lines", [])]
    if len(ids) != len(set(ids)):
        probs.append("duplicate line ids")
    known = {c["id"] for c in CAST["main"] + CAST["side"]}
    for ln in ep.get("lines", []):
        for k in ("id", "who", "caption", "voice"):
            if not ln.get(k):
                probs.append(f"line {ln.get('id')} missing '{k}'")
        if ln.get("who") not in known:
            probs.append(f"line {ln.get('id')}: unknown speaker {ln.get('who')}")
        if ep.get("clone_voices", CLONE_DEFAULT) and ln.get("who") in CLONE and LATIN.search(clone_text(ln)):
            probs.append(f"line {ln.get('id')}: {ln['who']}'s cloned voice needs all-Devanagari text; add 'voice_clone' "
                         f"(English words written in Devanagari, e.g. स्कैन, सेकंड)")
        if len(ln.get("caption", "").split()) > 14:
            probs.append(f"line {ln['id']}: caption over 14 words, split it")
        if ln.get("act") and ln["act"] not in ACTS:
            probs.append(f"line {ln['id']}: unknown act '{ln['act']}' (use {', '.join(ACTS)})")
        if ln.get("shot") and ln["shot"] not in ("wide", "auto") and ln["shot"] not in known:
            probs.append(f"line {ln['id']}: shot must be wide, auto or a cast id")
    if ep.get("topic_tag") and len(str(ep["topic_tag"])) > 28:
        probs.append(f"topic_tag '{ep['topic_tag']}' is over 28 characters; keep it to 2-4 words")
    scenes = ep.get("scenes", [])
    if not scenes:
        probs.append("no scenes")
    for i, sc in enumerate(scenes):
        if not (KIT / "engine/scenes" / f"{sc.get('type')}.mjs").exists():
            probs.append(f"scene {i}: unknown type {sc.get('type')}")
        if i and not sc.get("from"):
            probs.append(f"scene {i}: needs 'from'")
        if sc.get("type") == "film" and not re.fullmatch(r"[\w-]+", str((sc.get("params") or {}).get("clip", ""))):
            probs.append(f"scene {i}: a film scene needs params.clip (folder name of the 3D clip)")
        for c in sc.get("cast", []) or []:
            cid = c if isinstance(c, str) else c.get("id")
            if cid not in known:
                probs.append(f"scene {i}: unknown cast {cid}")
    for r in _refs(scenes):
        lid = ref_line(r)
        if lid and lid not in ids:
            probs.append(f"time ref '{r}' points to no line")
    objects = object_ids()
    for key, val in _keyed({"scenes": scenes, "cover": ep.get("cover")}, ("object", "who", "passenger")):
        for v in val if isinstance(val, list) else [val]:
            if key == "object" and v not in objects:
                probs.append(f"object '{v}' not in engine/objects.mjs ({', '.join(sorted(objects))})")
            if key != "object" and v not in TOON_DIR:
                probs.append(f"scene who '{v}' has no toon poses ({', '.join(TOON_DIR)})")
    cover = ep.get("cover")
    if cover and not (KIT / "engine/scenes" / f"{cover.get('type', 'closeup')}.mjs").exists():
        probs.append(f"cover: unknown type {cover.get('type')}")
    neon = {p.stem for p in (LIB / "packs/neon-glass-v1/png").glob("*.png")}
    rw = {p.stem for p in (LIB / "packs/real-world-v1/png").glob("*.png")}
    for ic in _icons(scenes):
        if ic not in neon:
            probs.append(f"icon '{ic}' not in neon-glass-v1 ({', '.join(sorted(neon))})")
    for sc in scenes:
        for pr in (sc.get("params") or {}).get("props", []):
            pack = pr.get("pack", "rw")
            pool = {"neon": neon, "ws": ws_ids()}.get(pack, rw)
            if pr.get("id") not in pool:
                probs.append(f"prop '{pr.get('id')}' not in {dict(neon='neon-glass-v1', ws='world-space-v1').get(pack, 'real-world-v1')}"
                             f" ({', '.join(sorted(pool))})")
    probs += action_problems(ep)
    words = sum(len(ln.get("caption", "").split()) for ln in ep.get("lines", []))
    if words > 150:
        probs.append(f"{words} words is too many for {MAX_SECONDS:.0f} s; cut lines")
    return probs


# ------------------------------------------------------------------ voice
def clone_text(ln: dict[str, Any]) -> str:
    return re.sub(r"\s*\.\.\.\s*", ", ", ln.get("voice_clone") or ln.get("voice", "")).strip(", ")


def clone_ref(ln: dict[str, Any]) -> tuple[str, str]:
    """(reference wav, transcript) for a cloned line: the per-act clip when the user recorded one, else the default."""
    act = ln.get("act")
    if act:
        d = CLONE_ACTS_DIR.format(who=ln["who"])
        if (JACK / d / f"{act}.wav").exists() and (JACK / d / f"{act}.txt").exists():
            return f"{d}/{act}.wav", f"{d}/{act}.txt"
    return CLONE[ln["who"]]


def f5_python() -> str | None:
    cand = os.environ.get("JACK_F5_PYTHON") or str(Path.home() / "f5env/bin/python")
    return cand if Path(cand).exists() else None


def clone_takes(vdir: Path, lines: list[dict[str, Any]], takes: int,
                speed: float = CLONE_SPEED) -> tuple[dict[str, list[Path]], str]:
    """Voice the Harsh/Anu lines with IndicF5 in one model load. Returns ({line id: take paths}, problem or "")."""
    py = f5_python()
    if not lines:
        return {}, ""
    if py is None:
        return {}, "IndicF5 venv not found (set JACK_F5_PYTHON or install ~/f5env, see jack/voice/indicf5-handoff.md)"
    jobs, out = [], {}
    for ln in lines:
        wav, txt = clone_ref(ln)
        paths = [vdir / f".{ln['id']}_clone{k}.wav" for k in range(takes)]
        out[ln["id"]] = paths
        sp = speed + (.05 if ln.get("act") in ("angry", "excited", "scared") else 0)
        for k, p in enumerate(paths):   # take 2 a touch slower: short lines are the clone's weak spot
            jobs.append({"text": clone_text(ln), "ref_wav": str(JACK / wav), "ref_text": (JACK / txt).read_text().strip(),
                         "out": str(p), "speed": round(sp - .05*k, 2)})
    jf = vdir / ".clone_jobs.json"
    jf.write_text(json.dumps(jobs, ensure_ascii=False))
    r = subprocess.run([py, str(KIT / "clone_tts.py"), str(jf)], capture_output=True, text=True)
    sys.stdout.write(r.stdout)
    have = {k: [p for p in v if p.exists()] for k, v in out.items()}
    have = {k: v for k, v in have.items() if v}
    problem = "" if r.returncode == 0 else f"IndicF5 exit {r.returncode}: {r.stderr.strip()[-300:]}"
    return have, problem


def split_phrases(text: str) -> list[str]:
    parts = re.findall(r"[^,।!?…]+(?:\.\.\.|[,।!?…])*", text.replace("...", "…"))
    parts = [p.strip().replace("…", "...") for p in parts if p.strip()]
    out: list[str] = []
    buf = ""
    for i, p in enumerate(parts):
        buf = (buf + " " + p).strip()
        if len(buf.split()) >= 3 or i == len(parts) - 1:
            out.append(buf)
            buf = ""
    if len(out) > 1 and len(out[-1].split()) < 2:
        tail = out.pop()
        out[-1] += " " + tail
    return out or [text]


def pause_after(ph: str) -> float:
    if ph.endswith("..."):
        return .38
    if ph[-1:] in "।!?":
        return .26
    if ph[-1:] == ",":
        return .12
    return .14


def sarvam_tts(text: str, v: dict[str, Any], temperature: float, pace: float) -> bytes:
    body = {"text": text, "target_language_code": v.get("target_language_code", "hi-IN"), "speaker": v["speaker"],
            "model": v.get("model", "bulbul:v3"), "pace": round(pace, 3), "temperature": temperature, "speech_sample_rate": SR}
    key = os.environ.get("SARVAM_API_KEY", "dummy")  # the cloud proxy injects the real key
    req = urllib.request.Request("https://api.sarvam.ai/text-to-speech", data=json.dumps(body).encode(),
                                 headers={"api-subscription-key": key, "Content-Type": "application/json"})
    last: Exception | None = None
    for attempt in range(3):
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                return base64.b64decode(json.load(r)["audios"][0])
        except (urllib.error.URLError, TimeoutError, KeyError) as exc:
            last = exc
            time.sleep(2*(attempt + 1))
    raise KitError("tts_failed", f"Sarvam failed for '{text[:40]}': {last}", True, "re-run the voice stage")


def edge_tts(text: str, who: str, out: Path) -> bool:
    """Fallback 2: Edge TTS (if installed). Returns False when unavailable."""
    if not shutil.which("edge-tts"):
        return False
    female = who in ("anu", "riya", "aditi", "moudi", "neelu")
    voice = "hi-IN-SwaraNeural" if female else "hi-IN-MadhurNeural"
    mp3 = out.with_suffix(".mp3")
    r = subprocess.run(["edge-tts", "--voice", voice, "--text", text, "--write-media", str(mp3)], capture_output=True)
    if r.returncode != 0:
        return False
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(mp3), "-ar", str(SR), "-ac", "1", str(out)], check=True)
    mp3.unlink(missing_ok=True)
    return True


class Scorer:
    """Optional Whisper check: picks the take whose transcript matches the text best."""

    def __init__(self) -> None:
        self.model: Any = None
        try:
            from faster_whisper import WhisperModel  # type: ignore
            self.model = WhisperModel("deepdml/faster-whisper-large-v3-turbo-ct2", device="cpu", compute_type="int8")
        except Exception:  # noqa: BLE001 - scoring is optional
            self.model = None

    def score(self, audio: Any, text: str) -> float:
        if self.model is None:
            return 0.0
        from scipy.signal import resample_poly
        x = resample_poly(audio, 16000, SR).astype("float32")
        hyp = "".join(s.text for s in self.model.transcribe(x, language="hi", beam_size=3)[0])
        norm = lambda s: "".join(ch for ch in s if ch.isalnum())  # noqa: E731
        return difflib.SequenceMatcher(None, norm(text), norm(hyp)).ratio()


def trim(a: Any) -> Any:
    import numpy as np
    nz = np.where(np.abs(a) > 0.015)[0]
    return a[max(0, nz[0] - 240): nz[-1] + 480] if len(nz) else a


def tighten(a: Any, sr: int, max_pause: float = .18, window_ms: float = 20, threshold: float = .018) -> Any:
    """Shorten pauses inside a line to at most `max_pause` s. Same energy method as the studio's Auto Edit
    (apps/web/src/app/editor/silenceDetection.ts: 20 ms RMS windows, threshold .018, speech padding kept)."""
    import numpy as np
    w = max(1, int(sr*window_ms/1000))
    n = len(a)//w
    if n < 3:
        return a
    rms = np.sqrt(np.mean(a[:n*w].reshape(n, w)**2, axis=1))
    quiet = rms < threshold*max(1.0, float(np.percentile(rms, 95))/.25)
    keep = np.ones(len(a), bool)
    i = 0
    while i < n:
        if quiet[i]:
            j = i
            while j < n and quiet[j]:
                j += 1
            if 0 < i and j < n and (j - i)*w > max_pause*sr:
                pad = int(max_pause*sr/2)
                keep[i*w + pad: j*w - pad] = False
            i = j
        else:
            i += 1
    return a[keep]


def stage_voice(run: Path, ep: dict[str, Any], dummy: bool) -> None:
    import io

    import numpy as np
    import soundfile as sf
    vdir = run / "composition/voice"
    vdir.mkdir(parents=True, exist_ok=True)
    takes = int(ep.get("voice_takes", 2))
    scorer = Scorer() if takes > 1 and not dummy else None
    energy = float(ep.get("voice_energy", 1.0))   # pace multiplier; 1.06 read too fast (QA 3.7 words/s, 29 Nov)
    use_clone = bool(ep.get("clone_voices", CLONE_DEFAULT)) and not dummy
    # "energetic" (user, 4 Dec 2026): hotter Sarvam takes, best take by liveliness among clear ones, then
    # jack/kit/voice_energy.py widens intonation, brightens and compresses each line. "classic" = old behaviour.
    energetic = ep.get("voice_style", VOICE_STYLE) == "energetic" and not dummy
    natural = ep.get("voice_style", VOICE_STYLE) == "natural" and not dummy
    from voice_energy import CLEAR, NATURAL_ACTS, NATURAL_PAUSE, NATURAL_WPS, energize, energy_score, natural_pauses, natural_score, soften, words_per_second   # jack/kit (make.py's own folder is on sys.path)
    if energetic or natural:
        takes = int(ep.get("voice_takes", 3))
        scorer = scorer or (Scorer() if takes > 1 else None)

    def pick(cands: list[tuple[float, Any]], act: str | None = None) -> Any:
        """cands = [(whisper match, audio)]. Classic: best match. Energetic: liveliest take that is clear.
        Calm/timid acting lines take the clearest take (liveliest would fight the act)."""
        if not energetic or ACTS.get(act or "", {}).get("pick") == "clear":
            return max(cands, key=lambda c: c[0])[1]
        clear = [c for c in cands if c[0] >= .85 or scorer is None or scorer.model is None]
        pool = clear or [max(cands, key=lambda c: c[0])]
        return max(pool, key=lambda c: energy_score(c[1], SR))[1]

    def polish(a: Any, who: str, text: str, act: str | None = None) -> Any:
        """Natural: light clean-up only. Energetic: energize the chosen take, but never at the cost of clarity. `act` = acting style."""
        if natural:
            return soften(a, SR, act)
        if not energetic:
            return a
        scale = float(ACTS.get(act or "", {}).get("pause", 1.0))
        # real breath at , ! ? ... instead of one-go reading (user, 4 Dec); heated acts keep only the "..." beat
        a = natural_pauses(a, SR, text, max_other=.14 if scale >= 1 else .1, scale=scale)
        y = energize(a, SR, who, act=act)
        if scorer is not None and scorer.model is not None:
            base = scorer.score(a, text)
            if scorer.score(y, text) < base - .08:
                y = energize(a, SR, who, strength=.5, act=act)
                if scorer.score(y, text) < base - .08:
                    y = energize(a, SR, who, strength=0, act=act)   # EQ + compression only
        return y

    def key_for(ln: dict[str, Any], engine: str) -> dict[str, Any]:
        k = {"voice": ln["voice"], "who": ln["who"], "dummy": dummy, "energy": energy, "engine": engine}
        if ln.get("act"):
            k["act"] = ln["act"]
            if engine == "clone":
                k["ref"] = clone_ref(ln)[0]
        if energetic or natural:
            k["style"] = "energetic" if energetic else "natural"
            k["speaker"] = voice_for(ln["who"], ep) if engine != "clone" else None
        if engine == "clone":
            k["voice_clone"] = clone_text(ln)
        return k

    def fresh(ln: dict[str, Any], engine: str) -> bool:
        out, meta = vdir / f"{ln['id']}.wav", vdir / f"{ln['id']}.json"
        return out.exists() and meta.exists() and json.loads(meta.read_text()) == key_for(ln, engine)

    engines_p = vdir / "engines.json"
    engines: dict[str, Any] = json.loads(engines_p.read_text()) if engines_p.exists() else {}
    todo = [ln for ln in ep["lines"] if use_clone and ln["who"] in CLONE and not fresh(ln, "clone")]
    # IndicF5 is slow on CPU (~18x real time): clone lines keep 2 takes even when Sarvam lines get 3
    clone_n = min(takes, int(ep.get("clone_takes", 2)))
    cloned, clone_problem = clone_takes(vdir, todo, clone_n, CLONE_SPEED + (.05 if energetic else 0))
    if clone_problem:
        print("WARNING clone voice fallback to Sarvam:", clone_problem, flush=True)
    for ln in ep["lines"]:
        out, meta = vdir / f"{ln['id']}.wav", vdir / f"{ln['id']}.json"
        if ln["id"] in cloned:
            cands_c: list[tuple[float, Any]] = []
            for p in cloned[ln["id"]]:
                a, _ = sf.read(p, dtype="float32")
                a = tighten(trim(a.mean(1) if a.ndim > 1 else a), SR)
                cands_c.append((scorer.score(a, clone_text(ln)) if scorer else 0.0, a))
                p.unlink()
            best_a = pick(cands_c, ln.get("act"))
            sf.write(out, polish(best_a, ln["who"], ln.get("voice_clone") or ln["voice"], ln.get("act")), SR)
            meta.write_text(json.dumps(key_for(ln, "clone"), ensure_ascii=False))
            engines[ln["id"]] = {"who": ln["who"], "engine": "clone"}
            print("voiced (clone)", ln["id"], flush=True)
            continue
        want_clone = use_clone and ln["who"] in CLONE
        if want_clone and fresh(ln, "clone"):
            continue
        key = key_for(ln, "sarvam")
        if out.exists() and meta.exists() and json.loads(meta.read_text()) == key and not want_clone:
            continue                     # same line, same speaker, same kind: reuse (never reuse a placeholder)
        if dummy:
            sf.write(out, np.zeros(int(SR*max(.6, len(ln["caption"].split())*.32)), np.float32), SR)
            meta.write_text(json.dumps(key, ensure_ascii=False))
            continue
        v = voice_for(ln["who"], ep)
        # Whole-line takes (Sarvam is clearer on full lines than on short phrases); "..." becomes a comma so the
        # model does not leave dead air, then long pauses inside the line are tightened like the studio's Auto Edit.
        text = re.sub(r"\s*\.\.\.\s*", ", ", ln["voice"]).strip(", ")
        cands: list[tuple[float, Any]] = []
        if natural:
            f_act, temp_act, _ = NATURAL_ACTS.get(ln.get("act") or "", (1.0, .75, 0.0))
            pace = min(v.get("pace", 1.0), 1.0)*energy*f_act
            for k in range(takes + 3):                       # + up to 3 more when no take is both clear and easy to follow
                try:
                    a, sr = sf.read(io.BytesIO(sarvam_tts(text, v, max(.6, temp_act - .08*(k % 3)), pace)), dtype="float32")
                except KitError:
                    if cands:
                        break
                    raise
                a = tighten(trim(a.mean(1) if a.ndim > 1 else a), SR, max_pause=NATURAL_PAUSE)
                cands.append((scorer.score(a, text) if scorer else 0.0, a))
                wps = words_per_second(a, SR, text)
                lo, hi = NATURAL_WPS
                if k + 1 >= takes and any((c[0] >= CLEAR or scorer is None or scorer.model is None) and lo <= words_per_second(c[1], SR, text) <= hi for c in cands):
                    break
                pace = min(1.12, max(.8, pace*(1 if lo <= wps <= hi else (lo + hi)/2/wps)))
            best_a = max(cands, key=lambda c: natural_score(c[1], SR, text, c[0]))[1]
            sf.write(out, polish(best_a, ln["who"], ln["voice"], ln.get("act")), SR)
            meta.write_text(json.dumps(key, ensure_ascii=False))
            engines[ln["id"]] = {"who": ln["who"], "engine": "sarvam-fallback" if want_clone else "sarvam", "words_per_s": round(words_per_second(best_a, SR, text), 2),
                                 **({"why": clone_problem or "clone take missing"} if want_clone else {})}
            print("voiced", ln["id"], engines[ln["id"]]["words_per_s"], "words/s", flush=True)
            continue
        temps = [1.0, .9, .95, 1.0] if energetic else [.9, .75, 1.0]
        for k, temp in enumerate(temps[:takes]):
            try:
                act_pace = float(ACTS.get(ln.get("act") or "", {}).get("pace", 1.0))
                pace = v.get("pace", 1.0)*energy*act_pace
                if ln["who"] in SPEED_CAP and "pace" not in ep.get("voices", {}).get(ln["who"], {}):
                    pace = min(pace, v.get("pace", 1.0))   # acts never speed Bit up (user 5 Dec: too fast)
                raw = sarvam_tts(text, v, temp, pace*(1 - .02*k))
                a, sr = sf.read(io.BytesIO(raw), dtype="float32")
            except KitError:
                tmp = vdir / f".{ln['id']}_fallback.wav"
                if not edge_tts(text, ln["who"], tmp):
                    raise
                a, sr = sf.read(tmp, dtype="float32")
                tmp.unlink()
            a = a.mean(1) if a.ndim > 1 else a
            a = tighten(trim(a), SR)
            s = scorer.score(a, text) if scorer else 0.0
            cands.append((s, a))
            if not energetic and (scorer is None or s >= .93):
                break
        best_a = pick(cands, ln.get("act"))
        sf.write(out, polish(best_a, ln["who"], ln["voice"], ln.get("act")), SR)
        meta.write_text(json.dumps(key, ensure_ascii=False))
        engines[ln["id"]] = {"who": ln["who"], "engine": "sarvam-fallback" if want_clone else "sarvam",
                             **({"why": clone_problem or "clone take missing"} if want_clone else {})}
        print("voiced", ln["id"], flush=True)
    engines_p.write_text(json.dumps(engines, ensure_ascii=False, indent=1))


# ------------------------------------------------------------------ timeline
def default_gap(prev: dict[str, Any] | None, ln: dict[str, Any]) -> float:
    # Minimum dead air (user, 9 Dec 2026: "keep pauses minimum"): the next speaker jumps in.
    if prev is None:
        return .2
    g = .18 if prev["who"] != ln["who"] else .12
    if ln.get("act") in ("angry", "excited", "sarcastic", "scared") and prev.get("act") in ("angry", "excited", "sarcastic", "scared"):
        g = .08          # heated back-and-forth (reference reel has almost no dead air)
    if prev["caption"].rstrip().endswith("?"):
        g += .05
    if ln.get("beat") in ("reveal", "aha", "twist", "scene_change"):
        g += .2
    if prev.get("beat") == "tip":
        g += 1.0          # the takeaway card stays readable before the next line starts
    return g


def stage_timeline(run: Path, ep: dict[str, Any]) -> dict[str, Any]:
    import numpy as np
    import soundfile as sf
    comp = run / "composition"
    t, prev = 0.0, None
    lines, clips = [], []
    for ln in ep["lines"]:
        t += float(ln.get("gap", default_gap(prev, ln)))
        a, sr = sf.read(comp / "voice" / f"{ln['id']}.wav", dtype="float32")
        a = a.mean(1) if a.ndim > 1 else a
        if sr != SR:
            raise KitError("bad_sample_rate", f"{ln['id']}.wav is {sr} Hz", False, "re-voice the line")
        lines.append({"id": ln["id"], "who": ln["who"], "caption": ln["caption"], "voice": ln["voice"],
                      "start": round(t, 3), "end": round(t + len(a)/SR, 3),
                      **{k: ln[k] for k in ("beat", "sfx") if ln.get(k)}})
        clips.append((ln["who"], t, a))
        t += len(a)/SR
        prev = ln
    outro = round(t + .35, 3)
    dur = round(outro + float(ep.get("outro_seconds", OUTRO)), 3)
    n = int(dur*FPS) + 1
    who_all = sorted({c[0] for c in clips})
    envs = {w: [0.0]*n for w in who_all}
    out = np.zeros(int(dur*SR) + SR, np.float32)
    hop = SR//FPS
    for who, st, a in clips:
        i0 = int(st*SR)
        out[i0:i0 + len(a)] += a
        for k in range(len(a)//hop):
            r = float(np.sqrt(np.mean(a[k*hop:(k + 1)*hop]**2)))
            f = int(st*FPS) + k
            if f < n:
                envs[who][f] = round(min(1.0, r*7), 3)
        if not a.any():  # dummy voice: fake mouth movement
            for f in range(int(st*FPS), min(n, int((st + len(a)/SR)*FPS))):
                envs[who][f] = round(.5 + .5*float(np.sin(f*1.9)), 3)
    tl = {"fps": FPS, "duration": dur, "outro": outro, "lines": lines, "env": envs}
    comp.mkdir(parents=True, exist_ok=True)
    (comp / "timeline.json").write_text(json.dumps(tl, ensure_ascii=False))
    sf.write(comp / "narration.wav", out[:int(dur*SR)], SR)
    words = sum(len(ln["caption"].split()) for ln in ep["lines"])
    print(f"timeline: {dur:.1f}s, {words} words, {words/max(1, t):.2f} words/s")
    recent = recent_use(run)
    for w in pacing_warnings(ep, lines, dur) + variety_warnings(ep, recent) + action_warnings(ep):
        print(f"WARNING: {w}")
    if dur > MAX_SECONDS + 2:
        raise KitError("too_long", f"video is {dur:.1f}s (limit {MAX_SECONDS:.0f}s)", True,
                       "cut or shorten lines in episode.json, then re-run from timeline")
    return tl


def spoken_warnings(ep: dict[str, Any]) -> list[str]:
    """Lines that will sound read out rather than spoken: long stretches with no pause mark, very long lines,
    bookish Hindi. Warnings only (the autopilot fixes them before voicing)."""
    out = []
    for ln in ep.get("lines", []):
        v = ln.get("voice", "")
        words = v.split()
        if len(words) > 14:
            out.append(f"{ln['id']}: {len(words)} words in one line; split it in two or cut (people speak in short bursts)")
        for chunk in re.split(r"[,।.!?…]|\.\.\.", v):
            if len(chunk.split()) > 8:
                out.append(f"{ln['id']}: '{chunk.strip()[:40]}' runs {len(chunk.split())} words without a pause; add a comma, ! or ?")
        for w, say in BOOKISH.items():
            if w in v or w in ln.get("voice_clone", ""):
                out.append(f"{ln['id']}: bookish '{w}', say '{say}'")
    return out


PEOPLE_SCENES = ("set", "street", "room", "action")


def is_film(ep: dict[str, Any]) -> bool:
    """A 3D video (user, 30 Dec 2026: "from now on, videos should be of this 3D type"): most scenes are Blender clips."""
    types = [sc.get("type") for sc in ep.get("scenes", []) if sc.get("type") != "endcard"]
    return types.count("film")*2 > len(types)


def film_dir(run: Path) -> Path:
    """Frames of the 3D clips, on the local disk (the project folder is a slow network mount)."""
    return Path(os.environ.get("JACK_FILM_HOME", str(Path.home() / "jack-film"))) / run.name


def film_seconds(ep: dict[str, Any], tl: dict[str, Any]) -> dict[str, float]:
    """Seconds of picture each 3D clip must cover: scene length + the crossfade into the next scene."""
    need: dict[str, float] = {}
    for t0, t1, sc in scene_windows(ep, tl):
        if sc["type"] == "film":
            p = sc["params"]
            need[p["clip"]] = max(need.get(p["clip"], 0), round(min(t1 + .35, tl["duration"]) - t0 + float(p.get("offset", 0)), 3))
    return need


def film_problems(run: Path, ep: dict[str, Any], tl: dict[str, Any]) -> list[str]:
    """film_dir(run)/film.json = {"fps": 24, "clips": {"s01": {"frames": 96}}} and film_dir(run)/<clip>/00000.jpg ... must cover every scene."""
    need = film_seconds(ep, tl)
    if not need:
        return []
    meta_p = film_dir(run) / "film.json"
    if not meta_p.exists():
        return ["film.json is missing: render the 3D clips first"]
    meta = json.loads(meta_p.read_text())
    out = []
    for clip, secs in need.items():
        want, have = int(meta.get("clips", {}).get(clip, {}).get("frames", 0)), {p.name for p in (film_dir(run) / clip).glob("*.jpg")}
        missing = [k for k in range(want) if f"{k:05d}.jpg" not in have]
        if missing or not want:
            out.append(f"3D clip {clip}: {len(missing) or 'all'} frames not rendered")
        elif want/meta["fps"] < secs - .25:       # up to .25 s of held frame inside the crossfade is invisible
            out.append(f"3D clip {clip} is {want/meta['fps']:.1f}s but its scene needs {secs:.1f}s (re-render after a timeline change)")
    return out


def hook_warnings(ep: dict[str, Any]) -> list[str]:
    """Reference-reel rules (user approved 5 Dec 2026): pinned topic tag, acted lines, 3+ characters, 2+ places."""
    out = []
    speakers = {ln.get("who") for ln in ep.get("lines", [])}
    if len(speakers) < 3:
        out.append(f"only {len(speakers)} speaking characters; bring in a third (Anu or a side character) - user, 5 Dec 2026")
    places = {(sc.get("type"), (sc.get("params") or {}).get("place", "")) for sc in ep.get("scenes", [])
              if sc.get("type") in PEOPLE_SCENES}
    if len(places) < 2 and not is_film(ep):
        out.append("all people scenes are in one place; use 2+ locations (street, shop, tapri, home, office, atm, park, room)")
    if not ep.get("topic_tag"):
        out.append("no topic_tag: pin a 2-4 word topic title for the whole video (e.g. 'ATM Fail ❌ Paisa Safe ✅')")
    if not any(ln.get("act") for ln in ep.get("lines", [])):
        out.append("no line has an 'act': mark the argument/comedy lines angry, excited, sarcastic, scared, timid or calm")
    if not any(sc.get("type") in ("space", "worldmap") or (sc.get("params") or {}).get("map") for sc in ep.get("scenes", [])):
        out.append("no map scene: every video has one, viewers like it most (space = India map/globe/satellites to a city, "
                   "worldmap = route between places) - user, 27 Dec 2026: use the map always")
    return out


def pacing_warnings(ep: dict[str, Any], lines: list[dict[str, Any]], dur: float) -> list[str]:
    """Learnings-based pacing checks (see LEARNINGS.md); never block a render."""
    out = spoken_warnings(ep) + hook_warnings(ep)
    if dur > TARGET_SECONDS:
        out.append(f"video is {dur:.1f}s; learnings target is 30-{TARGET_SECONDS:.0f}s (viewers leave early), cut a line")
    for ln in lines:
        wps = len(str(ln.get("voice", "")).split())/max(.2, float(ln["end"]) - float(ln["start"]))
        if wps > 3.5:
            out.append(f"{ln['id']}: {wps:.1f} words/s is hard to follow (aim for 2.6-3.25); shorten the line or voice it again")
    beats = {ln["id"]: ln.get("beat") for ln in ep.get("lines", [])}
    starts = [float(ln["start"]) for ln in lines if beats.get(ln.get("id")) in PAYOFF_BEATS]
    if not starts or min(starts) > PAYOFF_BY_S:
        first = f"{min(starts):.1f}s" if starts else "never"
        out.append(f"first payoff beat ({'/'.join(PAYOFF_BEATS)}) starts at {first}; land a twist, joke or reveal by {PAYOFF_BY_S:.0f}s")
    return out


def resolve(ref: Any, tl: dict[str, Any]) -> float:
    if isinstance(ref, (int, float)):
        return float(ref)
    if ref in (None, "outro"):
        return float(tl["outro"]) if ref == "outro" else 0.0
    m = re.match(r"^([^@:]+)(?:@([\d.]+)|:(end))?$", str(ref))
    L = {x["id"]: x for x in tl["lines"]}
    if not m or m.group(1) not in L:
        return 0.0
    ln = L[m.group(1)]
    if m.group(3):
        return float(ln["end"])
    return ln["start"] + (ln["end"] - ln["start"])*float(m.group(2)) if m.group(2) else float(ln["start"])


def scene_windows(ep: dict[str, Any], tl: dict[str, Any]) -> list[tuple[float, float, dict[str, Any]]]:
    t0s = [0.0 if i == 0 else max(0.0, resolve(sc["from"], tl) - float(sc.get("lead", .3))) for i, sc in enumerate(ep["scenes"])]
    return [(t0s[i], t0s[i + 1] if i + 1 < len(t0s) else tl["duration"], sc) for i, sc in enumerate(ep["scenes"])]


# ------------------------------------------------------------------ variety
STAPLES = {"set", "endcard", "steps", "action", "space", "worldmap"}            # every video may use these
STYLE_SCENES = {"closeup", "evidence", "moneytrail", "cutaway", "rail", "restore", "callsplit", "crowd", "number",
                "machine", "versus", "phone", "street", "room"}


def recent_use(run: Path, last: int = 7) -> dict[str, Any]:
    """What the last videos next to this run already used: {"runs": [[scene types]...] newest first, "scenes": {type: n},
    "sfx": {id: n}}. Runs sit side by side in a runs/ folder named by date."""
    out: dict[str, Any] = {"runs": [], "scenes": {}, "sfx": {}, "actions": {}}
    older = [p for p in sorted(run.parent.iterdir(), reverse=True) if p.name < run.name and (p / "episode.json").exists()] \
        if run.parent.name == "runs" and run.parent.is_dir() else []
    for p in older[:last]:
        try:
            scenes = json.loads((p / "episode.json").read_text())["scenes"]
            types = [s["type"] for s in scenes]
            does = {a.get("do", "stand") for s in scenes if s["type"] == "action" for a in s["params"]["actors"]}
            cues = p / "composition/cues.json"
            sfx = {c["id"] for c in json.loads(cues.read_text())} if cues.exists() else set()
        except (ValueError, KeyError, TypeError, OSError):
            continue
        out["runs"].append(types)
        for k in set(types):
            out["scenes"][k] = out["scenes"].get(k, 0) + 1
        for k in does:
            out["actions"][k] = out["actions"].get(k, 0) + 1
        for k in sfx:
            out["sfx"][k] = out["sfx"].get(k, 0) + 1
    return out


TEXT_SCREENS = {"phone", "steps", "versus", "machine", "tip", "title"}   # the viewer reads instead of watching


def action_warnings(ep: dict[str, Any]) -> list[str]:
    """User, 27 Dec 2026: "we are explaining more in a chat format ... our characters should be doing something like in a real
    world so people can visualize that instead of reading text"."""
    out = []
    scenes = ep.get("scenes", [])
    if is_film(ep):
        return []                                # 3D people act in the clip itself
    acts = [sc for sc in scenes if sc.get("type") == "action"]
    does = {a.get("do", "stand") for sc in acts for a in (sc.get("params") or {}).get("actors", [])} - {"stand", "take"}
    if len(acts) < 3 or len(does) < 3:
        out.append(f"{len(acts)} action scenes with {len(does)} different actions; use 3+ scenes and 3+ actions "
                   f"({', '.join(sorted(action_ids() - {'stand', 'take'}))}): show people doing it, not standing and talking")
    text = [sc["type"] for sc in scenes if sc.get("type") in TEXT_SCREENS]
    if len(text) > 2:
        out.append(f"{len(text)} text screens ({', '.join(text)}); keep 2 at most and act out the rest")
    if sum((sc.get("params") or {}).get("app") == "chat" for sc in scenes):
        out.append("a chat screen explains the story; use it only when the chat itself is the evidence, else act it out")
    if sum(sc.get("type") == "set" for sc in scenes) > 1:
        out.append("more than one 'set' scene (people only stand there); make it an 'action' scene")
    if not any(ln.get("pop") for ln in ep.get("lines", [])):
        out.append('no animated word: add "pop": {"text": "NAKLI!", "style": "stamp"} to 1-3 key lines')
    return out


def variety_warnings(ep: dict[str, Any], recent: dict[str, Any]) -> list[str]:
    """User, 26 Dec 2026: "we are usually using few selected animations only". Nine videos in a row had the same
    people -> phone -> map -> machine -> people -> steps order."""
    out = []
    types = [s["type"] for s in ep.get("scenes", [])]
    runs = recent["runs"]
    if runs and not is_film(ep):
        last3 = {k for r in runs[:3] for k in r}
        fresh = (set(types) & STYLE_SCENES) - last3
        idle = sorted(STYLE_SCENES - last3)
        if len(fresh) < 2:
            out.append(f"only {len(fresh)} scene types the last 3 videos did not use; use 2+ (not seen lately: {', '.join(idle)})")
        if any(types == r for r in runs):
            out.append("same scene order as a recent video; change the order or the scene types")
        if types and types[0] == runs[0][0]:
            out.append(f"opens with a '{types[0]}' scene like the last video; open differently (closeup, callsplit, street, room, restore)")
    trans = [s.get("transition", "fade") for s in ep.get("scenes", [])[1:] if s["type"] != "endcard"]
    if not is_film(ep) and len(trans) >= 4 and len(set(trans)) < 3:
        out.append("fewer than 3 kinds of transition; mix wipe, iris, whip, drop, spin, split, slide, up, zoom, flash")
    if not ep.get("cover"):
        out.append("no 'cover': add a designed cover (one big face + the key object + the amount), not a frame of people in a row")
    lines = " ".join(ln.get("caption", "") for ln in ep.get("lines", [])).lower()
    if not re.search(r"\b(bhej|bhejo|bhej do|share|forward)\b", lines):
        out.append("no spoken share ask: one line that names who to send it to and why (\"Papa ko abhi bhejo, agla QR unhe aayega\")")
    return out


def _dig(obj: Any, path: str) -> Any:
    for k in path.split("."):
        if isinstance(obj, list):
            obj = obj[int(k)] if int(k) < len(obj) else None
        elif isinstance(obj, dict):
            obj = obj.get(k)
        else:
            return None
    return obj


def add_moment_sfx(beats: list[dict[str, Any]], ep: dict[str, Any], tl: dict[str, Any], gap: float = .55, per_scene: int = 2) -> list[dict[str, Any]]:
    """Add the sounds of what happens on screen (a pin, a stamp, notes counting) where no asked-for sound is near."""
    out = list(beats)
    for t0, t1, sc in scene_windows(ep, tl):
        n = 0
        for path, sfx in MOMENT_SFX.get(sc["type"], []):
            ref = _dig(sc.get("params") or {}, path)
            if ref is None or isinstance(ref, dict) or n >= per_scene:
                continue
            t = round(resolve(ref, tl), 3)
            if t0 <= t < t1 and not any(b.get("sfx") and abs(b["t"] - t) < gap for b in out):
                out.append({"t": t, "beat": "accent", "sfx": sfx})
                n += 1
    return out


# ------------------------------------------------------------------ mix
def stage_mix(run: Path, ep: dict[str, Any], tl: dict[str, Any]) -> None:
    import numpy as np
    import soundfile as sf
    from scipy.signal import butter, fftconvolve, lfilter, resample_poly
    comp = run / "composition"
    msr = 48000
    rng = np.random.default_rng(7)
    D = tl["duration"]
    N = int(D*msr)
    # 1. beats -> SFX cues with the library picker (semantic, rate-limited, accents only in pauses)
    beats: list[dict[str, Any]] = []
    first = ep["scenes"][0]
    opener = scene_sfx(first)
    if opener and opener != "none" and not ep["lines"][0].get("sfx"):   # a slam, a ringing phone: the first second needs a sound
        beats.append({"t": .25, "beat": "accent", "sfx": opener})
    line_fx = [resolve(ln["id"], tl) for ln in ep["lines"] if ln.get("sfx")]
    for t0, _, sc in scene_windows(ep, tl)[1:]:
        # every cut gets a transition sound unless the scene sets its own ("sfx": "none" to keep it silent);
        # the picker drops unforced accents near speech, which left cuts silent (QA sfx_no_accent, 29 Nov)
        fx_id = scene_sfx(sc) or TRANSITION_SFX.get(sc.get("transition", ""), "short_whoosh")
        beats.append({"t": round(t0, 3), "beat": "scene_change",
                      **({"sfx": fx_id} if fx_id != "none" and not any(0 <= t - t0 < .55 for t in line_fx) else {})})   # a line's own sound wins
    L = {x["id"]: x for x in tl["lines"]}
    for ln in ep["lines"]:
        b: dict[str, Any] = {"t": L[ln["id"]]["start"], "beat": ln.get("beat", ""), "mood": ln.get("mood", ""),
                             "text": ln["caption"]}
        if ln.get("sfx"):
            b["sfx"] = ln["sfx"]
        if not ln.get("beat") and not ln.get("sfx"):
            b["skip"] = True
        beats.append(b)
    for cue in ep.get("sfx", []):
        beats.append({"t": round(resolve(cue["at"], tl), 3), "beat": cue.get("beat", "accent"), "sfx": cue.get("sfx"),
                      **({"gain": cue["gain"]} if "gain" in cue else {})})
    beats = add_moment_sfx(beats, ep, tl)
    beats = [b for b in beats if not b.get("skip")]
    (comp / "recent_sfx.json").write_text(json.dumps(recent_use(run)["sfx"]))
    (comp / "beats.json").write_text(json.dumps(sorted(beats, key=lambda b: b["t"]), ensure_ascii=False, indent=1))
    (comp / "alignment.json").write_text(json.dumps([{"start": x["start"], "end": x["end"]} for x in tl["lines"]]))
    subprocess.run([sys.executable, "-I", str(LIB / "sfx/sfx_pick.py"), str(comp / "beats.json"), "--speech",
                    str(comp / "alignment.json"), "--out", str(comp / "cues.json"), "--recent", str(comp / "recent_sfx.json")], check=True, capture_output=True)
    cues = json.loads((comp / "cues.json").read_text())
    cues = cues.get("cues", cues) if isinstance(cues, dict) else cues
    fx = np.zeros(N + 10*msr)
    for c in cues:
        f = Path(c.get("file") or LIB / "sfx/wav" / f"{c['id']}.wav")
        if not f.exists():
            continue
        a, sr = sf.read(f, dtype="float32")
        a = a.mean(1) if a.ndim > 1 else a
        if sr != msr:
            a = resample_poly(a, msr, sr)
        i = int(max(0, c["t"])*msr)
        fx[i:i + len(a)] += a[:len(fx) - i]*float(c.get("gain", .3))

    # 2. music bed: chord pads + soft pulse, one section per scene mood
    def tone(f: float, n: int) -> Any:
        return np.sin(2*np.pi*f*np.arange(n)/msr)

    def pad(freqs: list[float], n: int) -> Any:
        return sum(np.sin(2*np.pi*f*np.arange(n)/msr + k) + .3*np.sin(4*np.pi*f*np.arange(n)/msr)
                   for k, f in enumerate(freqs))/len(freqs)

    chords = {"tense": [110, 130.8, 164.8], "wonder": [130.8, 164.8, 196, 246.9], "play": [146.8, 185, 220, 277.2],
              "win": [174.6, 220, 261.6, 329.6]}
    beat = 60/96
    mus = np.zeros(N)
    for a0, b0, sc in scene_windows(ep, tl):
        mood = sc.get("mood") or SCENE_MOOD.get(sc["type"], "play")
        i0, i1 = int(a0*msr), min(N, int(b0*msr))
        n = i1 - i0
        if n <= 0:
            continue
        x = pad(chords.get(mood, chords["play"]), n)*.5
        if mood != "wonder":
            k = np.zeros(n)
            kn = int(.25*msr)
            kick = tone(55, kn)*np.minimum(1, np.arange(kn)/(.002*msr))*np.exp(-np.arange(kn)/(.09*msr))
            for st in np.arange(0, (b0 - a0), beat):
                j = int(st*msr)
                k[j:j + kn] += kick[:max(0, n - j)]
            x += k*(.6 if mood == "tense" else .85)
        tt = np.arange(n)/msr
        x *= np.minimum(1, np.minimum(tt, (b0 - a0) - tt)/.3)
        mus[i0:i1] += x
    bb, ba = butter(2, 4000/(msr/2), "low")
    mus = lfilter(bb, ba, mus)*float(ep.get("music_level", .05))
    mus *= np.clip((D - np.arange(N)/msr)/1.5, 0, 1)
    # voice chain: clean low end, gentle compression, 3.5 kHz presence for clarity (voice energy learnings)
    chain = ("highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=2,"
             "equalizer=f=3500:t=q:w=1.2:g=3")
    if ep.get("voice_style", VOICE_STYLE) in ("energetic", "natural"):      # each line is already EQ'd and compressed (voice_energy.py)
        chain = "highpass=f=80,acompressor=threshold=-18dB:ratio=2:attack=10:release=120:makeup=1"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(comp / "narration.wav"), "-af",
                    chain, str(comp / "narration_fx.wav")], check=True)
    nar, sr = sf.read(comp / "narration_fx.wav", dtype="float32")
    nar = resample_poly(nar, msr, sr)
    # duck music under voice
    envv = fftconvolve(np.abs(nar[:N]), np.ones(int(.25*msr))/int(.25*msr), "same")   # np.convolve took minutes on a busy machine
    mus[:len(envv)] *= 1 - .45*np.clip(envv*12, 0, 1)
    out = np.zeros(N)
    out[:min(N, len(nar))] += nar[:N]*1.4  # voice ~3 dB up vs bed/SFX (user: slightly louder)
    out += mus + fx[:N]*.5 + rng.standard_normal(N)*1e-5
    sf.write(comp / "mix_raw.wav", out.astype(np.float32), msr)
    loudnorm(comp / "mix_raw.wav", run / "mix.wav")


def lufs(path: Path) -> float:
    m = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                       capture_output=True, text=True).stderr
    return float([ln for ln in m.splitlines() if ln.strip().startswith("I:")][-1].split()[1])


def loudnorm(src: Path, dst: Path, target: float = -14.0) -> None:
    g = target - lufs(src)
    got = target
    for _ in range(3):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af",
                        f"volume={g}dB,alimiter=limit=0.85:level=false", "-ar", "48000", "-ac", "2", str(dst)], check=True)
        got = lufs(dst)
        if abs(got - target) < .5:
            break
        g += target - got
    print(f"mix: {got:.1f} LUFS")


# ------------------------------------------------------------------ compose + render
def cast_ids(ep: dict[str, Any]) -> set[str]:
    ids = {ln["who"] for ln in ep["lines"]}
    for sc in ep["scenes"]:
        for c in sc.get("cast", []) or []:
            ids.add(c if isinstance(c, str) else c["id"])
    for _, v in _keyed({"s": [sc.get("params") for sc in ep["scenes"]], "c": ep.get("cover")}, ("who", "passenger")):
        ids |= set(v if isinstance(v, list) else [v])
    return ids


def stage_compose(run: Path, ep: dict[str, Any]) -> None:
    comp = run / "composition"
    comp.mkdir(parents=True, exist_ok=True)
    for f in ("index.html", "kit.css", "engine.mjs", "util.mjs", "objects.mjs", "rig.mjs", "text.mjs"):
        shutil.copy(KIT / "engine" / f, comp / f)
    shutil.copytree(KIT / "engine/scenes", comp / "scenes", dirs_exist_ok=True)
    (comp / "chars").mkdir(exist_ok=True)
    for ch in RIG_CHARS:
        shutil.copy(LIB / f"characters/{ch}/{ch}.mjs", comp / "chars" / f"{ch}.mjs")
    (comp / "fx").mkdir(exist_ok=True)
    shutil.copy(LIB / "fx/wire_fx.mjs", comp / "fx/wire_fx.mjs")
    shutil.copytree(LIB / "packs/neon-glass-v1/png", comp / "assets/neon", dirs_exist_ok=True)
    shutil.copytree(LIB / "packs/real-world-v1/png", comp / "assets/rw", dirs_exist_ok=True)
    for cid in cast_ids(ep):
        if cid in TOON_DIR:
            toon = LIB / f"characters/toon-cast/{TOON_DIR[cid]}"
            shutil.copytree(toon / "poses", comp / f"assets/toon/{TOON_DIR[cid]}", dirs_exist_ok=True)
            if (toon / "heads").exists():        # heads for the action rig
                shutil.copytree(toon / "heads", comp / f"assets/toon/{TOON_DIR[cid]}/heads", dirs_exist_ok=True)
    # world-space-v1 pack (Google Maps video, 27 Nov 2026): globe, starfield, India/world maps and SVG props
    ws = LIB / "packs/world-space-v1"
    shutil.copytree(ws, comp / "ws", dirs_exist_ok=True, ignore=shutil.ignore_patterns("*.png", "README.md"))
    (comp / "assets/ws").mkdir(parents=True, exist_ok=True)
    subprocess.run(["node", "--input-type=module", "-e",
                    "import { A } from '" + (comp / "ws/assets.mjs").as_uri() + "'; import fs from 'fs';"
                    " for (const [k, v] of Object.entries(A)) fs.writeFileSync(process.argv[1] + '/' + k + '.svg',"
                    " v.replace('<svg ', '<svg xmlns=\"http://www.w3.org/2000/svg\" '));", str(comp / "assets/ws")],
                   check=True)
    if any(sc["type"] == "film" for sc in ep["scenes"]):
        tl = json.loads((comp / "timeline.json").read_text())
        bad = film_problems(run, ep, tl)
        if bad:
            raise KitError("film_incomplete", "; ".join(bad), True, "render the 3D clips (they resume where they stopped), then re-run compose")
        (comp / "film.path").write_text(str(film_dir(run)))      # serve.py answers /film/ from there
    (comp / "episode.json").write_text(json.dumps(ep, ensure_ascii=False, indent=1))


def ws_ids() -> set[str]:
    """Prop ids of the world-space-v1 SVG pack (pack: "ws")."""
    return set(re.findall(r"^A\.(\w+) =", (LIB / "packs/world-space-v1/assets.mjs").read_text(), re.M))


def render_frames(run: Path, out: Path, times: list[float | str] | None = None, workers: int = 3) -> None:
    out.mkdir(parents=True, exist_ok=True)
    cmd = ["node", str(KIT / "render.mjs"), str(run / "composition"), str(out)]
    env = {**os.environ}
    if times is not None:
        subprocess.run(cmd + [",".join(t if isinstance(t, str) else f"{t:.2f}" for t in times)], check=True, env=env)
        return
    procs = []
    for w in range(workers):
        procs.append(subprocess.Popen(cmd, env={**env, "WORKER": str(w), "WORKERS": str(workers), "PORT": str(8770 + w)}))
    if any(p.wait() for p in procs):
        raise KitError("render_failed", "frame render failed", True, "check composition errors, re-run render")


def stage_render(run: Path, ep: dict[str, Any], tl: dict[str, Any]) -> Path:
    frames = run / ".frames"
    if frames.exists():
        shutil.rmtree(frames)
    render_frames(run, frames, workers=int(os.environ.get("JACK_RENDER_WORKERS", "3")))
    mp4 = run / f"{ep['id']}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", str(frames / "%05d.jpg"),
                    "-i", str(run / "mix.wav"), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p",
                    "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", "-shortest", str(mp4)], check=True)
    if ep.get("cover"):                      # designed cover (user's grid looked like the same row of people every day)
        render_frames(run, frames, ["cover"])
        (frames / "cover.jpg").replace(run / "cover.jpg")
        shutil.rmtree(frames)
        write_script_md(run, ep, tl)
        print("rendered", mp4)
        return mp4
    cover_t = resolve(ep.get("cover_at", ep["lines"][0]["id"] + "@0.6"), tl)
    idx = min(int(cover_t*FPS), len(list(frames.glob("*.jpg"))) - 1)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(frames / f"{idx:05d}.jpg"), "-q:v", "3",
                    str(run / "cover.jpg")], check=True)
    shutil.rmtree(frames)
    write_script_md(run, ep, tl)
    print("rendered", mp4)
    return mp4


def write_script_md(run: Path, ep: dict[str, Any], tl: dict[str, Any]) -> None:
    """Script table in the format jack_qa.py reads."""
    windows = scene_windows(ep, tl)
    L = {x["id"]: x for x in tl["lines"]}
    rows = ["| # | Scene and visuals | Who | Voice text | Caption |", "|---|---|---|---|---|"]
    for i, ln in enumerate(ep["lines"], 1):
        st = L[ln["id"]]["start"]
        sc = next((w[2] for w in windows if w[0] <= st < w[1]), windows[-1][2])
        rows.append(f"| {i} | {sc['type']}: {sc.get('note', '')} | {ln['who'].title()} | {ln['voice']} | {ln['caption']} |")
    src = "\n".join(f"- {s}" for s in ep.get("sources", [])) or "- (none)"
    (run / "script.md").write_text(f"# {ep.get('title', ep['id'])}\n\n" + "\n".join(rows) + f"\n\n## Facts / Sources\n\n{src}\n",
                                   encoding="utf-8")


def stage_qa(run: Path) -> dict[str, Any]:
    cmd = [sys.executable, str(LIB / "qa/jack_qa.py"), "loop", "--run", str(run), "--script", str(run / "script.md"),
           "--max-iter", "3"]
    if os.environ.get("JACK_QA_NO_ASR") == "1":
        cmd.append("--no-asr")
    subprocess.run(cmd, check=False)
    rep = run / "qa/qa_report.json"
    data: dict[str, Any] = json.loads(rep.read_text()) if rep.exists() else {}
    score = data.get("score")
    print(f"QA score {score}, verdict {data.get('verdict')}")
    return data


# ------------------------------------------------------------------ main
def save_state(run: Path, state: dict[str, Any]) -> None:
    (run / "state.json").write_text(json.dumps(state, indent=1, ensure_ascii=False))


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("run")
    ap.add_argument("--stages", default=",".join(STAGES))
    ap.add_argument("--dummy-voice", action="store_true")
    ap.add_argument("--preview", help="comma-separated seconds: render just these frames to RUN/preview/")
    a = ap.parse_args(argv)
    run = Path(a.run).resolve()
    state: dict[str, Any] = json.loads((run / "state.json").read_text()) if (run / "state.json").exists() else {}
    state.setdefault("done", [])
    try:
        ep = load_episode(run)
        stages = [s for s in STAGES if s in a.stages.split(",")]
        tl: dict[str, Any] | None = None
        if a.preview:
            stages = [s for s in ["validate", "voice", "timeline", "compose"] if s in stages] or ["compose"]
        for st in stages:
            state["current"] = st
            save_state(run, state)
            t0 = time.time()
            if st == "validate":
                probs = validate(ep)
                if probs:
                    raise KitError("invalid_episode", "; ".join(probs), True, "fix episode.json and re-run")
            elif st == "voice":
                stage_voice(run, ep, a.dummy_voice)
                eng = run / "composition/voice/engines.json"
                fb = [k for k, v in (json.loads(eng.read_text()) if eng.exists() else {}).items()
                      if v.get("engine") == "sarvam-fallback"]
                state["clone_fallback_lines"] = fb   # Harsh/Anu lines that did NOT get the cloned voice
            elif st == "timeline":
                tl = stage_timeline(run, ep)
            elif st in ("mix", "render"):
                tl = tl or json.loads((run / "composition/timeline.json").read_text())
                if st == "mix":
                    stage_mix(run, ep, tl)
                else:
                    if not (run / "composition/engine.mjs").exists():
                        stage_compose(run, ep)
                    stage_render(run, ep, tl)
            elif st == "compose":
                stage_compose(run, ep)
            elif st == "qa":
                rep = stage_qa(run)              # once: it used to run the whole QA twice
                state["qa"] = {k: rep.get(k) for k in ("score", "verdict")}
            state["done"] = sorted(set(state["done"]) | {st}, key=STAGES.index)
            state.setdefault("seconds", {})[st] = round(time.time() - t0, 1)
            state.pop("error", None)
        if a.preview:
            times = [x if x == "cover" else float(x) for x in a.preview.split(",")]
            render_frames(run, run / "preview", times)
            print("preview frames in", run / "preview")
        state["current"] = None
        save_state(run, state)
        return 0
    except KitError as exc:
        state["error"] = {**exc.payload, "stage": state.get("current")}
        save_state(run, state)
        print(json.dumps(state["error"], ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
