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
