# JACK publish step: Instagram Reels, Facebook Reels and YouTube Shorts by API

The publish step runs after QA and the post pack. It never posts anything you have not approved.

```
video thread                         prod server (EC2, jack-publisher container)
------------                         --------------------------------------------
cli queue <run dir>  ── Firebase ──▶  worker, every minute
   (review summary)     Storage         YouTube: upload private, publishAt = 7 PM IST
you say OK                              Instagram: create Reel container 15 min before,
cli approve <id> --by <name>                       publish at 7 PM IST
                                        Facebook: Page Reel uploaded 15 min before,
                                                  published at 7 PM IST
```

Rules built into the code:

- Nothing is posted until `JACK_PUBLISH_ENABLED=1`. Before that, the worker only logs what it would do.
- An item needs an approval, and the approval is tied to a hash of the video, cover, captions, title,
  description and slot. Any change after approval clears it.
- One post per day unless `--allow-same-day`. `cli block <dates>` keeps hand-scheduled days free.
- Nothing posts more than 3 hours late. After 3 failed attempts a platform is marked failed and a
  notification goes to `JACK_PUBLISH_NOTIFY_URL` (optional webhook, e.g. n8n).
- Instagram: the Reel uploads from a short-lived signed Firebase URL, with the custom cover. If that
  fails, it falls back to uploading the file directly (resumable upload); with no cover URL it uses
  the frame at 1 s. The pinned comment from the post pack is posted as the first comment. The API
  can't pin it, so pin it in the app.
- Facebook: Page Reel (3-90 s) with the same caption as Instagram, uploaded from the signed URL with a
  fallback to sending the bytes, published at the slot, then the pinned comment as first comment. A Reel
  that errors after publish is marked failed and never re-sent on its own (no double posts). Each platform
  fails on its own, so a Facebook problem never stops Instagram or YouTube. Queue with
  `--platforms instagram,youtube` to skip Facebook for a video.
- YouTube: Science & Technology, not made for kids, altered/synthetic content "No", language Hindi.
  The custom thumbnail is tried, but YouTube allows it only on phone-verified channels.

## One-time setup (about 20 minutes)

Secrets are typed on the server. Never paste them into chat or commit them.

### 1. Meta: Instagram + Facebook Page with one token (Facebook Login for Business)

One System User token posts to both the Facebook Page and the linked Instagram account and never expires.

1. Make sure **The Technology Fiction** has a Facebook Page, and that @thetechnologyfiction is a
   professional account linked to that Page (Meta Accounts Center, or Page settings → Linked accounts → Instagram).
2. https://business.facebook.com/settings: the Page and the Instagram account must sit in your business portfolio
   (Accounts → Pages / Instagram accounts → Add).
3. https://developers.facebook.com/apps → **Create app** → use case **Other** → type **Business**, name "TTF Publisher",
   attached to that business portfolio. Add the products **Facebook Login for Business** and **Instagram**
   (API setup with Facebook login).
4. Business settings → **Users → System users → Add**, role Admin. Then **Assign assets**: the Page
   (full control) and the Instagram account (full control). Then **Add assets → Apps**: TTF Publisher.
5. On the system user, **Generate new token** → app TTF Publisher → expiry **Never** → permissions:
   `pages_show_list`, `pages_read_engagement`, `pages_manage_posts`, `instagram_basic`,
   `instagram_content_publish`, `business_management`, plus `instagram_manage_comments` and
   `pages_manage_engagement` (first comment with the CTA) and `instagram_manage_insights` and `read_insights`
   (analytics). Copy the token (it is shown once). `cli check` lists any permission the token is missing.
6. Note the numeric **Page ID** (Page → About → Page transparency, or Business settings → Pages).
7. Leave the app in **Development** mode. You own every account it touches, so no App Review is needed.

On the server, `cli meta-token` asks for that token with hidden input, derives the Page token, finds
the linked Instagram account and prints its IG user ID for `JACK_IG_USER_ID`.

<details><summary>Instagram only, without a Facebook Page (old route)</summary>

Create an app with the use case **Manage messaging & content on Instagram**, open **Instagram → API setup
with Instagram business login**, add @thetechnologyfiction, allow `instagram_business_basic` and
`instagram_business_content_publish`, generate the token, set `JACK_IG_API=instagram` and run
`cli instagram-token`. The worker refreshes that 60-day token weekly. Facebook posting is not possible on this route.
</details>

### 2. YouTube (Google OAuth client in project `rangmanch-ai-backend`)

1. https://console.cloud.google.com/apis/library/youtube.googleapis.com: check **YouTube Data API v3** is enabled.
2. **Google Auth Platform → Branding / Audience**: user type **External**, app name "TTF Publisher",
   then **Publish app** so the status is **In production**. Testing mode makes the sign-in expire every 7 days.
