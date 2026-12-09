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
  <meta name="color-scheme" content="light dark">
  <link rel="icon" href="${href('assets/favicon.ico')}">
  <link rel="icon" type="image/png" sizes="32x32" href="${href('assets/favicon-32x32.png')}">
  <link rel="icon" type="image/png" sizes="16x16" href="${href('assets/favicon-16x16.png')}">
  <link rel="apple-touch-icon" href="${href('assets/apple-touch-icon.png')}">
  <link rel="manifest" href="${href('assets/site.webmanifest')}">
  <script>
    (() => {
      const root = document.documentElement;
      let theme = 'light';
      try {
        const stored = localStorage.getItem('blog-theme');
        theme = stored === 'dark' || stored === 'light'
          ? stored
          : (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        root.dataset.readability = localStorage.getItem('blog-readability') === '1' ? 'on' : 'off';
      } catch {
        root.dataset.readability = 'off';
      }
      root.dataset.theme = theme;
      const themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.setAttribute('content', theme === 'dark' ? '#111514' : '#f7f7f4');
    })();
  </script>
  <meta name="posts-json" content="${escapeAttr(href('posts.json'))}">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700&amp;display=swap">
  <link rel="stylesheet" href="${href('assets/style.css')}">
  <script defer src="${href('assets/app.js')}"></script>
</head>
<body class="${escapeAttr(pageClass)}" data-base-path="${escapeAttr(href())}">
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <header class="site-header">
    <div class="site-header-inner">
      <a class="brand" href="${href()}" aria-label="${escapeAttr(SITE_SHORT_TITLE)} home">
        <img class="brand-mark" src="${href('assets/avatar.jpg')}" alt="" width="30" height="30">
        <span>Bob's blog <span class="brand-section">- Posts</span></span>
      </a>
      <nav class="site-nav" aria-label="Site">
        <button class="nav-toggle" type="button" data-theme-toggle aria-pressed="false" aria-label="Night mode">
          <span class="nav-toggle-icon theme-icon" aria-hidden="true"></span>
        </button>
        <button class="nav-toggle nav-toggle-readability" type="button" data-readability-toggle aria-pressed="false" aria-label="Readability mode">
          <span class="nav-toggle-icon readability-icon" aria-hidden="true">Aa</span>
        </button>
        <a href="${href('tags/')}">Tags</a>
        <a href="${href('feed.xml')}" data-copy-rss="${escapeAttr(absolute('feed.xml'))}">Copy RSS</a>
        <span class="visually-hidden" data-copy-status role="status" aria-atomic="true"></span>
      </nav>
    </div>
  </header>
  <main id="main-content" tabindex="-1">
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
