# BobBigMac blog

Static archive and new home for posts previously published at [bobbigmac.com](https://bobbigmac.com), intended to deploy at `https://bobdavies.co.uk/blog/` through GitHub Pages.

## Build

```sh
npm run build
```

The generated site is written to `dist/`. There is no runtime dependency and no dev-server workflow; inspect the built files directly or deploy them.

## Content

- Migrated Tumblr posts live in `content/posts/*.html` with small frontmatter blocks.
- Downloaded post images live in `assets/posts/`.
- The standalone interactive essay source remains at `posts/hey-devs-stop-being-lazy-crappy.html` and is indexed through `content/local-posts.json`.

## Tumblr migration

```sh
npm run migrate
```

This reads the public legacy Tumblr API for `bobbigmac`, writes missing posts into `content/posts/`, and downloads embedded images locally. Existing post files are skipped unless `--force` is passed.

## Deployment

`.github/workflows/deploy.yml` builds `dist/` and publishes it with `actions/deploy-pages`. The repository is configured for GitHub Actions Pages deployment.
