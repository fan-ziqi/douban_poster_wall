import { computeCounts } from './catalog.js';

const MOUBAN_BASE = 'https://mouban.mythsman.com/guest';
const USER_ID = '242662295';
const STATUSES = ['wish', 'do', 'collect'];

export function moubanCheckUrl(userId = USER_ID) {
  return `${MOUBAN_BASE}/check_user?id=${encodeURIComponent(userId)}`;
}

export function moubanMovieUrl(userId = USER_ID, action) {
  return `${MOUBAN_BASE}/user_movie?id=${encodeURIComponent(userId)}&action=${action}`;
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

export function normalizeMoubanMovieComment(comment = {}, status) {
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

export async function fetchDynamicCatalog(userId = USER_ID, fetcher = fetch) {
  const user = await readJson(await fetcher(moubanCheckUrl(userId)), 'check_user');
  const sections = await Promise.all(STATUSES.map((status) => fetchStatus(userId, status, fetcher)));
  const items = sections.flat();

  return {
    source: 'mouban',
    userId: String(user.id || userId),
    userName: user.name || '',
    generatedAt: user.sync_at ? new Date(user.sync_at * 1000).toISOString() : new Date().toISOString(),
    counts: computeCounts(items),
    items
  };
}
