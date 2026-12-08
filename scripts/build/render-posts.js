const path = require('path');
const { SITE_SHORT_TITLE } = require('./config');
const { href, postUrl } = require('./paths');
const { escapeHtml } = require('./text');
const { layout } = require('./render-layout');
const { articleHtml } = require('./render-article');
const { writeFile, writeRaw } = require('./files');

function neighboursHtml(previous, next) {
  if (!previous && !next) return '';
  return `<nav class="post-neighbours" aria-label="Adjacent posts">
    ${previous ? `<a class="previous" href="${href(postUrl(previous))}"><span>Newer</span>${escapeHtml(previous.title)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${href(postUrl(next))}"><span>Older</span>${escapeHtml(next.title)}</a>` : '<span></span>'}
  </nav>`;
}

function writePostPages(posts) {
  const routes = [];
  posts.forEach((post, index) => {
    const route = postUrl(post);
    routes.push(route);

    if (post.format === 'standalone') {
      if (!post.documentHtml) throw new Error(`Missing standalone document for ${post.slug}`);
      const html = post.documentHtml.replace(/^(?:\s*<!DOCTYPE html>\s*)+/i, '<!DOCTYPE html>\n');
      writeRaw(path.join('posts', post.slug, 'index.html'), html);
      return;
    }

    const body = `    <div class="post-shell wrap">
      <p class="section-link"><a href="${href()}">${escapeHtml(SITE_SHORT_TITLE)}</a></p>
      ${articleHtml(post, { detail: true })}
      ${neighboursHtml(posts[index - 1], posts[index + 1])}
    </div>`;

    writeFile(route, layout({
      title: post.title,
      description: post.excerpt,
      body,
      route,
      pageClass: 'post-page',
      type: 'article',
    }));
  });
  return routes;
}

module.exports = { writePostPages };
