"""Harsh toon rig v2 parts: built from the H1 front view (Gemini art) instead of the H3 arm pieces.
- body_down.png : H1 front figure from the collar down (arms hanging, real hands from the art)
- head_clean.png: H1 head (hair, sunglasses, ears, nose) with eyes, brows and mouth painted out (OpenCV inpaint)
- feat_eyes.png / feat_brows.png / feat_mouth.png: the original features as sprites (alpha = difference to the clean face)
All saved in figure coordinates (622x1450 canvas) so they stack with no offsets."""
import numpy as np, cv2, json
from PIL import Image
from scipy import ndimage as ndi

src = np.array(Image.open('turn/part_00.png').convert('RGBA'))
H, W = src.shape[:2]
rgb = src[..., :3].copy(); a = src[..., 3]
# tidy cut-out edge: erode alpha 1px to drop the white fringe
a = (ndi.grey_erosion(a, size=(3, 3))).astype(np.uint8)

NECK_Y = 702   # collar line: head above, body below (with overlap)
body = np.dstack([rgb, a]).copy(); body[:NECK_Y - 12, :, 3] = 0
head = np.dstack([rgb, a]).copy(); head[NECK_Y:, :, 3] = 0

# feature boxes (x0,y0,x1,y1) in figure px, measured on the H1 front view
BOX = {'brows': [(128, 385, 280, 445), (325, 385, 478, 445)], 'eyes': [(145, 440, 268, 542), (342, 440, 462, 542)], 'mouth': [(236, 576, 394, 652)]}
mask = np.zeros((H, W), np.uint8)
for boxes in BOX.values():
    for x0, y0, x1, y1 in boxes:
        reg = rgb[y0:y1, x0:x1].astype(int)
        # feature pixels = dark ink or eye white/iris (anything not skin-like)
        r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
        skin = (r > 170) & (r - b > 45) & (g > 105) & (r - g > 25)
        m = ~skin
        m = ndi.binary_dilation(ndi.binary_fill_holes(ndi.binary_closing(m, iterations=3)), iterations=4)
        mask[y0:y1, x0:x1] |= m.astype(np.uint8)
clean = cv2.inpaint(rgb, mask * 255, 9, cv2.INPAINT_TELEA)
head_clean = np.dstack([clean, head[..., 3]])
Image.fromarray(head_clean).save('parts_v2/head_clean.png')
Image.fromarray(body).save('parts_v2/body_down.png')
for name, boxes in BOX.items():
    out = np.zeros((H, W, 4), np.uint8)
    for x0, y0, x1, y1 in boxes:
        m = mask[y0:y1, x0:x1].astype(np.float32)
        out[y0:y1, x0:x1, :3] = rgb[y0:y1, x0:x1]
        out[y0:y1, x0:x1, 3] = (ndi.gaussian_filter(m, 1.0) * 255).clip(0, 255).astype(np.uint8)
    Image.fromarray(out).save(f'parts_v2/feat_{name}.png')
# skin colour of the face for SVG lids / patches
sk = clean[470:520, 290:320].reshape(-1, 3).mean(0)
json.dump({'canvas': [W, H], 'neck_y': NECK_Y, 'boxes': BOX, 'skin': '#%02x%02x%02x' % tuple(int(v) for v in sk)}, open('parts_v2/meta.json', 'w'), indent=1)
print('ok skin', sk)
