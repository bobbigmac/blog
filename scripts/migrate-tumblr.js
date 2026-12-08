#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const ASSETS_DIR = path.join(ROOT, 'assets', 'posts');
const API_BASE = 'https://bobbigmac.tumblr.com/api/read/json';
const FORCE = process.argv.includes('--force');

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

function stripTags(value) {
  return decodeEntities(String(value || '').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function escapeAttr(value) {
  return String(value || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

async function fetchJson(url) {
  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 blog migration' } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  const text = await response.text();
  const json = text.replace(/^var tumblr_api_read = /, '').replace(/;\s*$/, '');
  return JSON.parse(json);
}

async function fetchAllPosts() {
  const posts = [];
  for (let start = 0; start < 500; start += 50) {
    const page = await fetchJson(`${API_BASE}?num=50&start=${start}`);
    posts.push(...page.posts);
    if (start + page.posts.length >= page['posts-total']) break;
  }
  return posts;
}

function titleAndBody(post) {
  let body = post['regular-body'] || post['photo-caption'] || post['quote-text'] || '';
  const heading = body.match(/^\s*<(h1|h2)\b[^>]*>([\s\S]*?)<\/\1>/i);
  const title = heading ? stripTags(heading[2]) : stripTags(body).slice(0, 90);
  if (heading) body = body.slice(heading[0].length).trim();
  return { title, body };
}

function cleanImageTag(tag, src, slug, title, filename) {
  let next = tag;
  next = next.replace(/\s(?:srcset|sizes|data-orig-height|data-orig-width)="[^"]*"/gi, '');
  next = next.replace(/(\ssrc=)(["'])[^"']*\2/i, `$1$2../../assets/posts/${slug}/${filename}$2`);
  if (!/\balt=/i.test(next)) {
    next = next.replace(/<img\b/i, `<img alt="${escapeAttr(`Image accompanying ${title}`)}"`);
  }
  if (!/\bloading=/i.test(next)) next = next.replace(/<img\b/i, '<img loading="lazy"');
  if (!/\bdecoding=/i.test(next)) next = next.replace(/<img\b/i, '<img decoding="async"');
  return next;
}

function detectedImageExtension(buffer, fallback) {
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return '.jpg';
  if (buffer.length > 8 && buffer.toString('hex', 0, 8) === '89504e470d0a1a0a') return '.png';
  if (buffer.length > 6 && ['GIF87a', 'GIF89a'].includes(buffer.toString('ascii', 0, 6))) return '.gif';
  if (buffer.length > 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return '.webp';
  return fallback;
}

async function downloadImage(url, basePath, fallbackExt) {
  const candidates = [...new Set([fallbackExt, '.jpg', '.png', '.gif', '.webp'])];
  for (const ext of candidates) {
    const existing = `${basePath}${ext}`;
    if (fs.existsSync(existing)) return path.basename(existing);
  }

  const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 blog migration' } });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}: ${url}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  const ext = detectedImageExtension(buffer, fallbackExt);
  const filePath = `${basePath}${ext}`;
  fs.writeFileSync(filePath, buffer);
  return path.basename(filePath);
}

async function localiseImages(body, slug, title) {
  const matches = [...body.matchAll(/<img\b[^>]*>/gi)];
  let imageNumber = 0;
  let output = body;
  const postAssets = path.join(ASSETS_DIR, slug);
  fs.mkdirSync(postAssets, { recursive: true });

  for (const match of matches) {
    const tag = match[0];
    const srcMatch = tag.match(/\ssrc=(["'])([^"']+)\1/i);
    if (!srcMatch || !/^https?:\/\//i.test(srcMatch[2])) continue;

    imageNumber += 1;
    const pathname = new URL(srcMatch[2]).pathname;
    const ext = path.extname(pathname).toLowerCase() || '.jpg';
    const baseName = String(imageNumber).padStart(2, '0');
    const filename = await downloadImage(srcMatch[2], path.join(postAssets, baseName), ext);
    output = output.replace(tag, cleanImageTag(tag, srcMatch[2], slug, title, filename));
  }

  return output;
}

function frontmatterValue(value) {
  return String(value || '').replace(/\r?\n/g, ' ').trim();
}

async function migrate() {
  fs.mkdirSync(POSTS_DIR, { recursive: true });
  fs.mkdirSync(ASSETS_DIR, { recursive: true });

  const posts = await fetchAllPosts();
  let written = 0;
  let skipped = 0;

  for (const post of posts) {
    const slug = post.slug || String(post.id);
    const outPath = path.join(POSTS_DIR, `${slug}.html`);
    if (!FORCE && fs.existsSync(outPath)) {
      skipped += 1;
      continue;
    }

    const { title, body: rawBody } = titleAndBody(post);
    const body = await localiseImages(rawBody, slug, title);
    const date = new Date((post['unix-timestamp'] || 0) * 1000).toISOString();
    const source = post['url-with-slug'] || post.url || '';
    const tags = Array.isArray(post.tags) ? post.tags.join(', ') : '';
    const content = [
      '---',
      `title: ${frontmatterValue(title)}`,
      `date: ${date}`,
      `slug: ${frontmatterValue(slug)}`,
      `source: ${frontmatterValue(source)}`,
      `tags: ${frontmatterValue(tags)}`,
      '---',
      '',
      body.trim(),
      '',
    ].join('\n');

    fs.writeFileSync(outPath, content);
    written += 1;
    console.log(`${written}. ${slug}`);
  }

  console.log(`Migrated ${written} posts (${skipped} skipped, ${posts.length} live posts found).`);
}

migrate().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
