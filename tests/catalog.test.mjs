import { describe, expect, it } from 'vitest';
import { computeCounts, filterItems, listCategories, normalizeCatalog } from '../src/catalog.js';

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

  it('lists categories from item metadata by frequency', () => {
    const result = listCategories([
      { title: 'A', meta: '剧情 / 古装' },
      { title: 'B', meta: '剧情 / 科幻' },
      { title: 'C', categories: ['动画', '剧情'] }
    ]);

    expect(result).toEqual([
      { name: '剧情', count: 3 },
      { name: '动画', count: 1 },
      { name: '古装', count: 1 },
      { name: '科幻', count: 1 }
    ]);
  });

  it('combines status and category filters', () => {
    const catalogItems = [
      { title: 'A', status: 'wish', meta: '剧情 / 科幻' },
      { title: 'B', status: 'collect', meta: '剧情 / 古装' },
      { title: 'C', status: 'collect', meta: '科幻 / 动作' }
    ];

    expect(filterItems(catalogItems, 'collect', '科幻')).toEqual([
      { title: 'C', status: 'collect', meta: '科幻 / 动作' }
    ]);
    expect(filterItems(catalogItems, 'all', '剧情')).toHaveLength(2);
  });

  it('normalizes missing catalog fields without mutating items', () => {
    const source = { userId: '242662295', items };
    const result = normalizeCatalog(source);
    expect(result.userId).toBe('242662295');
    expect(result.counts.collect).toBe(2);
    expect(result.items).not.toBe(items);
  });

  it('preserves dynamic catalog metadata', () => {
    const result = normalizeCatalog({
      source: 'mouban',
      userId: '242662295',
      userName: '77',
      items: []
    });

    expect(result.source).toBe('mouban');
    expect(result.userName).toBe('77');
  });
});
