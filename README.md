# Bob's blog

It's my blog, don't get too excited.

## Content

- Posts live in year folders under `posts/YYYY/`.
- Ordinary posts are Markdown files with YAML-style frontmatter. 
- Raw HTML blocks are allowed where the post needs precise media, reference or interactive markup.
- Post images and post OpenGraph cards live in `assets/posts/`.
- A post can point at a custom card with `ogImage: filename.jpg` in frontmatter; otherwise `assets/posts/<slug>/og.jpg` is used and generated if missing.
- Curated quick-pick tag sets live in `content/tag-sets.json`.
- The build writes complete page metadata. Dynamic stream/tag OpenGraph images are cached in `.cache/og/` and copied under `dist/og/`; static post cards are copied from `assets/posts/` instead of being regenerated every build.
- After changing the default card design, regenerate cards once with `npm run build -- --refresh-og`.
- `npm run dev` builds and serves the site with Vite at `http://localhost:5173/blog/`, rebuilding and reloading when source files change.

### Post lifecycle utilities

- `npm run posts:sync` audits post files, `assets/posts/`, quick-pick tag sets and `content/post-graph.json` for missing nodes, dangling edges, orphan asset directories and sparse continue-reading data.
- `npm run posts:sync -- --prune-graph` removes graph nodes/edges for posts that no longer exist; `--prune-assets` separately deletes orphan post asset directories.
- `npm run posts:remove -- <slug>` is a dry run. Add `--apply` to remove the post source, its graph node/edges and `assets/posts/<slug>/`; use `--keep-assets` to retain the assets. The script reports posts that lost a recommendation target, but replacement edges remain a human/agent curation decision.
- `npm run posts:ingest -- <file>` ingests or re-ingests a trusted Markdown/HTML post into `posts/<year>/<slug>.<ext>`. External files are copied by default (`--move` moves them); existing canonical posts can simply be re-ingested. Re-ingestion removes the generated `og.jpg` unless `--no-refresh-og` is used or the post declares a custom `ogImage`.
- New posts need curated graph data at ingest time: `--dimensions ai-practice,writing-creativity` plus two or three repeated `--edge` options such as `--edge '{"target":"other-post","dimension":"ai-practice","strength":90,"reason":"Why this belongs next."}'`. Existing graph dimensions/edges are kept unless replacement options are supplied.

## Humans need not apply

Just use an agent/ide. It does what you think it does.
