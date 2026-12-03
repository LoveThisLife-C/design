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
