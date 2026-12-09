"""Cut a Gemini parts/turnaround sheet (characters on plain white) into transparent PNG parts.
Usage: python cut_parts.py sheet.png outdir [min_area]
Each separate drawing becomes outdir/part_NN.png (+ parts.json with bbox). White that is enclosed by the
black outline (eye whites, sneaker soles) is kept; only white connected to the outside becomes transparent."""
import sys, json, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

src, out = sys.argv[1], sys.argv[2]
min_area = int(sys.argv[3]) if len(sys.argv) > 3 else 4000
os.makedirs(out, exist_ok=True)
im = np.array(Image.open(src).convert('RGB')).astype(np.int16)
white = (im.min(axis=2) > 228) & ((im.max(axis=2) - im.min(axis=2)) < 22)
# background = white region connected to the image border
lab, _ = ndi.label(white)
border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
bg = np.isin(lab, border[border > 0])
fg = ~bg
fg = ndi.binary_opening(fg, iterations=1)
comp, n = ndi.label(ndi.binary_dilation(fg, iterations=6))
parts = []
for i, sl in enumerate(ndi.find_objects(comp), 1):
    area = int((comp[sl] == i).sum())
    if area < min_area: continue
    y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
    m = (comp[sl] == i) & fg[sl]
    # soft edge: 1px feather on the alpha
    a = ndi.gaussian_filter(m.astype(np.float32), 0.6)
    rgba = np.dstack([im[sl].astype(np.uint8), (np.clip(a * 1.6, 0, 1) * 255).astype(np.uint8)])
    parts.append(dict(bbox=[x0, y0, x1, y1], area=area, img=rgba))
parts.sort(key=lambda p: (round(p['bbox'][1] / 300), p['bbox'][0]))
meta = []
for k, p in enumerate(parts):
    Image.fromarray(p['img']).save(f'{out}/part_{k:02d}.png')
    meta.append(dict(id=k, bbox=p['bbox'], area=p['area']))
json.dump(meta, open(f'{out}/parts.json', 'w'), indent=1)
print(len(meta), 'parts'); [print(m) for m in meta]
