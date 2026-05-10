# Douban Poster Wall Design

## Goal

Build a lightweight static website that renders an artistic Douban movie poster wall for public user `242662295`.

## Product Shape

The site uses dynamic mode only. The browser does not scrape Douban pages directly. Instead, it calls the public `mouban` API used by `idouban` / `hexo-douban` dynamic mode:

- `https://mouban.mythsman.com/guest/check_user?id=<id>`
- `https://mouban.mythsman.com/guest/user_movie?id=<id>&action=wish`
- `https://mouban.mythsman.com/guest/user_movie?id=<id>&action=do`
- `https://mouban.mythsman.com/guest/user_movie?id=<id>&action=collect`

No local `data/` JSON is required and no generated poster cache is committed.

## User Experience

The first screen is the poster wall itself. It uses a dark cinematic "film gallery" direction:

- Large responsive poster wall.
- Status filters for `全部`, `想看`, `在看`, and `已看`.
- Category filters generated from each movie's `style` metadata, such as `剧情`, `动作`, and `科幻`.
- Runtime layout controls for `瀑布流`, `网格`, and `紧凑`.
- Summary stats near the top.
- Poster cards show cover image, title, year, user rating when available, and status.
- Cards link to the original Douban subject page.

If `mouban` reports that the user is being recorded or has no data yet, the page shows that message and asks the user to refresh later.

## Architecture

- `index.html`: Static app shell.
- `src/app.js`: Browser rendering, filters, layout switching, and loading/error states.
- `src/dynamic.js`: `mouban` API URLs, fetch orchestration, and response normalization.
- `src/catalog.js`: Pure catalog helpers.
- `src/styles.css`: Responsive film-gallery UI.

Runtime flow:

1. Browser opens `index.html`.
2. `src/app.js` calls `fetchDynamicCatalog('242662295')`.
3. `src/dynamic.js` checks user availability and fetches `wish`, `do`, and `collect`.
4. The app renders stats, filters, layout controls, and poster cards.

## Testing

- Unit tests cover catalog helpers, `mouban` response normalization, dynamic fetch orchestration, app rendering, filtering, layout switching, and error states.
- Manual verification uses a static server and browser screenshots at desktop and mobile widths.

## Non-Goals

- No direct browser scraping of Douban HTML.
- No local pre-generated data as the main path.
- No committed `data/` artifacts.
- No custom backend in this version.
