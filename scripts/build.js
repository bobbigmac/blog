#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const CONTENT_POSTS = path.join(ROOT, 'content', 'posts');
const LOCAL_POSTS = path.join(ROOT, 'content', 'local-posts.json');
const SITE_ASSETS = path.join(ROOT, 'site', 'assets');
const POST_ASSETS = path.join(ROOT, 'assets', 'posts');

const BASE_PATH = normaliseBase(process.env.BASE_PATH || '/blog/');
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://bobdavies.co.uk').replace(/\/+$/, '');
const SITE_TITLE = 'BobBigMac';
const SITE_DESCRIPTION = 'Independent notes on software, politics, media, design and digital culture.';
const REPO_URL = 'https://github.com/bobbigmac/blog';

const ENTITY_MAP = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘',
  rdquo: '”', ldquo: '“', hellip: '…', mdash: '—', ndash: '–', pound: '£', copy: '©',
};

function normaliseBase(value) {
  const withSlash = `/${String(value || '/').replace(/^\/+|\/+$/g, '')}/`;
  return withSlash === '//' ? '/' : withSlash;
}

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
  return decodeEntities(String(value || '').replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
}

function truncate(value, length = 220) {
  const text = String(value || '').replace(/\s+/g, ' ').trim();
  if (text.length <= length) return text;
  const cut = text.slice(0, length - 1);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 80)).trim()}…`;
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

function href(route = '') {
  return `${BASE_PATH}${String(route).replace(/^\/+/, '')}`;
}

function absolute(route = '') {
  return `${SITE_ORIGIN}${href(route)}`;
}

function formatDate(iso) {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

function formatShortDate(iso) {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(iso));
}

function parseFrontmatter(source) {
  const match = String(source).match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!match) throw new Error('Missing frontmatter');
  const meta = {};
  for (const line of match[1].split('\n')) {
    const index = line.indexOf(':');
    if (index > 0) meta[line.slice(0, index).trim()] = line.slice(index + 1).trim();
  }
  return { meta, body: match[2].trim() };
}

function readMigratedPosts() {
  if (!fs.existsSync(CONTENT_POSTS)) return [];
  return fs.readdirSync(CONTENT_POSTS)
    .filter((file) => file.endsWith('.html'))
    .map((file) => {
      const { meta, body } = parseFrontmatter(fs.readFileSync(path.join(CONTENT_POSTS, file), 'utf8'));
      const text = stripTags(body);
      const words = text ? text.split(/\s+/).length : 0;
      const tags = String(meta.tags || '').split(',').map((tag) => tag.trim()).filter(Boolean);
      return {
        title: decodeEntities(meta.title || 'Untitled'),
        date: meta.date,
        slug: meta.slug || file.replace(/\.html$/, ''),
        source: meta.source || '',
        tags,
        body,
        excerpt: truncate(text),
        readingMinutes: Math.max(1, Math.ceil(words / 210)),
        format: 'article',
      };
    });
}

function readLocalPosts() {
  if (!fs.existsSync(LOCAL_POSTS)) return [];
  return JSON.parse(fs.readFileSync(LOCAL_POSTS, 'utf8')).map((post) => ({
    ...post,
    readingMinutes: post.readingMinutes || 12,
    format: post.format || 'article',
  }));
}

function copyDir(source, target) {
  if (!fs.existsSync(source)) return;
  fs.mkdirSync(target, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(target, entry.name);
    if (entry.isDirectory()) copyDir(from, to);
    else if (entry.isFile()) fs.copyFileSync(from, to);
  }
}

function writeFile(route, content) {
  const cleanRoute = String(route).replace(/^\/+|\/+$/g, '');
  const file = cleanRoute ? path.join(DIST, cleanRoute, 'index.html') : path.join(DIST, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function writeRaw(filePath, content) {
  const file = path.join(DIST, filePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function tagUrl(tag) {
  return `tags/${slugify(tag)}/`;
}

function postUrl(post) {
  return `posts/${post.slug}/`;
}

function tagLinks(tags, limit = tags.length) {
  return tags.slice(0, limit).map((tag) => `<a class="tag" href="${href(tagUrl(tag))}">${escapeHtml(tag)}</a>`).join('');
}

function postCard(post) {
  const search = `${post.title} ${post.excerpt} ${post.tags.join(' ')}`.toLowerCase();
  const type = post.format === 'standalone' ? '<span class="post-type">Interactive essay</span>' : '';
  return `<article class="post-card" data-search="${escapeAttr(search)}">
  <div class="post-card-date"><time datetime="${escapeAttr(post.date)}">${escapeHtml(formatShortDate(post.date))}</time><span>${post.readingMinutes} min</span></div>
  <div class="post-card-body">
    <h2><a href="${href(postUrl(post))}">${escapeHtml(post.title)}</a></h2>
    <p>${escapeHtml(post.excerpt)}</p>
    <div class="post-meta-row">${type}<span class="tags">${tagLinks(post.tags, 5)}</span></div>
  </div>
