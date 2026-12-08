const { href, tagUrl } = require('./paths');
const { escapeHtml, slugify } = require('./text');
const { layout } = require('./render-layout');
const { compactPostHtml } = require('./render-article');
const { writeFile } = require('./files');

function collectTags(posts) {
  const tags = new Map();
  for (const post of posts) {
    for (const tag of post.tags) {
      const slug = slugify(tag);
      if (!tags.has(slug)) tags.set(slug, { tag, slug, posts: [] });
      tags.get(slug).posts.push(post);
    }
  }
  return [...tags.values()].sort((a, b) => a.tag.localeCompare(b.tag));
}

function markRecurringTags(posts, limit = 8) {
  const counts = new Map();
  for (const entry of collectTags(posts)) counts.set(entry.tag, entry.posts.length);
  for (const post of posts) {
    post.visibleTags = post.tags.filter((tag) => (counts.get(tag) || 0) > 1).slice(0, limit);
  }
}

function writeTags(posts) {
  const entries = collectTags(posts);
  const recurring = entries.filter((entry) => entry.posts.length > 1);
  const routes = ['tags/'];

  const body = `    <section class="wrap page-heading">
      <h1>Recurring topics</h1>
      <p>Software and work, power and public services, media systems, digital culture, games and design.</p>
    </section>
    <section class="tag-index wrap">
      ${recurring.map((entry) => `<a class="tag-index-item" href="${href(`tags/${entry.slug}/`)}"><span>${escapeHtml(entry.tag)}</span><strong>${entry.posts.length}</strong></a>`).join('\n      ')}
    </section>`;

  writeFile('tags/', layout({
    title: 'Tags',
    description: 'Recurring topics in writing on software, politics, media, design and digital culture.',
    body,
    route: 'tags/',
    pageClass: 'tags-page',
  }));

  for (const entry of recurring) {
    const route = `tags/${entry.slug}/`;
    const tagBody = `    <section class="wrap page-heading">
      <p class="section-link"><a href="${href('tags/')}">Recurring topics</a></p>
      <h1>${escapeHtml(entry.tag)}</h1>
    </section>
    <section class="compact-post-list wrap">${entry.posts.map(compactPostHtml).join('\n      ')}</section>`;
    writeFile(route, layout({
      title: entry.tag,
      description: `Writing tagged ${entry.tag}.`,
      body: tagBody,
      route,
      pageClass: 'tag-page',
    }));
    routes.push(route);
  }

  return { entries, recurring, routes };
}

module.exports = { writeTags, collectTags, markRecurringTags };
