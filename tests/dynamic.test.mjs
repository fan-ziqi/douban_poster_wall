import { describe, expect, it, vi } from 'vitest';
import { fetchDynamicCatalog, moubanMovieUrl, normalizeMoubanMovieComment } from '../src/dynamic.js';

describe('mouban dynamic data source', () => {
  it('builds movie action urls', () => {
    expect(moubanMovieUrl('242662295', 'wish')).toBe(
      'https://mouban.mythsman.com/guest/user_movie?id=242662295&action=wish'
    );
  });

  it('normalizes mouban movie comments into poster records', () => {
    expect(
      normalizeMoubanMovieComment(
        {
          item: {
            douban_id: 4922787,
            title: '后宫·甄嬛传',
            alias: '甄嬛传 / Empresses in the Palace',
            style: '剧情 / 古装',
            publish_date: '2011-11-17',
            thumbnail: 'https://minio.mythsman.com/douban/poster.jpg'
          },
          rate: 5,
          comment: '好看',
          mark_date: '2026-04-30'
        },
        'collect'
      )
    ).toEqual({
      id: '4922787',
      title: '后宫·甄嬛传',
      originalTitle: '甄嬛传 / Empresses in the Palace',
      year: '2011',
      poster: 'https://minio.mythsman.com/douban/poster.jpg',
      url: 'https://movie.douban.com/subject/4922787/',
      status: 'collect',
      userRating: '5',
      comment: '好看',
      markDate: '2026-04-30',
      meta: '剧情 / 古装'
    });
  });

  it('fetches dynamic wish, do, and collect catalogs from mouban', async () => {
    const fetcher = vi.fn(async (url) => {
      if (url.includes('/check_user')) {
        return {
          ok: true,
          json: async () => ({
            success: true,
            result: {
              id: 242662295,
              name: '77',
              movie_wish: 1,
              movie_do: 0,
              movie_collect: 1,
              sync_at: 1777650004
            }
          })
        };
      }

      const action = new URL(url).searchParams.get('action');
      return {
        ok: true,
        json: async () => ({
          success: true,
          result: {
            comment:
              action === 'do'
                ? []
                : [
                    {
                      item: {
                        douban_id: action === 'wish' ? 1 : 2,
                        title: action === 'wish' ? '想看的电影' : '看过的电影',
                        thumbnail: `${action}.jpg`
                      },
                      rate: action === 'wish' ? 0 : 4
                    }
                  ]
          }
        })
      };
    });

    const catalog = await fetchDynamicCatalog('242662295', fetcher);

    expect(catalog.source).toBe('mouban');
    expect(catalog.userName).toBe('77');
    expect(catalog.counts).toEqual({ all: 2, wish: 1, do: 0, collect: 1 });
    expect(catalog.items.map((item) => item.status)).toEqual(['wish', 'collect']);
  });

  it('surfaces mouban recording state as a readable error', async () => {
    const fetcher = vi.fn(async () => ({
      ok: true,
      json: async () => ({ success: false, msg: '当前用户录入中' })
    }));

    await expect(fetchDynamicCatalog('242662295', fetcher)).rejects.toThrow('当前用户录入中');
  });
});
