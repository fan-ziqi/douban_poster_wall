(function () {
  const STORAGE_KEY = 'douban-poster-wall:user-id';
  const LAYOUT_META = {
    masonry: '瀑布流',
    grid: '网格',
    compact: '紧凑'
  };

  const {
    STATUS_META,
    computeCounts,
    filterItems,
    listCategories,
    normalizeCatalog
  } = window.DoubanCatalog;

  function required(selector) {
    const element = document.querySelector(selector);
    if (!element) {
      throw new Error(`Missing element: ${selector}`);
    }
    return element;
  }

  function getElements() {
    return {
      form: required('[data-user-form]'),
      input: required('[data-user-id-input]'),
      clearButton: required('[data-clear-user]'),
      user: required('[data-user]'),
      generated: required('[data-generated]'),
      stats: required('[data-stats]'),
      filters: required('[data-filters]'),
      categories: required('[data-categories]'),
      layouts: required('[data-layouts]'),
      gallery: required('[data-gallery]'),
      empty: required('[data-empty]')
    };
  }

  function readStoredUserId(storage = window.localStorage) {
    try {
      return window.DoubanDynamic.validateUserId(storage.getItem(STORAGE_KEY));
    } catch (error) {
      return '';
    }
  }

  function writeStoredUserId(userId, storage = window.localStorage) {
    try {
      storage.setItem(STORAGE_KEY, userId);
    } catch (error) {
      return false;
    }
    return true;
  }

  function clearStoredUserId(storage = window.localStorage) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch (error) {
      return false;
    }
    return true;
  }

  function readQueryUserId(location = window.location) {
    try {
      return window.DoubanDynamic.validateUserId(new URLSearchParams(location.search).get('id'));
    } catch (error) {
      return '';
    }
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

  function setBusy(elements, busy) {
    elements.input.disabled = busy;
    elements.form.querySelector('button[type="submit"]').disabled = busy;
    elements.clearButton.disabled = busy;
  }

  function clearCatalogView(elements, message) {
    elements.user.textContent = '豆瓣 ID';
    elements.generated.textContent = '等待同步';
    renderStats(elements.stats, { all: 0, wish: 0, do: 0, collect: 0 });
    elements.filters.innerHTML = '';
    elements.categories.innerHTML = '';
    elements.layouts.innerHTML = '';
    elements.gallery.innerHTML = '';
    elements.empty.hidden = false;
    elements.empty.textContent = message;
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

  function renderApp(rawCatalog, elements = getElements()) {
    const catalog = normalizeCatalog(rawCatalog);
    const counts = computeCounts(catalog.items);
    let activeStatus = 'all';
    let activeCategory = 'all';
    let activeLayout = 'masonry';

    elements.user.textContent = catalog.userName ? `${catalog.userName} · 豆瓣 ID ${catalog.userId}` : `豆瓣 ID ${catalog.userId}`;
    elements.generated.textContent = catalog.generatedAt
      ? `动态同步于 ${new Date(catalog.generatedAt).toLocaleString('zh-CN')}`
      : '动态接口数据';
    renderStats(elements.stats, counts);

    function itemsForStatus(status) {
      return status === 'all' ? catalog.items : catalog.items.filter((item) => item.status === status);
    }

    function categoryExists(categories, category) {
      return category === 'all' || categories.some((option) => option.name === category);
    }

    function updateStatus(status) {
      activeStatus = status;
      const statusItems = itemsForStatus(activeStatus);
      const categoryOptions = listCategories(statusItems);
      if (!categoryExists(categoryOptions, activeCategory)) {
        activeCategory = 'all';
      }
      renderFilters(elements.filters, activeStatus, updateStatus);
      renderCategories(elements.categories, categoryOptions, statusItems.length, activeCategory, updateCategory);
      renderGallery(elements.gallery, elements.empty, filterItems(catalog.items, activeStatus, activeCategory));
    }

    function updateCategory(category) {
      activeCategory = category;
      const statusItems = itemsForStatus(activeStatus);
      const categoryOptions = listCategories(statusItems);
      renderCategories(elements.categories, categoryOptions, statusItems.length, activeCategory, updateCategory);
      renderGallery(elements.gallery, elements.empty, filterItems(catalog.items, activeStatus, activeCategory));
    }

    function updateLayout(layout) {
      activeLayout = layout;
      elements.gallery.dataset.layout = activeLayout;
      renderLayouts(elements.layouts, activeLayout, updateLayout);
    }

    updateStatus(activeStatus);
    updateLayout(activeLayout);
  }

  async function loadUserCatalog(userId, fetchCatalog, elements, state) {
    let normalizedUserId = '';
    try {
      normalizedUserId = window.DoubanDynamic.validateUserId(userId);
    } catch (error) {
      clearCatalogView(elements, error.message);
      elements.input.focus();
      return;
    }

    const requestId = ++state.requestId;
    writeStoredUserId(normalizedUserId);
    elements.input.value = normalizedUserId;
    elements.user.textContent = `豆瓣 ID ${normalizedUserId}`;
    elements.generated.textContent = '正在同步动态数据';
    elements.filters.innerHTML = '';
    elements.categories.innerHTML = '';
    elements.layouts.innerHTML = '';
    elements.gallery.innerHTML = '';
    elements.empty.hidden = false;
    elements.empty.textContent = '正在同步豆瓣影视数据...';
    renderStats(elements.stats, { all: 0, wish: 0, do: 0, collect: 0 });
    setBusy(elements, true);

    try {
      const catalog = await fetchCatalog(normalizedUserId);
      if (requestId === state.requestId) {
        renderApp(catalog, elements);
      }
    } catch (error) {
      if (requestId === state.requestId) {
        clearCatalogView(elements, `无法加载海报墙数据：${error.message}`);
        elements.user.textContent = `豆瓣 ID ${normalizedUserId}`;
        elements.generated.textContent = '同步失败';
      }
    } finally {
      if (requestId === state.requestId) {
        setBusy(elements, false);
      }
    }
  }

  function initApp(fetchCatalog = (userId) => window.DoubanDynamic.fetchDynamicCatalog(userId)) {
    const elements = getElements();
    const state = { requestId: 0 };
    const initialUserId = readQueryUserId() || readStoredUserId();

    elements.form.addEventListener('submit', (event) => {
      event.preventDefault();
      loadUserCatalog(elements.input.value, fetchCatalog, elements, state);
    });

    elements.clearButton.addEventListener('click', () => {
      state.requestId += 1;
      clearStoredUserId();
      elements.input.value = '';
      clearCatalogView(elements, '输入豆瓣 ID 后同步海报墙。');
      elements.input.focus();
    });

    if (initialUserId) {
      loadUserCatalog(initialUserId, fetchCatalog, elements, state);
    } else {
      clearCatalogView(elements, '输入豆瓣 ID 后同步海报墙。');
    }
  }

  window.DoubanPosterWall = {
    clearStoredUserId,
    initApp,
    loadUserCatalog,
    readStoredUserId,
    renderApp,
    writeStoredUserId
  };

  initApp();
})();
