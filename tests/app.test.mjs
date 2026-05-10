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
      comment: '',
      meta: '剧情 / 科幻'
    },
    {
      id: '2',
      title: '看过的电影',
      year: '1994',
      poster: 'collect.webp',
      url: 'https://movie.douban.com/subject/2/',
      status: 'collect',
      userRating: '5',
      comment: '好看',
      meta: '剧情 / 古装'
    },
    {
      id: '3',
      title: '动作电影',
      year: '2000',
      poster: 'action.webp',
      url: 'https://movie.douban.com/subject/3/',
      status: 'collect',
      userRating: '4',
      comment: '',
      meta: '动作'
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
      <div data-categories></div>
      <div data-layouts></div>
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

  it('renders category filters from movie metadata', () => {
    renderApp(catalog);

    expect(document.querySelector('[data-category="all"]').textContent).toContain('3');
    expect(document.querySelector('[data-categories]').textContent).toContain('剧情');
    expect(document.querySelector('[data-categories]').textContent).toContain('科幻');
  });

  it('switches gallery layout dynamically', () => {
    renderApp(catalog);

    expect(document.querySelector('[data-gallery]').dataset.layout).toBe('masonry');

    document.querySelector('[data-layout="grid"]').click();

    expect(document.querySelector('[data-gallery]').dataset.layout).toBe('grid');
    expect(document.querySelector('[data-layout="grid"]').getAttribute('aria-pressed')).toBe('true');
  });

  it('filters poster cards when a status button is clicked', () => {
    renderApp(catalog);

    document.querySelector('[data-filter="collect"]').click();

    expect(document.querySelector('[data-gallery]').textContent).not.toContain('想看的电影');
    expect(document.querySelector('[data-gallery]').textContent).toContain('看过的电影');
  });

  it('combines status and category filters in the gallery', () => {
    renderApp(catalog);

    document.querySelector('[data-filter="collect"]').click();
    document.querySelector('[data-category="古装"]').click();

    expect(document.querySelector('[data-gallery]').textContent).toContain('看过的电影');
    expect(document.querySelector('[data-gallery]').textContent).not.toContain('动作电影');
    expect(document.querySelector('[data-gallery]').textContent).not.toContain('想看的电影');
  });

  it('renders an error state for failed loading', async () => {
    const fetchCatalog = vi.fn().mockRejectedValue(new Error('missing data'));
    const { initApp } = await import('../src/app.js');

    await initApp(fetchCatalog);

    expect(document.querySelector('[data-empty]').hidden).toBe(false);
    expect(document.querySelector('[data-empty]').textContent).toContain('missing data');
  });
});
