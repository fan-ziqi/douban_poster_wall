# Douban Poster Wall Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a lightweight static Douban movie poster wall for user `242662295`, with generated local JSON data, dynamic layout switching, and an artistic film-gallery UI.

**Architecture:** A local Node CLI fetches public Douban movie list pages, parses them into normalized JSON, caches poster images into `data/posters/`, and writes `data/douban-242662295.json`. The static browser app loads that JSON, computes counts, filters by status, and renders responsive poster cards without any backend.

**Tech Stack:** Vanilla HTML/CSS/JavaScript, Node.js ESM scripts, Cheerio for server-side HTML parsing, Vitest + jsdom for automated tests.

---

## File Structure

- Create `package.json`: npm scripts, ESM mode, test dependencies.
- Create `scripts/parse-douban.mjs`: pure parsing and normalization functions for Douban HTML.
- Create `scripts/fetch-douban.mjs`: CLI wrapper that fetches status pages, caches poster images, and writes JSON.
- Create `tests/fixtures/douban-list.html`: saved fixture based on Douban list markup.
- Create `tests/parse-douban.test.mjs`: parser unit tests.
- Create `src/catalog.js`: pure client-side catalog helpers.
- Create `tests/catalog.test.mjs`: filtering and count tests.
- Create `src/app.js`: browser DOM rendering, status filtering, and dynamic layout switching.
- Create `tests/app.test.mjs`: jsdom rendering tests.
- Create `src/styles.css`: cinematic film-gallery layout.
- Create `index.html`: static app shell.
- Generate `data/douban-242662295.json`: output for the requested test ID.

## Task 1: Project Tooling And Catalog Helpers

**Files:**
- Create: `package.json`
- Create: `src/catalog.js`
- Create: `tests/catalog.test.mjs`

- [ ] **Step 1: Create npm project metadata**

Write `package.json`:

```json
{
  "name": "douban-poster-wall",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "vitest run",
    "fetch": "node scripts/fetch-douban.mjs 242662295",
    "serve": "python3 -m http.server 4173"
  },
  "dependencies": {
    "cheerio": "^1.0.0"
  },
  "devDependencies": {
    "jsdom": "^24.1.3",
    "vitest": "^2.1.9"
  }
}
```

- [ ] **Step 2: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and npm exits `0`.

- [ ] **Step 3: Write failing catalog tests**

Write `tests/catalog.test.mjs`:

```js
import { describe, expect, it } from 'vitest';
import { computeCounts, filterItems, normalizeCatalog } from '../src/catalog.js';

const items = [
  { title: 'A', status: 'wish' },
  { title: 'B', status: 'do' },
  { title: 'C', status: 'collect' },
  { title: 'D', status: 'collect' }
];

describe('catalog helpers', () => {
  it('computes status counts including total', () => {
    expect(computeCounts(items)).toEqual({
      all: 4,
      wish: 1,
      do: 1,
      collect: 2
    });
  });

  it('filters by status and keeps all items for all', () => {
    expect(filterItems(items, 'all')).toHaveLength(4);
    expect(filterItems(items, 'wish')).toEqual([{ title: 'A', status: 'wish' }]);
    expect(filterItems(items, 'collect')).toEqual([
      { title: 'C', status: 'collect' },
      { title: 'D', status: 'collect' }
    ]);
  });

  it('normalizes missing catalog fields without mutating items', () => {
    const source = { userId: '242662295', items };
    const result = normalizeCatalog(source);
    expect(result.userId).toBe('242662295');
    expect(result.counts.collect).toBe(2);
    expect(result.items).not.toBe(items);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- tests/catalog.test.mjs`

Expected: FAIL because `src/catalog.js` does not exist.

- [ ] **Step 5: Implement catalog helpers**

Write `src/catalog.js`:

```js
export const STATUS_META = {
  all: { label: '全部', accent: '#e6c16e' },
  wish: { label: '想看', accent: '#6fb7d6' },
  do: { label: '在看', accent: '#d96fa1' },
  collect: { label: '已看', accent: '#e2784f' }
};

export function computeCounts(items = []) {
  const counts = { all: items.length, wish: 0, do: 0, collect: 0 };

  for (const item of items) {
    if (item.status in counts) {
      counts[item.status] += 1;
    }
  }

  return counts;
}

export function filterItems(items = [], status = 'all') {
  if (status === 'all') {
    return [...items];
  }

  return items.filter((item) => item.status === status);
}

export function normalizeCatalog(catalog = {}) {
  const items = Array.isArray(catalog.items) ? catalog.items.map((item) => ({ ...item })) : [];

  return {
    userId: catalog.userId || '',
    generatedAt: catalog.generatedAt || '',
    counts: catalog.counts || computeCounts(items),
    items
  };
}
```

