(function () {
  const MOUBAN_BASE = 'https://mouban.mythsman.com/guest';
  const STATUSES = ['wish', 'do', 'collect'];

  function normalizeUserId(userId) {
    return String(userId || '').trim();
  }

  function validateUserId(userId) {
    const normalized = normalizeUserId(userId);
    if (!normalized) {
      throw new Error('请输入豆瓣 ID');
    }
    if (!/^\d+$/.test(normalized)) {
      throw new Error('请输入豆瓣数字 ID');
    }
    return normalized;
  }

  function moubanCheckUrl(userId) {
    const normalized = validateUserId(userId);
    return `${MOUBAN_BASE}/check_user?id=${encodeURIComponent(normalized)}`;
  }

  function moubanMovieUrl(userId, action) {
    const normalized = validateUserId(userId);
    return `${MOUBAN_BASE}/user_movie?id=${encodeURIComponent(normalized)}&action=${action}`;
  }

  function yearFrom(value = '') {
    return String(value).match(/\b(19|20)\d{2}\b/)?.[0] || '';
  }

  async function readJson(response, url) {
    if (!response.ok) {
      throw new Error(`动态接口请求失败：HTTP ${response.status} ${url}`);
    }

    const data = await response.json();
    if (!data.success) {
      throw new Error(data.msg || '动态接口暂时没有返回数据');
    }

    return data.result || {};
  }

  function normalizeMoubanMovieComment(comment = {}, status) {
    const item = comment.item || {};
    const id = String(item.douban_id || '');

    return {
      id,
      title: item.title || '',
      originalTitle: item.alias || '',
      year: yearFrom(item.publish_date),
      poster: item.thumbnail || '',
      url: id ? `https://movie.douban.com/subject/${id}/` : '',
      status,
      userRating: comment.rate ? String(comment.rate) : '',
      comment: comment.comment || '',
      markDate: comment.mark_date || '',
      meta: item.style || ''
    };
  }

  async function fetchStatus(userId, status, fetcher) {
    const result = await readJson(await fetcher(moubanMovieUrl(userId, status)), status);
    const comments = Array.isArray(result.comment) ? result.comment : [];
    return comments
      .map((comment) => normalizeMoubanMovieComment(comment, status))
      .filter((item) => item.id && item.title);
  }

  async function fetchDynamicCatalog(userId, fetcher = fetch) {
    const normalizedUserId = validateUserId(userId);
    const user = await readJson(await fetcher(moubanCheckUrl(normalizedUserId)), 'check_user');
    const sections = await Promise.all(STATUSES.map((status) => fetchStatus(normalizedUserId, status, fetcher)));
    const items = sections.flat();

    return {
      source: 'mouban',
      userId: String(user.id || normalizedUserId),
      userName: user.name || '',
      generatedAt: user.sync_at ? new Date(user.sync_at * 1000).toISOString() : new Date().toISOString(),
      counts: window.DoubanCatalog.computeCounts(items),
      items
    };
  }

  window.DoubanDynamic = {
    fetchDynamicCatalog,
    moubanCheckUrl,
    moubanMovieUrl,
    normalizeMoubanMovieComment,
    normalizeUserId,
    validateUserId
  };
})();
