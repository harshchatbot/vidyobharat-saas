# JACK topic shortlist from live data, 27 Nov 2026

**How this was made:** `trend_research.py` ran live against 24 candidate topics (geo India, last 30 days, Google Trends last 3 months). This version replaces the [web-search shortlist](2026-11-27-topic-shortlist.md). Raw output: [trend-report-live.json](2026-11-27-trend-report-live.json) and [trend-report-live.md](2026-11-27-trend-report-live.md).

**Sources used:** YouTube autocomplete, Wikipedia pageviews (English, global), Google Trends India, Hacker News, and Google Trends "trending now" (used for discovery only).
**Missing:**
- YouTube Data API, because `YOUTUBE_API_KEY` is not set. This means there are no Shorts view counts and no competition score.
- Instagram hashtags, because `IG_ACCESS_TOKEN` and `IG_USER_ID` are not set.
- Reddit, because anonymous access is blocked from cloud IPs. It needs `REDDIT_CLIENT_ID` and `REDDIT_CLIENT_SECRET`.

Without YouTube and Instagram, this list measures what people search for. It does not measure what performs well as a Reel.

**How to read the numbers:**
- **GT** is Google Trends interest in India over the last 4 weeks. Every topic is on one shared scale, anchored to "how chatgpt works", which scores 5.3.
- **Growth** compares the last 4 weeks with the 2 months before them.
- **Wiki** is Wikipedia views over the last 30 days, and the % is the change against the previous 30 days.
- **Autocomplete** counts YouTube suggestions, out of 10, that keep the words of the query.

## Recommended order

| # | Episode | Live evidence | Was |
| --- | --- | --- | --- |
| 1 | **You ask ChatGPT (or Gemini) a question** | ChatGPT Wikipedia page: 1.97M views. GT "how chatgpt works": **4.9x growth**. Autocomplete 10/10 ("technically", "explained", "for beginners"). Discovery also found "is chatgpt safe" and "is chatgpt go worth it". On its own, "how gemini works" scores GT 0 in India, so fold Gemini into this episode instead of giving it one. | #2 (as Gemini) |
| 2 | **You make a "Nano Banana" AI photo** | **Highest Google demand of all 24 topics: GT 91.6**, which is 17x the anchor. Autocomplete 10/10 ("nano banana pro", "nano banana 2", "tutorial"). Cooling a little (0.7x growth), so post it soon. Very visual, which suits Reels. | #5 |
| 3 | **You log in with a passkey** | **Biggest momentum: the Passkey Wikipedia page is up 7.3x month over month** (4,070 views). Autocomplete 10/10 ("what is passkey and how does it work", "on iphone", "in google"). The Nintendo sign-in change is the news hook. | #7 |
| 4 | **You check "AQI near me"** | **Second-highest Google demand: GT 54** (10x the anchor). The Air quality index Wikipedia page is up 66%, and it's smog season. YouTube autocomplete has nothing, so people search for this on Google, not video. Lead with the number on screen. | #3 |
| 5 | **You talk to ChatGPT Voice** | GT 28 (5x the anchor). Autocomplete 10/10 ("voice mode"). Has a deadline hook: Standard Voice retires on 11 Dec. | #8 |
| 6 | **Your broadband is "fast" but feels slow** | GT "internet slow" is 19.1. Autocomplete 10/10 ("on pc", "on ps5", "on windows 11"). | #9 |
| 7 | **A company leaks your AI chats** | The Data breach Wikipedia page is up 107%, and it's the top Hacker News topic (1,221 points). But search demand is weak: autocomplete 3/10 (one is "character ai chats leaked") and GT 0. It works as news but not as a search topic, so post it fast or skip it. | #4 |
| 8 | **Wi-Fi dies mid-save (Part 2)** | Wikipedia "Wi-Fi": 53k views, flat. GT "wifi keeps disconnecting" is low (1.3) and falling (0.1x). Autocomplete 10/10, so it's a steady everyday problem but not a trend. Ranked 15th of 24. Post it only to pay off the Part 2 promise, and title it around "Wi-Fi keeps disconnecting". | **#1** |

**Dropped:**
- Earthquake alert: GT 4, and its Wikipedia page had 176 views.
- Hum to search: Wikipedia 47 views, flat.

Both were strong in Google's 2025 Year in Search but have faded since. "What happens when you tap Save" came last of 24, which suggests the first video's topic had little search demand.

## New ideas the data surfaced
These came from autocomplete discovery and haven't been scored yet:
- **Why is my phone so hot** (also "dying so fast" and "on SOS"). These are everyday pains that fit Bit well.
- **Sent UPI money to the wrong number** ("…in phonepe"). An India-specific UPI angle. The plain "how upi works" episode ranked 9th.
- **How does AI use water**, for an AI-curious audience.
- **How AirDrop works** and **how Wi-Fi calling works**.

Google Trends "trending now" for India had no tech items today. The top 10 were stocks, IPOs and films.

## How this compares to the web-search list
- **Agrees on:** AI chatbots lead, AQI is strong and seasonal, and ChatGPT Voice and broadband are mid-table.
- **Changes:**
  - Wi-Fi mid-save drops from #1 to #8.
  - Gemini on its own is weak, so it merges into the ChatGPT episode.
  - Nano Banana (#5 to #2) and passkey (#7 to #3) move up.
  - AI chat leak moves down, because it's news without search demand.
  - Earthquake alert and hum to search drop out.

## Caveats
- Wikipedia counts global English readers, not just Indian ones.
- Hacker News readers are developers, which is a different audience from Instagram.
- The opportunity score in the raw report gives equal weight to the four sources that ran. Treat it as one input, not a prediction of views.
- Adding a YouTube API key (free) is the biggest improvement: it brings Shorts views per day and a competition score.