- [ ] **Step 6: Run test to verify it passes**

Run: `npm test -- tests/catalog.test.mjs`

Expected: PASS, 3 tests.

- [ ] **Step 7: Commit**

Run:

```bash
git add package.json package-lock.json src/catalog.js tests/catalog.test.mjs
git commit -m "feat: add catalog helpers"
```

## Task 2: Douban HTML Parser

**Files:**
- Create: `scripts/parse-douban.mjs`
- Create: `tests/fixtures/douban-list.html`
- Create: `tests/parse-douban.test.mjs`

- [ ] **Step 1: Write HTML fixture**

Write `tests/fixtures/douban-list.html`:

```html
<!doctype html>
<html>
  <head>
    <title>77看过的影视(418)</title>
  </head>
  <body>
    <div class="item">
      <div class="pic">
        <a href="https://movie.douban.com/subject/1292052/">
          <img src="https://img9.doubanio.com/view/photo/s_ratio_poster/public/p480747492.webp" alt="肖申克的救赎" />
        </a>
      </div>
      <div class="info">
        <ul>
          <li class="title">
            <a href="https://movie.douban.com/subject/1292052/">
              <em>肖申克的救赎 / The Shawshank Redemption</em>
            </a>
          </li>
          <li class="intro">1994 / 美国 / 剧情 犯罪</li>
          <li>
            <span class="rating5-t"></span>
            <span class="date">2026-01-02</span>
          </li>
          <li>
            <span class="comment">希望是件好东西。</span>
          </li>
        </ul>
      </div>
    </div>
    <div class="item">
      <div class="pic">
        <a href="https://movie.douban.com/subject/3541415/">
          <img src="https://img1.doubanio.com/view/photo/s_ratio_poster/public/p579729551.webp" alt="盗梦空间" />
        </a>
      </div>
      <div class="info">
        <ul>
          <li class="title">
            <a href="https://movie.douban.com/subject/3541415/">
              <em>盗梦空间 / Inception</em>
            </a>
          </li>
          <li class="intro">2010 / 美国 英国 / 剧情 科幻</li>
        </ul>
      </div>
    </div>
    <div class="paginator">
      <a href="?start=15&amp;sort=time&amp;rating=all&amp;filter=all&amp;mode=grid">后页&gt;</a>
    </div>
  </body>
</html>
```

- [ ] **Step 2: Write failing parser tests**

Write `tests/parse-douban.test.mjs`:

```js
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { buildCatalog, getNextPageUrl, parseListPage } from '../scripts/parse-douban.mjs';

const html = await readFile(new URL('./fixtures/douban-list.html', import.meta.url), 'utf8');

describe('Douban parser', () => {
  it('parses list items into normalized poster records', () => {
    const items = parseListPage(html, 'collect');
    expect(items).toEqual([
      {
        id: '1292052',
        title: '肖申克的救赎',
        originalTitle: 'The Shawshank Redemption',
        year: '1994',
        poster: 'https://img9.doubanio.com/view/photo/s_ratio_poster/public/p480747492.webp',
        url: 'https://movie.douban.com/subject/1292052/',
        status: 'collect',
        userRating: '5',
        comment: '希望是件好东西。'
      },
      {
        id: '3541415',
        title: '盗梦空间',
        originalTitle: 'Inception',
        year: '2010',
        poster: 'https://img1.doubanio.com/view/photo/s_ratio_poster/public/p579729551.webp',
        url: 'https://movie.douban.com/subject/3541415/',
        status: 'collect',
        userRating: '',
        comment: ''
      }
    ]);
  });

  it('finds the next paginator URL', () => {
    expect(getNextPageUrl(html, 'https://movie.douban.com/people/242662295/collect')).toBe(
      'https://movie.douban.com/people/242662295/collect?start=15&sort=time&rating=all&filter=all&mode=grid'
    );
  });

  it('builds catalog metadata and counts', () => {
    const catalog = buildCatalog('242662295', {
      wish: [],
      do: [],
      collect: parseListPage(html, 'collect')
    });

    expect(catalog.userId).toBe('242662295');
    expect(catalog.counts).toEqual({ wish: 0, do: 0, collect: 2, all: 2 });
    expect(catalog.items).toHaveLength(2);
    expect(catalog.generatedAt).toMatch(/T/);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm test -- tests/parse-douban.test.mjs`

