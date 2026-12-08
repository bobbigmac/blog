const { SITE_TITLE, SITE_DESCRIPTION } = require('./config');
const { absolute, postUrl } = require('./paths');
const { escapeXml } = require('./text');
const { writeRaw } = require('./files');

function cdata(value) {
  return `<![CDATA[${String(value || '').replaceAll(']]>', ']]]]><![CDATA[>')}]]>`;
}

function writeFeed(posts) {
  const items = posts.slice(0, 30).map((post) => `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(absolute(postUrl(post)))}</link>
      <guid isPermaLink="true">${escapeXml(absolute(postUrl(post)))}</guid>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>
      <content:encoded>${cdata(post.body)}</content:encoded>
      ${post.tags.map((tag) => `<category>${escapeXml(tag)}</category>`).join('\n      ')}
    </item>`).join('\n');

  writeRaw('feed.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${escapeXml(SITE_TITLE)}</title>
    <link>${escapeXml(absolute())}</link>
    <description>${escapeXml(SITE_DESCRIPTION)}</description>
    <language>en-gb</language>
${items}
  </channel>
</rss>
`);
}

function writeSitemap(routes) {
  writeRaw('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes.map((route) => `  <url><loc>${escapeXml(absolute(route))}</loc></url>`).join('\n')}
</urlset>
`);
}

function writeRobots() {
  writeRaw('robots.txt', `User-agent: *
Allow: /blog/
Sitemap: ${absolute('sitemap.xml')}
`);
}

module.exports = {
  writeFeed,
  writeSitemap,
  writeRobots,
};
