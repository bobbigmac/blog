const { href, postUrl, tagUrl } = require('./paths');
const { escapeHtml, escapeAttr, formatDate, formatShortDate } = require('./text');

function renderTagLinks(tags) {
  return tags.map((tag) => `<a href="${href(tagUrl(tag))}">${escapeHtml(tag)}</a>`).join('<span aria-hidden="true">, </span>');
}

function articleHtml(post, { detail = false } = {}) {
  const heading = detail ? 'h1' : 'h2';
  const title = escapeHtml(post.title);
  const permalink = href(postUrl(post));
  const meta = [
    `<span class="essay-meta-item"><time datetime="${escapeAttr(post.date)}">${escapeHtml(formatDate(post.date))}</time></span>`,
    `<span class="essay-meta-item">${post.readingMinutes} min read</span>`,
  ];

  if (post.format === 'standalone') {
    meta.push(`<span class="essay-meta-item"><a href="${permalink}">Interactive version</a></span>`);
  }

  return `<article class="essay${detail ? ' essay-detail' : ''}" data-post-slug="${escapeAttr(post.slug)}">
  <header class="essay-header">
    <p class="essay-meta">${meta.join('<span class="essay-meta-separator" aria-hidden="true">·</span>')}</p>
    <${heading} class="essay-title">${detail ? title : `<a href="${permalink}">${title}</a>`}</${heading}>
  </header>
  <div class="post-content">
${post.body}
  </div>
  ${(post.visibleTags || post.tags).length ? `<footer class="essay-footer"><span class="essay-tags-label">Tagged</span><span class="essay-tags">${renderTagLinks(post.visibleTags || post.tags)}</span></footer>` : ''}
</article>`;
}

function streamArticleHtml(post) {
  if (!post._streamArticleHtml) post._streamArticleHtml = articleHtml(post);
  return post._streamArticleHtml;
}

function compactPostHtml(post) {
  return `<article class="compact-post">
  <time datetime="${escapeAttr(post.date)}">${escapeHtml(formatShortDate(post.date))}</time>
  <h2><a href="${href(postUrl(post))}">${escapeHtml(post.title)}</a></h2>
</article>`;
}

module.exports = {
  articleHtml,
  streamArticleHtml,
  compactPostHtml,
  renderTagLinks,
};
