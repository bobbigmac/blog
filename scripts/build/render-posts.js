const path = require('path');
const { SITE_SHORT_TITLE } = require('./config');
const { href, postUrl } = require('./paths');
const { escapeHtml, stripTags, proseText, truncate } = require('./text');
const { layout, registerRenderedPage } = require('./render-layout');
const { metadataTags, postOgImageRoute } = require('./metadata');
const { articleHtml } = require('./render-article');
const { writeFile, writeRaw } = require('./files');

function neighboursHtml(previous, next) {
  if (!previous && !next) return '';
  return `<nav class="post-neighbours" aria-label="Adjacent posts">
    ${previous ? `<a class="previous" href="${href(postUrl(previous))}"><span>Newer</span>${escapeHtml(previous.title)}</a>` : '<span></span>'}
    ${next ? `<a class="next" href="${href(postUrl(next))}"><span>Older</span>${escapeHtml(next.title)}</a>` : '<span></span>'}
  </nav>`;
}

function articleMetadata(post) {
  const text = post.format === 'standalone' && post.documentHtml ? stripTags(post.documentHtml) : post.text;
  return {
    title: post.title,
    date: post.date,
    tags: post.tags,
    wordCount: text ? text.split(/\s+/).filter(Boolean).length : undefined,
  };
}

function cardSummary(post) {
  if (post.format === 'standalone') return post.excerpt;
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
    kicker: post.format === 'standalone' ? 'Interactive essay' : '',
    footnote: post.format === 'standalone' ? 'An interactive argument by Bob Davies' : 'Writing by Bob Davies',
  };
}

function injectStandaloneMetadata(post, route) {
  const pageTitle = `${post.title} — Bob's blog`;
  const metadata = metadataTags({
    title: pageTitle,
    description: post.excerpt,
    route,
    type: 'article',
    article: articleMetadata(post),
    imageRoute: postOgImageRoute(post),
    imageAlt: `Interactive essay card for ${post.title}`,
  });
  let html = post.documentHtml.replace(/^(?:\s*<!DOCTYPE html>\s*)+/i, '<!DOCTYPE html>\n');
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(pageTitle)}</title>`);
  html = html.replace(/\s*<meta\b(?=[^>]*\bname=["']description["'])[^>]*>/gi, '');
  html = html.replace(/\s*<meta\b(?=[^>]*(?:\bproperty=["']og:|\bname=["']twitter:))[^>]*>/gi, '');
  html = html.replace(/\s*<link\b(?=[^>]*\brel=["']canonical["'])[^>]*>/gi, '');
  html = html.replace(/\s*<script\b(?=[^>]*type=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi, '');
  if (!/<\/head>/i.test(html)) throw new Error(`Standalone post ${post.slug} has no </head> for metadata injection`);
  return html.replace(/<\/head>/i, `${metadata}\n</head>`);
}

function writePostPages(posts) {
  const routes = [];
  posts.forEach((post, index) => {
    const route = postUrl(post);
    routes.push(route);

    if (post.format === 'standalone') {
      if (!post.documentHtml) throw new Error(`Missing standalone document for ${post.slug}`);
      registerRenderedPage({
        title: `${post.title} — Bob's blog`,
        description: post.excerpt,
        route,
        type: 'article',
        article: articleMetadata(post),
        post,
        og: postOg(post),
        imageRoute: postOgImageRoute(post),
      });
      writeRaw(path.join('posts', post.slug, 'index.html'), injectStandaloneMetadata(post, route));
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
      article: articleMetadata(post),
      post,
      og: postOg(post),
      imageRoute: postOgImageRoute(post),
    }));
  });
  return routes;
}

module.exports = { writePostPages };
