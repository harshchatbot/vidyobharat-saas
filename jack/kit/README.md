# JACK scene kit

One command turns an `episode.json` into a finished Reel: voice, timeline, SFX + music mix, render, cover, script table and QA.
No hand-written `index.html` per video any more. The engine, scenes and characters are shared; a video is only data.

```bash
pip install numpy scipy soundfile            # + jack/library/qa/requirements.txt for the QA stage
python3 jack/kit/make.py RUN_DIR             # validate, voice, timeline, mix, compose, render, qa
python3 jack/kit/make.py RUN_DIR --dummy-voice --stages validate,voice,timeline,compose --preview 2,10,20
```

`RUN_DIR` must contain `episode.json`. Output:

| File | What |
|---|---|
| `<id>.mp4` | 1080x1920, 30 fps, H.264 + AAC, -14 LUFS |
| `cover.jpg` | frame at `cover_at` |
| `script.md` | script table + sources, the format `jack_qa.py` reads |
| `composition/` | engine copy + `episode.json`, `timeline.json`, `voice/*.wav`, `narration.wav`, `beats.json`, `cues.json` |
| `qa/qa_report.md` | QA result; production needs score 75+ |
| `state.json` | stages done, seconds per stage, last error in the standard error shape |

Stages are resumable: a voiced line is never re-voiced (delete `composition/voice/<id>.wav` to redo one).

## episode.json

```jsonc
{
  "id": "2026-12-01-upi",                 // file name of the mp4
  "title": "UPI: 2 second mein ...",
  "cover_at": "b03@0.5",                   // time ref for the cover frame
  "sources": ["https://... (what it backs up)"],
  "voice_style": "energetic",              // optional: default "natural" since 27 Dec 2026; "energetic" / "classic" = older voice steps
  "voices": {"bit": {"speaker": "aayan_hi_conversational", "model": "bulbul:v4-flash"}},  // optional per-episode voice override (auditions)
  "music_level": 0.07,
  "topic_tag": "ATM Fail ❌ Paisa Safe ✅",   // pinned 2-4 word topic title, whole video except the endcard (<= 28 chars)
  "teaser": "last tip = ₹100/day",          // optional small line under it; "teaser_until": "b10" hides it from then
  "personas": false,                        // default false: every character keeps its locked voice (user, 9 Dec 2026); true = heated lines switch to the Sarvam v4 social voice
  "lines": [                                // the script, in order; audio drives all timing
    {"id": "h01", "who": "harsh", "mood": "grin", "beat": "hook", "act": "angry",   // act: acting style (below)
     "shot": "wide",                       // optional: force a framing in set scenes (wide | cast id)
     "caption": "Roman Hinglish caption", "voice": "देवनागरी voice text, English tech words in Latin",
     "gap": 0.4,                           // optional pause before the line (default by speaker change / beat)
     "sfx": "digital_ping",                // optional: force an SFX at the line start
     "react": {"bit": "shocked"},          // optional: listeners' moods during this line
     "bubble": "...", "shake": true, "flash": true, "freeze": true, "wave": "harsh", "point": "harsh"}
  ],
  "scenes": [                               // each scene runs from its `from` line until the next scene
    {"type": "street", "from": "h01", "transition": "slide", "camera": "push", "mood": "tense",
     "params": {...}, "cast": [{"id": "harsh", "x": 520, "y": 1370, "scale": 1.35, "mood": "smile", "enter": "h02"}]},
    {"type": "endcard", "from": "outro"}
  ],
  "sfx": [{"at": "b07@0.5", "sfx": "comic_pop", "gain": 0.3}]   // optional extra cues
}
```

**Time refs** (`from`, `at`, `enter`, `exit`, `cover_at`): `"b04"` line start, `"b04@0.5"` halfway through the line,
`"b04:end"`, `"outro"`, or seconds.

