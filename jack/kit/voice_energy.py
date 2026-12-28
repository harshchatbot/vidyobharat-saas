#!/usr/bin/env python3
"""Make JACK voice lines sound energetic, like popular Reels (user ask, 4 Dec 2026).

Two parts, both used by make.py when episode.json has "voice_style": "energetic":

* energy_score(): ranks takes of one line. Higher = livelier delivery: wider pitch range, higher pitch than the
  take's own floor, more 1-6 kHz "presence" energy and faster syllables. Only used among takes that pass the
  Whisper check, so clarity always comes first.
* energize(): post-processing for the chosen take. Praat PSOLA widens the intonation (rises rise more, falls fall
  more), lifts pitch by half a semitone and speeds up ~6% without the chipmunk effect, then ffmpeg adds a
  voice-matched presence boost (dull phone recordings like Anu's get up to +9 dB, bright voices nothing) and
  punchy compression so every word lands at the same loudness.

Needs praat-parselmouth for the PSOLA part; without it, only the EQ/compression/tempo run (ffmpeg).

    python3 jack/kit/voice_energy.py in.wav out.wav [who] [act]     # try it on one line
"""
from __future__ import annotations

import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

# Per-character settings. expand = pitch-contour gain around the median (1.0 = unchanged); lift_st = semitones up;
# tempo = speed factor. Bit is a small robot, so he gets the liveliest contour; the side cast stays closer to
# their natural voices so regional character is kept.
DEFAULT = {"expand": 1.25, "lift_st": 0.5, "tempo": 1.06, "presence_target": -12.0}
PER_WHO: dict[str, dict[str, float]] = {
    # Bit tempo 1.06 -> 1.0 (user 5 Dec 2026: "bit is talking very fast, slow down slightly")
    "bit": {"expand": 1.3, "lift_st": 0.7, "tempo": 1.0},
    "harsh": {"expand": 1.3, "lift_st": 0.5, "tempo": 1.05},
    "anu": {"expand": 1.25, "lift_st": 0.4, "tempo": 1.05},
    "panditji": {"expand": 1.15, "lift_st": 0.0, "tempo": 1.03},
}


# Acting styles per line ("act" in episode.json; user approved 5 Dec 2026 after the reference-reel review).
# The reference reel's leads speak at 190-250 Hz in a heated argument while our Harsh sat at 98 Hz and every
# character used the same friendly presenter tone. lift_st is added to the character's own lift (register up = the
# worked-up voice), expand/tempo replace the character's values, pause scales the comma/!/? breaths (rants run
# without breaths; "..." keeps its full pause for the punchline), pace multiplies the Sarvam pace, gain_db is the
# level after compression, persona = use the character's Sarvam v4 "social" voice if it has one (make.PERSONA),
# pick = "lively" (liveliest clear take) or "clear" (best Whisper match).
ACTS: dict[str, dict[str, Any]] = {
    "angry": {"lift_st": 2.5, "expand": 1.35, "tempo": 1.08, "pause": .35, "pace": 1.1, "gain_db": 1.5,
              "persona": True, "pick": "lively"},
    "excited": {"lift_st": 2.0, "expand": 1.4, "tempo": 1.07, "pause": .45, "pace": 1.08, "gain_db": 1.0,
                "persona": True, "pick": "lively"},
    "sarcastic": {"lift_st": 1.0, "expand": 1.5, "tempo": .98, "pause": .8, "pace": .96, "gain_db": 0.0,
                  "persona": True, "pick": "lively"},
    "scared": {"lift_st": 1.5, "expand": 1.2, "tempo": 1.08, "pause": .5, "pace": 1.08, "gain_db": 0.0,
               "persona": False, "pick": "lively"},
    "timid": {"lift_st": 0.3, "expand": 1.05, "tempo": .97, "pause": 1.0, "pace": .95, "gain_db": -2.5,
              "persona": False, "pick": "clear"},
    "calm": {"lift_st": 0.0, "expand": 1.1, "tempo": 1.0, "pause": 1.0, "pace": 1.0, "gain_db": -1.0,
             "persona": False, "pick": "clear"},
}
HEATED = {a for a, v in ACTS.items() if v["persona"]}
# Speed ceilings (post-processing tempo and Sarvam pace x act pace): acting styles may slow these characters down
# but never speed them past this. Bit read too fast on 5 Dec 2026.
SPEED_CAP: dict[str, float] = {"bit": 1.0}