</article>`;
}

function layout({ title, description, body, route = '', pageClass = '' }) {
  const pageTitle = title === SITE_TITLE ? title : `${title} — ${SITE_TITLE}`;
  const canonical = absolute(route);
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
  <meta name="description" content="${escapeAttr(description)}">
  <link rel="canonical" href="${escapeAttr(canonical)}">
  <meta property="og:site_name" content="${escapeAttr(SITE_TITLE)}">
  <meta property="og:title" content="${escapeAttr(pageTitle)}">
  <meta property="og:description" content="${escapeAttr(description)}">
  <meta property="og:url" content="${escapeAttr(canonical)}">
  <meta property="og:type" content="website">
  <meta name="theme-color" content="#f4f1e8">
  <meta name="color-scheme" content="light">
  <link rel="alternate" type="application/rss+xml" title="${escapeAttr(SITE_TITLE)}" href="${href('feed.xml')}">
  <link rel="stylesheet" href="${href('assets/style.css')}">
  <script defer src="${href('assets/app.js')}"></script>
</head>
<body class="${escapeAttr(pageClass)}">
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="${href()}"><span class="brand-mark">BBM</span><span>BobBigMac</span></a>
      <nav class="site-nav" aria-label="Site navigation">
        <a href="${href()}">Posts</a>
        <a href="${href('tags/')}">Tags</a>
        <a href="${href('feed.xml')}">RSS</a>
      </nav>
    </div>
  </header>
  <main>
${body}
  </main>
  <footer class="site-footer">
    <div class="site-footer-inner">
      <p>Static archive and new home for posts previously published at <a href="https://bobbigmac.com">bobbigmac.com</a>.</p>
      <p><a href="${REPO_URL}">Source on GitHub</a></p>
    </div>
  </footer>
</body>
</html>`;
}

function renderIndex(posts, tagCounts) {
  const years = [...new Set(posts.map((post) => new Date(post.date).getUTCFullYear()))].sort((a, b) => b - a);
  const topTags = [...tagCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 18);
  const body = `    <section class="hero wrap">
      <p class="eyebrow">Writing by Bob Davies</p>
      <h1>Software, politics, media and the machinery underneath.</h1>
      <p class="lede">${escapeHtml(SITE_DESCRIPTION)} This archive currently carries <strong>${posts.length} posts</strong>, migrated from Tumblr and continuing here.</p>
    </section>
    <section class="index-tools wrap" aria-label="Archive tools">
      <label class="search-label" for="post-search">Search the archive</label>
      <input id="post-search" class="post-search" type="search" placeholder="Search titles, topics and posts…" autocomplete="off">
      <p class="result-count" data-result-count>${posts.length} posts</p>
      <div class="tag-strip" aria-label="Common tags">${topTags.map(([tag, count]) => `<a class="tag" href="${href(tagUrl(tag))}">${escapeHtml(tag)} <span>${count}</span></a>`).join('')}</div>
    </section>
    <section class="post-index wrap" aria-label="Posts">
      ${years.map((year) => `<section class="year-group" data-year-group="${year}">
        <h2 class="year-heading">${year}</h2>
        <div class="post-list">${posts.filter((post) => new Date(post.date).getUTCFullYear() === year).map(postCard).join('\n')}</div>
      </section>`).join('\n')}
      <p class="no-results" data-no-results hidden>No posts match that search.</p>
    </section>`;
  writeFile('', layout({ title: SITE_TITLE, description: SITE_DESCRIPTION, body, route: '', pageClass: 'index-page' }));
}

function renderPost(post, previous, next) {
  const source = post.source ? `<a href="${escapeAttr(post.source)}" rel="noopener noreferrer">Original Tumblr post</a>` : '';
  const body = `    <article class="post-shell wrap">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="${href()}">Archive</a><span aria-hidden="true">/</span><span>${escapeHtml(formatDate(post.date))}</span></nav>
      <header class="post-header">
        <h1>${escapeHtml(post.title)}</h1>
        <div class="post-byline">
          <time datetime="${escapeAttr(post.date)}">${escapeHtml(formatDate(post.date))}</time>
          <span>${post.readingMinutes} min read</span>
          ${source}
        </div>
        <div class="post-tags">${tagLinks(post.tags)}</div>
      </header>
      <div class="post-content">
${post.body}
      </div>
      <nav class="post-neighbours" aria-label="Adjacent posts">
        ${previous ? `<a class="previous" href="${href(postUrl(previous))}"><span>Newer</span>${escapeHtml(previous.title)}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="${href(postUrl(next))}"><span>Older</span>${escapeHtml(next.title)}</a>` : '<span></span>'}
      </nav>
    </article>`;
  writeFile(postUrl(post), layout({ title: post.title, description: post.excerpt, body, route: postUrl(post), pageClass: 'post-page' }));
}

