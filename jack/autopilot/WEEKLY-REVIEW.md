# JACK weekly strategy review (Sunday)

Goal: learn from the last 7 days of posts and change next week's plan. Output: a short report the owner reads in
2 minutes, plus calendar changes.

## 1. Pull the numbers
```bash
cd apps/api && python -m app.services.jack_publish stats --json > /tmp/stats.json
python3 jack/autopilot/autopilot.py history > /tmp/history.json   # topic, pillar, characters, QA score per run
```
Use the 48h checkpoint to compare posts (7d for posts older than a week). If a platform row has `error`,
say which permission is missing (see docs/jack-publish-setup.md, Analytics) and continue with the rest.

## 2. Score each post
Per post and platform: views, average watch time (IG `ig_reels_avg_watch_time_s` vs video length = hold rate),
saves + shares per 1,000 views (value signal), comments per 1,000 views (conversation), follows if available.

## 3. Find the patterns (compare, don't guess)
- Pillar and topic: which pillars beat the channel median at 48h?
- Hook: first line type (question, number, POV, problem) vs hold rate.
- Characters: Harsh-only vs with a side character (which one?) vs views and comments.
- Length and pace: duration and words/s vs hold rate.
- Slot and weekday: same content type on different days.
- Platform: where each type does best (IG vs FB vs YT).
Only call something a pattern if at least 2 posts show it; say when the sample is too small.

## 4. Decide next week
- Keep / drop / test: at most 3 changes (e.g. "2 more UPI-style money explainers", "test 12:30 PM on Tue",
  "Sallu in 2 videos"). Update the content calendar rows and `jack/autopilot` brief inputs if needed.
- Note what to measure next week to confirm each change.

## 5. Report
Write `/mnt/project-files/jack-autopilot/weekly/<date>.md`: top post and why, bottom post and why, the 3 changes,
followers if known. Post a 5-line summary in the thread. Save lasting learnings to project memory.