def settings(who: str, act: str | None = None) -> dict[str, float]:
    s = {**DEFAULT, **PER_WHO.get(who, {})}
    a = ACTS.get(act or "")
    if a:
        s = {**s, "expand": a["expand"], "tempo": s["tempo"]*a["tempo"], "lift_st": s["lift_st"] + a["lift_st"],
             "gain_db": a["gain_db"]}
    if who in SPEED_CAP:
        s["tempo"] = min(s["tempo"], SPEED_CAP[who])
    return s


def band_rel_db(a: Any, sr: int, lo: float, hi: float) -> float:
    import numpy as np
    S = np.abs(np.fft.rfft(a))**2
    f = np.fft.rfftfreq(len(a), 1/sr)
    return float(10*np.log10(S[(f >= lo) & (f < hi)].sum()/max(S.sum(), 1e-12) + 1e-12))


def _pitch(a: Any, sr: int) -> Any:
    import numpy as np
    try:
        import parselmouth  # type: ignore
        p = parselmouth.Sound(a.astype("float64"), sr).to_pitch(time_step=.01, pitch_floor=70, pitch_ceiling=500)
        f = p.selected_array["frequency"]
        return f[f > 0]
    except ImportError:
        return np.array([])


def energy_score(a: Any, sr: int) -> float:
    """Liveliness of one take (about 0-10). Pitch range (semitones, 5-95%) + presence + syllable rate."""
    import numpy as np
    f = _pitch(a, sr)
    rng = 0.0
    if len(f) > 10:
        st = 12*np.log2(f/np.median(f))
        rng = float(np.percentile(st, 95) - np.percentile(st, 5))
    pres = band_rel_db(a, sr, 1000, 6000)          # about -25 (dull) to -8 (bright)
    # loudness modulation rate ~ syllables per second
    hop = int(sr*.01)
    n = len(a)//hop
    env = np.sqrt(np.mean(a[:n*hop].reshape(n, hop)**2, axis=1)) if n else np.zeros(1)
    env = np.convolve(env, np.ones(5)/5, "same")
    peaks = int(np.sum((env[1:-1] > env[:-2]) & (env[1:-1] >= env[2:]) & (env[1:-1] > .3*env.max()))) if n > 3 else 0
    rate = peaks/max(len(a)/sr, .5)
    return round(.35*min(rng, 18) + .15*(pres + 25) + .25*min(rate, 7), 2)


def _psola(a: Any, sr: int, expand: float, lift_st: float, tempo: float) -> Any:
    import numpy as np
    import parselmouth  # type: ignore
    from parselmouth.praat import call  # type: ignore
    snd = parselmouth.Sound(a.astype("float64"), sr)
    man = call(snd, "To Manipulation", .01, 70, 450)
    pt = call(man, "Extract pitch tier")
    n = int(call(pt, "Get number of points"))
    if n > 3 and (expand != 1 or lift_st):
        times = [call(pt, "Get time from index", i) for i in range(1, n + 1)]
        vals = np.array([call(pt, "Get value at index", i) for i in range(1, n + 1)])
        med = float(np.median(vals))
        new = np.clip(med*2**(lift_st/12)*(vals/med)**expand, 60, 600)
        call(pt, "Remove points between", snd.xmin, snd.xmax)
        for t, v in zip(times, new):
            call(pt, "Add point", t, float(v))
        call([pt, man], "Replace pitch tier")
    if abs(tempo - 1) > 1e-3:
        dt = call(man, "Extract duration tier")
        call(dt, "Add point", snd.xmin, 1/tempo)
        call(dt, "Add point", snd.xmax, 1/tempo)
        call([man, dt], "Replace duration tier")
    return call(man, "Get resynthesis (overlap-add)").values[0].astype("float32")


