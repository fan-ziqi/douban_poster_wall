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

async function fetchPosterImage(url) {
  const response = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      Referer: 'https://movie.douban.com/',
      Accept: 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8'
    }
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${url}`);
  }

  return {
    bytes: Buffer.from(await response.arrayBuffer()),
    contentType: response.headers.get('content-type') || ''
  };
}

function posterExtension(url, contentType = '') {
  if (contentType.includes('webp')) {
    return 'webp';
  }

  if (contentType.includes('jpeg') || contentType.includes('jpg')) {
    return 'jpg';
  }

  if (contentType.includes('png')) {
    return 'png';
  }

  const pathname = new URL(url).pathname;
  return pathname.match(/\.([a-z0-9]+)$/i)?.[1].toLowerCase() || 'jpg';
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

export async function cacheCatalogPosters(catalog, projectRoot = process.cwd(), fetchImage = fetchPosterImage) {
  const userId = catalog.userId || 'unknown';
  const items = [];

  for (const item of catalog.items || []) {
    if (!item.id || !item.poster || item.poster.startsWith('data/posters/')) {
      items.push({ ...item });
      continue;
    }

    try {
      const image = await fetchImage(item.poster);
      const extension = posterExtension(item.poster, image.contentType);
      const relativePath = `data/posters/${userId}/${item.id}.${extension}`;
      const outFile = resolve(projectRoot, relativePath);

      await mkdir(dirname(outFile), { recursive: true });
      await writeFile(outFile, image.bytes);
      items.push({ ...item, posterRemote: item.poster, poster: relativePath });
    } catch (error) {
      console.error(`Failed poster ${item.id}: ${error.message}`);
      items.push({ ...item });
    }
  }

  return { ...catalog, items };
}

async function main() {
  const userId = process.argv[2] || '242662295';
  const outFile = resolve(process.cwd(), `data/douban-${userId}.json`);
  let catalog = await fetchCatalog(userId);
  catalog = await cacheCatalogPosters(catalog);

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
