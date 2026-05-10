import { STATUS_META, computeCounts, filterItems, listCategories, normalizeCatalog } from './catalog.js';
import { fetchDynamicCatalog } from './dynamic.js';

const DEFAULT_USER_ID = '242662295';
const LAYOUT_META = {
  masonry: '瀑布流',
  grid: '网格',
  compact: '紧凑'
};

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

function renderLayouts(root, activeLayout, onChange) {
  root.innerHTML = Object.entries(LAYOUT_META)
    .map(([layout, label]) => {
      const active = layout === activeLayout ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return `<button class="layout-button" data-layout="${layout}"${active}>${label}</button>`;
    })
    .join('');

  root.querySelectorAll('[data-layout]').forEach((button) => {
    button.addEventListener('click', () => onChange(button.dataset.layout));
  });
}

function renderCategories(root, categories, totalCount, activeCategory, onChange) {
  const options = [{ name: 'all', label: '全部类型', count: totalCount }].concat(
    categories.map((category) => ({ ...category, label: category.name }))
  );

  root.innerHTML = options
    .map((category) => {
      const active = category.name === activeCategory ? ' aria-pressed="true"' : ' aria-pressed="false"';
      return `<button class="category-button" data-category="${escapeHtml(category.name)}"${active}>${escapeHtml(category.label)}<span>${category.count}</span></button>`;
    })
    .join('');

  root.querySelectorAll('[data-category]').forEach((button) => {
    button.addEventListener('click', () => onChange(button.dataset.category));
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
  const categories = required('[data-categories]');
  const layouts = required('[data-layouts]');
  const gallery = required('[data-gallery]');
  const empty = required('[data-empty]');
  let activeStatus = 'all';
  let activeCategory = 'all';
  let activeLayout = 'masonry';

  user.textContent = catalog.userName ? `${catalog.userName} · 豆瓣 ID ${catalog.userId}` : `豆瓣 ID ${catalog.userId}`;
  generated.textContent = catalog.generatedAt
    ? `动态同步于 ${new Date(catalog.generatedAt).toLocaleString('zh-CN')}`
    : '动态接口数据';
  renderStats(stats, counts);
  const categoryOptions = listCategories(catalog.items);

  function updateStatus(status) {
    activeStatus = status;
    renderFilters(filters, activeStatus, updateStatus);
    renderCategories(categories, categoryOptions, catalog.items.length, activeCategory, updateCategory);
    renderGallery(gallery, empty, filterItems(catalog.items, activeStatus, activeCategory));
  }

  function updateCategory(category) {
    activeCategory = category;
    renderCategories(categories, categoryOptions, catalog.items.length, activeCategory, updateCategory);
    renderGallery(gallery, empty, filterItems(catalog.items, activeStatus, activeCategory));
  }

  function updateLayout(layout) {
    activeLayout = layout;
    gallery.dataset.layout = activeLayout;
    renderLayouts(layouts, activeLayout, updateLayout);
  }

  updateStatus(activeStatus);
  updateLayout(activeLayout);
}

export async function initApp(
  fetchCatalog = () => fetchDynamicCatalog(DEFAULT_USER_ID)
) {
  try {
    const catalog = await fetchCatalog();
    renderApp(catalog);
  } catch (error) {
    required('[data-empty]').hidden = false;
    required('[data-empty]').textContent = `无法加载海报墙数据：${error.message}`;
  }
}