def energize(a: Any, sr: int, who: str = "", strength: float = 1.0, act: str | None = None) -> Any:
    """Return an energized copy of mono float audio `a` (same sample rate). strength 0..1 scales the contour,
    lift and tempo changes (make.py retries at .5 when Whisper reads the polished take worse). `act` is the line's
    acting style (ACTS)."""
    import numpy as np
    import soundfile as sf
    s = settings(who, act)
    gain = float(s.get("gain_db", 0.0))
    s = {**s, "expand": 1 + (s["expand"] - 1)*strength, "lift_st": s["lift_st"]*strength,
         "tempo": 1 + (s["tempo"] - 1)*strength}
    tempo_left = s["tempo"]
    try:
        y = _psola(a, sr, s["expand"], s["lift_st"], s["tempo"])
        tempo_left = 1.0
    except ImportError:                     # no parselmouth: tempo via ffmpeg, no contour change
        y = a.astype("float32")
    boost = float(np.clip(s["presence_target"] - band_rel_db(y, sr, 1000, 3000), 0, 9))
    chain = (f"highpass=f=90,equalizer=f=250:t=q:w=1:g=-2,equalizer=f=2600:t=q:w=0.9:g={boost:.1f},"
             f"equalizer=f=5000:t=q:w=1:g={min(4.0, boost/2 + 1.5):.1f},"
             + (f"atempo={tempo_left:.3f}," if abs(tempo_left - 1) > 1e-3 else "")
             + "acompressor=threshold=-24dB:ratio=4:attack=3:release=60:makeup=3,"
             + (f"volume={gain*strength if gain > 0 else gain:.1f}dB," if gain else "")
             + "alimiter=limit=0.9:level=false")
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td)/"in.wav", Path(td)/"out.wav"
        sf.write(src, y, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", chain, "-ar", str(sr), str(dst)],
                       check=True)
        out, _ = sf.read(dst, dtype="float32")
    return out.mean(1) if out.ndim > 1 else out


# ------------------------------------------------------------------ natural style (default since 27 Dec 2026)
# User, 27 Dec 2026: "sound our voices more natural ... the pace should be right so that people can understand". Measured
# on the bangles video: the energetic chain pushed Anu to 4.1 words/s and 307 Hz (her own voice: 3.0 and 235 Hz) and most
# lines to 3.5-3.8 words/s. Natural keeps the speaker's own pitch and timing: no pitch or tempo change after the take.
NATURAL_WPS = (2.6, 3.25)                  # words per second inside a line that people can follow
CLEAR = .9                                 # Whisper match a take needs before its pace and melody count
NATURAL_PAUSE = .13                        # longest pause left inside a line (user, 28 Dec 2026: .24 still sounded like a pause for emphasis)
# act -> (Sarvam pace factor, temperature, level in dB): the act comes from the take itself, not from processing
NATURAL_ACTS: dict[str, tuple[float, float, float]] = {
    "angry": (1.03, .9, 1.0), "excited": (1.02, .9, .5), "sarcastic": (.97, .9, 0.0), "scared": (1.03, .85, 0.0),
    "timid": (.95, .7, -1.5), "calm": (.98, .7, -.5)}


def words_per_second(a: Any, sr: int, text: str) -> float:
    return len(text.split())/max(len(a)/sr, .2)


def natural_score(a: Any, sr: int, text: str, match: float) -> float:
    """Ranks takes: clear first, then an easy pace, then a pitch that moves like real talk (up to 13 semitones)."""
    import numpy as np
    f = _pitch(a, sr)
    rng = float(np.ptp(np.percentile(12*np.log2(f/np.median(f)), [5, 95]))) if len(f) > 10 else 0.0
    lo, hi = NATURAL_WPS
    wps = words_per_second(a, sr, text)
    return round(8*min(match, .97) - 20*max(0.0, CLEAR - match) + .12*min(rng, 13) - 6*max(0.0, wps - hi, lo - wps), 3)


