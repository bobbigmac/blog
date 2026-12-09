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

## Humans need not apply

Just use an agent/ide. It does what you think it does.
