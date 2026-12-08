const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { DIST, SITE_TITLE, POST_ASSETS, SITE_ASSETS } = require('./config');
const { decodeEntities, stripTags } = require('./text');

const WIDTH = 1200;
const HEIGHT = 630;
const PAPER = '#f7f7f4';
const SURFACE = '#fdfdfb';
const INK = '#202421';
const MUTED = '#687069';
const QUIET = '#8a918a';
const LINE = '#dcddd4';
const LINE_STRONG = '#a9ada2';
const ACCENT = '#175a70';
const ACCENT_DARK = '#0e4050';
const ACCENT_SOFT = '#e1ecef';
const DISPLAY = 'Nimbus Sans Narrow, Arial Narrow, sans-serif';
const SERIF = 'Noto Serif, Georgia, serif';
const SANS = 'Noto Sans, Arial, sans-serif';
const MONO = 'Noto Sans Mono, Consolas, monospace';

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
  const adjustment = family === DISPLAY ? 1.04 : family === MONO ? 1.12 : family === SANS ? 1.02 : 1.04;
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

function brandParts(footnote = 'Writing by Bob Davies') {
  return [
    `<text x="112" y="61" font-family="${MONO}" font-size="15" font-weight="700" letter-spacing="2.5" fill="${MUTED}">BOB’S BLOG</text>`,
    `<line x1="64" y1="88" x2="1136" y2="88" stroke="${INK}" stroke-width="2"/>`,
    `<line x1="64" y1="568" x2="1136" y2="568" stroke="${LINE}" stroke-width="1"/>`,
    `<text x="64" y="599" font-family="${MONO}" font-size="15" letter-spacing="1" fill="${QUIET}">${esc(footnote)}</text>`,
    `<text x="1136" y="599" font-family="${MONO}" font-size="15" letter-spacing="1" fill="${QUIET}" text-anchor="end">bobdavies.co.uk/blog</text>`,
  ];
}

async function raster(file, width, height, fit = 'cover') {
  return sharp(file)
    .resize(width, height, { fit, background: SURFACE })
    .jpeg({ quality: 86 })
    .toBuffer();
}

