# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
- `/mnt/project-files/jack-runs/2026-11-28-maps-story-teaser/qa/review_keyframes_1.jpg`

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
 1. [0:00.5] SALLU: Hau miyan! Concert shuru, tum kidhar ho?!
 2. [0:03.2] HARSH: Jam mein phansa hoon yaar!
 3. [0:04.8] SALLU: Nakko tension! Maps khol... Maps sab jaanta hai!
 4. [0:07.8] HARSH: Par Maps ko pata kaise chalta hai?
 5. [0:10.2] BIT: Aaj shaam 7 baje... main dikhata hoon!
 6. [0:13.1] SALLU: Jaldi aao... biryani thandi ho rai!

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {"type": "rewrite|manual", "hint": "how to fix"}}]