function renderTags(posts) {
  const tags = new Map();
  for (const post of posts) {
    for (const tag of post.tags) {
      const slug = slugify(tag);
      if (!tags.has(slug)) tags.set(slug, { tag, slug, posts: [] });
      tags.get(slug).posts.push(post);
    }
  }

  const sorted = [...tags.values()].sort((a, b) => a.tag.localeCompare(b.tag));
  const body = `    <section class="wrap page-heading">
      <p class="eyebrow">Archive index</p>
      <h1>Tags</h1>
      <p class="lede">${sorted.length} topics across ${posts.length} posts.</p>
    </section>
    <section class="tag-index wrap">
      ${sorted.map((entry) => `<a class="tag-index-item" href="${href(`tags/${entry.slug}/`)}"><span>${escapeHtml(entry.tag)}</span><strong>${entry.posts.length}</strong></a>`).join('\n')}
    </section>`;
  writeFile('tags/', layout({ title: 'Tags', description: 'Browse the BobBigMac archive by topic.', body, route: 'tags/', pageClass: 'tags-page' }));

  for (const entry of sorted) {
    const description = `Posts tagged ${entry.tag}.`;
    const tagBody = `    <section class="wrap page-heading">
      <p class="eyebrow"><a href="${href('tags/')}">Tags</a></p>
      <h1>${escapeHtml(entry.tag)}</h1>
      <p class="lede">${entry.posts.length} post${entry.posts.length === 1 ? '' : 's'} tagged “${escapeHtml(entry.tag)}”.</p>
    </section>
    <section class="post-index wrap"><div class="post-list">${entry.posts.map(postCard).join('\n')}</div></section>`;
    writeFile(`tags/${entry.slug}/`, layout({ title: entry.tag, description, body: tagBody, route: `tags/${entry.slug}/`, pageClass: 'tag-page' }));
  }

  return new Map(sorted.map((entry) => [entry.tag, entry.posts.length]));
}

function renderFeed(posts) {
  const items = posts.slice(0, 30).map((post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(absolute(postUrl(post)))}</link>
      <guid isPermaLink="true">${escapeXml(absolute(postUrl(post)))}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>
      ${post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join('\n      ')}
    </item>`).join('\n');
  writeRaw('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(absolute())}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-gb</language>
${items}
  </channel>
</rss>
`);
}

function renderSitemap(posts) {
  const routes = ['', 'tags/', ...posts.map((post) => postUrl(post))];
  writeRaw('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${escapeXml(absolute(route))}</loc></url>`).join('\n')}
</urlset>
`);
}

function render404() {
  const body = `    <section class="wrap page-heading not-found">
      <p class="eyebrow">404</p>
      <h1>That page is not here.</h1>
      <p class="lede">Try the <a href="${href()}">archive</a> instead.</p>
    </section>`;
  writeRaw('404.html', layout({ title: 'Not found', description: 'Page not found.', body, route: '404.html', pageClass: 'not-found-page' }));
}

function copyStandalonePosts(posts) {
  for (const post of posts.filter((item) => item.format === 'standalone')) {
    const source = path.join(ROOT, post.sourceFile || '');
    if (!post.sourceFile || !fs.existsSync(source)) {
      throw new Error(`Missing standalone source for ${post.slug}`);
    }
    let html = fs.readFileSync(source, 'utf8');
    html = html.replace(/^(?:\s*<!DOCTYPE html>\s*)+/i, '<!DOCTYPE html>\n');
    writeRaw(path.join('posts', post.slug, 'index.html'), html);
  }
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  copyDir(SITE_ASSETS, path.join(DIST, 'assets'));
  copyDir(POST_ASSETS, path.join(DIST, 'assets', 'posts'));
  writeRaw('.nojekyll', '');

  const posts = [...readLocalPosts(), ...readMigratedPosts()]
    .filter((post) => post.title && post.date && post.slug)
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const duplicateSlugs = posts.map((post) => post.slug).filter((slug, index, slugs) => slugs.indexOf(slug) !== index);
  if (duplicateSlugs.length) throw new Error(`Duplicate post slugs: ${[...new Set(duplicateSlugs)].join(', ')}`);

  copyStandalonePosts(posts);
  posts.forEach((post, index) => {
    if (post.format !== 'standalone') renderPost(post, posts[index - 1], posts[index + 1]);
  });
  const tagCounts = renderTags(posts);
  renderIndex(posts, tagCounts);
  renderFeed(posts);
  renderSitemap(posts);
  render404();

  console.log(`Built ${posts.length} posts into dist/ for ${absolute()}`);
}

build();
