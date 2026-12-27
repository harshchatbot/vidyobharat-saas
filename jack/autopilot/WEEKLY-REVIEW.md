# JACK weekly strategy review (Sunday)

Goal: learn from the last 7 days of posts and change next week's plan. Output: a short report the owner reads in
2 minutes, plus calendar changes.

## 1. Pull the numbers
```bash
python3 jack/autopilot/autopilot.py learn          # per-post scorecard (views vs median, hold, saves/1k), saved to scorecard.json
cd apps/api && python -m app.services.jack_publish stats --json > /tmp/stats.json   # raw rows
python3 jack/autopilot/autopilot.py history        # topic, pillar, characters, QA score per run
```
Reading from the cloud works without the server: the stats are saved on the queue items in Firebase Storage
(needs `JACK_FIREBASE_SA_JSON`, `pip install firebase-admin`). For up-to-the-minute numbers, run
`cli stats --refresh` on the server first (saves a `latest` checkpoint).
Use the 48h checkpoint to compare posts (7d for posts older than a week). If a platform row has `error`,
say which permission is missing (see docs/jack-publish-setup.md, Analytics) and continue with the rest.

## 2. Score each post
Per post and platform: views, average watch time (IG `ig_reels_avg_watch_time_s` vs video length = hold rate),
saves + shares per 1,000 views (value signal), comments per 1,000 views (conversation), follows if available.

## 3. Find the patterns (compare, don't guess)
- Pillar and topic: which pillars beat the channel median at 48h?
- Hook: first line type (question, number, POV, problem) vs hold rate.
- Characters: Harsh-only vs with a side character (which one?) vs views and comments.
- Pictures: which scene types (episode.json `scenes`) and opener the best and worst posts used.
- Asks: shares and likes per 1,000 views for posts with the spoken share line vs the older follow line.
- Length and pace: duration and words/s vs hold rate.
- Slot and weekday: same content type on different days.
- Platform: where each type does best (IG vs FB vs YT).
Only call something a pattern if at least 2 posts show it; say when the sample is too small.

## 4. Decide next week
- Keep / drop / test: at most 3 changes (e.g. "2 more UPI-style money explainers", "test 12:30 PM on Tue",
  "Sallu in 2 videos"). Update the content calendar rows and `jack/autopilot` brief inputs if needed.
- Note what to measure next week to confirm each change.

## 5. Update the learnings (every week, the most important step)
Edit `$JACK_AUTOPILOT_HOME/learnings.md` (seed: `jack/autopilot/LEARNINGS.md`), which every nightly run reads:
- Add the week's evidence under each rule it touches (numbers, post names).
- Promote a **Testing** item to **In force** once 2+ posts back it; move a rule the numbers stopped supporting
  to **Retired** with the reason. Keep **In force** short (max ~7 rules) so the script writer can follow all of them.
- Add the next week's tests (max 3, same as the plan changes in step 4).
- One Log line for the review itself.

## 6. Report
Write `/mnt/project-files/jack-autopilot/weekly/<date>.md`: top post and why, bottom post and why, the 3 changes,
followers if known. Post a 5-line summary in the thread. Save lasting learnings to project memory.
