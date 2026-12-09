const { href, tagUrl } = require('./paths');
const { escapeHtml, slugify, formatShortDate, truncate } = require('./text');
const { layout } = require('./render-layout');
const { compactPostHtml } = require('./render-article');
const { writeFile } = require('./files');
const { normaliseTag } = require('./content');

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

function prominentTagsForCard(recurring, tagSets) {
  const selected = [];
  const byCount = (a, b) => b.posts.length - a.posts.length || a.tag.localeCompare(b.tag);
  for (const set of tagSets || []) {
    const wanted = new Set((set.tags || []).map(normaliseTag));
    const candidate = recurring
      .filter((entry) => wanted.has(normaliseTag(entry.tag)))
      .sort(byCount)[0];
    if (candidate && !selected.some((entry) => entry.slug === candidate.slug)) selected.push(candidate);
    if (selected.length >= 5) return selected;
  }
  for (const entry of [...recurring].sort(byCount)) {
    if (!selected.some((item) => item.slug === entry.slug)) selected.push(entry);
    if (selected.length >= 5) break;
  }
  return selected;
}

function writeTags(posts, tagSets = []) {
  const entries = collectTags(posts);
  const recurring = entries.filter((entry) => entry.posts.length > 1);
  const routes = ['tags/'];

  const body = `    <section class="wrap page-heading">
      <h1>Recurring topics</h1>
      <p>Software and work, power and public services, media systems, digital culture, games and design.</p>
    </section>
    <ul class="tag-index wrap" role="list">
      ${recurring.map((entry) => `<li><a class="tag-index-item" href="${href(`tags/${entry.slug}/`)}"><span>${escapeHtml(entry.tag)}</span><strong>${entry.posts.length}<span class="visually-hidden"> ${entry.posts.length === 1 ? 'post' : 'posts'}</span></strong></a></li>`).join('\n      ')}
    </ul>`;

  const tagIndexDescription = 'Recurring topics in writing on software, politics, media, design and digital culture.';
  const prominentTags = prominentTagsForCard(recurring, tagSets);
  writeFile('tags/', layout({
    title: 'Tags',
    description: tagIndexDescription,
    body,
    route: 'tags/',
    pageClass: 'tags-page',
    og: {
      kind: 'stream',
      kicker: 'Topic index',
      title: 'Recurring topics',
      summary: tagIndexDescription,
      count: recurring.length,
      items: prominentTags.map((entry) => ({
        title: entry.tag,
        meta: `${entry.posts.length} posts`,
      })),
      footnote: `${recurring.length} recurring topics · Writing by Bob Davies`,
    },
  }));

  for (const entry of recurring) {
    const route = `tags/${entry.slug}/`;
    const tagBody = `    <section class="wrap page-heading">
      <p class="section-link"><a href="${href('tags/')}">Recurring topics</a></p>
      <h1>${escapeHtml(entry.tag)}</h1>
    </section>
    <section class="compact-post-list wrap">${entry.posts.map(compactPostHtml).join('\n      ')}</section>`;
    const sampleTitles = entry.posts.slice(0, 3).map((post) => `“${post.title}”`).join(', ');
    const tagDescription = truncate(
      `Writing tagged ${entry.tag}: ${sampleTitles}${entry.posts.length > 3 ? ', and more' : ''}.`,
      240,
    );
    writeFile(route, layout({
      title: entry.tag,
      description: tagDescription,
      body: tagBody,
      route,
      pageClass: 'tag-page',
      og: {
        kind: 'stream',
        kicker: 'Recurring topic',
        title: entry.tag,
        summary: `${entry.posts.length} ${entry.posts.length === 1 ? 'post' : 'posts'} tagged ${entry.tag}.`,
        count: entry.posts.length,
        items: entry.posts.slice(0, 5).map((post) => ({
          title: post.title,
          meta: formatShortDate(post.date),
        })),
        footnote: `${entry.posts.length} posts on this topic · Writing by Bob Davies`,
      },
    }));
    routes.push(route);
  }

  return { entries, recurring, routes };
}

module.exports = { writeTags, collectTags, markRecurringTags };
