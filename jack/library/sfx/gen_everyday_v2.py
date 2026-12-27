#!/usr/bin/env python3
"""Everyday-India SFX pack v2 (26 Dec 2026): original, generated sounds for the gaps in the library (phone, messages, money,
paper, doors, street, Indian percussion). Writes wav/<id>.wav and merges the entries into manifest.json.

    python3 gen_everyday_v2.py        # deterministic: same files every run
"""
from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy.signal import butter, sosfilt

SR = 48000
LIB = Path(__file__).resolve().parent
rng = np.random.default_rng(26)
A = np.ndarray


def t(d: float) -> A:
    return np.arange(int(d*SR))/SR


def bp(x: A, lo: float, hi: float) -> A:
    return sosfilt(butter(2, [lo, hi], "band", fs=SR, output="sos"), x)


def lp(x: A, f: float) -> A:
    return sosfilt(butter(2, f, "low", fs=SR, output="sos"), x)


def noise(d: float) -> A:
    return rng.standard_normal(int(d*SR))


def dec(d: float, tau: float, att: float = .002) -> A:
    x = t(d)
    return np.minimum(1, x/att)*np.exp(-x/tau)


def tone(f: float, d: float, tau: float, harm: tuple[float, ...] = (1.0,), att: float = .002) -> A:
    x = t(d)
    return np.sum([a*np.sin(2*np.pi*f*(k + 1)*x) for k, a in enumerate(harm)], axis=0)*dec(d, tau, att)


def bell(f: float, d: float, tau: float) -> A:   # inharmonic partials = struck metal
    return np.sum([a*tone(f*r, d, tau/(1 + .6*i)) for i, (r, a) in enumerate([(1, 1), (2.01, .6), (2.76, .45), (5.4, .25), (8.9, .12)])], axis=0)


def glide(f0: float, f1: float, d: float) -> A:
    f = np.geomspace(f0, f1, int(d*SR))
    return np.sin(2*np.pi*np.cumsum(f)/SR)


def seq(d: float, *parts: tuple[float, A]) -> A:
    out = np.zeros(int(d*SR))
    for at, x in parts:
        i = int(at*SR)
        n = min(len(x), len(out) - i)
        out[i:i + n] += x[:n]
    return out


def pluck(f: float, d: float, bright: float = .5, buzz: float = 0.0) -> A:   # Karplus-Strong string
    n = int(SR/f)
    buf = lp(rng.uniform(-1, 1, n), 2000 + 9000*bright)
    out = np.empty(int(d*SR))
    for i in range(0, len(out), n):
        m = min(n, len(out) - i)
        out[i:i + m] = buf[:m]
        buf = .996*(.5*buf + .5*np.roll(buf, 1))
    return np.tanh(out*(1 + 4*buzz))


def tabla(kind: str) -> A:
    if kind == "ge":      # bass drum with the rising hand slide
        return (np.sin(2*np.pi*np.cumsum(np.linspace(78, 118, int(.45*SR)))/SR)*dec(.45, .14) + .25*bp(noise(.45), 200, 900)*dec(.45, .012))
    f = 330.0
    ring = sum(a*tone(f*r, .4, .11) for r, a in [(1, .5), (2, 1), (3, .5), (4.02, .25)])
    return .5*ring + .6*bp(noise(.4), 1500, 6000)*dec(.4, .006)


