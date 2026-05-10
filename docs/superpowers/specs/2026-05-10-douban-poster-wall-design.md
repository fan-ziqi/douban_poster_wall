# Douban Poster Wall Design

## Goal

Build a lightweight static website that turns a public Douban movie user ID into an artistic poster wall for the user's `wish`, `do`, and `collect` movie lists.

The first supported ID is `242662295`.

## Product Shape

The website is static at runtime. It does not call Douban directly from the browser because Douban pages are not designed as a browser-consumable public API and browser CORS restrictions are likely to block direct reads.

Instead, a local generation script fetches public Douban movie pages and writes a JSON file into `data/`. It also caches poster images into `data/posters/` so the static page does not rely on Douban image hotlinking. The static page reads that local JSON file and renders the poster wall. To update the wall or use another ID, run the generation script again.

## User Experience

The first screen is the poster wall itself, not a marketing landing page.

The visual direction is "film gallery":

- Dark cinematic background.
- Large responsive masonry-style poster layout.
- High contrast typography with restrained accent colors.
- Status filters for `全部`, `想看`, `在看`, and `已看`.
- Runtime layout controls for `瀑布流`, `网格`, and `紧凑` so the poster wall can dynamically change density and rhythm.
- Summary stats near the top showing counts per status.
- Poster cards show cover image, title, year, rating when available, and the status.
- Poster cards link to the original Douban subject page.

The interface must work on desktop and mobile. On narrow screens, the header and filters stack cleanly, and poster cards keep stable aspect ratios.

## Data Source

For a Douban movie user ID, the generator reads:

- `https://movie.douban.com/people/<id>/wish`
- `https://movie.douban.com/people/<id>/do`
- `https://movie.douban.com/people/<id>/collect`

The script follows pagination and extracts public list items from each page.

Expected normalized item shape:

```json
{
  "id": "subject-id",
  "title": "Movie title",
  "year": "2024",
  "poster": "https://...",
  "url": "https://movie.douban.com/subject/...",
  "status": "collect",
  "rating": "8.6",
  "userRating": "4",
  "comment": "optional short note"
}
```

The generated JSON also includes metadata:

```json
{
  "userId": "242662295",
  "generatedAt": "ISO timestamp",
  "counts": {
    "wish": 0,
    "do": 0,
    "collect": 0
  },
  "items": []
}
```

## Architecture

Files:

- `index.html`: Static document and app shell.
- `src/styles.css`: Responsive film-gallery UI.
- `src/app.js`: Loads local JSON, renders filters, stats, and poster cards.
- `scripts/fetch-douban.mjs`: Fetches public Douban pages and writes normalized JSON.
- `data/douban-242662295.json`: Generated static data used by the page.
- `data/posters/242662295/`: Generated local poster image cache.

Runtime flow:

1. Browser opens `index.html`.
2. `src/app.js` loads `data/douban-242662295.json`.
3. The app renders stats, filters, and poster cards.
4. Filter interactions happen entirely client-side.

Generation flow:

1. Run `node scripts/fetch-douban.mjs 242662295`.
2. Script fetches all three status sections.
3. Script parses list pages and pagination.
4. Script writes `data/douban-242662295.json`.

## Error Handling

Static page:

- Shows a clear empty state if no data exists.
- Shows a readable error state if the JSON cannot be loaded.
- Uses a poster placeholder if an image URL is missing or fails to load.

Generator:

- Reports which status page failed.
- Continues with any sections that can be read.
- Writes counts based on successfully parsed data.
- Exits non-zero if no items can be parsed.

## Testing

Manual verification:

- Generate data for `242662295`.
- Serve the site locally with a simple static server.
- Confirm the page loads posters, counts, and filters.
- Check desktop and mobile widths for layout overlap.

Automated verification should cover:

- Parser behavior against saved Douban HTML fixtures.
- Normalization into the expected JSON shape.
- Client filtering logic for all statuses.

## Non-Goals

- No login or private Douban data.
- No server-side web application.
- No runtime browser scraping of Douban.
- No database.
- No multi-user hosted service in the first version.
