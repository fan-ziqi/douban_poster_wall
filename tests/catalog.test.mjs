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