Expected: FAIL because `scripts/parse-douban.mjs` does not exist.

- [ ] **Step 4: Implement parser**

Write `scripts/parse-douban.mjs`:

```js
import * as cheerio from 'cheerio';

const STATUS_ORDER = ['wish', 'do', 'collect'];

function cleanText(value = '') {
  return value.replace(/\s+/g, ' ').trim();
}

function splitTitle(rawTitle) {
  const parts = cleanText(rawTitle)
    .split('/')
    .map((part) => cleanText(part))
    .filter(Boolean);

  return {
    title: parts[0] || '',
    originalTitle: parts.slice(1).join(' / ')
  };
}

function extractSubjectId(url = '') {
  return url.match(/subject\/(\d+)/)?.[1] || '';
}

function extractYear(intro = '') {
  return intro.match(/\b(19|20)\d{2}\b/)?.[0] || '';
}

function extractUserRating($item) {
  const ratingClass = $item.find('[class*="rating"][class*="-t"]').attr('class') || '';
  return ratingClass.match(/rating(\d)-t/)?.[1] || '';
}

export function parseListPage(html, status) {
  const $ = cheerio.load(html);

  return $('.item')
    .map((_, element) => {
      const $item = $(element);
      const link = $item.find('.title a').attr('href') || $item.find('.pic a').attr('href') || '';
      const rawTitle = $item.find('.title em').text() || $item.find('.title a').text();
      const { title, originalTitle } = splitTitle(rawTitle);
      const intro = cleanText($item.find('.intro').text());
      const poster = $item.find('.pic img').attr('src') || '';
      const comment = cleanText($item.find('.comment').text());

      return {
        id: extractSubjectId(link),
        title,
        originalTitle,
        year: extractYear(intro),
        poster,
        url: link,
        status,
        userRating: extractUserRating($item),
        comment
      };
    })
    .get()
    .filter((item) => item.id && item.title);
}

export function getNextPageUrl(html, currentUrl) {
  const $ = cheerio.load(html);
  const href = $('.paginator a')
    .filter((_, element) => cleanText($(element).text()).includes('后页'))
    .attr('href');

  if (!href) {
    return '';
  }

  return new URL(href, currentUrl).toString();
}

export function buildCatalog(userId, sections) {
  const items = STATUS_ORDER.flatMap((status) => sections[status] || []);
  const counts = {
    wish: sections.wish?.length || 0,
    do: sections.do?.length || 0,
    collect: sections.collect?.length || 0,
    all: items.length
  };

  return {
    userId,
    generatedAt: new Date().toISOString(),
    counts,
    items
  };
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npm test -- tests/parse-douban.test.mjs`

Expected: PASS, 3 tests.

- [ ] **Step 6: Commit**

Run:

```bash
git add scripts/parse-douban.mjs tests/fixtures/douban-list.html tests/parse-douban.test.mjs
git commit -m "feat: parse Douban movie lists"
```

## Task 3: Fetch CLI

**Files:**
- Create: `scripts/fetch-douban.mjs`
- Modify: `tests/parse-douban.test.mjs`

- [ ] **Step 1: Add failing CLI helper test**

Append this test to `tests/parse-douban.test.mjs`:

```js
import { statusUrl } from '../scripts/fetch-douban.mjs';

describe('Douban fetch helpers', () => {
  it('builds status URLs for a public user ID', () => {
    expect(statusUrl('242662295', 'wish')).toBe('https://movie.douban.com/people/242662295/wish');
    expect(statusUrl('242662295', 'do')).toBe('https://movie.douban.com/people/242662295/do');
    expect(statusUrl('242662295', 'collect')).toBe('https://movie.douban.com/people/242662295/collect');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/parse-douban.test.mjs`

