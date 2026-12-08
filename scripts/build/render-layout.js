const {
  SITE_TITLE,
  SITE_SHORT_TITLE,
  SITE_DESCRIPTION,
  REPO_URL,
} = require('./config');
const { href, absolute } = require('./paths');
const { escapeHtml, escapeAttr } = require('./text');
const { metadataTags } = require('./metadata');

const renderedPages = [];

function resetRenderedPages() {
  renderedPages.length = 0;
}

function registerRenderedPage(page) {
  renderedPages.push(page);
}

function getRenderedPages() {
  return renderedPages.slice();
}

function layout({
  title,
  description = SITE_DESCRIPTION,
  body,
  route = '',
  pageClass = '',
  type = 'website',
  article = null,
  post = null,
  og = {},
  imageRoute = '',
  noindex = false,
}) {
  const pageTitle = title === SITE_TITLE || title.startsWith(`${SITE_TITLE},`) ? title : `${title} — ${SITE_TITLE}`;
  const socialTitle = og.title && og.kind !== 'post' ? `${og.title} — ${SITE_TITLE}` : pageTitle;
  registerRenderedPage({
    title: pageTitle,
    description,
    route,
    type,
    article,
    post,
    og,
    imageRoute,
  });
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(pageTitle)}</title>
${metadataTags({ title: socialTitle, description, route, type, article, imageRoute: imageRoute || undefined, noindex })}
  <meta name="theme-color" content="#f7f7f4">
  <meta name="color-scheme" content="light">
  <meta name="posts-json" content="${escapeAttr(href('posts.json'))}">
  <link rel="stylesheet" href="${href('assets/style.css')}">
  <script defer src="${href('assets/app.js')}"></script>
</head>
<body class="${escapeAttr(pageClass)}" data-base-path="${escapeAttr(href())}">
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="${href()}" aria-label="${escapeAttr(SITE_SHORT_TITLE)} home">
        <img class="brand-mark" src="${href('assets/avatar.jpg')}" alt="Illustrated close-up portrait of Bob Davies, with dark hair, a moustache and a full beard." width="30" height="30">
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

module.exports = {
  layout,
  resetRenderedPages,
  registerRenderedPage,
  getRenderedPages,
};
