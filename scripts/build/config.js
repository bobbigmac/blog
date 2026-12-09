const path = require('path');

const ROOT = path.resolve(__dirname, '..', '..');
const DIST = path.join(ROOT, 'dist');
const CONTENT_DIR = path.join(ROOT, 'content');
const POSTS_DIR = path.join(ROOT, 'posts');
const TAG_SETS_FILE = path.join(CONTENT_DIR, 'tag-sets.json');
const POST_GRAPH_FILE = path.join(CONTENT_DIR, 'post-graph.json');
const SITE_ASSETS = path.join(ROOT, 'site', 'assets');
const POST_ASSETS = path.join(ROOT, 'assets', 'posts');

function normaliseBase(value) {
  const withSlash = `/${String(value || '/').replace(/^\/+|\/+$/g, '')}/`;
  return withSlash === '//' ? '/' : withSlash;
}

const BASE_PATH = normaliseBase(process.env.BASE_PATH || '/blog/');
const SITE_ORIGIN = (process.env.SITE_ORIGIN || 'https://bobdavies.co.uk').replace(/\/+$/, '');

module.exports = {
  ROOT,
  DIST,
  CONTENT_DIR,
  POSTS_DIR,
  TAG_SETS_FILE,
  POST_GRAPH_FILE,
  SITE_ASSETS,
  POST_ASSETS,
  BASE_PATH,
  SITE_ORIGIN,
  SITE_TITLE: "Bob's blog",
  SITE_SHORT_TITLE: "Bob's blog",
  SITE_DESCRIPTION: 'Writing by Bob Davies. In previous centuries these would have just been letters to a newspaper.',
  REPO_URL: 'https://github.com/bobbigmac/blog',
  POSTS_PER_PAGE: 10,
};
