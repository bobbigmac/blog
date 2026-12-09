const ENTITY_MAP = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘',
  rdquo: '”', ldquo: '“', hellip: '…', mdash: '—', ndash: '–', pound: '£', copy: '©',
};

function decodeEntities(value) {
  return String(value || '').replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === '#') {
      const hex = entity[1] && entity[1].toLowerCase() === 'x';
      const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return ENTITY_MAP[entity.toLowerCase()] ?? match;
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
}

function escapeAttr(value) {
  return escapeHtml(value).replace(/'/g, '&#39;');
}

function escapeXml(value) {
  return escapeHtml(value).replace(/'/g, '&apos;');
}

function stripTags(value) {
  return decodeEntities(
    String(value || '')
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]*>/g, ' ')
  )
    .replace(/\s+([,.!?;:…])/g, '$1')
    .replace(/([“‘(\[])\s+/g, '$1')
    .replace(/\s+([”’)\]])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function proseText(value) {
  return stripTags(String(value || '').replace(/<figure\b[\s\S]*?<\/figure>/gi, ' '));
}

function truncate(value, length = 220) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= length) return text;
  const cut = text.slice(0, length - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).trim().replace(/[\s,;:]+$/, '')}…`;
}

function cleanText(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function truncateAtSentence(text, maxChars) {
  const value = cleanText(text);
  if (value.length <= maxChars) return value;
  const cut = value.slice(0, maxChars);
  let sentenceEnd = -1;
  for (const match of cut.matchAll(/[.!?]+(?:["”’)\]]+)?(?=\s)/g)) {
    sentenceEnd = match.index + match[0].length;
  }
  if (sentenceEnd > maxChars * 0.28) return cut.slice(0, sentenceEnd);
  const wordEnd = Math.max(cut.lastIndexOf(' '), Math.floor(maxChars * 0.72));
  let fragment = cut.slice(0, wordEnd).replace(/[\s,;:]+$/, '');
  const openParen = fragment.lastIndexOf('(');
  const openCount = (fragment.match(/\(/g) || []).length;
  const closeCount = (fragment.match(/\)/g) || []).length;
  if (openCount > closeCount && openParen > fragment.length - 48) {
    fragment = fragment.slice(0, openParen).replace(/[\s,;:]+$/, '');
  }
  return `${fragment}…`;
}

function proseHtml(body) {
  return String(body || '').replace(/<figure\b[\s\S]*?<\/figure>/gi, ' ');
}

function paragraphsFromBody(body) {
  const html = proseHtml(body)
    .replace(/<aside\b[^>]*class=["'][^"']*reference-block[^"']*["'][^>]*>[\s\S]*?<\/aside>/gi, ' ')
    .replace(/<details\b[^>]*>[\s\S]*?<\/details>/gi, ' ');
  const paragraphs = [];
  for (const match of html.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = cleanText(decodeEntities(stripTags(match[1])));
    const commandLike = /^(?:[$>]\s*)?(?:git\s+(?:add|branch|checkout|clone|commit|merge|pull|push|rebase|status)|npm\s+(?:ci|install|publish|run)|node\s+[\w.-]|python3?\s+[\w.-]|cd\s+\S|curl\s+\S|ffmpeg\s+)/i.test(text);
    if (text.length >= 24 && !commandLike) paragraphs.push(text);
  }
  return paragraphs;
}

function openingFromBody(body, maxChars = 330) {
  const paragraphs = [];
  for (const text of paragraphsFromBody(body)) {
    paragraphs.push(text);
    if (paragraphs.join(' ').length >= maxChars * 0.72) break;
  }
  return truncateAtSentence(paragraphs.join(' '), maxChars);
}

function slugify(value) {
  return decodeEntities(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'untagged';
}

function formatDate(iso) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

function formatShortDate(iso) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

function unique(values) {
  return [...new Set(values)];
}

module.exports = {
  decodeEntities,
  escapeHtml,
  escapeAttr,
  escapeXml,
  stripTags,
  proseText,
  truncate,
  cleanText,
  truncateAtSentence,
  paragraphsFromBody,
  openingFromBody,
  slugify,
  formatDate,
  formatShortDate,
  unique,
};
