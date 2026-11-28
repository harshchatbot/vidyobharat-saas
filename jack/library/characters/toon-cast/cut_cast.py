"""Cut each character's Gemini pose sheet (one row of full-body poses on white) into named transparent PNGs.
Usage: python cut_cast.py   (reads POSES below; sheets in toon-cast/<id>/sheet.png -> toon-cast/<id>/poses/<pose>.png)
All poses of one character are padded to the same canvas, feet on the same baseline, centred on x, so pose swaps don't jump."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.abspath(__file__))
POSES = {
 'harsh':  ['neutral', 'laugh', 'shocked', 'angry_point', 'wink_wave', 'phone', 'panic'],
 'anu':    ['neutral', 'laugh', 'shocked', 'angry', 'point', 'wave', 'phone', 'panic'],
 'riya':   ['neutral', 'laugh', 'shocked', 'angry', 'point', 'wave', 'phone', 'panic'],
 'pandit': ['neutral', 'laugh', 'shocked', 'angry', 'wave_point', 'phone', 'panic'],
 'sallu':  ['neutral', 'laugh', 'shocked', 'angry_point', 'wave', 'phone', 'panic'],
 'aditi':  ['neutral', 'laugh', 'shocked', 'angry', 'point', 'wave', 'phone', 'panic'],
 'patel':  ['neutral', 'laugh', 'shocked', 'angry_point', 'wave', 'phone', 'panic'],
 'moudi':  ['neutral', 'laugh', 'shocked', 'angry', 'point', 'phone', 'panic'],
 'neelu':  ['neutral', 'laugh', 'shocked', 'angry', 'point', 'wave', 'phone', 'panic'],
}

def remove_sparkle(rgb):
    """Gemini puts a semi-transparent 4-point sparkle at a fixed spot near the bottom-right corner
    (on 3168x1344 sheets: centre ~(3050,1240), ~40 px radius). Paint it out with OpenCV inpaint."""
    import cv2
    H, W = rgb.shape[:2]
    cx, cy, r = W - 118, H - 104, 46
    yy, xx = np.mgrid[:H, :W]
    star = (np.sqrt(np.abs(xx - cx)) + np.sqrt(np.abs(yy - cy))) <= np.sqrt(r)
    star = cv2.dilate(star.astype(np.uint8), np.ones((5, 5), np.uint8))
    return cv2.inpaint(rgb, star, 6, cv2.INPAINT_TELEA)

def fix_sparkle_foot(path, bbox, W, H, meta, fg):
    """The sparkle lands on the last pose's right shoe. If it overlaps the drawing, replace the right foot
    with a mirror of the left foot (standing poses have near-symmetric feet)."""
    cx, cy, r = W - 118, H - 104, 50
    x0, y0, x1, y1 = bbox
    if fg[cy - 30:cy + 30, cx - 30:cx + 30].mean() < 0.08: return   # sparkle sits on white, nothing to fix
    im = np.array(Image.open(path)); h = im.shape[0]
    a = im[:, :, 3] > 128
    rows = np.nonzero(a.any(1))[0]; bottom = rows.max()
    sh = 115                                             # foot strip height (sheet pixels)
    strip = a[bottom - sh:bottom + 1]
    xs = np.nonzero(strip.any(0))[0]; axis = (xs.min() + xs.max()) / 2
    for y in range(bottom - sh, h):
        for x in range(int(np.ceil(axis)), im.shape[1]):
            xm = int(round(2 * axis - x))
            im[y, x] = im[y, xm] if 0 <= xm < im.shape[1] else 0
    Image.fromarray(im).save(path); meta['sparkle_fix'] = 'right foot mirrored from left'

def find_seams(fg, n):
    """n-1 vertical seams (one x per row) that cut through as little drawing as possible between poses."""
    H, W = fg.shape
    prof = np.convolve(fg.sum(0).astype(float), np.ones(25) / 25, 'same')
    xs = np.nonzero(fg.sum(0) > 0)[0]; x0, x1 = xs.min(), xs.max()
    avg = (x1 - x0) / n
    seams = []
    for k in range(1, n):
        c = int(x0 + avg * k); lo, hi = int(c - avg * 0.35), int(c + avg * 0.35)
        c = lo + int(np.argmin(prof[lo:hi]))
        a, b = max(0, c - 110), min(W, c + 110)
        cost = fg[:, a:b].astype(float) * 1000 + np.abs(np.arange(a, b) - c)[None, :] * 0.02
        acc = cost.copy(); back = np.zeros(acc.shape, int)
        for y in range(1, H):
            prev = acc[y - 1]
            opts = np.stack([np.r_[np.inf, prev[:-1]], prev, np.r_[prev[1:], np.inf]])
            j = opts.argmin(0); back[y] = j - 1
            acc[y] += opts.min(0)
        path = np.zeros(H, int); path[-1] = int(acc[-1].argmin())
        for y in range(H - 1, 0, -1): path[y - 1] = path[y] + back[y, path[y]]
        seams.append(path + a)
    return seams

# Where Gemini drew one pose's limb over its neighbour: (owner pose, other pose, polygon in sheet px, x from which the
# other pose's body continues under the limb). The limb goes to the owner; the hole in the other pose is inpainted.
HANDOFF = {
 'anu': [('point', 'wave', [(2010, 535), (2050, 590), (2130, 525), (2165, 515), (2195, 455), (2140, 450), (2090, 470), (2030, 510)], 2048)],
}

# Background trapped inside a pose (arm on hip, hands on head): seed points in sheet px; the enclosed white region
# nearest each seed (within 30 px, under 20k px) is made transparent.
GAPS = {
 'harsh': [(2760, 580)], 'anu': [(1700, 556)],
 'aditi': [(2260, 592), (160, 842), (961, 806)], 'patel': [(2720, 570)], 'neelu': [(1314, 709), (1519, 706)],
}

def cut(cid, names):
    d = f'{ROOT}/{cid}'
    im = np.array(Image.open(f'{d}/sheet.png').convert('RGB')).astype(np.int16)
    H, W = im.shape[:2]
    white = (im.min(axis=2) > 226) & ((im.max(axis=2) - im.min(axis=2)) < 24)
    lab, _ = ndi.label(white)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    fg = ~np.isin(lab, border[border > 0])
    fg = ndi.binary_opening(fg, iterations=2)
    ink = ~white
    seams = find_seams(ink, len(names))
    # white enclosed between two neighbouring poses (e.g. a pointing arm touching the next pose) is background:
    # drop every non-border white region that a seam passes through
    on_seam = np.zeros((H, W), bool)
    for sm in seams: on_seam[np.arange(H), sm] = True
    hit = np.unique(lab[on_seam & white]); hit = hit[hit > 0]
    fg &= ~np.isin(lab, hit)
    for gx, gy in GAPS.get(cid, []):
        win = lab[gy - 30:gy + 31, gx - 30:gx + 31]; wm = white[gy - 30:gy + 31, gx - 30:gx + 31]
        cand = [l for l in np.unique(win[wm]) if l > 0 and (lab == l).sum() < 20000]
        if not cand: print(cid, 'no gap at', gx, gy); continue
        yy, xx = np.mgrid[-30:31, -30:31]
        best = min(cand, key=lambda l: (np.hypot(yy, xx)[win == l]).min())
        fg &= lab != best
    fg = ndi.binary_opening(fg, iterations=2)
    cols = np.arange(W)[None, :]
    objs = []
    for k in range(len(names)):
        left = seams[k - 1][:, None] if k > 0 else np.full((H, 1), -1)
        right = seams[k][:, None] if k < len(names) - 1 else np.full((H, 1), W)
        part = fg & (cols > left) & (cols <= right)
        lab2, n2 = ndi.label(part)
        if n2 == 0: print(cid, 'empty slice', k); return None
        areas = ndi.sum(part, lab2, range(1, n2 + 1))
        keep = np.isin(lab2, 1 + np.nonzero(areas > areas.max() * 0.02)[0])
        ys, xs = np.nonzero(keep)
        sl = (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1))
        objs.append((xs.min(), keep, sl, int(keep.sum())))
    im_by = {}
    for owner, other, poly, body_x in HANDOFF.get(cid, []):
        import cv2
        pm = np.zeros((H, W), np.uint8); cv2.fillPoly(pm, [np.array(poly, np.int32)], 1)
        pm = cv2.dilate(pm, np.ones((5, 5), np.uint8)).astype(bool)
        io, ix = names.index(owner), names.index(other)
        ko, ki = objs[io][1] | (pm & fg), objs[ix][1] & ~pm
        under = pm & (np.arange(W)[None, :] >= body_x)
        ki = ki | under
        im_by[other] = cv2.inpaint(im.astype(np.uint8), pm.astype(np.uint8), 7, cv2.INPAINT_TELEA).astype(np.int16)
        for k2, kk in ((io, ko), (ix, ki)):
            ys, xs = np.nonzero(kk)
            objs[k2] = (xs.min(), kk, (slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)), int(kk.sum()))
    cuts = []
    for (x0, keep, sl, area), name in zip(objs, names):
        m = keep[sl]
        m = ndi.binary_erosion(m, iterations=1)           # trim white fringe
        a = ndi.gaussian_filter(m.astype(np.float32), 0.7)
        src = im_by.get(name, im)
        rgba = np.dstack([src[sl].astype(np.uint8), (np.clip(a * 1.7, 0, 1) * 255).astype(np.uint8)])
        cuts.append(dict(name=name, img=rgba, bbox=[int(sl[1].start), int(sl[0].start), int(sl[1].stop), int(sl[0].stop)]))
    # common canvas: width = max width + pad, height from the highest top to the lowest foot
    pad = 20
    for c in cuts:
        top = c['img'][:int(c['img'].shape[0] * 0.4), :, 3] > 128
        c['hx'] = int(np.nonzero(top)[1].mean()) if top.any() else c['img'].shape[1] // 2
    cw = 2 * max(max(c['hx'], c['img'].shape[1] - c['hx']) for c in cuts) + 2 * pad
    ch = max(c['img'].shape[0] for c in cuts) + 2 * pad
    os.makedirs(f'{d}/poses', exist_ok=True)
    meta = dict(id=cid, canvas=[cw, ch], poses={})
    for c in cuts:
        h, w = c['img'].shape[:2]
        can = Image.new('RGBA', (cw, ch), (0, 0, 0, 0))
        # centre on the head/neck column (centre of mass of the top 40%) so the head stays put between poses
        hx = c['hx']
        can.paste(Image.fromarray(c['img']), (cw // 2 - hx, ch - pad - h))
        can.save(f'{d}/poses/{c["name"]}.png')
        meta['poses'][c['name']] = dict(src_bbox=c['bbox'], size=[int(w), int(h)])
    fix_sparkle_foot(f'{d}/poses/{cuts[-1]["name"]}.png', cuts[-1]['bbox'], W, H, meta, fg)
    json.dump(meta, open(f'{d}/poses/poses.json', 'w'), indent=1)
    print(cid, len(cuts), 'poses, canvas', cw, ch)
    return meta

if __name__ == '__main__':
    ids = sys.argv[1:] or list(POSES)
    for cid in ids: cut(cid, POSES[cid])
