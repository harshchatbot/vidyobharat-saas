# JACK autopilot: daily runbook

This is what the scheduled daily session (6:00 AM IST) does, start to finish, with no human in the loop until the
approval gate. Creative steps (topic choice, script, vision review) are done by Claude in that session; everything
else is a command. Target: post queued by ~9:00 AM IST for the playbook slot (weekdays 7 PM, Sat 12 PM, Sun 8:30 PM).

## 3D videos (user, 30 Dec 2026: "from now on, videos should be of this 3D type, with the existing characters")

Every video is a 3D film that lets people see how a real-world thing works. The 3D cast, sets and renderer are private (3D Harsh is modelled
on the owner's photo): `/mnt/project-files/jack-3d/kit3d/`. **Never copy them into this repository.** Everything below still applies
(topic, script, voices, sounds, QA 90+, post pack, queue) except the rules about 2D scene types: a 3D video is made of `film` scenes.

1. **Setup**: `pip install -q bpy==5.3.1 shapely mapbox_earcut pillow praat-parselmouth faster-whisper`; `export JACK_REPO=<repo>`; `cp -r /mnt/project-files/jack-3d/kit3d ~/k3` (run from the local copy).
2. **Cast in 3D**: Harsh, Pandit ji, Sallu, Bit. Use only these on screen until more are built. Locked Sarvam voices as always.
3. **Story shape**: panic or clash at a real place (hook) -> doubt -> Bit goes inside -> 3-5 clips that follow the thing on its journey
   (phone, tower, cable, bank, server...) -> 3D map or globe, always (`"map": true` on that scene) -> joke -> one tip -> share ask -> the last spoken line is the joke.
   30-36 s, about 85 words: every second costs about 2 minutes of rendering.
4. **episode.json**: 8-10 scenes `{"type": "film", "from": "p1", "transition": "cut", "sfx": "...", "note": "...", "params": {"clip": "c01"}}` + endcard.
   Cover: `{"type": "film", "params": {"clip": "c01", "still": 1.2, "title": {"text": "..."}}}`.
5. **Voice first**: `make.py $RUN --stages validate,voice,timeline`. Fix every warning now: a later change of length means rendering again.
   Also run `jack_qa.py script` and `jack_qa.asr_qa` on the voice files before any 3D frame is rendered, and re-voice unclear lines (`"voice_takes": 6`).
   Keep extra `sfx` more than .55 s away from a scene cut (one of the two sounds is dropped), and never let a caption line pass 8 words.
6. **film.py**: one function per clip in `$RUN/film.py` (worked example: `/mnt/project-files/jack-3d/kit3d/examples/video-call/`, helpers: `kit3d/README.md`).
   Look at stills of every clip at 3 moments before the full render: `python3 ~/k3/film3d.py $RUN still c01 0.1,0.5,0.9`. Fix cut-off heads, phones and signs.
7. **Render**: `python3 ~/k3/film3d.py $RUN render` (about 70-90 minutes, 2 processes, resumes where it stopped). Start it with
   run_in_background and a 2 h timeout, and stay in the turn (wait in calls of a few minutes, `film3d.py $RUN status`): work left running after a reply is stopped.
8. `make.py $RUN --stages mix,compose,render,qa`, then review, sign-off, post pack and queue as below. `new_toon_cast` in the sign-off means the 3D cast here.
9. **Fallback**: if the 3D render cannot be finished by 3 PM IST, make a 2D video from the sections below so that the slot is not missed, and say so.

## 0. Setup (each fresh cloud session, ~2 min)

```bash
cd <repo> && git fetch origin feature/content-autopilot-v1 && git checkout -B autopilot-run origin/feature/content-autopilot-v1
pip install -q numpy scipy soundfile httpx -r jack/library/qa/requirements.txt
python3 jack/autopilot/autopilot.py brief > /tmp/brief.json && cat /tmp/brief.json
```

If `already_queued_today` is not empty, stop: today is done.

**Learn from the last posts first (2 min).** The brief carries `learnings` (the rules file) and `recent_posts`
(IG/FB/YT views, hold = avg watch / length, saves per 1k, views vs channel median). If a post has a new 48h or 7d
reading since the last log line in `learnings_file`, add one line to its **Log**: numbers, vs median, and the most
likely reason (topic, hook, length, character, slot). Move a **Testing** rule to **In force** only when 2+ posts
back it; never invent a rule without numbers. Write the file in the project folder (`$JACK_AUTOPILOT_HOME/learnings.md`).

**Voices: Sarvam for everyone** (user, 5 Dec 2026: "lets use sarvam voice for now"; replaces the 29 Nov
clone rule). Harsh = rehan, Anu = pooja, Bit = aayan, side cast from cast.json. **Keep every character's voice the same as
decided** (user, 9 Dec 2026): no voice auditions, no `voices` overrides, no `"personas": true`. No IndicF5 install needed. Only if an episode sets `"clone_voices": true` install the clone engine
(jack/voice/indicf5-handoff.md).

```bash
pip install -q praat-parselmouth faster-whisper scipy soundfile   # energetic voice polish + take checks (4 Dec 2026)
```

Wait for `F5_READY` in /tmp/f5_install.log before the voice stage. The model (~1.4 GB, gated, Hugging Face access is
already set up) downloads on first use. CPU speed is ~18x slower than real time: ~5-8 min for a video's Harsh/Anu lines.

## 1. Topic (5 min)

1. Run trend research: `python3 apps/api/scripts/jack_hyperframes/trend_research.py run --topics apps/api/scripts/jack_hyperframes/trend_topics.json --out $RUN/trend_report.json`, then `select --report ... --history <avoid list>`.
2. Pick the top candidate that fits today's **pillar**, is not in `avoid_topics_last_30_days`, and has one real-world
   Indian moment (money, family, work, travel, study) plus one useful takeaway. Apply every **In force** rule in the
   learnings (e.g. a real panic or loss beats "here is a tool"; for a tool/repo pillar, open on the panic it fixes).
   In `$RUN/topic.md` note why, which learnings you applied, and which **Testing** item this video tests (one at most).
3. `RUN=$JACK_AUTOPILOT_HOME/runs/<date>-<slug>`; `mkdir -p $RUN`.

## 2. Script -> episode.json (10 min)

Write `$RUN/episode.json` in the scene-kit format (`jack/kit/README.md`; full example `jack/kit/examples/upi-demo/`).
Rules (from `jack/library/PRODUCTION-RULES.md` and the story format):

- Harsh's real moment -> doubt -> Bit's "Kabhi socha hai...?" -> "Chalo andar chalte hain" -> visual explanation
  (machine / steps / number / versus scenes) -> Harsh reaction with a laugh beat -> **one** takeaway (tip scene) -> CTA (today's `cta`) -> endcard.
- Natural Hinglish captions (Roman), Devanagari voice text with English tech words in Latin. Phrases <= 8 words.
  Aim for 30-38 s (~80-95 words), hard max 45 s. Follow the script rules in the learnings (save-worthy step-list
  takeaway with "save kar lo", last line + first comment end on a one-word-answer question).
  `make.py` prints `WARNING:` lines for pacing (over 38 s, no twist/joke/reveal by 15 s): fix them unless the
  story truly needs it, and say why in topic.md.
- (Only with `"clone_voices": true`) **Harsh and Anu lines also need `voice_clone`** whenever `voice` has any Latin letters: the same line fully in
  Devanagari (scan -> स्कैन, second -> सेकंड, follow -> फ़ॉलो, UPI -> यूपीआई). The clone garbles Latin words; validate fails without it.
  Lines under 6 words are the clone's weak spot: give Harsh/Anu fuller lines.
- **Write for the ear, not the page** (user, 4 Dec 2026: lines still sound read out). Read every line aloud in your
  head as Harsh/Anu would say it to a friend:
  - Spoken Hindi only: इस्तेमाल not उपयोग, मदद not सहायता, बस not केवल, ज़रूरी not आवश्यक (make.py warns on bookish words).
  - One thought per line, 6-12 words, a pause mark (, ! ? ...) at least every 8 words: that is where the voice breathes.
  - Start reactions with a real interjection (अरे!, हाहा!, उफ़्फ़!, अच्छा?, देखो!) and put the punch word last.
  - Use spoken glue: ना, यार, मतलब, तो, बस, अरे, हाँ; questions back to the other character; no full formal sentences.
  - Use "..." only for a real thinking beat (it becomes the longest pause, ~0.45 s).
  - Fix every `WARNING:` from the timeline stage about long stretches, long lines or bookish words before rendering.
- **3+ characters, side cast in most videos** (user, 5 Dec 2026: "why only 2 characters always, we can use more"):
  every video has at least 3 speaking characters (Harsh + Anu and/or a side character, plus Bit). `brief` prints
  `side_cast`; when `side_cast_due` is true a side character is required, otherwise still use one whenever the
  story allows. The side character **causes or argues** the problem (Patel Sir on money, Sallu at his shop/tapri,
  Pandit ji on family/tradition, Aditi in office, Mou di on health, Neelu on travel), rotating to one not in
  `used_recently`. Max 2 side characters. Up to 3 people on stage in one scene (auto spacing). One-off characters must be voiced.
- **2+ locations per video** (user, 5 Dec 2026: "earlier there were different scenes like on a road, near a shop"):
  never one background for all people scenes. Move the story: road (`street` scene type: traffic, shops, toon cast on
  the footpath) -> shop (`set` place `shop` with a `board` like "SALLU GENERAL STORE") -> home (`set` home or `room`)
  -> office, tapri, atm, park. Pick places that fit the story (ATM topic = atm set). Real-world props
  (`params.props`, real-world-v1 ids) add detail: auto_rickshaw, scooter, kirana_shop, tree, streetlight, tv.
- **A map in every video** (user, 27 Dec 2026: "ensure to use the map animations always as they are most liked by everyone"):
  one `worldmap` (route between places: who is where, where the money, parcel or complaint went) or `space` (city -> India ->
  globe, signals to a city). The no-repeat rule never pushes the map out; change its place, route, `zoom` and position in the
  story instead. If the story has no place, give it one (the character's city to the company's or helpline's city).
- **Minimum pauses** (user, 9 Dec 2026): the kit already keeps breaths short and gaps snappy; don't add `gap`
  values or "..." except for the one punchline beat.
- **Use the big effects, not only people scenes** (user, 5 Dec 2026: "are we not using those effects anymore?"):
  every explainer gets at least one "wow" visual from the old hand-built videos: `phone` with `dive` (going inside
  the mobile, then a `machine` or `space` scene), `space` (zoom out from the city to the Earth, satellites/signals),
  `worldmap` (plane flight between places), `night_at` (day turns to night: late-night panic stories), `room`
  `furniture: "bed"` (late night in bed). Use world-space props (`"pack": "ws"`) and real-world props for detail.
  Example: `jack/kit/examples/gps-offline-skit/`.
- **Different animations every day** (user, 26 Dec 2026: "we are usually using few selected ones only"; 14-26 Dec almost
  every video was people -> phone -> map -> machine -> people -> steps). `brief` prints `variety`: use 2+ scene types from
  `use_these`, never repeat an order in `last_scene_orders`, do not open like `last_opener`, mix 3+ transitions
  (wipe, iris, whip, drop, spin, split, slide, up, zoom, flash). The timeline stage warns when a video repeats. Pick by meaning:
  - money cheated or lost -> `moneytrail`, `evidence`, `callsplit` (caller vs family, `object: "thief"`);
  - how a system works -> `cutaway` (floors), `machine`, `space`; - time running out or years passing -> `rail`;
  - old photo, video, voice -> `restore`; - a sourced "X out of 100" -> `crowd`; - first 2 seconds -> `closeup`, `callsplit`, `street`, `restore`.
  Objects for these scenes: `engine/objects.mjs` (qr, passbook, note, cash, wallet, phone, otp, card, letter, photo, sim, memorycard,
  scooter, key, lock, bell, heart, laptop, thief). This rule is about pictures only: voices and characters stay as decided.
  The map is not part of this rule: it is in every video.
- **People do things, they don't explain** (user, 27 Dec 2026: "we are explaining more in a chat format ... Patel sir typing on a
  computer or Harsh riding a scooter ... so people can actually visualize that instead of reading text"). For every line ask "what
  would I film here?" and use an `action` scene (kit README): 3+ of them per video, 3+ different `do`s, first ones in `variety.do_these`.
  At most 2 text screens (phone, steps, versus, machine, tip, title). No chat screen unless the chat is the evidence. At most one `set`
  scene, because people only stand there. The timeline stage warns about all of these.
  - looked it up, filled a form -> `type` with `answer`; - went there -> `ride`, `walk`, `run`; - lost something -> `search`;
  - checked it -> `inspect`, `scan`; - paid, returned -> `give` + `take`, `count`; - got a call -> `call`; - it worked -> `celebrate`.
- **Text moves too**: titles and signs animate by themselves. Give the place a `sign` ("SONA TEST CENTRE") and slam 1-3 key words with a
  line `pop` ("NAKLI!" stamp, "DOUBLE!" burst). The camera adds slight shake, pan and zoom to every scene; don't add more.
- **Designed cover** (26 Dec 2026: every cover was the same row of shocked people): set `"cover": {"params": {...}}` (closeup scene
  params): one big face, the key object, the amount, 3-5 words. Change `palette` and `side` from the last cover. Look at it:
  `make.py $RUN --stages compose --preview cover`.
- **Sounds that fit the story** (user, 26 Dec 2026: "new sfx relevant to content"): new scenes bring their own sounds (pins, stamp, notes,
  ring, ding). Add 1-2 that name the story with a line `"sfx"` or the episode `"sfx"` list: scooter_start, cooker_whistle, temple_bell,
  door_knock, typing, coins, cash_register, lock_open, tabla_tihai (instead of ba_dun_tss)... Skip `worn_out_sounds`.
- **Ask for the share** (user, 26 Dec 2026: likes and shares are too low; shares were 0 on nearly every post): right after the payoff one
  spoken line names WHO to send it to and WHY now ("Papa ko abhi bhejo, agla QR unhe aa sakta hai"), over a `share` scene with a
  small `like` nudge. It replaces the spoken follow line; "Follow karo" stays on the endcard and in the caption. Never more than one
  spoken ask besides "save kar lo". Caption line 2 repeats the same person.
- **Hook + pinned topic tag** (reference-reel review, user approved 5 Dec 2026):
  - `"topic_tag"`: 2-4 words pinned at the top for the whole video, readable muted, ideally promising the twist
    ("ATM Fail ❌ Paisa Safe ✅", "Root Cause Analysis", "Bug ❌ Feature ✅"). Max 28 characters.
  - `"teaser"`: one small line under it that makes people wait ("last tip = ₹100/day", "end mein twist 🤣");
    `"teaser_until"` (a time ref) hides it once paid off.
  - The first spoken line opens **in the middle of the clash** (an accusation, a panic shout), not a set-up.
- **Natural voices, easy pace** (user, 27 Dec 2026: "sound our voices more natural ... the pace should be right so that people can
  understand"): the default `natural` voice style keeps each locked voice's own pitch and lands every line at 2.6-3.25 words/s.
  Don't set `voice_energy` or `voice_style`. Keep to 30-38 s by writing fewer words (85-100), never by speeding up.
- **Acting styles** (`"act"` on lines): angry, excited, sarcastic, scared, timid, calm. Give every argument, panic
  and comedy line one: it sets how freely the voice acts the line. The character's locked voice never changes. Write lines that **answer** the previous one
  (mock praise, "Waah! Kya joke hai!", a dumb excuse, then the punch) instead of each character stating facts.
- **Set scenes cut like a sitcom by default** (wide, speaker close-up, listener reaction close-up). Put a strong
  `react` mood (shocked, laugh, angry...) on punch lines so the cut lands on the listener's face; force a framing
  with `"shot": "wide"` or a cast id when needed.
- Every number or "sabse" claim needs a source URL in `sources`. If you cannot source it, cut it.
- Set `beat` on hook/doubt/question/concept/reveal/aha/tip/cta lines so SFX land on meaning.

Then: `python3 jack/kit/make.py $RUN --stages validate,voice,timeline` and
`python3 jack/library/qa/jack_qa.py script --run $RUN --timeline $RUN/composition/timeline.json`. Fix errors (max 3 rounds).

## 3. Produce (10-15 min)

```bash
python3 jack/kit/make.py $RUN --stages compose --preview 2,8,14,20,26,32,38   # look at the frames, fix layout
python3 jack/autopilot/autopilot.py produce $RUN                                 # voice..render..qa
```

(Clone runs only) Check `clone_fallback_lines` in `$RUN/state.json` after the voice stage. If it is not empty, Harsh/Anu got the
Sarvam fallback: read the WARNING line, fix (install finished? `JACK_F5_PYTHON`?), delete those lines' `composition/voice/<id>.json`
and re-run the voice stage once. If it still falls back, carry on (never miss the slot) but say so in the run summary.

After the QA loop, do the vision review it asks for: read `qa/review_prompt.md` and the `qa/review_keyframes_*.jpg`
sheets, write `qa/review.json`, re-run `jack_qa.py check --run $RUN --script $RUN/script.md --review $RUN/qa/review.json`.
Then write the sign-off `qa/signoff.json` (queue refuses without it; the QA score can't see a missing head or an empty
stage): `{"checks": {"faces_whole": true, "speaker_on_screen": true, "staging_makes_sense": true, "voice_clear": true,
"captions_readable": true, "new_toon_cast": true}, "notes": "..."}`. Any false means fix and re-render, never post.
If the score is under `qa_min` (90): fix the episode (shorter lines, layout, missing beats) and run `produce` again,
max `max_produce_rounds` (3). Still under 90: record `--status draft`, send the user the draft + `qa_report.md`, stop.
Never post under 90. After writing qa/signoff.json, re-run `jack_qa.py check` so the sign-off counts in the score (a failed sign-off check is an error).

## 4. Post pack (3 min)

Write `$RUN/post-pack.md` in the publish format (`apps/api/tests/fixtures/jack_publish/post-pack.md`):
two IG/FB caption options, 3-5 hashtags, YouTube title (<= 100 chars, ends `#shorts`) and description with sources,
pinned comment with today's CTA. Never mention rangmanchai.com.

## 5. Queue + gate (1 min)

```bash
python3 jack/autopilot/autopilot.py queue $RUN       # queues IG + FB + YT at today's slot, applies policy.json
python3 jack/autopilot/autopilot.py record $RUN --status queued
```

- Gate `ask` (or auto-post not yet allowed): send the user the MP4, cover, caption A and the QA score with a one-tap
  OK card. On their OK: `python3 -m app.services.jack_publish approve <item> --by <name>` (from `apps/api`).
- Gate `auto`: already approved by `autopilot`; send the user the links/summary for information.
- If the publish store is not configured in this environment, put the MP4, cover and post pack in the project folder
  and tell the user (manual posting fallback).

## 6. Report

One short message: topic, QA score, slot, platforms, and what the user needs to do (OK or nothing). Update the
content calendar / tracker row for the day.