def make() -> dict[str, tuple[A, dict]]:
    """id -> (audio, manifest fields)."""
    o: dict[str, tuple[A, dict]] = {}

    def add(i: str, x: A, cat: str, uses: str, moods: str, reg: str = "subtle", gain: float = .25, note: str = "") -> None:
        o[i] = (x, {"category": cat + "_sfx" if cat in ("phone", "money", "paper", "home", "street") else cat, "uses": uses.split(), "moods": moods.split(), "register": reg, "default_gain": gain, "note": note})

    # phone and messages
    trill = np.sin(2*np.pi*1180*t(.42))*(.5 + .5*np.sign(np.sin(2*np.pi*22*t(.42)))) + .7*np.sin(2*np.pi*1480*t(.42))*(.5 - .5*np.sign(np.sin(2*np.pi*22*t(.42))))
    add("phone_ring", seq(1.5, (0, lp(trill, 5000)*np.hanning(len(trill))**.2), (.62, lp(trill, 5000)*np.hanning(len(trill))**.2)), "phone", "phone_call incoming_call call", "urgent tense", "accent", .22)
    buz = np.sign(np.sin(2*np.pi*165*t(.34)))*np.hanning(int(.34*SR))**.25
    buz = lp(buz, 900) + .2*bp(noise(.34), 300, 1500)*np.hanning(int(.34*SR))
    add("phone_vibrate", seq(1.0, (0, buz), (.5, buz)), "phone", "vibrate notification phone_buzz", "tense neutral", "subtle", .3)
    add("message_pop", seq(.32, (0, glide(480, 980, .07)*dec(.07, .05)), (.09, tone(1320, .2, .06, (1, .3)))), "phone", "message message_in chat notification", "neutral light", "subtle", .24)
    add("message_sent", seq(.4, (0, bp(noise(.25), 900, 5000)*np.hanning(int(.25*SR))**2*.6), (.02, glide(500, 1700, .22)*np.hanning(int(.22*SR)))), "phone", "message_out send share forward", "positive light", "subtle", .26)
    keys = [(i*.085 + float(rng.uniform(0, .025)), bp(noise(.035), 1800 + 300*(i % 3), 6500)*dec(.035, .006) + .4*tone(210 + 25*(i % 4), .035, .008)) for i in range(11)]
    add("typing", seq(1.05, *keys), "phone", "typing keyboard type_message form", "neutral techy", "subtle", .3)
    add("call_cut", seq(.95, *[(k*.33, np.sin(2*np.pi*425*t(.18))*np.hanning(int(.18*SR))**.15) for k in range(3)]), "phone", "call_end hang_up disconnected blocked", "negative sad", "accent", .2)
    add("pin_beeps", seq(.8, *[(k*.18, tone(f, .1, .06, (1, .2))) for k, f in enumerate((1050, 1050, 1050, 1400))]), "phone", "pin pin_entry atm keypad otp", "tense techy", "subtle", .22)

    # money
    def coin(f: float) -> A:
        return bell(f, .5, .09)
    add("coins", seq(1.0, *[(x, coin(f)*g) for x, f, g in ((0, 3100, 1), (.09, 3700, .8), (.17, 2850, .9), (.3, 4100, .5), (.42, 3400, .35))]), "money", "coins money_in cashback refund money_back", "positive", "subtle", .2)
    flut = [(i*.045, bp(noise(.05), 1200, 7000)*np.hanning(int(.05*SR))*(0.7 + .3*(i % 2))) for i in range(18)]
    add("cash_count", seq(.95, *flut), "money", "cash_count notes money_flow money_gone counting", "neutral tense", "subtle", .3)
    add("cash_register", seq(1.1, (0, bp(noise(.06), 800, 4000)*dec(.06, .02)), (.1, bell(2350, 1.0, .28)), (.12, .5*coin(3600))), "money", "payment paid sale price kaching", "positive funny", "accent", .22)
    add("money_drain", seq(1.05, (0, glide(900, 130, .85)*np.linspace(1, .5, int(.85*SR))*np.minimum(1, t(.85)/.01)*np.minimum(1, (.85 - t(.85))/.05)), (.82, tone(70, .23, .07))), "money", "money_lost balance_zero drain paisa_gaya loss", "negative tense", "accent", .24)

    # board, paper, home
    add("pin_board", bp(noise(.16), 500, 3500)*dec(.16, .012) + .9*tone(185, .16, .03, (1, .4)), "paper", "pin evidence clue photo_pin", "neutral mystery", "subtle", .32)
    add("stamp_thud", tone(82, .5, .11, (1, .4, .2)) + .7*bp(noise(.5), 300, 2500)*dec(.5, .02), "impact", "stamp verdict approved rejected scam", "serious dramatic", "accent", .32)
    add("page_flip", bp(noise(.38), 900, 6500)*(np.hanning(int(.38*SR))**2)*(1 + .5*np.sin(2*np.pi*13*t(.38))), "paper", "page_turn passbook document file", "neutral", "subtle", .3)
    knock = tone(150, .16, .035, (1, .6, .3)) + .5*bp(noise(.16), 300, 1800)*dec(.16, .01)
    add("door_knock", seq(.9, (0, knock), (.2, knock*.85), (.42, knock)), "home", "door knock visitor arrive", "neutral tense", "accent", .3)
    whis = bp(noise(1.3), 2300, 5200)*.7 + .5*np.sin(2*np.pi*2750*t(1.3) + 3*np.sin(2*np.pi*31*t(1.3)))
    add("cooker_whistle", whis*np.minimum(1, t(1.3)/.25)*np.minimum(1, (1.3 - t(1.3))/.35), "home", "pressure anger_boil kitchen tension_break funny_pressure", "funny stressed", "accent", .16)
    add("temple_bell", bell(620, 2.4, .85), "home", "pandit temple blessing wisdom relief", "calm wonder", "accent", .2)

    # street
    horn = lp(np.sign(np.sin(2*np.pi*410*t(.2))) + np.sign(np.sin(2*np.pi*517*t(.2))), 3200)*np.hanning(int(.2*SR))**.2
    add("auto_horn", seq(.62, (0, horn), (.27, seq(.34, (0, horn)))), "street", "horn traffic auto street hurry", "funny urgent", "accent", .17)
    x = t(1.6)
    putt = np.sin(2*np.pi*np.cumsum(np.linspace(24, 34, len(x)))/SR)
    eng = lp(np.maximum(0, putt)**6*rng.standard_normal(len(x)), 900) + .5*np.maximum(0, putt)**8*np.sin(2*np.pi*95*x)
    add("scooter_start", eng*np.minimum(1, x/.1)*np.minimum(1, (1.6 - x)/.4), "street", "scooter bike engine ride travel", "neutral energetic", "subtle", .3)
    add("siren_far", lp(np.sin(2*np.pi*np.cumsum(820 + 260*np.sin(2*np.pi*.9*t(2.2)))/SR), 1800)*np.hanning(int(2.2*SR))**.5, "street", "police helpline 1930 emergency alert", "urgent danger", "accent", .14)

    # reveals, machine, transitions
    add("sitar_sting", seq(1.9, (0, pluck(196, 1.9, .8, .5)), (.09, pluck(294, 1.8, .8, .5)), (.18, pluck(392, 1.7, .9, .6)*1.1)), "stinger", "reveal desi_reveal kabhi_socha_hai twist", "wonder mystery", "accent", .22)
    ge, na = tabla("ge"), tabla("na")
    add("tabla_tihai", seq(1.5, *[(k*.36 + d, b) for k in range(3) for d, b in ((0, na*.8), (.11, na*.6), (.2, ge))]), "stinger", "punchline joke comedy drumroll desi_punch", "funny energetic", "accent", .3)
    add("dhol_hit", ge*1.3 + seq(.45, (0, na*.4)), "impact", "dhol emphasis number slam big_stat", "energetic hype", "accent", .34)
    add("shimmer", np.sum([seq(1.2, (i*.06, tone(f, .8, .25))) for i, f in enumerate((1319, 1568, 2093, 2637, 3136, 4186))], axis=0), "success", "restore clean_up fixed magic wipe", "wonder positive", "subtle", .2)
    add("lock_open", seq(.55, (0, bp(noise(.05), 1500, 6000)*dec(.05, .008)), (.14, bp(noise(.08), 700, 4000)*dec(.08, .015) + tone(240, .08, .02)), (.24, bell(1750, .3, .08)*.5)), "ui", "unlock access_back login_ok", "positive relief", "subtle", .28)
    add("lock_shut", seq(.35, (0, tone(130, .3, .05, (1, .7, .4)) + bp(noise(.3), 800, 5000)*dec(.3, .015)), (.09, bp(noise(.06), 1500, 5000)*dec(.06, .01))), "ui", "locked blocked no_access", "negative tense", "subtle", .3)
    add("elevator_ding", seq(1.0, (0, bell(1320, .9, .3)), (.18, bell(1050, .8, .3)*.9)), "ui", "floor level next_floor arrive", "neutral light", "subtle", .2)
    add("counter_ticks", seq(1.0, *[(1 - (1 - i/16)**.6 if i else 0, tone(1500 + 40*i, .03, .008)) for i in range(16)]), "ui", "count_up number_roll statistic crowd", "neutral build_up", "subtle", .28)
    add("whoosh_deep", bp(noise(.55), 90, 900)*np.hanning(int(.55*SR))**2, "transition", "scene_change big_move dive", "energetic dramatic", "subtle", .34)
    sw = noise(.4)
    add("swipe_up", np.sum([bp(sw, f, f*1.7)*np.exp(-((t(.4) - c)/.07)**2) for f, c in ((700, .08), (1400, .16), (2800, .24), (5200, .31))], axis=0), "transition", "scene_change swipe slide next", "energetic neutral", "subtle", .3)
    add("camera_flash", seq(.75, (0, bp(noise(.03), 2000, 8000)*dec(.03, .005)), (.05, bp(noise(.05), 1200, 6000)*dec(.05, .01)), (.1, glide(2500, 9000, .6)*np.hanning(int(.6*SR))*.12)), "ui", "photo flash old_photo memory", "neutral", "subtle", .28)
    return o


