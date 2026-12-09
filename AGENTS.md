# Agent notes

- Build with `npm run build`; output is `dist/`. Use `npm run dev` for the Vite local server; shut it down when finished.
- Never commit here; the user handles git commits.
- `scripts/build.js` is the orchestrator. Real build behaviour belongs in focused modules under `scripts/build/`.
- Posts live in year folders under `posts/YYYY/`. A post is either Markdown with frontmatter or an HTML fragment with frontmatter. There is no standalone/interactive post type: the same post body is rendered at the permalink and in streams.
- Post bodies are trusted first-party content, not user-generated content. Do not add sanitisation, sandboxing, plugin isolation or CMS-style abstraction. Bob can intentionally put HTML, scripts, styles, custom elements and interactive machinery in posts.
- HTML posts are hoisted into place as authored. Do not rewrite their controls into permalink links or create a reduced stream representation. Authors scope any post-specific CSS/JS appropriately because the same markup can appear inside any page container.
- Agent-authored post files are source code, not generated artefacts. Format them for human editing: clear indentation, readable structure, ordinary line breaks, and no machine-generated single-line blobs. Preserve or improve that human-editable formatting whenever touching a post; never collapse authored HTML/CSS/JS into dense generated output.
- Interactive post content belongs in the authored HTML at its mount point, even when initially hidden and later toggled by JavaScript. Do not use `<template>` plus client-side cloning as the source of article content, and do not leave empty mount points whose only content is client-rendered.
- Homepage and quick-pick streams are build-time SSR, paginated ten posts per page, and remain readable without JavaScript. `posts.json` is machine-readable runtime data for search and later client-side behaviour.
- Client-side rendering should reuse keyed post nodes and swap atomically; do not progressively reorder or relayout the stream. Search highlighting is reversible DOM decoration around those cached nodes; it must not alter scripts or otherwise break interactive post behaviour.
- Theme/readability preferences are applied by the small synchronous script in `render-layout.js` before the stylesheet loads; `site/assets/app.js` only reflects, toggles and persists them. Do not move initial preference application to `DOMContentLoaded` or deferred runtime code.
- Accessibility belongs in the authored/generated HTML: use landmarks sparingly, keep disclosure controls synchronised with `aria-expanded`/`aria-controls`, use real lists for lists, keep visible focus states, and give assistive technology text equivalents for icon-only meaning. Repeated panels inside posts are labelled groups, not landmark sections.
- Figure classes are content-aware rather than purely aspect-based: reserve `media-wide` for dense data, wide evidence or text that needs the breakout width; use `media-landscape` for ordinary screenshots/photos, `media-square` for compact square material and `media-portrait` for portrait material. Keep each image's `sizes` attribute consistent with its class.
- Tags used by only one post are not part of the public recurring-topic index.
- `content/post-graph.json` is the checked-in directed weighted post graph. Nodes declare reader-interest dimensions; edges carry target, shared dimension, strength and an editorial reason. The three strongest outgoing edges become the continue-reading teasers. It was seeded from tag overlap but is curated data: when adding or re-evaluating posts, use judgement to override, hoist and reorder edges rather than relying on a runtime similarity algorithm. Dimensions and reasons are maintenance data only and do not belong in the UI.
- Use the post lifecycle utilities instead of manually leaving dangling data: `npm run posts:sync` audits posts/assets/tag-sets/graph consistency; `npm run posts:remove -- <slug>` dry-runs removal and `--apply` deletes the source, graph references and post asset directory; `npm run posts:ingest -- <file>` copies or re-ingests a post into `posts/<year>/<slug>.<ext>`, updates graph data when given curated dimensions/edges, and invalidates the generated post card for the next build. Do not let either utility invent recommendations: the agent remains responsible for curating dimensions, edge targets, strengths and reasons.

## Build

```sh
npm run build
```

The generated site is written to `dist/`. The published site has no runtime dependency. `npm run dev` builds once, serves the generated site through Vite at `http://localhost:5173/blog/`, rebuilds when files under `posts/`, `content/`, `site/`, `assets/` or `scripts/` change, and then triggers a browser reload.

The build is deliberately split under `scripts/build/`:

- `content.js` reads trusted first-party Markdown/HTML posts and tag-set configuration.
- `render-layout.js` renders the shared page shell and registers each rendered HTML page for metadata/image generation.
- `metadata.js` owns canonical, OpenGraph, Twitter, article and JSON-LD metadata.
- `og-images.js` renders the 1200×630 content-aware OpenGraph JPEGs with `sharp`. Post cards are static content artefacts at `assets/posts/<slug>/og.jpg`: the build generates only missing cards and reuses existing files so custom per-post cards can be committed. Use `npm run build -- --refresh-og` (or `OG_REFRESH=1`) after changing the default card design. A post can use a custom file with `ogImage: filename.jpg` frontmatter; custom files are never overwritten. Dynamic stream/tag/page cards are content-hash cached in `.cache/og/` and copied into `dist/og/`, so unchanged cards do not make every development rebuild slow.
- `render-article.js` renders full articles and compact post rows.
- `render-streams.js` renders paginated ten-post streams, quick picks and search controls.
- `post-graph.js` reads and validates the curated post-recommendation graph.
- `render-posts.js` writes permalink pages, including graph-selected continue-reading teasers.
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
