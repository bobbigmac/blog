const { SITE_SHORT_TITLE } = require('./config');
const { href, postUrl } = require('./paths');
const { escapeHtml, proseText, truncate } = require('./text');
const { layout } = require('./render-layout');
const { postOgImageRoute } = require('./metadata');
const { articleHtml } = require('./render-article');
const { writeFile } = require('./files');

function neighboursHtml(previous, next) {
  if (!previous && !next) return '';
  return `<nav class="post-neighbours" aria-label="Adjacent posts">
    ${previous ? `<a class="previous" href="${href(postUrl(previous))}"><span>Newer</span>${escapeHtml(previous.title)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${href(postUrl(next))}"><span>Older</span>${escapeHtml(next.title)}</a>` : '<span></span>'}
  </nav>`;
}

function articleMetadata(post) {
  return {
    title: post.title,
    date: post.date,
    tags: post.tags,
    wordCount: post.text ? post.text.split(/\s+/).filter(Boolean).length : undefined,
  };
}

function cardSummary(post) {
  const text = proseText(post.body || '');
  if (!text) return post.excerpt;
  if (text.length <= 460) return text;
  const cut = text.slice(0, 460);
  const sentenceEnd = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return sentenceEnd > 220 ? cut.slice(0, sentenceEnd + 1) : truncate(text, 460);
}

function postOg(post) {
  return {
    kind: 'post',
    title: post.title,
    summary: cardSummary(post),
    tags: post.visibleTags && post.visibleTags.length ? post.visibleTags : post.tags,
    kicker: '',
    footnote: 'Writing by Bob Davies',
  };
}

function writePostPages(posts) {
  const routes = [];
  posts.forEach((post, index) => {
    const route = postUrl(post);
    routes.push(route);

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
      article: articleMetadata(post),
      post,
      og: postOg(post),
      imageRoute: postOgImageRoute(post),
    }));
  });
  return routes;
}

module.exports = { writePostPages };