3. **Clients → Create client → TVs and Limited Input devices**. Copy the client ID and client secret.
4. Request the API audit at https://support.google.com/youtube/contact/yt_api_form. Google says unaudited
   projects keep API uploads **private**. In practice (30 Nov - 2 Dec 2026) our scheduled Shorts did go public at
   the slot (`cli stats` shows `privacy=public`), so check the latest stats row before posting a Short by hand.
5. Custom thumbnails need a phone-verified channel: https://www.youtube.com/verify (signed in as the channel
   owner). Until then `thumbnails.set` returns 403 and the Short uses an auto-picked frame; after verifying, run
   `cli extras` on the server to set the cover on the last 7 days of Shorts.

### 3. Server (EC2)

```bash
cd <repo> && git pull
# add to apps/api/.env.production (IDs only, no tokens):
#   JACK_PUBLISH_STORE=gs://<FIREBASE_STORAGE_BUCKET>/jack-publish
#   JACK_IG_API=facebook
#   JACK_FB_PAGE_ID=<numeric Page ID from step 1.6>
#   JACK_IG_USER_ID=<printed by `cli meta-token`>
#   JACK_YT_CLIENT_ID=...   JACK_YT_CLIENT_SECRET=...
#   JACK_YT_CHANNEL_ID=UCuEiM2vTQ2q4_BkPmvwuWjw
#   JACK_PUBLISH_ENABLED=0
docker compose -f docker-compose.prod.yml build api
docker compose -f docker-compose.prod.yml up -d jack-publisher
docker compose -f docker-compose.prod.yml run --rm jack-publisher python -m app.services.jack_publish.cli meta-token
docker compose -f docker-compose.prod.yml run --rm jack-publisher python -m app.services.jack_publish.cli youtube-auth
docker compose -f docker-compose.prod.yml run --rm jack-publisher python -m app.services.jack_publish.cli check
```

`meta-token` asks for the System User token with hidden input, checks the Page and the linked
Instagram account, and saves both tokens in the `rangmanch-data` volume (file mode 600).
`youtube-auth` prints a code: open google.com/device on your phone, enter it, and sign in with
the Google account that owns the channel. Click through the "unverified app" screen: it's your own app.

Once `check` is green and a dry-run item looks right in the logs, set `JACK_PUBLISH_ENABLED=1` and
run `up -d jack-publisher` again.

### 4. Cloud environment (so video threads can queue)

In the project's cloud environment settings, add:

- `JACK_PUBLISH_STORE` = the same `gs://…/jack-publish` value
- `JACK_FIREBASE_SA_JSON` = the Firebase service-account JSON (raw or base64), as a secret

## Analytics (numbers after posting)

The worker saves each post's numbers at **24 h, 48 h and 7 days** on the queue item. `cli stats` shows them,
`cli stats --json` gives one row per post, checkpoint and platform for the weekly review
(`jack/autopilot/WEEKLY-REVIEW.md`).

- Instagram: views, reach, likes, comments, saves, shares, average watch time. Needs **`instagram_manage_insights`**.
- Facebook: Reel plays, unique reach, average watch time, likes, comments. Needs **`read_insights`**.
- YouTube: views, likes, comments, privacy. Works with the upload sign-in.

- `cli stats --refresh` (on the server) fetches current numbers for every post and saves them as the `latest`
  checkpoint, e.g. right before the weekly review. The 24h/48h/7d checkpoints are never overwritten.
- Facebook rejects the whole insights call if one metric name is invalid; the worker then asks metric by metric
  and lists the rejected names under `invalid_metrics`, keeping the rest.

### Permissions (first comment + analytics)

`cli check` prints `meta permissions: all granted` or the missing ones. To add them: Business settings → System users
→ TTF Publisher Bot → **Generate new token** (app TTF Publisher, expiry Never), tick every permission from step 5
above, then run `cli meta-token` again on the server with the new token, restart `jack-publisher`, and run
`cli extras` to post the missing first comments on the last 7 days of posts. The worker also retries failed first
comments and thumbnails every 6 hours for a week (`extras` on each queue item). A missing permission is saved as an
error on that platform and never blocks posting.

## Daily use (in each video thread)

```bash
cd apps/api
python -m app.services.jack_publish queue /mnt/project-files/jack-runs/<run> --caption A   # prints the review summary
# human says OK on the summary
python -m app.services.jack_publish approve <id> --by <name>
python -m app.services.jack_publish status            # all items
python -m app.services.jack_publish cancel <id>       # before the slot
python -m app.services.jack_publish retry <id>        # after fixing a failure
```
