# JACK learnings: what makes our videos work

The nightly run reads this before picking a topic and writing the script (`autopilot.py brief` includes it), and
applies every rule under **In force**. The weekly review (and the nightly run, when a post gets its 48h numbers)
adds evidence, promotes a **Testing** rule once 2+ posts back it, and retires rules the numbers stop supporting.

The live copy is `$JACK_AUTOPILOT_HOME/learnings.md` (project folder). This file is the seed and is used only if the
live copy is missing. Every rule says the evidence behind it; don't add a rule without numbers.

How we judge a post (48h, Instagram first since it has most reach): views vs channel median, **hold** = average
watch time / video length, **saves + shares per 1,000 views** (value), **comments per 1,000 views** (conversation).

## In force

1. **Topic = a real-life panic or loss the viewer has felt** (money gone, interview tomorrow but no photo, data lost),
   not "here is a tool". If the pillar is a tool or repo, open on the panic the tool fixes.
   Evidence: UPI wrong number (money panic) 483 views, 33% hold, 4 saves vs LinkedIn photo (tool) 134 views,
   14% hold, 0 saves (IG 48h/24h, 30 Nov - 1 Dec 2026).
2. **One save-worthy takeaway, said as a step list** ("3 steps", "ye 2 cheezein") and an explicit
   "save kar lo" in the tip line. Evidence: saves were the only engagement that showed up (UPI 4 saves, 0 comments).
3. **End on a question people can answer in one word** in the last line and the first comment
   (e.g. "Tumhare saath hua hai? Haan ya na?"), not only "Comment BRAIN". Evidence: 0 comments on every post so far.

## Testing (needs 2+ more posts)

- **Stakes as a number in the first line** (₹1500 gone, 12 hours left). The UPI hook had a rupee amount; the
  LinkedIn photo hook didn't and held only 6.2 s on average.

- **Shorter set-up**: reach Bit's explanation by ~12 s (now ~16 s on every video). Most viewers are gone by 14 s
  (avg watch 6-14 s on 42-44 s videos). `make.py` also warns if no twist/joke/reveal beat lands by 15 s (all three
  current videos pass that, so it is a guard, not the fix).
- **Length 30-36 s** instead of 42-45 s. `make.py` warns over 38 s. Measure: hold should rise above 33%.
- **9 PM vs 7 PM slot**: UPI (best) went out at 9 PM, the rest at 7 PM. Only one 9 PM post so far.
- **Side character effect**: Ollama (Aditi debut) numbers due 3-4 Dec.

## Retired

(none yet)

## Log (newest first, one line per post or review)

- 2026-12-02 first review: UPI 483 views / 33% hold / 4 saves; LinkedIn photo 134 / 14% / 0. FB views not recorded
  (stats bug, fixed in the publisher), YT 27 and 2 views (public). Report:
  /mnt/project-files/jack-autopilot/analytics/2026-12-02-first-posts-review.md
