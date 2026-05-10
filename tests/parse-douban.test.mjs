import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { statusUrl } from '../scripts/fetch-douban.mjs';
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

describe('Douban fetch helpers', () => {
  it('builds status URLs for a public user ID', () => {
    expect(statusUrl('242662295', 'wish')).toBe('https://movie.douban.com/people/242662295/wish');
    expect(statusUrl('242662295', 'do')).toBe('https://movie.douban.com/people/242662295/do');
    expect(statusUrl('242662295', 'collect')).toBe(
      'https://movie.douban.com/people/242662295/collect'
    );
  });
});
