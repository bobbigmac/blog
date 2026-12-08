const { href } = require('./paths');
const { layout } = require('./render-layout');
const { writeRaw } = require('./files');

function write404() {
  const body = `    <section class="wrap page-heading not-found">
      <h1>That page is not here.</h1>
      <p>Try <a href="${href()}">Bob's blog</a> instead.</p>
    </section>`;
  writeRaw('404.html', layout({
    title: 'Not found',
    description: 'Page not found.',
    body,
    route: '404.html',
    pageClass: 'not-found-page',
    noindex: true,
    og: {
      kind: 'stream',
      kicker: '404',
      title: 'That page is not here.',
      summary: 'The link does not match a post, topic or stream on Bob’s blog.',
      items: [
        { title: 'Posts', meta: 'latest writing' },
        { title: 'Recurring topics', meta: 'topic index' },
      ],
      footnote: 'Writing by Bob Davies',
    },
  }));
}

module.exports = { write404 };
