# Bob's blog

Oh, into <em>feet</em> are you?

## Build

```sh
npm run build
```

The generated site is written to `dist/`. The published site has no runtime dependency and there is no dev-server workflow; inspect the built files directly or deploy them.

The build is deliberately split under `scripts/build/`:

- `content.js` reads trusted first-party Markdown/HTML posts, standalone embeds and tag-set configuration.
- `render-layout.js` renders the shared page shell.
- `render-article.js` renders full articles and compact post rows.
- `render-streams.js` renders paginated ten-post streams, quick picks and search controls.
- `render-posts.js` writes permalink pages and copies standalone interactive documents.
- `render-filters.js` writes curated tag-set streams.
- `render-taxonomy.js` writes recurring-tag indexes and tag pages.
- `render-data.js` writes `posts.json` and `tag-sets.json` for client-side search and future runtime behaviour.
- `render-syndication.js` writes RSS, sitemap and robots files.
- `validate.js` checks required content, local links, duplicate ids and output metrics.
- `scripts/build.js` is only the orchestrator.

## Content

- Posts live in year folders under `posts/YYYY/`.
- Ordinary posts are Markdown files with YAML-style frontmatter. Raw HTML blocks are allowed where the post needs precise media, reference or interactive markup.
- The standalone interactive essay is `posts/2026/hey-devs-stop-being-lazy.html`; its frontmatter is stripped by the build before the full document is copied to its permalink.
- Downloaded post images live in `assets/posts/`.
- Curated quick-pick tag sets live in `content/tag-sets.json`.

Post bodies are trusted first-party content. They are not sanitised or treated like user-generated content: scripts, styles, custom elements and embedded interactive markup are intentional author-controlled content. The client renderer reuses keyed post nodes and activates scripts when it materialises a post from `posts.json`, so interactive posts can work both in build-time HTML and later client-side rendering.

Small inline expanders are part of the site runtime rather than a plugin system:

```html
<button type="button" data-expand="receipts">the receipts</button>
<aside data-expand-panel="receipts" hidden>Supporting detail…</aside>
```

The same key works inside the containing article; `data-expand-close` closes a panel from inside it. Native `<details>` remains the right choice for simple no-JavaScript expandables.

## Deployment

`.github/workflows/deploy.yml` builds `dist/` and publishes it with `actions/deploy-pages`. The repository is configured for GitHub Actions Pages deployment.
