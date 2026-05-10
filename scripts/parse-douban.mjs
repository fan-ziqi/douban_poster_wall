import * as cheerio from 'cheerio';

const STATUS_ORDER = ['wish', 'do', 'collect'];

function cleanText(value = '') {
  return value.replace(/\s+/g, ' ').trim();
}

function splitTitle(rawTitle) {
  const parts = cleanText(rawTitle)
    .split('/')
    .map((part) => cleanText(part))
    .filter(Boolean);

  return {
    title: parts[0] || '',
    originalTitle: parts.slice(1).join(' / ')
  };
}

function extractSubjectId(url = '') {
  return url.match(/subject\/(\d+)/)?.[1] || '';
}

function extractYear(intro = '') {
  return intro.match(/\b(19|20)\d{2}\b/)?.[0] || '';
}

function extractUserRating($item) {
  const ratingClass = $item.find('[class*="rating"][class*="-t"]').attr('class') || '';
  return ratingClass.match(/rating(\d)-t/)?.[1] || '';
}

export function parseListPage(html, status) {
  const $ = cheerio.load(html);

  return $('.item')
    .map((_, element) => {
      const $item = $(element);
      const link = $item.find('.title a').attr('href') || $item.find('.pic a').attr('href') || '';
      const rawTitle = $item.find('.title em').text() || $item.find('.title a').text();
      const { title, originalTitle } = splitTitle(rawTitle);
      const intro = cleanText($item.find('.intro').text());
      const poster = $item.find('.pic img').attr('src') || '';
      const comment = cleanText($item.find('.comment').text());

      return {
        id: extractSubjectId(link),
        title,
        originalTitle,
        year: extractYear(intro),
        poster,
        url: link,
        status,
        userRating: extractUserRating($item),
        comment
      };
    })
    .get()
    .filter((item) => item.id && item.title);
}

export function getNextPageUrl(html, currentUrl) {
  const $ = cheerio.load(html);
  const href = $('.paginator a')
    .filter((_, element) => cleanText($(element).text()).includes('后页'))
    .attr('href');

  if (!href) {
    return '';
  }

  return new URL(href, currentUrl).toString();
}

export function buildCatalog(userId, sections) {
  const items = STATUS_ORDER.flatMap((status) => sections[status] || []);
  const counts = {
    wish: sections.wish?.length || 0,
    do: sections.do?.length || 0,
    collect: sections.collect?.length || 0,
    all: items.length
  };

  return {
    userId,
    generatedAt: new Date().toISOString(),
    counts,
    items
  };
}