Expected: FAIL because `scripts/fetch-douban.mjs` does not exist.

- [ ] **Step 3: Implement fetch CLI**

Write `scripts/fetch-douban.mjs`:

```js
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalog, getNextPageUrl, parseListPage } from './parse-douban.mjs';

const STATUSES = ['wish', 'do', 'collect'];
const USER_AGENT =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36';

export function statusUrl(userId, status) {
  return `https://movie.douban.com/people/${encodeURIComponent(userId)}/${status}`;
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Accept: 'text/html,application/xhtml+xml',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }

  return response.text();
}

export async function fetchStatusItems(userId, status, fetchPage = fetchText) {
  const items = [];
  let nextUrl = statusUrl(userId, status);
  const seen = new Set();

  while (nextUrl && !seen.has(nextUrl)) {
    seen.add(nextUrl);
    const html = await fetchPage(nextUrl);
    items.push(...parseListPage(html, status));
    nextUrl = getNextPageUrl(html, nextUrl);
  }

  return items;
}

export async function fetchCatalog(userId) {
  const sections = {};
  const failures = [];

  for (const status of STATUSES) {
    try {
      sections[status] = await fetchStatusItems(userId, status);
      console.log(`${status}: ${sections[status].length}`);
    } catch (error) {
      sections[status] = [];
      failures.push(`${status}: ${error.message}`);
      console.error(`Failed ${status}: ${error.message}`);
    }
  }

  const catalog = buildCatalog(userId, sections);
  if (catalog.items.length === 0) {
    throw new Error(`No items parsed. Failures: ${failures.join('; ') || 'none'}`);
  }

  return catalog;
}

