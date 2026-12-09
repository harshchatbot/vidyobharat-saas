# Toon cast pose sets: QA (28 Nov)

Files: `toon-cast/<id>/sheet.png` (Gemini original), `toon-cast/<id>/poses/<pose>.png` (transparent, same canvas per character, feet on one baseline, head column centred so pose swaps don't jump), `poses/poses.json`. Contact sheet: `toon_cast_contact.png`. Re-cut: `python3 cut_cast.py [id ...]`.

Cutting fixes applied: poses that touch on the sheet are split along a seam that avoids the drawing; white trapped between two poses removed; the Gemini sparkle watermark on the last pose's shoe is replaced by a mirror of the other foot (harsh, riya, pandit, sallu, patel, moudi).

| Character | Poses | Verdict | Notes |
|---|---|---|---|
| Harsh | 7 | PASS | Matches H1 exactly. Angry is combined with pointing; no thumbs-up. |
| Anu | 8 | PASS (fixed in code) | Gemini drew green/beige; `fix_anu.py` recolours to teal kurti + mustard dupatta, warms skin to the cast tone and thickens outlines (original kept as `sheet_gemini.png`). Pose 5's pointing hand overlapped pose 6 and is handed back (HANDOFF in cut_cast.py). Still open: sandals vs sneakers change between poses. |
| Riya | 8 | PASS* | High bun instead of the ponytail. Looks good; keep unless user wants the ponytail. |
| Pandit ji | 7 | PASS | Cracked phone kept. Wave + point combined in one pose. No choti visible. |
| Sallu | 7 | PASS | Angry combined with pointing. |
| Aditi | 8 | PASS | Drawn shorter than the others (scale up ~1.15 in scenes). Bindi appears in some poses only. |
| Patel Sir | 7 | 6 usable | angry_point is BLOCKED (5 Dec 2026): Gemini drew 3 arms (crossed + pointing); engine TOON_BLOCK hides it until a redrawn angry pose replaces it. |
| Mou di | 7 | PASS | No wave pose. Faint mirror seam at the saree hem in `panic`. |
| Neelu | 8 | PASS | Clean. |

Also fixed (29 Nov): canvas widened so pointing hands are never clipped; trapped background between arm and body removed (GAPS in cut_cast.py) for harsh, anu, aditi, patel, neelu.
