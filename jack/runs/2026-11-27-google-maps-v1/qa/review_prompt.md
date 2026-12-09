# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
- `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/qa/review_keyframes_1.jpg`
- `/mnt/project-files/jack-runs/2026-11-27-google-maps-v1/qa/review_keyframes_2.jpg`

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
 1. [0:00.3] HARSH: Concert 7 baje... aur aage poora jam!
    scene: Evening street, Jaipur-style. Harsh + Riya on a scooter, stuck. Autos, cars, a bus, bikes honking. Big clock card "6:40 PM". Concert poster on a wall: "7 PM".
 2. [0:03.3] RIYA: Maps bol raha hai... left wali gali.
    scene: Riya holds up the phone. Map shows a red road and a blue route turning left.
 3. [0:06.8] HARSH: Gali?! Maps ko kaise pata, aage jam hai?
    scene: Harsh looks at the dark, narrow gali. Suspense music sting.
 4. [0:09.8] BIT: Kabhi socha hai... Maps ko yeh sab pata kaise chalta hai?
    scene: Bit bursts out of the phone on the handlebar. Time freezes (horns cut, everything goes grey except Bit).
 5. [0:13.0] HARSH: Umm... nahi toh!
    scene: Harsh blinks. Riya: deadpan face.
 6. [0:14.1] BIT: Chalo... upar chalte hain!
    scene: Bit grabs both and the camera flies straight up: rooftops → clouds → India from above → Earth → space with sun, planets and the galaxy behind.
 7. [0:17.2] BIT: Bees hazaar km upar... GPS satellites.
    scene: Satellites orbiting Earth, each with a ticking clock. Counter: "20,000 km".
 8. [0:20.5] BIT: Yeh har pal time ka signal bhejte hain.
    scene: Each satellite sends a pulse with a timestamp down to the phone. Slow motion.
 9. [0:23.4] BIT: Signal kitni der mein aaya... usse doori pata chalti hai.
    scene: One pulse arrives later than another. Distance rings grow around each satellite.
10. [0:27.2] BIT: Chaar satellite... aur tum mil gaye! Yahan!
    scene: Four rings cross at one point. Camera dives back down: world map → India → Jaipur → the street; a pin drops on Harsh's scooter. Ding.
11. [0:31.6] BIT: Ab traffic... sabke phone, bina naam ke, apni speed batate hain.
    scene: Back on the road from above. Every vehicle shows a tiny phone with a glowing dot. Dots crawl on the main road, zoom in the gali.
12. [0:36.8] BIT: Phone dheere chale? Sadak laal!
    scene: Main road turns red, gali turns blue.
13. [0:39.1] HARSH: Matlab... main bhi kisi ki red line hoon?!
    scene: Harsh realises: a red line runs under his own scooter. Comedy zoom on his face. Riya laughs.
14. [0:41.9] BIT: Haan! Berlin mein ek banda 99 phone thele mein le gaya... khaali sadak laal!
    scene: World map flight to Berlin. A man pulls a red wagon full of phones down an empty street; the map turns the street red. Card: "Berlin, 2020: 99 phones".
15. [0:48.0] RIYA: Pahunch gaye! Do minute baaki!
    scene: Back to Jaipur. They zoom through the gali. Concert gate, clock "6:58". Riya high-fives Harsh.
16. [0:50.8] BIT: Chhoti si tip... trip se pehle offline map download karo. GPS bina internet bhi chalta hai!
    scene: Bit floats with an "offline map" card + mountain road with no network bars.
17. [0:56.5] HARSH: Aise aur raaz ke liye... follow karo!
    scene: Harsh points at the camera, concert lights behind.

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {"type": "rewrite|manual", "hint": "how to fix"}}]