def soften(a: Any, sr: int, act: str | None = None) -> Any:
    """Light clean-up only: rumble out, a little clarity for dull voices, gentle 2:1 levelling."""
    import numpy as np
    import soundfile as sf
    boost = float(np.clip(-16 - band_rel_db(a, sr, 1000, 3000), 0, 3))
    gain = NATURAL_ACTS.get(act or "", (1, 1, 0.0))[2]
    chain = (f"highpass=f=80,equalizer=f=2600:t=q:w=0.9:g={boost:.1f},acompressor=threshold=-20dB:ratio=2:attack=12:release=140:makeup=2,"
             f"volume={gain:.1f}dB,alimiter=limit=0.9:level=false")
    with tempfile.TemporaryDirectory() as td:
        src, dst = Path(td)/"in.wav", Path(td)/"out.wav"
        sf.write(src, a, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-af", chain, "-ar", str(sr), str(dst)], check=True)
        out, _ = sf.read(dst, dtype="float32")
    return out.mean(1) if out.ndim > 1 else out


# ------------------------------------------------------------------ natural pauses
# Short breaths only (user, 9 Dec 2026: "keep pauses minimum"); "..." stays the longest beat.
PAUSE = {",": .1, "।": .18, ".": .18, "!": .18, "?": .2, "…": .3, "-": .12}


def _breaks(text: str) -> list[tuple[float, str]]:
    """Inner punctuation breaks of a line: (position as a fraction of the spoken characters, mark)."""
    import re
    t = text.replace("...", "…").strip()
    t = re.sub(r"[\s]*[,।.!?…\-]+[\s]*$", "", t)            # the line's own end mark is not an inner break
    letters = [c for c in t if c.isalnum()]
    n = max(1, len(letters))
    out, seen = [], 0
    i = 0
    while i < len(t):
        c = t[i]
        if c.isalnum():
            seen += 1
        elif c in PAUSE:
            j = i
            while j + 1 < len(t) and t[j + 1] in PAUSE:
                j += 1
            mark = "…" if "…" in t[i:j + 1] else ("?" if "?" in t[i:j + 1] else ("!" if "!" in t[i:j + 1] else c))
            out.append((seen/n, mark))
            i = j
        i += 1
    return out


def natural_pauses(a: Any, sr: int, text: str, max_other: float = .14, scale: float = 1.0) -> Any:
    """Give a whole-line take real breath at its commas, '!' and '?' (TTS tends to run straight through them).

    Finds the quiet dips inside the take (20 ms RMS), matches each punctuation mark of `text` to the dip nearest its
    expected position (by share of spoken characters), sets that dip to the mark's pause length (PAUSE), and
    shortens every other dip to `max_other` s so words inside a phrase stay joined.
    `scale` < 1 shortens the comma/!/? breaths for heated acting (a rant runs on; reference reel: 1.4 pauses over
    .25 s per minute vs our 5.9); "..." always keeps its full pause, that is the beat before a punchline.
    """
    import numpy as np
    hop = int(sr*.01)
    n = len(a)//hop
    if n < 20:
        return a
    rms = np.sqrt(np.mean(a[:n*hop].reshape(n, hop)**2, axis=1))
    rms = np.convolve(rms, np.ones(2)/2, "same")
    loud = float(np.percentile(rms, 90))
    quiet = rms < max(.012, .08*loud)
    voiced = np.where(~quiet)[0]
    if len(voiced) < 2:
        return a
    first, last = int(voiced[0]), int(voiced[-1])
    dips: list[list[int]] = []                         # [start frame, end frame) inside speech, >= 30 ms
    i = first
    while i < last:
        if quiet[i]:
            j = i
            while j < last and quiet[j]:
                j += 1
            if j - i >= 3:
                dips.append([i, j])
            i = j
        else:
            i += 1
    # also count deep valleys that are not fully silent (TTS often only dips at a comma)
    span = last - first
    breaks = _breaks(text)
    want: dict[int, float] = {}
    used: set[int] = set()
    for frac, mark in breaks:
        target = first + frac*span
        best, bd = None, .12*span + 15
        for k, (s, e) in enumerate(dips):
            d = abs((s + e)/2 - target)
            if k not in used and d < bd:
                best, bd = k, d
        if best is None:                               # no silent dip: cut a pause in at the quietest nearby frame
            lo, hi = int(max(first, target - .06*span)), int(min(last, target + .06*span))
            if hi - lo > 4:
                f = lo + int(np.argmin(rms[lo:hi]))
                dips.append([f, f + 1])
                best = len(dips) - 1
        if best is not None:
            used.add(best)
            want[best] = PAUSE.get(mark, .2)*(1.0 if mark == "…" else scale)
    pieces, cur = [], 0
    for k, (s, e) in sorted(enumerate(dips), key=lambda x: x[1][0]):
        s0, e0 = s*hop, e*hop
        pieces.append(a[cur:s0])
        have = (e - s)*.01
        goal = want.get(k, min(have, max_other))
        if k in want and scale >= 1:
            goal = max(goal, min(have, goal + .1))       # never shorter than the mark's pause
        mid = a[s0:e0]
        need = int(goal*sr)
        if need <= len(mid):
            h = need//2
            pieces.append(np.concatenate([mid[:h], mid[len(mid) - (need - h):]]) if need else mid[:0])
        else:
            pad = np.zeros(need - len(mid), a.dtype)
            h = len(mid)//2
            pieces.append(np.concatenate([mid[:h], pad, mid[h:]]))
        cur = e0
    pieces.append(a[cur:])
    return np.concatenate(pieces).astype(a.dtype)


if __name__ == "__main__":
    import soundfile as sf
    x, rate = sf.read(sys.argv[1], dtype="float32")
    x = x.mean(1) if x.ndim > 1 else x
    who = sys.argv[3] if len(sys.argv) > 3 else ""
    act = sys.argv[4] if len(sys.argv) > 4 else None     # e.g. angry, excited, sarcastic (ACTS)
    print("energy before", energy_score(x, rate))
    z = energize(x, rate, who, act=act)
    print("energy after ", energy_score(z, rate))
    sf.write(sys.argv[2], z, rate)
