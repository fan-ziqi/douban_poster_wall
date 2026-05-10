(function () {
  const STATUS_META = {
    all: { label: '全部', accent: '#e6c16e' },
    wish: { label: '想看', accent: '#6fb7d6' },
    do: { label: '在看', accent: '#d96fa1' },
    collect: { label: '已看', accent: '#e2784f' }
  };

  function computeCounts(items = []) {
    const counts = { all: items.length, wish: 0, do: 0, collect: 0 };

    for (const item of items) {
      if (item.status in counts) {
        counts[item.status] += 1;
      }
    }

    return counts;
  }

  function itemCategories(item = {}) {
    const source = Array.isArray(item.categories) ? item.categories : String(item.meta || '').split('/');
    return source.map((category) => category.trim()).filter(Boolean);
  }

  function listCategories(items = []) {
    const counts = new Map();

    for (const item of items) {
      for (const category of itemCategories(item)) {
        counts.set(category, (counts.get(category) || 0) + 1);
      }
    }

    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
  }

  function filterItems(items = [], status = 'all', category = 'all') {
    return items.filter((item) => {
      const matchesStatus = status === 'all' || item.status === status;
      const matchesCategory = category === 'all' || itemCategories(item).includes(category);
      return matchesStatus && matchesCategory;
    });
  }

  function normalizeCatalog(catalog = {}) {
    const items = Array.isArray(catalog.items) ? catalog.items.map((item) => ({ ...item })) : [];

    return {
      source: catalog.source || '',
      userId: catalog.userId || '',
      userName: catalog.userName || '',
      generatedAt: catalog.generatedAt || '',
      counts: catalog.counts || computeCounts(items),
      items
    };
  }

  window.DoubanCatalog = {
    STATUS_META,
    computeCounts,
    filterItems,
    itemCategories,
    listCategories,
    normalizeCatalog
  };
})();