**Speakers / cast**: ids from `library/characters/cast/cast.json` (`harsh`, `bit`, `anu`, `riya`, `panditji`, `sallu`,
`aditi`, `moudi`, `patelsir`, `neelu`). Harsh, Anu, Riya and Bit use the 2.5D rigs; side cast use their toon pose sheets
(mood picks the pose). **Since 5 Dec 2026 everyone speaks in Sarvam by default** (user: "lets use sarvam voice for
now"; `make.CLONE_DEFAULT`). With `"clone_voices": true`, Harsh and Anu speak in their own cloned voices
(IndicF5, `clone_tts.py`, refs in `jack/voice/*-clone-2026-11-27/`; needs the venv from `jack/voice/indicf5-handoff.md`,
or `JACK_F5_PYTHON`; their lines need all-Devanagari `voice_clone` when `voice` has Latin words). Everyone else uses the
locked Sarvam Bulbul v3 voices (Bit aayan, side cast from cast.json). Whole-line takes, best of 2 when Whisper is installed.
Fallback: clone -> Sarvam (rehan / pooja, logged in `voice/engines.json` and `state.json` `clone_fallback_lines`) ->
Sarvam retries -> Edge TTS if `edge-tts` is installed.

**Natural voice style** (default since 27 Dec 2026, user: "more natural ... the pace should be right"): three whole-line Sarvam takes, up
to two more at a corrected pace until one is clear and lands at 2.6-3.25 words/s, pauses inside a line at most .24 s, light EQ and 2:1
levelling. No pitch or tempo processing. `voice/engines.json` lists each line's words/s.

**Energetic voice style** (`"voice_style": "energetic"`, the default 4-27 Dec 2026; it pushed some lines past 4 words/s):
Sarvam lines get 3 hotter takes (temperature 1.0/.9/.95), clone lines 2 takes at speed .85; among takes Whisper reads
back well (match >= .85) the liveliest wins (`voice_energy.energy_score`: pitch range, presence, syllable rate). The
chosen take is then polished by `voice_energy.energize`: wider intonation and +0.5 semitone (Praat PSOLA, needs
`pip install praat-parselmouth`), ~5% faster, voice-matched presence EQ (dull recordings get up to +9 dB) and punchy
compression. If Whisper reads the polished line worse, it retries at half strength, then EQ only. Before the polish,
`voice_energy.natural_pauses` gives each whole-line take real breath where the text has , ! ? ... (TTS runs straight
through them; this is what made lines sound read out) and keeps other dips short. The timeline stage also warns about
lines that will sound read out: > 8 words without a pause mark, > 14 words, or bookish Hindi (`make.BOOKISH`). Per-character
settings live in `voice_energy.PER_WHO`. Try one line: `python3 jack/kit/voice_energy.py in.wav out.wav bit`.
Script tips that matter as much as the DSP: short bursts with "!" and "?", an interjection up front (अरे!, हाहा!,
देखो!), the punch word last. `"clone_voices": true` in episode.json brings back the clones. When Bit talks in a scene without Bit on stage, Bit pops in as a corner companion.

**Acting styles** (`"act"`, user approved 5 Dec 2026 after the reference-reel review; `voice_energy.ACTS`):
`angry`, `excited`, `sarcastic`, `scared`, `timid`, `calm`. Each sets the voice register (semitones up, on top of
the character's own lift), intonation, tempo, how long comma/!/? breaths are (heated acts run on; "..." always keeps
its full pause as the beat before a punchline), Sarvam pace, level after compression and how the take is picked
(calm/timid = clearest, the rest = liveliest clear take). Heated acts (angry/excited/sarcastic) also shorten the gap
between two heated lines to .08 s. Voices stay the locked ones (user, 9 Dec 2026); only with `"personas": true`
does a character whose locked voice has a bulbul:v4-flash persona (`make.PERSONA`) switch to it for the video.
Cloned lines use `jack/voice/<who>-acts/<act>.wav` + `.txt` as the reference when that file exists (record an
excited/angry clip and the clone copies its mood). The timeline stage warns when no line has an act, there is no
`topic_tag`, fewer than 3 characters speak, or all people scenes are in one place.

**Moods**: neutral, smile, grin, cool, shocked, scared, worried, sad, think, wink, proud, laugh, love.

**Beats** (drive SFX via `library/sfx/sfx_pick.py`): hook, doubt, question, concept, reveal, aha, twist, tip, cta, error,
notification, scene_change and any word from the SFX manifest's `uses`.

## Scene types (`engine/scenes/*.mjs`)

| type | use | params |
|---|---|---|
| `street` | real-world Indian street, traffic | `time` day/evening/night, `traffic`, `jam`, `props` [{id,x,y,w,at}] (real-world-v1), `sign` {text,x,y}, `clock`, `footpath` (default on when people are in the cast) |
| `set` | painted, softly blurred location behind the toon cast | `place` tapri/home/office/street/shop/atm/park, `board`, `pov`, `props` [{id,x,y,w}], `shots` |
| `room` | home interior | `palette` warm/cool/night, `window`, `furniture` sofa/bed (bedroom), `props` (real-world, `pack:"neon"` or `pack:"ws"`), `screen` {icon,text,at} |
| `phone` | app screen with messages/results appearing | `app` chat/search/list/alert, `title`, `items` [{text,sub,at,kind in/out/card/alert/result,icon}], `dive` {at,dur}: push into the screen, circuits, white flash ("going inside the mobile") |
| `space` | camera climbs through the clouds, over the India map, out to the globe; GPS satellites beam down to one city (Maps video) | `city` {lon,lat,label}, `climb` [ref,ref], `sats_at`, `beams_at`, `rings_at`, `found_at`, `label` {text,at,until} |
| `worldmap` | plane flies a dotted arc between two places, camera follows | `from`/`to` {lon,lat,label}, `at`, `until`, `zoom`, `title` {text,at} |
| `machine` | inside the machine: fibre/circuit FX, glowing nodes, packets | `fx` fibre/circuit/both, `hue`, `title` {text,at}, `nodes` [{icon,label,at,x,y,size}], `links` |
| `number` | one hero number counting up | `value`, `prefix`, `suffix`, `label`, `icon`, `at`, `decimals` |
| `steps` | 2-5 steps revealed one by one | `title`, `steps` [{icon,label,at}] |
| `versus` | free vs paid, myth vs fact | `left`/`right` {title,icon,color,at,items [{text,at,ok}]} |
| `tip` | the takeaway card | `heading`, `text`, `icon`, `at` |
| `title` | hook question / chapter card | `text`, `sub`, `icon`, `at`, `style` question/dark/brand/alert |
| `action` | people doing something in a real place | `place` (road = scrolling street, or any `set` place), `actors` 1-3 of {`who`, `do`, `x`, `scale`, `flip`, `mood`, `at`, `object`, `object_text`}, `sign` {text, at}, `props`. `do`: type (`screen`, `answer` {text, object, color, at}), ride (`passenger`), walk, run, call, show, inspect, search, give + take, sip, count, scan (`ok`), celebrate, sit, stand |
| `closeup` | opener: huge face + object + slammed amount | `who`, `mood`, `object`, `object_text`, `big`, `small`, `at`, `palette` red/yellow/blue/green/purple, `side` |
| `evidence` | detective board: pinned cards, red string, stamp | `title`, `cards` (2-5) [{who/object/icon, label, mood, at, x, y}], `links`, `stamp` {text,at,color} |
| `moneytrail` | notes fly between two accounts, balances count | `from`/`to` {who/object/icon, label, start, end, good}, `at`, `until`, `gate` {text,at,state open/block}, `title` {text,at}, `note` |
| `cutaway` | building sliced open, floors light up, a ball travels | `title`, `floors` (2-4) [{label, object/icon, at}], `dir` down/up, `packet` |
| `rail` | road through time with stops | `title`, `stops` (2-5) [{when, text, object/icon, at, bad}], `vehicle` (emoji) |
| `restore` | damaged photo wiped clean | `who` [1-2 cast ids] or `object`, `damage` faded/blurry/torn/locked, `before`, `after`, `at`, `until` |
| `callsplit` | phone call in split screen | `a`/`b` {who or object (e.g. "thief"), label, mood} |
| `crowd` | N of 100 people light up | `title`, `count`, `total`, `label`, `color`, `at`, `until` |
| `share` | share sheet: "Papa ko abhi bhejo" | `text`, `why`, `to` [{who,label}] (first one is picked), `at`, `like` |
| `film` | a clip rendered in 3D (Blender), full screen; captions, tag, sounds and QA stay the kit's | `clip` (folder of frames in `~/jack-film/<run>/<clip>/`), `offset`, `labels` [{text,x,y,at,until}], `title` {text,at}, `map`: true when the clip shows the map, `still` (cover only: seconds into the clip) |
| `endcard` | brand outro, Bit waving | `title`, `sub`, `cta`, `handle` |

Icons are neon-glass-v1 ids (`library/packs/neon-glass-v1/manifest.json`), props are real-world-v1 ids, or
world-space-v1 SVG props with `"pack": "ws"` (gps_satellite, plane, motorbike, scooter_ride, cow, mobile_tower,
pink_palace, mountain_road, sun, planets...; `library/packs/world-space-v1/assets.mjs`). `validate` lists
the valid ids when one is wrong.

`set`, `street` and `room` scenes cut between framings like a sitcom by default when 2+ people are on stage (`params.shots`: `"auto"`,
`false`, or `[{at, frame}]`): wide on the first line and every fourth line, otherwise a close-up of the speaker, plus a
cut to the listener's face for the second half of a punch line (beat comedy/twist/reveal/aha) whose `react` mood is strong.
The POV bar stays outside the camera; with a `topic_tag` it moves under the tag.

Scene option `night_at` (time ref): day turns to night inside the scene (sky darkens, stars come out), as in the
old hand-built videos. Example of the old effects together: `examples/gps-offline-skit/` (night street -> phone dive
-> Earth + satellites -> tapri).

Scene options: `transition` fade/slide/up/zoom/flash/cut/wipe/iris/whip/drop/spin/split, `camera` push/pull/drift/none, `zoom`, `lead` (seconds before
the `from` line that the scene starts, default 0.3), `mood` tense/wonder/play/win (music bed), `companion` {x,y} or false.

`object` ids are the hand-drawn hero objects in `engine/objects.mjs`; `validate` lists them. `who` in scene params is a cast id
with toon poses (not Bit).

**Animated text and camera**: every `.ttl` title comes in letter by letter (`text_style` on the episode or scene: drop, type, wave, flip,
rise), signs drop in on ropes and light up, and a line `"pop": {"text": "NAKLI!", "at": "p01@0.5", "until": "p01:end", "style": "slam | stamp | burst",
"y": 330}` slams a word on the picture. Every scene gets a tiny handheld float, a slow push, pan or pull (`camera`: push, pull, pan_l,
pan_r, drift, still) and a short hit on hook, twist and reveal lines.

**Action rig** (`engine/rig.mjs`): the character's own toon head (`toon-cast/<id>/heads`, made by `cut_heads.py`) on a drawn body with
two-bone arms and legs. New action = one function in `ACTIONS` returning a pose plus props, and a sound in `make.ACTION_SFX`.

**Cover**: `"cover": {"type": "closeup", "params": {...}}` renders a separate designed `cover.jpg` (any scene type works);
without it the cover is the frame at `cover_at`. Check it with `--preview cover`.

**Sounds that follow the picture**: each new scene has an entry sound and sounds for its key moments (`make.SCENE_SFX`,
`MOMENT_SFX`), transitions have their own (`TRANSITION_SFX`), and the picker avoids what the last 7 videos used. A scene's or
line's own `"sfx"` always wins. All ids: `library/sfx/manifest.json`.

**Variety check**: the timeline stage compares with the last runs in the same `runs/` folder and warns about repeated scene
types, scene order, opener and transitions, a missing cover and a missing share line (`make.variety_warnings`).

**3D clips**: frames live on the local disk (`JACK_FILM_HOME`, default `~/jack-film`), `film.json` = `{"fps": 24, "clips": {"c01": {"frames": 72}}}`. `compose` stops when a
clip is missing, half rendered or shorter than its scene. `serve.py` serves them to the renderer and to QA. The renderer itself is private, see the runbook.

## Adding a scene type

Create `engine/scenes/<type>.mjs` exporting `{ mount(el, params, api, scene), draw(t, window, state, api, scene) }`,
optionally `companion: {x, y}`. `api` has `T`, `pop`, `ease`, `clamp`, `lerp`, `lineAt`, `env`, `asset(pack, id)`.
Keep text inside the safe zone (y 200-1600, x ≤ 940 below y 1050); captions sit at y 1390-1600.

New scene types together: `examples/scooter-qr-new-styles/episode.json`. A story acted out: `examples/kangan-actions/episode.json`.

See `examples/upi-demo/episode.json` for a full 39 s video.
