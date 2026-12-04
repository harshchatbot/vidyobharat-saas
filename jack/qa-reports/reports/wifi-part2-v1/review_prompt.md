# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
- `/mnt/project-files/jack-qa/reports/wifi-part2-v1/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/wifi-part2-v1/review_keyframes_2.jpg`

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
 1. [0:00.3] BIT: Tumhari photo is waqt kahin nahi ja rahi... woh yahaan phansi hai!
    scene: HOOK (cold open). Inside the phone: a dim waiting room, a big clock ticking on the wall, Bit and the photo pieces stuck in a queue. Title: "Photo bheji... par gayi kahan?"
 2. [0:05.2] HARSH: Metro mein baith gaya! Maa ko photo bhej deta hoon... Send!
    scene: Rewind. Metro carriage, afternoon sun through the windows. Harsh takes a selfie, taps Send.
 3. [0:08.8] HARSH: Arre... network gaya! Aur yeh ghadi ka nishaan kya hai?
    scene: Train enters a tunnel, windows go dark, network bars drop, a clock icon appears on the photo.
 4. [0:11.9] BIT: Yaad hai kal maine poocha tha, agar internet lauta hi nahi toh? Aaj wahi hua hai!
    scene: Bit pops out of the phone.
 5. [0:15.8] HARSH: Toh meri photo ka kya hoga?
    scene: Harsh.
 6. [0:17.4] BIT: Chalo, andar chalkar dekhte hain!
    scene: Bit grabs his finger, dive into the phone.
 7. [0:19.6] BIT: Tumhari photo ke tukde, yaani hum, phone ke andar ek waiting room mein line lagakar baith jaate hain. Ise outbox kehte hain.
    scene: Outbox waiting room: photo pieces sit in a line on a bench, a sign says OUTBOX, a clock on the wall.
 8. [0:26.0] BIT: Phone baar-baar darwaaza khatkhatata hai... network hai kya? Pehle jaldi-jaldi, phir ruk-ruk kar, taaki battery bache.
    scene: A door marked NETWORK: the phone knocks, "Network hai?", closed... knocks again with longer gaps (timer shows 1s, 2s, 4s, 8s).
 9. [0:31.9] HARSH: Aur agar maine app band kar diya toh?
    scene: Cut to Harsh.
10. [0:33.9] BIT: Fikr mat karo! Hum phone ki memory mein surakshit hain. App band karo, phone band karo... hum yahin rahenge.
    scene: The waiting room is inside a safe vault labelled PHONE MEMORY. App closes, phone switches off, the vault stays lit.
11. [0:39.1] BIT: Bas ek galti mat karna. Bhejne se pehle app delete kiya, toh hum bhi gaye.
    scene: Red warning: a trash can sucks the waiting room in.
12. [0:42.6] BIT: Aur jaise hi station aaya, network lauta... hum sab ek saath, furrr!
    scene: Train reaches the station, daylight, bars come back, the door flies open, pieces rush out.
13. [0:46.1] HARSH: Ghadi gayi, tick aa gaya!
    scene: Phone: clock turns into a tick, Maa replies "Shabaash beta".
14. [0:47.4] BIT: Toh yaad rakhna: ghadi matlab intezaar, tick matlab pahunch gaya.
    scene: Bit, takeaway card: ⏱ = intezaar, ✓ = pahunch gaya.
15. [0:50.4] BIT: Par server se tumhari photo Maa ke phone tak kaise pahunchti hai?
    scene: Bit tease.
16. [0:53.4] HARSH: Part 3 ke liye follow karo!
    scene: Harsh points at camera. End card: PART 3.

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {"type": "rewrite|manual", "hint": "how to fix"}}]