function firstImage(post) {
  const match = String(post?.body || '').match(/<img\b[^>]*\bsrc=["'][^"']*\/assets\/posts\/([^"']+)["']/i);
  if (!match) return '';
  const file = path.join(POST_ASSETS, match[1]);
  return fs.existsSync(file) ? file : '';
}

function outlineFromBody(body) {
  const outline = [];
  for (const match of String(body || '').matchAll(/<h[23]\b[^>]*>([\s\S]*?)<\/h[23]>/gi)) {
    const text = clean(decodeEntities(stripTags(match[1])));
    if (text && !outline.includes(text)) outline.push(text);
    if (outline.length >= 4) break;
  }
  return outline;
}

function postMetaItems(post) {
  if (Array.isArray(post?.og?.outline) && post.og.outline.length) return post.og.outline;
  return outlineFromBody(post?.body);
}

function addOutline(parts, outline, x, width, startY, { count = 4, compact = false } = {}) {
  const rowGap = compact ? 55 : 78;
  const size = compact ? 18 : 21;
  parts.push(`<text x="${x}" y="${startY}" font-family="${MONO}" font-size="14" font-weight="700" letter-spacing="1.6" fill="${MUTED}">IN THE PIECE</text>`);
  outline.slice(0, count).forEach((item, index) => {
    const y = startY + 46 + index * rowGap;
    parts.push(`<line x1="${x}" y1="${y - 28}" x2="${x + width}" y2="${y - 28}" stroke="${LINE}" stroke-width="1"/>`);
    parts.push(`<text x="${x}" y="${y}" font-family="${MONO}" font-size="${compact ? 13 : 15}" fill="${ACCENT}">${String(index + 1).padStart(2, '0')}</text>`);
    const lines = wrapText(item, width - 44, size, SERIF, compact ? 1 : 2);
    parts.push(textLines(lines, x + 44, y - 2, {
      family: SERIF,
      size,
      fill: INK,
      lineHeight: 1.22,
    }));
  });
}

async function postCard(page, outFile) {
  const post = page.post || {};
  const og = page.og || {};
  const imageFile = og.image || firstImage(post);
  const outline = (og.outline || postMetaItems(post)).slice(0, 4);
  const hasSidePanel = Boolean(imageFile || outline.length);
  const textWidth = hasSidePanel ? 690 : 1030;
  const summaryWidth = hasSidePanel ? 610 : 990;
  const accent = og.accent || ACCENT;
  const parts = [];

  parts.push(`<rect x="64" y="112" width="6" height="410" fill="${accent}"/>`);
  const kicker = [og.kicker, post.date ? new Date(post.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '', post.readingMinutes ? `${post.readingMinutes} min read` : '']
    .filter(Boolean).join('  ·  ');
  parts.push(`<text x="92" y="132" font-family="${MONO}" font-size="16" letter-spacing="1.4" fill="${MUTED}">${esc(kicker.toUpperCase())}</text>`);

  const title = og.title || post.title || page.title;
  const titleSize = title.length < 44 ? 72 : title.length < 76 ? 62 : 54;
  const titleLines = wrapText(title, textWidth, titleSize, DISPLAY, 3);
  parts.push(textLines(titleLines, 92, 190, {
    family: DISPLAY,
    size: titleSize,
    weight: 700,
    fill: INK,
    lineHeight: 1.03,
  }));

  const titleBottom = 190 + (titleLines.length - 1) * titleSize * 1.03;
  const summary = og.summary || page.description || post.excerpt || '';
  const summarySize = hasSidePanel ? 27 : 31;
  const summaryLines = wrapText(summary, summaryWidth, summarySize, SERIF, hasSidePanel ? 4 : 5);
  parts.push(textLines(summaryLines, 92, titleBottom + 55, {
    family: SERIF,
    size: summarySize,
    fill: '#434a43',
    lineHeight: 1.38,
  }));

  const tags = (og.tags || post.visibleTags || post.tags || []).slice(0, 3);
  if (tags.length) {
    parts.push(`<text x="92" y="542" font-family="${MONO}" font-size="16" letter-spacing="0.8" fill="${accent}">${esc(tags.join('  /  '))}</text>`);
  }

  const composites = [];
  if (imageFile) {
    const x = 835;
    const y = 118;
    const width = 300;
    try {
      const imageMeta = await sharp(imageFile).metadata();
      const aspect = imageMeta.width && imageMeta.height ? imageMeta.width / imageMeta.height : 1;
      const wide = aspect > 1.2;
      const height = wide ? 210 : 388;
      const fit = wide ? 'contain' : 'cover';
      composites.push({ input: await raster(imageFile, width, height, fit), left: x, top: y });
      parts.push(`<rect x="${x}" y="${y}" width="${width}" height="${height}" fill="none" stroke="${LINE_STRONG}" stroke-width="1"/>`);
      parts.push(`<text x="${x}" y="${y + height + 32}" font-family="${MONO}" font-size="13" letter-spacing="1.2" fill="${QUIET}">IMAGE FROM THE POST</text>`);
      if (wide && outline.length) {
        addOutline(parts, outline, x, width, y + height + 74, { count: 2, compact: true });
      }
    } catch {
      parts.push(`<rect x="835" y="118" width="300" height="388" fill="${ACCENT_SOFT}"/>`);
    }
  } else if (outline.length) {
    addOutline(parts, outline, 812, 324, 132);
  }

  parts.push(...brandParts(og.footnote || 'Writing by Bob Davies'));
  return writeCard(outFile, parts, composites);
}

function rowItems(page) {
  const items = (page.og?.items || []).slice(0, 4);
  return items.map((item) => typeof item === 'string' ? { title: item } : item);
}

async function streamCard(page, outFile) {
  const og = page.og || {};
  const parts = [];
  const eyebrow = og.kicker || 'BOB’S BLOG';
  parts.push(`<text x="64" y="132" font-family="${MONO}" font-size="16" letter-spacing="1.6" fill="${MUTED}">${esc(eyebrow.toUpperCase())}</text>`);

  const title = og.title || page.title;
  const size = title.length < 42 ? 68 : 58;
  const titleLines = wrapText(title, 1040, size, DISPLAY, 2);
  parts.push(textLines(titleLines, 64, 188, {
    family: DISPLAY,
    size,
    weight: 700,
    fill: INK,
    lineHeight: 1.03,
  }));

  const titleBottom = 188 + (titleLines.length - 1) * size * 1.03;
  const descriptionLines = wrapText(og.summary || page.description || '', 980, 25, SERIF, 2);
  parts.push(textLines(descriptionLines, 64, titleBottom + 45, {
    family: SERIF,
    size: 25,
    fill: '#4a514a',
    lineHeight: 1.32,
  }));

  const rows = rowItems(page);
  const startY = rows.length > 3 ? 318 : 338;
  rows.forEach((item, index) => {
    const y = startY + index * 61;
    parts.push(`<line x1="64" y1="${y - 24}" x2="1136" y2="${y - 24}" stroke="${LINE}" stroke-width="1"/>`);
    parts.push(`<text x="64" y="${y}" font-family="${MONO}" font-size="15" fill="${ACCENT}">${String(index + 1).padStart(2, '0')}</text>`);
    parts.push(`<text x="112" y="${y}" font-family="${SERIF}" font-size="24" fill="${INK}">${esc(singleLine(item.title || '', 810, 24, SERIF))}</text>`);
    if (item.meta) {
      parts.push(`<text x="1136" y="${y}" font-family="${MONO}" font-size="15" fill="${QUIET}" text-anchor="end">${esc(item.meta)}</text>`);
    }
  });
  if (rows.length) {
    const endY = startY + (rows.length - 1) * 61 + 20;
    parts.push(`<line x1="64" y1="${endY}" x2="1136" y2="${endY}" stroke="${LINE_STRONG}" stroke-width="1"/>`);
  }

  parts.push(...brandParts(og.footnote || `${og.count ? `${og.count} posts · ` : ''}Writing by Bob Davies`));
  return writeCard(outFile, parts, []);
}

let avatarBufferPromise = null;

function avatarBuffer(file) {
  if (!avatarBufferPromise) avatarBufferPromise = raster(file, 34, 34);
  return avatarBufferPromise;
}

async function writeCard(outFile, parts, composites) {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const svg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">${parts.join('\n')}</svg>`);
  const avatarFile = path.join(SITE_ASSETS, 'avatar.jpg');
  const layers = [];
  if (fs.existsSync(avatarFile)) {
    layers.push({ input: await avatarBuffer(avatarFile), left: 64, top: 38 });
  }
  layers.push(...composites);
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
