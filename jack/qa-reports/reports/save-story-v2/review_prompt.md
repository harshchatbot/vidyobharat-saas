# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
- `/mnt/project-files/jack-qa/reports/save-story-v2/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v2/review_keyframes_2.jpg`

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
 1. [0:00.3] BIT: Ek chhota sa save... aur ek second mein sab kuch gaayab hone wala tha!
 2. [0:05.6] HARSH: Bas... ho gaya! Dost ke birthday ka poora lamba message likh liya. Save!
    scene: Bedroom, night. Harsh sits cross-legged on his bed, only the phone's glow on his face, fan turning, fairy lights. He finishes typing with a big thumb tap.
 3. [0:09.7] HARSH: Ek minute... kya yeh save hua bhi, ya nahi?
    scene: Pause. Camera pushes in on his face. Eyebrow goes up. Quick zoom on the phone.
 4. [0:12.4] BIT: Arre Harsh! Kabhi socha hai, is chhote se Save button ko dabane ke baad asal mein hota kya hai?
    scene: Bit pops out of the phone screen in a burst of light, floats in front of Harsh's nose.
 5. [0:16.8] HARSH: Umm... nahi toh, kabhi socha hi nahi.
    scene: Harsh scratches his head, sunglasses slide up.
 6. [0:18.6] BIT: Chalo, main dikhata hoon!
    scene: Bit grins, grabs Harsh's finger. Camera dives into the phone screen (zoom tunnel through pixels).
 7. [0:20.4] BIT: Tumhara message chhote-chhote tukdon mein bant jaata hai... aur unmein se ek main hoon. Mujhe ek lock waale lifaafe mein band karke router ki taraf bheja jaata hai.
    scene: Inside the phone. The message breaks into glowing pieces. One of them is Bit. Bit gets sealed in a locked envelope and shot toward the router.
 8. [0:28.4] BIT: Tabhi... Wi-Fi chala gaya!
    scene: Lights flicker, everything turns red, Bit freezes mid-air. Cut to Harsh's worried face outside.
 9. [0:29.9] HARSH: Arre yaar! Mera message gaya?
    scene: Lights flicker, everything turns red, Bit freezes mid-air. Cut to Harsh's worried face outside.
10. [0:31.4] BIT: Tension mat lo! Tumhare phone ne ek copy sambhaal kar rakhi thi. Wi-Fi aate hi usne mujhe dobara bhej diya.
    scene: A copy of Bit glows safely inside the phone's memory. Wi-Fi bars come back.
11. [0:37.1] BIT: Ab main roshni bankar cable mein daudta hoon, itni tez ki ek second mein dharti ke paanch chakkar laga loon!
    scene: Fibre tunnel at light speed (wire_fx), Earth spinning behind with a ×5 counter.
12. [0:42.3] BIT: Server pehchaanta hai ki yeh tum hi ho, aur mujhe do alag-alag data centre ke servers mein save kar deta hai. Ek kharaab bhi ho jaaye, toh doosra hai na!
    scene: Data centre. A scanner checks Bit (shield + key icons), then Bit splits into two copies landing in two different buildings.
13. [0:49.8] BIT: Aur yeh chhota sa tick? Matlab main sahi-salaamat pahunch gaya. Toh agli baar phone band karne se pehle yeh tick zaroor dekhna.
    scene: Back to the bedroom. A small tick pops on Harsh's screen with a sparkle.
14. [0:55.4] HARSH: Waah! Itna sab kuch... bas ek second mein?
    scene: Harsh flops back on the bed, amazed.
15. [0:57.5] BIT: Par agar Wi-Fi kabhi lauta hi nahi, toh?
    scene: Bit winks at camera; Harsh points at the viewer. End card: "Part 2".
16. [0:59.3] HARSH: Part 2 ke liye follow karo!
    scene: Bit winks at camera; Harsh points at the viewer. End card: "Part 2".

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {"type": "rewrite|manual", "hint": "how to fix"}}]
