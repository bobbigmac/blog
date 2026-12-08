const { SITE_TITLE, SITE_DESCRIPTION, BASE_PATH } = require('./config');
const { href, postUrl, filterUrl } = require('./paths');
const { streamArticleHtml } = require('./render-article');
const { writeRaw } = require('./files');

function writePostData(posts, tagSets) {
  const payload = {
    site: {
      title: SITE_TITLE,
      description: SITE_DESCRIPTION,
      basePath: BASE_PATH,
    },
    generatedAt: new Date().toISOString(),
    posts: posts.map((post) => ({
      title: post.title,
      date: post.date,
      slug: post.slug,
      url: href(postUrl(post)),
      tags: post.tags,
      excerpt: post.excerpt,
      readingMinutes: post.readingMinutes,
      format: post.format,
      text: post.text,
      articleHtml: streamArticleHtml(post),
    })),
  };
  writeRaw('posts.json', `${JSON.stringify(payload, null, 2)}\n`);

  writeRaw('tag-sets.json', `${JSON.stringify({
    generatedAt: payload.generatedAt,
    sets: tagSets.map((set) => ({
      title: set.title,
      slug: set.slug,
      tags: set.tags,
      url: href(filterUrl(set)),
    })),
  }, null, 2)}\n`);
}

module.exports = { writePostData };
