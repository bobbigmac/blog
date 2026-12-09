#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  ROOT,
  DIST,
  SITE_ASSETS,
  POST_ASSETS,
  SITE_TITLE,
} = require('./build/config');
const { absolute, archivePageUrl } = require('./build/paths');
const { readPosts, readTagSets } = require('./build/content');
const { readPostGraph } = require('./build/post-graph');
const { copyDir, writeRaw } = require('./build/files');
const { writePostPages } = require('./build/render-posts');
const { writeTags, markRecurringTags } = require('./build/render-taxonomy');
const { writeArchiveStreams } = require('./build/render-streams');
const { writeFilterStreams } = require('./build/render-filters');
const { writePostData } = require('./build/render-data');
const { writeFeed, writeSitemap, writeRobots } = require('./build/render-syndication');
const { write404 } = require('./build/render-misc');
const { assertValid } = require('./build/validate');
const { resetRenderedPages, getRenderedPages } = require('./build/render-layout');
const { writeOpenGraphImage, writeOpenGraphImages } = require('./build/og-images');
const { ogImageRoute, postOgImageRoute } = require('./build/metadata');

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function ensurePostOpenGraphImages(pages, { refresh = false } = {}) {
  let generated = 0;
  let reused = 0;

  for (const page of pages) {
    const post = page.post || {};
    if (!post.slug) continue;
    const imageRoute = page.imageRoute || postOgImageRoute(post);
    const file = path.join(ROOT, imageRoute);
    const custom = Boolean(post.ogImage);

    if (fs.existsSync(file) && (custom || !refresh)) {
      reused += 1;
      continue;
    }

    await writeOpenGraphImage(page, file);
    generated += 1;
  }

  return { generated, reused };
}

async function build() {
  resetRenderedPages();
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  writeRaw('.nojekyll', '');

  const posts = readPosts();
  const tagSets = readTagSets();
  const postGraph = readPostGraph(posts);
  markRecurringTags(posts);

  const postRoutes = writePostPages(posts, postGraph);
  const archiveRoutes = writeArchiveStreams(posts, tagSets, archivePageUrl);
  const filterResult = writeFilterStreams(posts, tagSets);
  const tagResult = writeTags(posts, tagSets);

  writePostData(posts, tagSets);
  writeFeed(posts);
  writeRobots();
  write404();
  writeSitemap([
    ...archiveRoutes,
    ...filterResult.routes,
    ...tagResult.routes,
    ...postRoutes,
  ]);

  const renderedPages = getRenderedPages();
  const postPages = renderedPages.filter((page) => page.og?.kind === 'post');
  const dynamicPages = renderedPages.filter((page) => page.og?.kind !== 'post');
  const refreshPostCards = process.env.OG_REFRESH === '1' || process.argv.includes('--refresh-og');
  const postOg = await ensurePostOpenGraphImages(postPages, { refresh: refreshPostCards });

  const copiedAssets = copyDir(SITE_ASSETS, path.join(DIST, 'assets'));
  const copiedPostAssets = copyDir(POST_ASSETS, path.join(DIST, 'assets', 'posts'));
  const dynamicOgImages = await writeOpenGraphImages(
    dynamicPages,
    (page) => path.join(DIST, ogImageRoute(page.route)),
    6,
    { refresh: refreshPostCards },
  );

  const validation = assertValid({ posts, tagSets });
  const filterSummary = [...filterResult.counts.entries()]
    .map(([slug, count]) => `${slug}:${count}`)
    .join(', ');

  console.log(`Built ${posts.length} posts into dist/ for ${absolute()}`);
  console.log(`Routes: ${validation.metrics.htmlFiles} HTML pages; quick picks ${filterSummary}`);
  console.log(`Assets: ${copiedAssets + copiedPostAssets} files; OpenGraph: ${postOg.generated} post cards generated, ${postOg.reused} reused, ${dynamicOgImages.written} dynamic (${dynamicOgImages.generated} generated, ${dynamicOgImages.reused} reused); output ${formatBytes(validation.metrics.totalBytes)} across ${validation.metrics.files} files`);
  if (validation.warnings.length) console.log(`Validation warnings: ${validation.warnings.length}`);
}

build().catch((error) => {
  console.error(error);
  process.exit(1);
});