def loud(x: A) -> A:
    """Same level rule as v1: short sounds peak at -9 dBFS, longer ones -20 dBFS RMS, true peak under -1."""
    x = x - x.mean()
    f = min(len(x)//2, int(.004*SR))
    x[-f:] *= np.linspace(1, 0, f)
    if len(x)/SR < .4:
        return x/np.abs(x).max()*10**(-9/20)
    w = int(.05*SR)
    r = np.sqrt((x[:len(x)//w*w].reshape(-1, w)**2).mean(1))
    act = np.sqrt((r[r > r.max()*.1]**2).mean())
    return np.tanh(x/act*10**(-20/20)*1.0)*min(1.0, .85/np.abs(np.tanh(x/act*.1)).max())


def main() -> None:
    mf = LIB/"manifest.json"
    m = json.loads(mf.read_text())
    sounds = make()
    keep = [s for s in m["sfx"] if s["id"] not in sounds]
    for i, (x, meta) in sounds.items():
        y = loud(np.asarray(x, float))
        assert np.isfinite(y).all() and np.abs(y).max() < .9, i
        sf.write(LIB/f"wav/{i}.wav", np.stack([y, y], 1), SR, subtype="PCM_16")
        rms = 20*np.log10(np.sqrt(np.mean(y**2)) + 1e-9)
        keep.append({"id": i, "file": f"wav/{i}.wav", "source_file": "gen_everyday_v2.py", **meta, "duration": round(len(y)/SR, 2),
                     "loudness_lufs": None, "rms_db": round(rms, 1), "peak_db": round(20*np.log10(np.abs(y).max()), 1),
                     "licence": "original (generated by the JACK engine)", "blocked": False})
    m["sfx"] = keep
    mf.write_text(json.dumps(m, indent=1, ensure_ascii=False) + "\n")
    print(len(sounds), "sounds written,", len(keep), "in the library")


if __name__ == "__main__":
    main()
