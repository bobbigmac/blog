const { SITE_TITLE, SITE_DESCRIPTION } = require('./config');
const { absolute, href } = require('./paths');
const { escapeAttr, truncate } = require('./text');
const { WIDTH, HEIGHT } = require('./og-images');

function ogImageRoute(route = '') {
  const clean = String(route).replace(/^\/+|\/+$/g, '');
  if (!clean) return 'og/index.jpg';
  const name = clean
    .replace(/\.html$/i, '')
    .replace(/\//g, '--')
    .replace(/[^a-zA-Z0-9_.-]+/g, '-');
  return `og/${name || 'index'}.jpg`;
}

function postOgImageRoute(post = {}) {
  const custom = String(post.ogImage || '').trim().replace(/^\/+/, '');
  if (custom) {
    return custom.startsWith('assets/') ? custom : `assets/posts/${post.slug}/${custom}`;
  }
  return `assets/posts/${post.slug}/og.jpg`;
}

function isoDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function jsonLd({ title, description, route, type, imageRoute, article }) {
  const url = absolute(route);
  const image = {
    '@type': 'ImageObject',
    url: absolute(imageRoute),
    width: WIDTH,
    height: HEIGHT,
  };
  const author = {
    '@type': 'Person',
    name: 'Bob Davies',
    url: absolute(),
  };

  let data;
  if (type === 'article' && article) {
    const published = isoDate(article.date);
    const tags = (article.tags || []).slice(0, 8);
    data = {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#post`,
      headline: article.title || title,
      description,
      url,
      mainEntityOfPage: url,
      image,
      author,
      inLanguage: 'en-GB',
      wordCount: article.wordCount || undefined,
      keywords: tags.length ? tags.join(', ') : undefined,
      articleSection: tags[0],
      datePublished: published || undefined,
      isPartOf: {
        '@type': 'Blog',
        '@id': `${absolute()}#blog`,
        name: SITE_TITLE,
      },
    };
  } else {
    data = {
      '@context': 'https://schema.org',
      '@type': route ? 'CollectionPage' : 'Blog',
      '@id': `${url}${route ? '#page' : '#blog'}`,
      name: title,
      description,
      url,
      image,
      inLanguage: 'en-GB',
      author,
      isPartOf: route ? {
        '@type': 'Blog',
        '@id': `${absolute()}#blog`,
        name: SITE_TITLE,
      } : undefined,
    };
  }

  const json = JSON.stringify(data, (key, value) => value === undefined ? undefined : value)
    .replace(/</g, '\\u003c');
  return `  <script type="application/ld+json">${json}</script>`;
}

function metadataTags({
  title,
  description = SITE_DESCRIPTION,
  route = '',
  type = 'website',
  imageRoute = ogImageRoute(route),
  imageAlt = '',
  article = null,
  noindex = false,
}) {
  const canonical = absolute(route);
  const imageUrl = absolute(imageRoute);
  const alt = truncate(imageAlt || `Card summarising ${title}: ${description}`, 180);
  const lines = [
    `  <meta name="description" content="${escapeAttr(description)}">`,
    '  <meta name="author" content="Bob Davies">',
    noindex ? '  <meta name="robots" content="noindex">' : '',
    `  <link rel="canonical" href="${escapeAttr(canonical)}">`,
    '  <meta property="og:locale" content="en_GB">',
    `  <meta property="og:site_name" content="${escapeAttr(SITE_TITLE)}">`,
    `  <meta property="og:title" content="${escapeAttr(title)}">`,
    `  <meta property="og:description" content="${escapeAttr(description)}">`,
    `  <meta property="og:url" content="${escapeAttr(canonical)}">`,
    `  <meta property="og:type" content="${escapeAttr(type)}">`,
    `  <meta property="og:image" content="${escapeAttr(imageUrl)}">`,
    `  <meta property="og:image:width" content="${WIDTH}">`,
    `  <meta property="og:image:height" content="${HEIGHT}">`,
    `  <meta property="og:image:alt" content="${escapeAttr(alt)}">`,
    '  <meta name="twitter:card" content="summary_large_image">',
    `  <meta name="twitter:title" content="${escapeAttr(title)}">`,
    `  <meta name="twitter:description" content="${escapeAttr(description)}">`,
    `  <meta name="twitter:image" content="${escapeAttr(imageUrl)}">`,
    `  <meta name="twitter:image:alt" content="${escapeAttr(alt)}">`,
    `  <link rel="alternate" type="application/rss+xml" title="${escapeAttr(SITE_TITLE)}" href="${href('feed.xml')}">`,
  ];

  if (type === 'article' && article) {
    const published = isoDate(article.date);
    if (published) lines.push(`  <meta property="article:published_time" content="${published}">`);
    lines.push(`  <meta property="article:author" content="${escapeAttr(absolute())}">`);
    const tags = (article.tags || []).slice(0, 6);
    if (tags[0]) lines.push(`  <meta property="article:section" content="${escapeAttr(tags[0])}">`);
    for (const tag of tags) lines.push(`  <meta property="article:tag" content="${escapeAttr(tag)}">`);
  }

  lines.push(jsonLd({ title, description, route, type, imageRoute, article }));
  return lines.filter(Boolean).join('\n');
}

module.exports = {
  ogImageRoute,
  postOgImageRoute,
  metadataTags,
};
