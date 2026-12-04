# JACK production rules (user, 28 Nov 2026)

Every JACK video must follow these. Video threads: read this before writing a script.

1. **Language:** natural Hinglish, the way friends talk. No bookish or translated Hindi.
2. **Emotional connect:** open on a real, relatable Indian problem (money, family, work, health, travel, study). The viewer should think "yeh toh mere saath hota hai".
3. **Comedy in between:** at least one real laugh beat per video (a character gag, a reaction, a meme SFX in a voice pause), never at the cost of the explanation.
4. **Emotional intelligence:** characters react like people. Worry, relief, teasing, care. Land on a warm feeling plus one useful takeaway.
5. **SFX on meaning, on time:** every SFX matches what happens at that exact moment (beats.json from word timings -> sfx_pick.py). No random whooshes. User-provided assets and SFX are approved to use freely (Mario sounds stay blocked: Nintendo copyright).
6. **Cast:** recurring side characters from `characters/cast/cast.json` with their fixed names, voices and signature words. Max 2 side characters per video.
7. **QA bar:** `qa/jack_qa.py` PASS now means zero errors AND score 75+. A 60 that "passes" is not production-ready: fix warnings and re-run until 75+.
