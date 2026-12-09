"""Bring Gemini's Anu sheet on-model: green kurti -> teal, beige dupatta -> mustard, skin warmer (cast tone), outlines bolder.
python3 fix_anu.py  (anu/sheet_gemini.png -> anu/sheet.png), then python3 cut_cast.py anu"""
import numpy as np, cv2, os
D = os.path.dirname(os.path.abspath(__file__)) + '/anu'
bgr = cv2.imread(f'{D}/sheet_gemini.png')
hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV).astype(np.float32)   # H 0-180, S,V 0-255
H, S, V = hsv[..., 0], hsv[..., 1], hsv[..., 2]
kurti = (H > 55) & (H < 95) & (S > 22) & (V > 25) & (V < 200)
dup = (H > 12) & (H < 26) & (S > 18) & (S < 75) & (V > 120)
skin = (H >= 4) & (H <= 14) & (S > 60) & (S < 140) & (V > 150)
k = np.ones((3, 3), np.uint8)
kurti = cv2.morphologyEx(kurti.astype(np.uint8), cv2.MORPH_OPEN, k).astype(bool)
dup = cv2.morphologyEx(dup.astype(np.uint8), cv2.MORPH_OPEN, k).astype(bool)
out = hsv.copy()
# kurti: teal, keep the cel shading (value) but lift it
out[..., 0][kurti] = 92; out[..., 1][kurti] = np.clip(S[kurti] * 3.2 + 60, 0, 230); out[..., 2][kurti] = np.clip(V[kurti] * 1.22, 0, 255)
# dupatta: mustard, keep shading
out[..., 0][dup] = 21; out[..., 1][dup] = np.clip(S[dup] * 3.0 + 90, 0, 220); out[..., 2][dup] = np.clip(V[dup] * 0.98, 0, 255)
res = cv2.cvtColor(out.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
# skin: warm medium-brown like the rest of the cast (Harsh ~ #e49e76)
res[skin] *= np.array([0.74, 0.82, 0.91])   # BGR
res = np.clip(res, 0, 255).astype(np.uint8)
# bolder outline: grow the dark ink lines by ~1px
lum = cv2.cvtColor(res, cv2.COLOR_BGR2GRAY)
ink = (lum < 70).astype(np.uint8)
n, lab, st, _ = cv2.connectedComponentsWithStats(ink, 8)
ink = np.isin(lab, np.nonzero(st[:, cv2.CC_STAT_AREA] >= 120)[0][1:]).astype(np.uint8)   # real lines only, not texture specks
grow = cv2.dilate(ink, np.ones((3, 3), np.uint8)).astype(bool) & ~ink.astype(bool) & (lum < 235)
res[grow] = (res[grow] * 0.25 + np.array([20, 20, 22]) * 0.75).astype(np.uint8)
cv2.imwrite(f'{D}/sheet.png', res)
print('kurti px', kurti.sum(), 'dupatta px', dup.sum(), 'skin px', skin.sum())
