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
    source: catalog.source || '',
    userId: catalog.userId || '',
    userName: catalog.userName || '',
    generatedAt: catalog.generatedAt || '',
    counts: catalog.counts || computeCounts(items),
    items
  };
}
