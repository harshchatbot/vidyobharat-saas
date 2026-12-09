"""Cast contact sheet: every pose of every character on a mid-tone background (shows halos and cut errors)."""
import json, os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.dirname(os.path.abspath(__file__))
from cut_cast import POSES
RH = 330; LW = 150
cols = max(len(v) for v in POSES.values())
W = LW + cols * 250; H = len(POSES) * (RH + 40) + 20
sheet = Image.new('RGB', (W, H), (120, 112, 104)); d = ImageDraw.Draw(sheet)
try: f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22); fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
except: f = fs = ImageFont.load_default()
for r, (cid, names) in enumerate(POSES.items()):
    y = 20 + r * (RH + 40)
    d.text((12, y + RH // 2), cid, fill='white', font=f)
    for c, n in enumerate(names):
        im = Image.open(f'{ROOT}/{cid}/poses/{n}.png'); im.thumbnail((240, RH))
        x = LW + c * 250 + (250 - im.width) // 2
        sheet.paste(im, (x, y + RH - im.height), im)
        d.text((LW + c * 250 + 8, y + RH + 6), n, fill=(255, 240, 200), font=fs)
sheet.save(f'{ROOT}/toon_cast_contact.png'); print(sheet.size)