async function main() {
  const userId = process.argv[2] || '242662295';
  const outFile = resolve(process.cwd(), `data/douban-${userId}.json`);
  const catalog = await fetchCatalog(userId);

  await mkdir(dirname(outFile), { recursive: true });
  await writeFile(outFile, `${JSON.stringify(catalog, null, 2)}\n`, 'utf8');
  console.log(`Wrote ${catalog.items.length} items to ${outFile}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/parse-douban.test.mjs`

Expected: PASS, 4 tests.

- [ ] **Step 5: Commit**

Run:

```bash
git add scripts/fetch-douban.mjs tests/parse-douban.test.mjs
git commit -m "feat: add Douban fetch CLI"
```

## Task 4: Static App Rendering

**Files:**
- Create: `index.html`
- Create: `src/app.js`
- Create: `tests/app.test.mjs`

- [ ] **Step 1: Write failing app rendering tests**

Write `tests/app.test.mjs`:

```js
// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp } from '../src/app.js';

const catalog = {
  userId: '242662295',
  generatedAt: '2026-05-10T00:00:00.000Z',
  items: [
    {
      id: '1',
      title: '想看的电影',
      year: '2026',
      poster: 'wish.webp',
      url: 'https://movie.douban.com/subject/1/',
      status: 'wish',
      userRating: '',
      comment: ''
    },
    {
      id: '2',
      title: '看过的电影',
      year: '1994',
      poster: 'collect.webp',
      url: 'https://movie.douban.com/subject/2/',
      status: 'collect',
      userRating: '5',
      comment: '好看'
    }
  ]
};

beforeEach(() => {
  document.body.innerHTML = `
    <main>
      <div data-user></div>
      <div data-generated></div>
      <div data-stats></div>
      <div data-filters></div>
      <section data-gallery></section>
      <p data-empty hidden></p>
    </main>
  `;
});

describe('static app rendering', () => {
  it('renders stats and poster cards', () => {
    renderApp(catalog);

    expect(document.querySelector('[data-user]').textContent).toContain('242662295');
    expect(document.querySelector('[data-stats]').textContent).toContain('全部');
    expect(document.querySelector('[data-gallery]').textContent).toContain('想看的电影');
    expect(document.querySelector('[data-gallery]').textContent).toContain('看过的电影');
  });

  it('filters poster cards when a status button is clicked', () => {
    renderApp(catalog);

    document.querySelector('[data-filter="collect"]').click();

    expect(document.querySelector('[data-gallery]').textContent).not.toContain('想看的电影');
    expect(document.querySelector('[data-gallery]').textContent).toContain('看过的电影');
  });

  it('renders an error state for failed loading', async () => {
    const fetchCatalog = vi.fn().mockRejectedValue(new Error('missing data'));
    const { initApp } = await import('../src/app.js');

    await initApp(fetchCatalog);

    expect(document.querySelector('[data-empty]').hidden).toBe(false);
    expect(document.querySelector('[data-empty]').textContent).toContain('missing data');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/app.test.mjs`

Expected: FAIL because `src/app.js` does not exist.

- [ ] **Step 3: Implement static app**

Write `src/app.js`:

```js
import { STATUS_META, computeCounts, filterItems, normalizeCatalog } from './catalog.js';

const DATA_URL = './data/douban-242662295.json';

function required(selector) {
  const element = document.querySelector(selector);
  if (!element) {
    throw new Error(`Missing element: ${selector}`);
  }
  return element;
}

function escapeHtml(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function posterFallback(title) {
  return `<div class="poster-placeholder">${escapeHtml(title.slice(0, 2) || '影')}</div>`;
}

function renderStats(root, counts) {
  root.innerHTML = Object.entries(STATUS_META)
    .map(([status, meta]) => {
      const count = counts[status] || 0;
      return `<div class="stat" style="--accent:${meta.accent}"><span>${meta.label}</span><strong>${count}</strong></div>`;
    })
    .join('');
}

function renderFilters(root, activeStatus, onChange) {
  root.innerHTML = Object.entries(STATUS_META)
    .map(([status, meta]) => {
      const active = status === activeStatus ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return `<button class="filter" data-filter="${status}" style="--accent:${meta.accent}"${active}>${meta.label}</button>`;
    })
    .join('');

  root.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => onChange(button.dataset.filter));
  });
}

function renderGallery(root, empty, items) {
  root.innerHTML = items
    .map((item) => {
      const meta = STATUS_META[item.status] || STATUS_META.all;
      const rating = item.userRating ? `<span class="rating">${'★'.repeat(Number(item.userRating))}</span>` : '';
      const poster = item.poster
        ? `<img src="${escapeHtml(item.poster)}" alt="${escapeHtml(item.title)}" data-fallback="${escapeHtml(item.title)}" loading="lazy" referrerpolicy="no-referrer">`
        : posterFallback(item.title);

      return `
        <a class="poster-card" href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer" style="--accent:${meta.accent}">
          <figure class="poster-frame">
            ${poster}
            <figcaption>
              <span class="status">${meta.label}</span>
              <strong>${escapeHtml(item.title)}</strong>
              <small>${escapeHtml([item.year, item.originalTitle].filter(Boolean).join(' · '))}</small>
              ${rating}
            </figcaption>
          </figure>
        </a>
      `;
    })
    .join('');

  root.querySelectorAll('img[data-fallback]').forEach((image) => {
    image.addEventListener('error', () => {
      image.replaceWith(document.createRange().createContextualFragment(posterFallback(image.dataset.fallback)));
    });
  });

  empty.hidden = items.length !== 0;
  if (items.length === 0) {
    empty.textContent = '没有找到这个分类的影视条目。';
  }
}

export function renderApp(rawCatalog) {
  const catalog = normalizeCatalog(rawCatalog);
  const counts = computeCounts(catalog.items);
  const user = required('[data-user]');
  const generated = required('[data-generated]');
  const stats = required('[data-stats]');
  const filters = required('[data-filters]');
  const gallery = required('[data-gallery]');
  const empty = required('[data-empty]');
  let activeStatus = 'all';

  user.textContent = `豆瓣 ID ${catalog.userId}`;
  generated.textContent = catalog.generatedAt
    ? `生成于 ${new Date(catalog.generatedAt).toLocaleString('zh-CN')}`
    : '本地静态数据';
  renderStats(stats, counts);

  function update(status) {
    activeStatus = status;
    renderFilters(filters, activeStatus, update);
    renderGallery(gallery, empty, filterItems(catalog.items, activeStatus));
  }

  update(activeStatus);
}

export async function initApp(fetchCatalog = () => fetch(DATA_URL).then((response) => {
  if (!response.ok) {
    throw new Error(`无法加载数据：${response.status}`);
  }
  return response.json();
})) {
  try {
    const catalog = await fetchCatalog();
    renderApp(catalog);
  } catch (error) {
    required('[data-empty]').hidden = false;
    required('[data-empty]').textContent = `无法加载海报墙数据：${error.message}`;
  }
}
```

- [ ] **Step 4: Write app shell**

Write `index.html`:

```html
<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>豆瓣影视墙</title>
    <link rel="stylesheet" href="./src/styles.css">
  </head>
  <body>
    <main class="wall">
      <header class="hero">
        <div>
          <p class="eyebrow">Douban Cinema Wall</p>
          <h1>豆瓣影视墙</h1>
          <p class="subtitle" data-user>豆瓣 ID</p>
          <p class="generated" data-generated>加载本地数据中</p>
        </div>
        <div class="stats" data-stats aria-label="影视统计"></div>
      </header>

      <nav class="filters" data-filters aria-label="筛选影视状态"></nav>
      <p class="empty" data-empty hidden></p>
      <section class="gallery" data-gallery aria-label="海报墙"></section>
    </main>
    <script type="module">
      import { initApp } from './src/app.js';
      initApp();
    </script>
  </body>
</html>
```

- [ ] **Step 5: Run tests to verify app logic passes**

Run: `npm test -- tests/app.test.mjs tests/catalog.test.mjs`

Expected: PASS, all app and catalog tests.

- [ ] **Step 6: Commit**

Run:

```bash
git add index.html src/app.js tests/app.test.mjs
git commit -m "feat: render static poster wall"
```

## Task 5: Film Gallery Styling

**Files:**
- Create: `src/styles.css`

- [ ] **Step 1: Add responsive cinematic CSS**

Write `src/styles.css`:

```css
:root {
  color-scheme: dark;
  --bg: #100f0d;
  --panel: #1b1713;
  --text: #fff7e8;
  --muted: #b9aa92;
  --line: rgba(255, 247, 232, 0.16);
  --gold: #e6c16e;
  --shadow: rgba(0, 0, 0, 0.4);
}

* {
  box-sizing: border-box;
}

html {
  min-height: 100%;
  background: var(--bg);
}

body {
  min-height: 100%;
  margin: 0;
  color: var(--text);
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  letter-spacing: 0;
  background:
    radial-gradient(circle at 10% 0%, rgba(230, 193, 110, 0.16), transparent 28rem),
    linear-gradient(135deg, #100f0d 0%, #17110d 42%, #0d1113 100%);
}

a {
  color: inherit;
  text-decoration: none;
}

.wall {
  width: min(1440px, calc(100% - 32px));
  margin: 0 auto;
  padding: 44px 0 72px;
}

.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(280px, 430px);
  gap: 28px;
  align-items: end;
  padding: 0 0 28px;
  border-bottom: 1px solid var(--line);
}

.eyebrow {
  margin: 0 0 12px;
  color: var(--gold);
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-family: Georgia, "Times New Roman", serif;
  font-size: clamp(3rem, 8vw, 8.5rem);
  font-weight: 500;
  line-height: 0.9;
}

.subtitle,
.generated {
  margin: 12px 0 0;
  color: var(--muted);
  font-size: 1rem;
}

.stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.stat {
  min-height: 92px;
  padding: 16px;
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.04);
}

.stat span {
  display: block;
  color: var(--muted);
  font-size: 0.86rem;
}

.stat strong {
  display: block;
  margin-top: 12px;
  color: var(--accent);
  font-size: 2rem;
  line-height: 1;
}

.filters {
  position: sticky;
  top: 0;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  padding: 18px 0;
  background: linear-gradient(180deg, rgba(16, 15, 13, 0.96), rgba(16, 15, 13, 0.76));
  backdrop-filter: blur(14px);
}

.filter {
  min-height: 42px;
  padding: 0 18px;
  border: 1px solid var(--line);
  border-radius: 999px;
  color: var(--text);
  background: rgba(255, 255, 255, 0.05);
  font: inherit;
  cursor: pointer;
}

.filter[aria-pressed="true"] {
  border-color: var(--accent);
  color: #130f0b;
  background: var(--accent);
}

.empty {
  margin: 28px 0;
  padding: 22px;
  border: 1px solid var(--line);
  color: var(--muted);
  background: rgba(255, 255, 255, 0.04);
}

.gallery {
  column-width: 190px;
  column-gap: 18px;
}

.poster-card {
  display: inline-block;
  width: 100%;
  margin: 0 0 18px;
  break-inside: avoid;
  vertical-align: top;
}

.poster-frame {
  position: relative;
  margin: 0;
  overflow: hidden;
  border: 1px solid rgba(255, 247, 232, 0.14);
  background: var(--panel);
  box-shadow: 0 18px 40px var(--shadow);
  transition: transform 180ms ease, border-color 180ms ease;
}

.poster-card:hover .poster-frame {
  transform: translateY(-4px);
  border-color: var(--accent);
}

.poster-frame img,
.poster-placeholder {
  display: block;
  width: 100%;
  aspect-ratio: 2 / 3;
  object-fit: cover;
  background: linear-gradient(135deg, rgba(230, 193, 110, 0.28), rgba(226, 120, 79, 0.18));
}

.poster-placeholder {
  display: grid;
  place-items: center;
  color: var(--gold);
  font-size: 2rem;
  font-family: Georgia, "Times New Roman", serif;
}

figcaption {
  padding: 12px;
}

.status {
  display: inline-flex;
  margin-bottom: 8px;
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 700;
}

figcaption strong,
figcaption small,
.rating {
  display: block;
}

figcaption strong {
  font-size: 1rem;
  line-height: 1.35;
}

figcaption small {
  margin-top: 5px;
  color: var(--muted);
  line-height: 1.35;
}

.rating {
  margin-top: 8px;
  color: var(--gold);
  font-size: 0.82rem;
}

@media (max-width: 760px) {
  .wall {
    width: min(100% - 22px, 560px);
    padding-top: 28px;
  }

  .hero {
    grid-template-columns: 1fr;
    gap: 20px;
  }

  h1 {
    font-size: 3.25rem;
  }

  .stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .stat {
    min-height: 72px;
    padding: 10px;
  }

  .stat strong {
    font-size: 1.45rem;
  }

  .gallery {
    column-width: 140px;
    column-gap: 12px;
  }
}
```

- [ ] **Step 2: Run app tests after CSS addition**

Run: `npm test -- tests/app.test.mjs tests/catalog.test.mjs`

Expected: PASS.

- [ ] **Step 3: Commit**

Run:

```bash
git add src/styles.css
git commit -m "style: add film gallery design"
```

## Task 6: Generate Data And Verify Locally

**Files:**
- Create: `data/douban-242662295.json`

- [ ] **Step 1: Run full automated test suite**

Run: `npm test`

Expected: PASS for all tests.

- [ ] **Step 2: Generate Douban data**

Run: `npm run fetch`

Expected: command prints counts for `wish`, `do`, and `collect`, then writes `data/douban-242662295.json`. If Douban blocks one section, the command may print a section failure, but it must still write data if at least one section parses.

- [ ] **Step 3: Inspect generated data**

Run:

```bash
node -e "const data=require('./data/douban-242662295.json'); console.log(data.userId, data.counts, data.items[0])"
```

Expected: user ID is `242662295`, `counts.all` is greater than `0`, and the first item has `title`, `poster`, `url`, and `status`.

- [ ] **Step 4: Start static server**

Run: `python3 -m http.server 4173`

Expected: local server starts at `http://localhost:4173`.

- [ ] **Step 5: Verify browser rendering with Playwright or curl fallback**

If Playwright is available, open `http://localhost:4173` and check:

```js
await page.goto('http://localhost:4173');
await expect(page.locator('[data-gallery] .poster-card').first()).toBeVisible();
await page.locator('[data-filter="collect"]').click();
await expect(page.locator('[data-gallery] .poster-card').first()).toBeVisible();
```

If Playwright is unavailable, run:

```bash
curl -I http://localhost:4173
curl -I http://localhost:4173/data/douban-242662295.json
```

Expected: both return HTTP `200`.

- [ ] **Step 6: Commit generated app**

Run:

```bash
git add data/douban-242662295.json
git commit -m "data: generate poster wall for 242662295"
```

## Final Verification

- [ ] Run `npm test` and confirm all tests pass.
- [ ] Run `npm run fetch` and confirm `data/douban-242662295.json` contains at least one item.
- [ ] Run a local static server and confirm `index.html` loads the generated JSON.
- [ ] Check `git status --short` and report any uncommitted files.
