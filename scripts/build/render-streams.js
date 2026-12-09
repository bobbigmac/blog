const { POSTS_PER_PAGE, SITE_TITLE, SITE_DESCRIPTION } = require('./config');
const { href } = require('./paths');
const { escapeHtml, formatShortDate, truncate } = require('./text');
const { layout } = require('./render-layout');
const { streamArticleHtml } = require('./render-article');
const { writeFile } = require('./files');

function paginate(items, perPage = POSTS_PER_PAGE) {
  const pages = [];
  for (let index = 0; index < items.length; index += perPage) {
    pages.push(items.slice(index, index + perPage));
  }
  return pages.length ? pages : [[]];
}

function quickPicksHtml(tagSets, activeSlug = '') {
  if (!tagSets.length) return '';
  const links = tagSets.map((set) => {
    const current = set.slug === activeSlug ? ' aria-current="page"' : '';
    return `<a href="${href(`filters/${set.slug}/`)}"${current}>${escapeHtml(set.title)}</a>`;
  }).join('\n      ');
  return `<nav class="quick-picks" aria-label="Quick picks">
      <span>Quick picks</span>
      ${links}
    </nav>`;
}

function streamControlsHtml(tagSets, activeSlug = '') {
  return `<search class="stream-controls wrap">
    <div class="search-row">
      <label for="post-search">Search writing</label>
      <input id="post-search" data-search-input type="search" placeholder="Try ‘iPlayer’, ‘austerity’, ‘Dwarf Fortress’…" autocomplete="off">
      <p class="search-status" data-search-status role="status" aria-atomic="true"></p>
    </div>
    ${quickPicksHtml(tagSets, activeSlug)}
  </search>`;
}

function paginationHtml(page, pageCount, routeForPage) {
  if (pageCount <= 1) return '';
  const newer = page > 1
    ? `<a class="pagination-step" rel="prev" href="${href(routeForPage(page - 1))}">Newer</a>`
    : '<span class="pagination-step pagination-disabled" aria-hidden="true">Newer</span>';
  const older = page < pageCount
    ? `<a class="pagination-step" rel="next" href="${href(routeForPage(page + 1))}">Older</a>`
    : '<span class="pagination-step pagination-disabled" aria-hidden="true">Older</span>';
  const numbers = Array.from({ length: pageCount }, (_, index) => index + 1).map((number) => {
    const current = number === page ? ' aria-current="page"' : '';
    return `<li><a href="${href(routeForPage(number))}"${current}>${number}<span class="visually-hidden"> of ${pageCount} pages</span></a></li>`;
  }).join('\n      ');

  return `<nav class="pagination wrap" data-static-pagination aria-label="Pages">
    ${newer}
    <ol>
      ${numbers}
    </ol>
    ${older}
  </nav>`;
}

function streamBody({ pagePosts, page, pageCount, routeForPage, tagSets, activeSlug, introTitle, introLede }) {
  return `    <section class="intro wrap">
      <h1>${escapeHtml(introTitle)}</h1>
      ${introLede ? `<p>${escapeHtml(introLede)}</p>` : ''}
    </section>
    ${streamControlsHtml(tagSets, activeSlug)}
    <section class="stream wrap" data-stream aria-label="Posts" tabindex="-1">
      ${pagePosts.map(streamArticleHtml).join('\n      ')}
      <p class="no-results" data-no-results hidden>Nothing matches that search.</p>
    </section>
    ${paginationHtml(page, pageCount, routeForPage)}`;
}

function streamPageDescription(baseDescription, pagePosts, page) {
  const prefix = page === 1 ? baseDescription : `${baseDescription} Page ${page}.`;
  if (!pagePosts.length) return truncate(prefix, 240);
  const sentence = (titles) => `${prefix} Includes ${titles.map((title) => `“${title}”`).join(', ')}${pagePosts.length > titles.length ? ', and more' : ''}.`;
  const titles = [];
  for (const post of pagePosts.slice(0, 3)) {
    const title = post.title.length > 72 ? truncate(post.title, 72) : post.title;
    const candidate = [...titles, title];
    if (sentence(candidate).length > 235) break;
    titles.push(title);
  }
  if (!titles.length) titles.push(truncate(pagePosts[0].title, 58));
  return truncate(sentence(titles), 240);
}

function streamOg({ posts, pagePosts, page, title, introTitle, introLede, description, activeSlug }) {
  const first = page === 1;
  const archive = !activeSlug;
  const cardTitle = archive
    ? (first ? 'Latest writing' : `Writing archive, page ${page}`)
    : (first ? introTitle : `${introTitle}, page ${page}`);
  const start = (page - 1) * POSTS_PER_PAGE + 1;
  const end = start + pagePosts.length - 1;
  return {
    kind: 'stream',
    kicker: archive ? 'Writing index' : 'Quick pick',
    title: cardTitle,
    summary: first
      ? (introLede || description)
      : `Posts ${start}–${end} in this stream, further back through ${activeSlug ? title : 'the writing archive'}.`,
    count: posts.length,
    items: pagePosts.slice(0, 5).map((post, index) => ({
      number: start + index,
      title: post.title,
      meta: formatShortDate(post.date),
    })),
    footnote: `${posts.length} ${posts.length === 1 ? 'post' : 'posts'} in this stream · Writing by Bob Davies`,
  };
}

function writePagedStream({
  posts,
  tagSets,
  routeForPage,
  title,
  introTitle,
  introLede = '',
  description = SITE_DESCRIPTION,
  pageClass = '',
  activeSlug = '',
}) {
  const pages = paginate(posts);
  const routes = [];

  pages.forEach((pagePosts, index) => {
    const page = index + 1;
    const route = routeForPage(page);
    const pageTitle = page === 1 ? title : `${title}, page ${page}`;
    const body = streamBody({
      pagePosts,
      page,
      pageCount: pages.length,
      routeForPage,
      tagSets,
      activeSlug,
      introTitle,
      introLede,
    });
    writeFile(route, layout({
      title: pageTitle,
      description: streamPageDescription(description, pagePosts, page),
      body,
      route,
      pageClass,
      og: streamOg({
        posts,
        pagePosts,
        page,
        title,
        introTitle,
        introLede,
        description,
        activeSlug,
      }),
    }));
    routes.push(route);
  });

  return routes;
}

function writeArchiveStreams(posts, tagSets, routeForPage) {
  return writePagedStream({
    posts,
    tagSets,
    routeForPage,
    title: SITE_TITLE,
    introTitle: 'Writing by Bob Davies',
    introLede: 'In previous centuries these would have just been letters to a newspaper.',
    description: 'Essays and shorter writing on software, politics, media, design and digital culture.',
    pageClass: 'index-page',
  });
}

module.exports = {
  paginate,
  writePagedStream,
  writeArchiveStreams,
};
