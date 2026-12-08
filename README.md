# lovethislife design (static)

The design studio site for **design.lovethislife.studio**. Pure HTML / CSS / JS, no npm.
Sister site: the engineering studio at lovethislife.studio.

## Routes

| Path | Page |
| --- | --- |
| `/` | Home — opening, hero, live design canvas, design book, disciplines, edit suite, rotunda, reel, places, method |
| `/product/` | Product & Experience Design — web, mobile app, UX, UI, game design |
| `/book/` | Book & Publishing Design — print, layout, ePub, KDP, Instagram |
| `/brand/` | Brand & Graphic Design — branding, graphics, illustration |
| `/video/` | Video Creation & Editing — editing, motion, colour, reels |
| `/contact/` | Contact — Freelancer card, reviews, brief form |

## Edit

- Content lives in `js/data.js` (disciplines, projects, tools, skills, reviews).
- Styles live in `css/parts/*.css` and scripts in `js/parts/*.js`. After editing a part, run:

```bash
bash build.sh   # rebuilds css/styles.css and js/main.js
```

- Bump the `?v=` query in the HTML files when you deploy changes, so browsers fetch fresh files.
- `images/work-*.jpg` are original concept artboards (fictional brands). `videos/*.mp4` are generated from them.

## Local

```bash
python3 -m http.server 3001
```

Open http://localhost:3001 (add `?intro` to replay the opening).

## Deploy (GitHub → Vercel)

1. Push this folder as its own repo (or as a folder of one, with **Root Directory** set to it).
2. Framework: Other / static. `vercel.json` handles clean URLs.
3. Add the domain `design.lovethislife.studio` in Vercel → Domains, and point a `CNAME` record for `design` to `cname.vercel-dns.com`.

## Visitor alerts (Telegram)

`js/track.js` (on every page) → `api/track.js` (Vercel function) → Telegram.
A new visit sends an alert (location, time, source, device); the same message is edited as
they browse (pages + time on each) and ends with where they left. `api/report.js` sends a
summary of both sites every day at 5 AM PST — the cron lives in the engineering project's `vercel.json`.

Vercel → Project → Settings → Environment Variables (same values on both projects):

| Name | Value |
| --- | --- |
| `TELEGRAM_BOT_TOKEN` | from @BotFather |
| `TELEGRAM_CHAT_ID` | your chat id |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | one free Upstash Redis DB shared by both sites |
| `CRON_SECRET` | any long random string |

Test the report: `https://lovethislife.studio/api/report?key=CRON_SECRET&dry=1`
