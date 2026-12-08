# Agent notes

- Build with `npm run build`; output is `dist/`. Do not run a dev server.
- Never commit here; the user handles git commits.
- `scripts/build.js` is the orchestrator. Real build behaviour belongs in focused modules under `scripts/build/`.
- Posts live in year folders under `posts/YYYY/`. Ordinary posts are Markdown with frontmatter; raw HTML is allowed for precise media/reference/interactive markup. Full standalone interactive posts may be `.html` documents with frontmatter.
- Post bodies are trusted first-party content, not user-generated content. Do not add sanitisation, sandboxing, plugin isolation or CMS-style abstraction. Bob can intentionally put HTML, scripts, styles, custom elements and interactive machinery in posts.
- Interactive posts should have one source of truth but may have a lighter embedded representation in streams while the full interactive version remains at the permalink. Keep this simple and author-controlled.
- Homepage and quick-pick streams are build-time SSR, paginated ten posts per page, and remain readable without JavaScript. `posts.json` is machine-readable runtime data for search and later client-side behaviour.
- Client-side rendering should reuse keyed post nodes and swap atomically; do not progressively reorder or relayout the stream.
- Tags used by only one post are not part of the public recurring-topic index.

## Build

```sh
npm run build
```

The generated site is written to `dist/`. The published site has no runtime dependency and there is no dev-server workflow; inspect the built files directly or deploy them.

The build is deliberately split under `scripts/build/`:

- `content.js` reads trusted first-party Markdown/HTML posts, standalone embeds and tag-set configuration.
- `render-layout.js` renders the shared page shell and registers each rendered HTML page for metadata/image generation.
- `metadata.js` owns canonical, OpenGraph, Twitter, article and JSON-LD metadata.
- `og-images.js` renders the 1200×630 content-aware OpenGraph JPEGs with `sharp`. Post cards are static content artefacts at `assets/posts/<slug>/og.jpg`: the build generates only missing cards and reuses existing files so custom per-post cards can be committed. Use `npm run build -- --refresh-og` (or `OG_REFRESH=1`) after changing the default card design. A post can use a custom file with `ogImage: filename.jpg` frontmatter; custom files are never overwritten. Dynamic stream/tag/page cards are still generated into `dist/og/` each build.
- `render-article.js` renders full articles and compact post rows.
- `render-streams.js` renders paginated ten-post streams, quick picks and search controls.
- `render-posts.js` writes permalink pages and copies standalone interactive documents.
- `render-filters.js` writes curated tag-set streams.
- `render-taxonomy.js` writes recurring-tag indexes and tag pages.
- `render-data.js` writes `posts.json` and `tag-sets.json` for client-side search and future runtime behaviour.
- `render-syndication.js` writes RSS, sitemap and robots files.
- `validate.js` checks required content, metadata singletons, OpenGraph image targets, JSON-LD syntax, local links, duplicate ids and output metrics.
- `scripts/build.js` is only the orchestrator.


Post bodies are trusted first-party content. They are not sanitised or treated like user-generated content: scripts, styles, custom elements and embedded interactive markup are intentional author-controlled content. The client renderer reuses keyed post nodes and activates scripts when it materialises a post from `posts.json`, so interactive posts can work both in build-time HTML and later client-side rendering.

Small inline expanders are part of the site runtime rather than a plugin system:

```html
<button type="button" data-expand="receipts">the receipts</button>
<aside data-expand-panel="receipts" hidden>Supporting detail…</aside>
```

The same key works inside the containing article; `data-expand-close` closes a panel from inside it. Native `<details>` remains the right choice for simple no-JavaScript expandables.

## Deployment

`.github/workflows/deploy.yml` builds `dist/` and publishes it with `actions/deploy-pages`. The repository is configured for GitHub Actions Pages deployment.
