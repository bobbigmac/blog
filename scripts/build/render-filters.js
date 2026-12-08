const { filterUrl } = require('./paths');
const { tagsMatch } = require('./content');
const { writePagedStream } = require('./render-streams');

function writeFilterStreams(posts, tagSets) {
  const routes = [];
  const counts = new Map();

  for (const set of tagSets) {
    const matching = posts.filter((post) => tagsMatch(post.tags, set.tags));
    counts.set(set.slug, matching.length);
    if (!matching.length) {
      throw new Error(`Quick pick "${set.title}" does not match any posts`);
    }

    routes.push(...writePagedStream({
      posts: matching,
      tagSets,
      routeForPage: (page) => filterUrl(set, page),
      title: set.title,
      introTitle: set.title,
      description: `Writing on ${set.title.toLowerCase()}.`,
      pageClass: 'filter-page',
      activeSlug: set.slug,
    }));
  }

  return { routes, counts };
}

module.exports = { writeFilterStreams };
