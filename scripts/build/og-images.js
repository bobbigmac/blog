const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { SITE_ASSETS } = require('./config');
const { decodeEntities, stripTags } = require('./text');

const WIDTH = 1200;
const HEIGHT = 630;
const PAPER = '#f5f6f1';
const INK = '#202421';
const MUTED = '#5f6862';
const QUIET = '#838b84';
const LINE = '#d7d9cf';
const LINE_STRONG = '#9da59b';
const ACCENT = '#175a70';
const DISPLAY = 'Nimbus Sans Narrow, Arial Narrow, sans-serif';
const SERIF = 'Noto Serif, Georgia, serif';
const MONO = 'Noto Sans Mono, Consolas, monospace';
const TITLE_LINE_HEIGHT = 1.14;

function esc(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function clean(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function charUnits(char) {
  if (char === ' ') return 0.28;
  if (/[ilI.,:;'"`’‘|!]/.test(char)) return 0.25;
  if (/[mwMW—–]/.test(char)) return 0.82;
  if (/[A-Z0-9]/.test(char)) return 0.62;
  return 0.48;
}

function estimateWidth(text, size, family = SERIF) {
  const adjustment = family === DISPLAY ? 0.92 : family === MONO ? 1.08 : 1.02;
  let units = 0;
  for (const char of String(text)) units += charUnits(char);
  return units * size * adjustment;
}

function wrapText(text, maxWidth, size, family, maxLines) {
  const words = clean(text).split(' ');
  const lines = [];
  let line = '';

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (!line || estimateWidth(candidate, size, family) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);

  if (lines.length <= maxLines) return lines;
  const clipped = lines.slice(0, maxLines);
  let last = clipped[clipped.length - 1];
  while (last.includes(' ') && estimateWidth(`${last}…`, size, family) > maxWidth) {
    last = last.slice(0, last.lastIndexOf(' '));
  }
  clipped[clipped.length - 1] = `${last.replace(/[.,:;\-—–\s]+$/, '')}…`;
  return clipped;
}

function wrapTitle(text, maxWidth, size, family, maxLines) {
  const greedy = wrapText(text, maxWidth, size, family, maxLines);
  if (greedy.length !== 2) return greedy;

  const words = clean(text).split(' ');
  let best = greedy;
  let bestCost = Infinity;
  for (let split = 1; split < words.length; split += 1) {
    const first = words.slice(0, split).join(' ');
    const second = words.slice(split).join(' ');
    const firstWidth = estimateWidth(first, size, family);
    const secondWidth = estimateWidth(second, size, family);
    if (firstWidth > maxWidth || secondWidth > maxWidth) continue;
    const orphanPenalty = secondWidth < maxWidth * 0.2 ? maxWidth * 0.3 : 0;
    const cost = Math.abs(firstWidth - secondWidth) + orphanPenalty;
    if (cost < bestCost) {
      bestCost = cost;
      best = [first, second];
    }
  }
  return best;
}

function textLines(lines, x, y, { family = SERIF, size = 24, weight = 400, fill = INK, lineHeight = 1.35, spacing, anchor }) {
  return lines.map((line, index) => {
    const spacingAttr = spacing ? ` letter-spacing="${spacing}"` : '';
    const anchorAttr = anchor ? ` text-anchor="${anchor}"` : '';
    return `<text x="${x}" y="${y + index * size * lineHeight}" font-family="${family}" font-size="${size}" font-weight="${weight}" fill="${fill}"${spacingAttr}${anchorAttr}>${esc(line)}</text>`;
  }).join('\n');
}

function singleLine(text, maxWidth, size, family) {
  return wrapText(text, maxWidth, size, family, 1)[0] || '';
}

function formatCardDate(value) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
}

function truncateAtSentence(text, maxChars) {
  const value = clean(text);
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
    const text = clean(decodeEntities(stripTags(match[1])));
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

function laterBeatsFromBody(body, opening) {
  const paragraphs = paragraphsFromBody(body);
  const inOpening = (text) => {
    const key = text.slice(0, Math.min(64, text.length));
    return key && opening.includes(key);
  };
  const beats = [];
  const positions = [0.45, 0.68, 0.96];

  for (const position of positions) {
    const start = Math.min(paragraphs.length - 1, Math.max(1, Math.floor(paragraphs.length * position)));
    for (let index = start; index < paragraphs.length; index += 1) {
      const text = paragraphs[index];
      if (!inOpening(text) && !beats.includes(text)) {
        beats.push(text);
        break;
      }
    }
  }

  return beats.map((text) => truncateAtSentence(text, 128));
}

function outlineFromBody(body) {
  const outline = [];
  for (const match of String(body || '').matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)) {
    const text = clean(decodeEntities(stripTags(match[1])));
    if (!text || outline.includes(text)) continue;
    if (/^(notes|sources|footnotes|further reading)$/i.test(text)) continue;
    outline.push(text);
    if (outline.length >= 4) break;
  }
  return outline;
}

function sectionLabel(parts, x, y, label, fill = MUTED) {
  parts.push(`<text x="${x}" y="${y}" font-family="${MONO}" font-size="13" font-weight="700" letter-spacing="1.7" fill="${fill}">${esc(label)}</text>`);
}

function brandParts(footnote = 'Writing by Bob Davies') {
  return [
    `<text x="112" y="58" font-family="${MONO}" font-size="14" font-weight="700" letter-spacing="2.4" fill="${MUTED}">BOB’S BLOG</text>`,
    `<text x="1136" y="58" font-family="${MONO}" font-size="14" letter-spacing="0.7" fill="${QUIET}" text-anchor="end">bobdavies.co.uk/blog</text>`,
    `<line x1="64" y1="82" x2="1136" y2="82" stroke="${INK}" stroke-width="2"/>`,
    `<line x1="64" y1="568" x2="1136" y2="568" stroke="${LINE}" stroke-width="1"/>`,
    `<text x="64" y="600" font-family="${MONO}" font-size="14" letter-spacing="0.6" fill="${QUIET}">${esc(footnote)}</text>`,
  ];
}

function addFacts(parts, post, x, width, startY) {
  const words = post.text ? post.text.split(/\s+/).filter(Boolean).length : 0;
  const facts = [
    ['LENGTH', post.readingMinutes ? `${post.readingMinutes} minutes` : ''],
    ['SIZE', words ? `${words.toLocaleString('en-GB')} words` : ''],
    ['FILED', (post.visibleTags || post.tags || []).slice(0, 3).join(' / ')],
  ].filter((row) => row[1]);

  const maxRows = Math.max(1, Math.min(3, Math.floor((535 - startY - 69) / 74) + 1));
  facts.slice(0, maxRows).forEach(([label, value], index) => {
    const y = startY + 42 + index * 74;
    parts.push(`<line x1="${x}" y1="${y - 29}" x2="${x + width}" y2="${y - 29}" stroke="${LINE}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${y}" font-family="${MONO}" font-size="13" font-weight="700" letter-spacing="1.2" fill="${MUTED}">${esc(label)}</text>`);
    const lines = wrapText(value, width, 20, SERIF, 1);
    parts.push(textLines(lines, x, y + 27, {
      family: SERIF,
      size: 20,
      fill: INK,
      lineHeight: 1.18,
    }));
  });
}

function addOutline(parts, outline, x, width, startY, count) {
  outline.slice(0, count).forEach((item, index) => {
    const rowGap = 64;
    const y = startY + 41 + index * rowGap;
    parts.push(`<line x1="${x}" y1="${y - 29}" x2="${x + width}" y2="${y - 29}" stroke="${LINE}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${y}" font-family="${MONO}" font-size="13" font-weight="700" fill="${ACCENT}">${String(index + 1).padStart(2, '0')}</text>`);
    const lines = wrapText(item, width - 42, 18, SERIF, 2);
    parts.push(textLines(lines, x + 42, y - 3, {
      family: SERIF,
      size: 18,
      fill: INK,
      lineHeight: 1.18,
    }));
  });
}

function addBeats(parts, beats, x, width, startY, count) {
  beats.slice(0, count).forEach((item, index) => {
    const rowGap = 82;
    const y = startY + 41 + index * rowGap;
    parts.push(`<line x1="${x}" y1="${y - 29}" x2="${x + width}" y2="${y - 29}" stroke="${LINE}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${y}" font-family="${MONO}" font-size="13" font-weight="700" fill="${ACCENT}">${String(index + 1).padStart(2, '0')}</text>`);
    const lines = wrapText(item, width - 42, 18, SERIF, 3);
    parts.push(textLines(lines, x + 42, y - 3, {
      family: SERIF,
      size: 18,
      fill: INK,
      lineHeight: 1.18,
    }));
  });
}

async function postCard(page, outFile) {
  const post = page.post || {};
  const og = page.og || {};
  const accent = og.accent || ACCENT;
  const parts = [];

  const kicker = [og.kicker, post.date ? formatCardDate(post.date) : '', post.readingMinutes ? `${post.readingMinutes} min read` : '']
    .filter(Boolean).join('  ·  ');
  if (kicker) {
    parts.push(`<text x="64" y="117" font-family="${MONO}" font-size="15" letter-spacing="1.2" fill="${MUTED}">${esc(kicker.toUpperCase())}</text>`);
  }

  const title = og.title || post.title || page.title;
  const titleLength = clean(title).length;
  const titleSize = titleLength < 44 ? 68 : titleLength < 76 ? 58 : 49;
  const maxTitleLines = titleLength < 76 ? 2 : 3;
  const titleY = 204;
  const titleLines = wrapTitle(title, 1072, titleSize, DISPLAY, maxTitleLines);
  parts.push(textLines(titleLines, 64, titleY, {
    family: DISPLAY,
    size: titleSize,
    weight: 700,
    fill: INK,
    lineHeight: TITLE_LINE_HEIGHT,
  }));

  const titleBottom = titleY + (titleLines.length - 1) * titleSize * TITLE_LINE_HEIGHT;
  const ruleY = titleBottom + 31;
  const contentTop = ruleY + 33;
  parts.push(`<line x1="64" y1="${ruleY}" x2="1136" y2="${ruleY}" stroke="${LINE_STRONG}" stroke-width="1"/>`);

  const leftX = 64;
  const leftWidth = 620;
  const rightX = 760;
  const rightWidth = 376;
  const summary = truncateAtSentence(openingFromBody(post.body) || og.summary || page.description || '', 330);
  const firstSummaryY = contentTop + 34;
  const summaryMaxLines = Math.max(3, Math.min(6, Math.floor((507 - firstSummaryY) / 33)));
  const summaryLines = wrapText(summary, leftWidth, 25, SERIF, summaryMaxLines);

  sectionLabel(parts, leftX, contentTop, 'OPENING');
  parts.push(textLines(summaryLines, leftX, firstSummaryY, {
    family: SERIF,
    size: 25,
    fill: '#39423c',
    lineHeight: 1.32,
  }));

  const outline = (og.outline || outlineFromBody(post.body)).slice(0, 4);
  if (outline.length) {
    sectionLabel(parts, rightX, contentTop, 'IN THE PIECE');
    const outlineCount = Math.max(1, Math.min(4, Math.floor((535 - contentTop - 61) / 64) + 1));
    addOutline(parts, outline, rightX, rightWidth, contentTop, outlineCount);
  } else {
    const beats = laterBeatsFromBody(post.body, summary);
    if (beats.length) {
      sectionLabel(parts, rightX, contentTop, 'LATER IN THE PIECE');
      addBeats(parts, beats, rightX, rightWidth, contentTop, contentTop < 292 ? 3 : 2);
    } else {
      sectionLabel(parts, rightX, contentTop, 'READING NOTES');
      addFacts(parts, post, rightX, rightWidth, contentTop);
    }
  }

  const tags = (og.tags || post.visibleTags || post.tags || []).slice(0, 4);
  if (tags.length) {
    const tagText = singleLine(tags.join('  /  '), leftWidth, 14, MONO);
    parts.push(`<text x="${leftX}" y="542" font-family="${MONO}" font-size="14" letter-spacing="0.5" fill="${accent}">${esc(tagText)}</text>`);
  }

  parts.push(...brandParts(og.footnote || 'Writing by Bob Davies'));
  return writeCard(outFile, parts);
}

function rowItems(page) {
  const items = (page.og?.items || []).slice(0, 5);
  return items.map((item) => typeof item === 'string' ? { title: item } : item);
}

async function streamCard(page, outFile) {
  const og = page.og || {};
  const parts = [];

  const eyebrow = og.kicker || 'BOB’S BLOG';
  parts.push(`<text x="64" y="117" font-family="${MONO}" font-size="15" letter-spacing="1.3" fill="${MUTED}">${esc(eyebrow.toUpperCase())}</text>`);

  const title = og.title || page.title;
  const titleSize = clean(title).length < 42 ? 64 : 55;
  const titleY = 198;
  const titleLines = wrapTitle(title, 1072, titleSize, DISPLAY, 2);
  parts.push(textLines(titleLines, 64, titleY, {
    family: DISPLAY,
    size: titleSize,
    weight: 700,
    fill: INK,
    lineHeight: TITLE_LINE_HEIGHT,
  }));

  const titleBottom = titleY + (titleLines.length - 1) * titleSize * TITLE_LINE_HEIGHT;
  const twoLineTitle = titleLines.length > 1;
  const descriptionSize = 23;
  const descriptionLines = wrapText(og.summary || page.description || '', 980, descriptionSize, SERIF, twoLineTitle ? 1 : 2);
  const descriptionY = titleBottom + 43;
  parts.push(textLines(descriptionLines, 64, descriptionY, {
    family: SERIF,
    size: descriptionSize,
    fill: '#465047',
    lineHeight: 1.32,
  }));

  const descriptionBottom = descriptionY + (descriptionLines.length - 1) * descriptionSize * 1.32;
  const tableTop = Math.ceil(descriptionBottom + 34);
  const allRows = rowItems(page);
  const rowGap = twoLineTitle ? 50 : 46;
  const rowsThatFit = Math.max(0, Math.floor((536 - (tableTop + 36)) / rowGap) + 1);
  const rowCount = Math.min(allRows.length, twoLineTitle ? 4 : 5, rowsThatFit);
  const rows = allRows.slice(0, rowCount);

  if (rows.length) {
    sectionLabel(parts, 64, tableTop, og.kind === 'tags' ? 'TOPICS' : 'ON THIS PAGE');
    rows.forEach((item, index) => {
      const y = tableTop + 36 + index * rowGap;
      parts.push(`<line x1="64" y1="${y - 25}" x2="1136" y2="${y - 25}" stroke="${LINE}" stroke-width="1"/>`);
      parts.push(`<text x="64" y="${y}" font-family="${MONO}" font-size="13" font-weight="700" fill="${ACCENT}">${String(item.number || index + 1).padStart(2, '0')}</text>`);
      parts.push(`<text x="108" y="${y}" font-family="${SERIF}" font-size="23" fill="${INK}">${esc(singleLine(item.title || '', 810, 23, SERIF))}</text>`);
      if (item.meta) {
        parts.push(`<text x="1136" y="${y}" font-family="${MONO}" font-size="14" fill="${QUIET}" text-anchor="end">${esc(item.meta)}</text>`);
      }
    });
  }

  parts.push(...brandParts(og.footnote || `${og.count ? `${og.count} posts · ` : ''}Writing by Bob Davies`));
  return writeCard(outFile, parts);
}

async function raster(file, width, height) {
  return sharp(file)
    .resize(width, height, { fit: 'cover' })
    .jpeg({ quality: 86 })
    .toBuffer();
}

let avatarBufferPromise = null;

function avatarBuffer(file) {
  if (!avatarBufferPromise) avatarBufferPromise = raster(file, 34, 34);
  return avatarBufferPromise;
}

async function writeCard(outFile, parts) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${parts.join('\n')}</svg>`);
  const avatarFile = path.join(SITE_ASSETS, 'avatar.jpg');
  const layers = [];
  if (fs.existsSync(avatarFile)) {
    layers.push({ input: await avatarBuffer(avatarFile), left: 64, top: 35 });
  }
  layers.push({ input: svg, left: 0, top: 0 });

  await sharp({
    create: {
      width: WIDTH,
      height: HEIGHT,
      channels: 3,
      background: PAPER,
    },
  })
    .composite(layers)
    .jpeg({ quality: 88, mozjpeg: true })
    .toFile(outFile);
}

async function writeOpenGraphImage(page, outFile) {
  if ((page.og?.kind || page.kind) === 'post') return postCard(page, outFile);
  return streamCard(page, outFile);
}

module.exports = {
  WIDTH,
  HEIGHT,
  writeOpenGraphImage,
  writeOpenGraphImages: async (pages, fileForPage, concurrency = 6) => {
    let index = 0;
    let written = 0;
    async function worker() {
      while (index < pages.length) {
        const page = pages[index];
        index += 1;
        await writeOpenGraphImage(page, fileForPage(page));
        written += 1;
      }
    }
    await Promise.all(Array.from({ length: Math.min(concurrency, pages.length) }, worker));
    return written;
  },
};
