# Vision + script review (done by the Claude running the video thread)

Open each image below with the Read tool, then write `review.json` next to this file and re-run
`jack_qa.py check ... --review review.json` (or `loop`) so the findings join the report.

Key-frame sheets (one tile per voice line, mid-line; label = time + speaker; text under the tile = planned scene):
- `/mnt/project-files/jack-qa/reports/save-story-v3/review_keyframes_1.jpg`
- `/mnt/project-files/jack-qa/reports/save-story-v3/review_keyframes_2.jpg`

Check every tile against its planned scene and against the brand rules:
1. Semantic match: does the frame show what the scene needs? (e.g. a metro needs passengers; "dark tunnel" must be dark;
   Bit must be inside the machine; Harsh in the real world). Flag missing props/people, wrong setting, wrong mood.
2. Characters: Bit/Harsh on model (no broken limbs, missing face, wrong expression for the line), not cut by the frame.
3. Text: readable at phone size, no typos, Hinglish captions match the voice, no overlaps, nothing under the Reels UI.
4. Empty/boring frames: large empty areas, nothing happening, placeholder shapes, debug text.
5. Brand: no rangmanchai.com, follow handle is @thetechnologyfiction, palette consistent.

Script (all lines, in order):
 1. [0:00.3] BIT: Ek chhota sa save... aur ek second mein, sab kuch gaayab hone wala tha!
    scene: HOOK (cold open): inside the phone, red NO INTERNET, Bit locked in his envelope. Title: "SAVE dabane ke 1 second baad kya hota hai?" Then rewind.
 2. [0:05.3] HARSH: Bas, ho gaya! Dost ke birthday ka poora message likh liya... Save!
    scene: Bedroom, night. Harsh sits cross-legged on his bed, only the phone's glow on his face, fan turning, fairy lights. He finishes typing with a big thumb tap.
 3. [0:08.9] HARSH: Ek minute... kya yeh save hua bhi, ya nahi?
    scene: Pause. Camera pushes in on his face. Eyebrow goes up. Quick zoom on the phone.
 4. [0:11.2] BIT: Arre Harsh! Kabhi socha hai? Is chhote se Save button ke peeche, asal mein hota kya hai?
    scene: Bit pops out of the phone screen in a burst of light, floats in front of Harsh's nose.
 5. [0:15.2] HARSH: Umm... nahi toh, kabhi socha hi nahi!
    scene: Harsh scratches his head, sunglasses slide up.
 6. [0:17.0] BIT: Chalo, main dikhata hoon!
    scene: Bit grins, grabs Harsh's finger. Camera dives into the phone screen (zoom tunnel through pixels).
 7. [0:18.6] BIT: Tumhara message chhote-chhote tukdon mein bant jaata hai... aur unmein se ek, main hoon! Mujhe ek lock waale lifaafe mein band karke, router ki taraf bheja jaata hai!
    scene: Inside the phone. The message breaks into glowing pieces. One of them is Bit. Bit gets sealed in a locked envelope and shot toward the router.
 8. [0:26.1] BIT: Tabhi... Wi-Fi chala gaya!
    scene: Lights flicker, everything turns red, Bit freezes mid-air. Cut to Harsh's worried face outside.
 9. [0:27.5] HARSH: Arre yaar! Mera message gaya?
    scene: Cut to Harsh, worried.
10. [0:28.9] BIT: Tension mat lo! Tumhare phone ne ek copy sambhaal kar rakhi thi. Wi-Fi aate hi, usne mujhe dobara bhej diya!
    scene: A copy of Bit glows safely inside the phone's memory. Wi-Fi bars come back.
11. [0:34.7] BIT: Ab main roshni bankar cable mein daudta hoon! Itni tez, ki ek second mein dharti ke paanch chakkar laga loon!
    scene: Fibre tunnel at light speed (wire_fx), Earth spinning behind with a ×5 counter.
12. [0:39.8] BIT: Server pehchaanta hai, ki yeh tum hi ho! Aur mujhe do alag-alag data centre ke servers mein save kar deta hai. Ek kharaab bhi ho jaaye, toh doosra hai na!
    scene: Data centre: scanner checks Bit, then Bit splits into two copies landing in DATA CENTRE 1 and DATA CENTRE 2 server racks.
13. [0:47.0] BIT: Aur yeh chhota sa tick? Matlab main sahi-salaamat pahunch gaya! Toh agli baar phone band karne se pehle, yeh tick zaroor dekhna!
    scene: Back to the bedroom. A small tick pops on Harsh's screen with a sparkle.
14. [0:52.9] HARSH: Waah! Itna sab kuch... bas ek second mein?
    scene: Harsh flops back on the bed, amazed.
15. [0:54.9] BIT: Par agar Wi-Fi kabhi lauta hi nahi, toh?
    scene: Bit winks: Part 2 tease.
16. [0:56.8] HARSH: Part 2 ke liye follow karo!
    scene: Harsh points at the viewer. Morning outro: Riya replies, PART 2 card.

Check the script for: natural Hinglish (no bookish/translated Hindi), hook strength in the first 2 s,
story format (Harsh moment → doubt → Bit "kabhi socha hai?" → visual adventure → takeaway → CTA),
factual accuracy of every claim (verify; cite a source URL for numbers/records), one useful takeaway.

review.json format — a list of issues (empty list = all good):
[{"stage": "visual|script", "severity": "error|warn|info", "code": "semantic_mismatch|character_off_model|typo|boring_frame|hinglish|hook|fact|other",
   "t": 12.3, "what": "short problem", "detail": "what exactly", "fix": {"type": "rewrite|manual", "hint": "how to fix"}}]
