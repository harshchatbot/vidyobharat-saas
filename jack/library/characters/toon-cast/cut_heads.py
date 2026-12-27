#!/usr/bin/env python3
"""Cut clean heads out of the toon pose images, for the action rig (jack/kit/engine/rig.mjs) where the body is drawn and
moves. Writes <char>/heads/<mood>.png plus heads.json {size, chin: [x, y]}.   python3 cut_heads.py"""
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import label

HERE = Path(__file__).resolve().parent
# char: {mood: (pose, chin y %, jaw centre x %, jaw half width %, jaw height %)} measured on the pose canvas
CUTS: dict[str, dict[str, tuple[str, float, float, float, float]]] = {
    "harsh": {"neutral": ("neutral", 46.6, 50, 28, 7), "laugh": ("laugh", 44.6, 50, 28, 7), "shocked": ("shocked", 45.8, 53, 28, 7),
              "angry": ("angry_point", 44.8, 53, 30, 7)},
    "anu": {"neutral": ("neutral", 24.2, 50, 17, 7), "laugh": ("laugh", 24.2, 50, 17, 7), "shocked": ("shocked", 24.2, 52, 17, 7),
            "angry": ("angry", 24.2, 52, 17, 7)},
    "pandit": {"neutral": ("neutral", 35.2, 50, 28, 7), "laugh": ("laugh", 35.8, 50, 28, 7), "shocked": ("shocked", 35.6, 50, 28, 7),
               "angry": ("angry", 35.2, 50, 28, 7)},
    "sallu": {"neutral": ("neutral", 43.6, 50, 25, 7), "laugh": ("laugh", 43, 51, 25, 7), "shocked": ("shocked", 43.6, 52, 25, 7),
              "angry": ("angry_point", 43, 49, 25, 7)},
    "patel": {"neutral": ("neutral", 43.2, 49, 21, 7), "laugh": ("laugh", 41.2, 50, 21, 7), "shocked": ("shocked", 42.2, 51, 21, 7),
              "angry": ("angry_point", 41.2, 50, 21, 7)},
    "neelu": {"neutral": ("neutral", 42.4, 50, 27, 8), "laugh": ("laugh", 42.4, 50, 27, 8), "angry": ("angry", 42.4, 50, 27, 8)},
    "aditi": {"neutral": ("neutral", 43.4, 51, 45, 4), "laugh": ("laugh", 42.6, 50, 45, 4), "shocked": ("shocked", 42.4, 51, 39, 4),
              "angry": ("angry", 43, 51, 45, 4)},
    "moudi": {"neutral": ("neutral", 36.4, 50, 25, 6.6), "laugh": ("laugh", 36.4, 51, 25, 6.6), "shocked": ("shocked", 36, 52, 25, 6.6),
              "angry": ("angry", 36.4, 51, 25, 6.6)},
}
WHITE_GAPS = {"moudi"}   # white left between the hair and the coat on the pose sheet: made see-through beside the jaw


def cut(char: str, pose: str, chin: float, cx: float, hw: float, jh: float) -> tuple[Image.Image, list[int]]:
    im = Image.open(HERE / char / "poses" / f"{pose}.png").convert("RGBA")
    w, h = im.size
    cy, x, r, j = h*chin/100, w*cx/100, w*hw/100, h*jh/100
    m = Image.new("L", (w, h), 0)
    d = ImageDraw.Draw(m)
    d.rectangle((0, 0, w, cy - j), fill=255)
    d.ellipse((x - r, cy - 2*j, x + r, cy), fill=255)
    a = np.minimum(np.asarray(im)[..., 3], np.asarray(m.filter(ImageFilter.GaussianBlur(1.2))))
    rgb = np.asarray(im)[..., :3]
    if char in WHITE_GAPS:
        yy, xx = np.mgrid[0:h, 0:w]
        a = np.where((rgb.min(axis=2) > 170) & (yy > cy - 1.1*j) & (abs(xx - x) > w*.12), 0, a)
    lab, n = label(a > 20)   # drop loose bits (fingertips, scraps of collar): keep the biggest piece only
    if n > 1:
        a = np.where((lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])) | (a <= 20), a, 0)
    head = Image.fromarray(np.dstack([rgb, a])).crop((0, 0, w, int(cy) + 4))
    return head, [round(x), round(cy)]


if __name__ == "__main__":
    for char, moods in CUTS.items():
        d = HERE / char / "heads"
        d.mkdir(exist_ok=True)
        meta = {}
        for mood, c in moods.items():
            head, chin = cut(char, *c)
            head.save(d / f"{mood}.png")
            meta[mood] = {"size": list(head.size), "chin": chin}
        (d / "heads.json").write_text(json.dumps(meta, indent=1) + "\n")
    print(len(CUTS), "characters done")
