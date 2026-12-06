# CLAUDE.md

Justin Henning's portfolio — New York based director of photography. Live at https://www.justinhenning.com (Vercel, auto-deploys on every push to `main`).

## Working rules
- **Eleventy (11ty) site.** Edit `src/` only. `_site/` is generated on every build — never edit it.
- Show changes locally first (`npm start`, http://localhost:8080). Commit and push only when Justin says so.
- Don't run `npm run build` while `npm start` is running — both write the same optimized images and can corrupt them. Restart `npm start` after changing `.eleventy.js` or adding new photo folders.
- Vercel caches CSS/JS as immutable: when you change one, bump its `?v=` in the template that loads it (`style.css`, `work-script.js`, `home.js`, `gallery-viewer.js`, `photography-style.css`, `photography.js`).

```bash
npm start       # dev server with live reload
npm run build   # build to _site/
```

## Pages
| URL | Source |
|---|---|
| `/` | `src/work.njk` — hero, filters, project grid, About + Contact (`components/about-contact.njk`) |
| `/work/<slug>/` | `src/projects-generator.njk` → `layouts/project.njk`. Also the URL the pop-up player switches to, so shared links land here. |
| `/archive/` | `src/archive.njk` — text index of older films (rows open the pop-up) |
| `/photography/`, `/photography/<slug>/` | `src/photography.njk`, `src/photography-collection.njk` → `layouts/photography.njk` |

Shared pieces: `layouts/base.njk` (film-side layout + inline styles), `components/header.njk`, `components/player-modal.njk` + `player-styles.njk` (pop-up player), `components/seo.njk` (title, description, canonical, social preview, homepage JSON-LD).

## Films — `src/_data/projects.json`
Each project: `slug`, `title`, `subtitle`, `category` (`film`, `commercial`, `automotive`, `music`), and one of `vimeoId` / `youtubeId` / `galleryImages`.
- `active: true` → shows on the homepage grid (needs `thumbnail` + `preview`).
- `archive: true` + `archiveOrder` → shows in the archive list.
- `detailsLeft` / `detailsRight` rows; a `["Directed by", "…"]` row feeds the player and SEO. Optional `laurels`, `format` (e.g. "S16mm Film").
- Vimeo films use the site's own player controls (`src/home.js`); YouTube films open in the same pop-up with YouTube's own player. Videos must allow embedding on justinhenning.com.
- Hover previews: 5-second clips in `src/media/previews/` (H.264, CRF 28, no audio); `create_previews.sh` in the repo root makes them from source videos in `~/Documents/website-source-videos/`.

## Photography
- One folder per collection: `src/media/photography/<slug>/`, photos named `01.jpg`, `02.jpg`, … (shown in that order). Export ~2500px long side, sRGB.
- `src/_data/photography.json`: `collections` (slug + title, in menu order) and `selected` (e.g. `"new-york-street/03.jpg"`) for `/photography/`.
- `src/_data/photoCollections.js` reads the folders; the `photo` shortcode in `.eleventy.js` makes AVIF/WebP/JPEG sizes.

## SEO
- `src/_data/site.json` holds the name, www URL, default title/description, location (Brooklyn, NY) and social image (`src/media/og-image.jpg`).
- Pages set `title` / `description` in front matter; project pages get theirs from the `projectSeo` filter in `.eleventy.js`.
- `src/sitemap.njk` and `src/robots.txt` use the `www.` address.

## Source footage
Full-res films live in iCloud (`~/Library/Mobile Documents/com~apple~CloudDocs/Final Cuts/`) and are never served.
