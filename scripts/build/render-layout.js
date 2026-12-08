const {
  SITE_TITLE,
  SITE_SHORT_TITLE,
  SITE_DESCRIPTION,
  REPO_URL,
} = require('./config');
const { href, absolute } = require('./paths');
const { escapeHtml, escapeAttr } = require('./text');

function layout({ title, description = SITE_DESCRIPTION, body, route = '', pageClass = '', type = 'website' }) {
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
  <meta property="og:type" content="${escapeAttr(type)}">
  <meta name="theme-color" content="#f7f7f4">
  <meta name="color-scheme" content="light">
  <meta name="posts-json" content="${escapeAttr(href('posts.json'))}">
  <link rel="alternate" type="application/rss+xml" title="${escapeAttr(SITE_TITLE)}" href="${href('feed.xml')}">
  <link rel="stylesheet" href="${href('assets/style.css')}">
  <script defer src="${href('assets/app.js')}"></script>
</head>
<body class="${escapeAttr(pageClass)}" data-base-path="${escapeAttr(href())}">
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="${href()}" aria-label="${escapeAttr(SITE_SHORT_TITLE)} home">
        <img class="brand-mark" src="${href('assets/avatar.jpg')}" alt="" width="30" height="30">
        <span>Bob's blog</span>
      </a>
      <nav class="site-nav" aria-label="Site navigation">
        <a class="nav-posts" href="${href()}">Posts</a>
        <a href="${href('tags/')}">Tags</a>
        <a href="${href('feed.xml')}" data-copy-rss="${escapeAttr(absolute('feed.xml'))}">Copy RSS</a>
        <span class="visually-hidden" data-copy-status aria-live="polite"></span>
      </nav>
    </div>
  </header>
  <main>
${body}
  </main>
  <footer class="site-footer">
    <div class="site-footer-inner">
      <p>Oh, into <em>feet</em> are you?</p>
      <p>© Bob Davies · <a href="${REPO_URL}">Source on GitHub</a></p>
    </div>
  </footer>
</body>
</html>`;
}

module.exports = { layout };
