# JACK studio: tools, library and video sources

Everything the JACK video pipeline ("The Technology Fiction" Reels/Shorts) built outside the API code.
The API-side pieces (trend research, publish step, content engine) live in `apps/api/app/services/jack_*`.

| Folder | What is in it |
|---|---|
| `library/PRODUCTION-RULES.md` | Rules every video follows (Hinglish, emotion + comedy, semantic SFX, cast, QA 75+) |
| `library/characters/` | Character code and small sprites: Bit, Harsh, Anu, Riya, Arjun, Harsh toon rig, toon cast poses, `cast/cast.json` (side cast with locked voices) |
| `library/packs/` | Asset packs: `neon-glass-v1` (44 icons), `real-world-v1`, `world-space-v1` |
| `library/fx/wire_fx.mjs` | Cinematic fibre + circuit effect |
| `library/qa/` | `jack_qa.py` quality gate and self-correction loop, `dom_probe.mjs`, `qa_config.json` |
| `library/sfx/` | SFX `manifest.json` and `sfx_pick.py` (beat-based picker) |
| `voice/` | Voice recipes: `gen-phrases-energetic.py`, IndicF5 handoff and Sarvam notes, recording guides |
| `episode-scripts/` | Approved scripts per video |
| `runs/<date>-<video>/` | Reusable composition and source files per video (mjs, html, py, beats/timeline json, post packs) |
| `qa-reports/` | QA reports (md/json) |
| `research/` | Trend research outputs and topic shortlists |
| `leadmagnets/` | PDF generator scripts |
| `brand/` | Brand packs (IG/YouTube) and small brand images |
| `infra/` | Home GPU data center plan |

## What is not in Git

Rendered MP4s, voice WAVs (including cloned voices), QA frame dumps and DOM probes, images over 300 KB,
third-party SFX audio, and the library zip are kept out. `ASSETS-MANIFEST.json` lists every one with its
size, sha256 and its path in the project folder (`/mnt/project-files/<project_path>`); most also exist on the
Mac under `~/Downloads/RangManch-HyperFrames/`. Generated QA probe folders are listed per folder, not per file.

Scripts still reference `/mnt/project-files/...` paths from the cloud workspace; point them at this folder
(or copy the media back in) when running locally.
