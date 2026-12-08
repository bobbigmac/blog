const { BASE_PATH, SITE_ORIGIN } = require('./config');
const { slugify } = require('./text');

function href(route = '') {
  return `${BASE_PATH}${String(route).replace(/^\/+/, '')}`;
}

function absolute(route = '') {
  return `${SITE_ORIGIN}${href(route)}`;
}

function postUrl(post) {
  return `posts/${post.slug}/`;
}

function tagUrl(tag) {
  return `tags/${slugify(tag)}/`;
}

function filterUrl(set, page = 1) {
  const base = `filters/${set.slug}/`;
  return page === 1 ? base : `${base}page/${page}/`;
}

function archivePageUrl(page = 1) {
  return page === 1 ? '' : `page/${page}/`;
}

module.exports = {
  href,
  absolute,
  postUrl,
  tagUrl,
  filterUrl,
  archivePageUrl,
};
