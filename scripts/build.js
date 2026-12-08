#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const {
  DIST,
  SITE_ASSETS,
  POST_ASSETS,
  SITE_TITLE,
} = require('./build/config');
const { absolute, archivePageUrl } = require('./build/paths');
const { readPosts, readTagSets } = require('./build/content');
const { copyDir, writeRaw } = require('./build/files');
const { writePostPages } = require('./build/render-posts');
const { writeTags, markRecurringTags } = require('./build/render-taxonomy');
const { writeArchiveStreams } = require('./build/render-streams');
const { writeFilterStreams } = require('./build/render-filters');
const { writePostData } = require('./build/render-data');
const { writeFeed, writeSitemap, writeRobots } = require('./build/render-syndication');
const { write404 } = require('./build/render-misc');
const { assertValid } = require('./build/validate');

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function build() {
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });

  const copiedAssets = copyDir(SITE_ASSETS, path.join(DIST, 'assets'));
  const copiedPostAssets = copyDir(POST_ASSETS, path.join(DIST, 'assets', 'posts'));
  writeRaw('.nojekyll', '');

  const posts = readPosts();
  const tagSets = readTagSets();
  markRecurringTags(posts);

  const postRoutes = writePostPages(posts);
  const archiveRoutes = writeArchiveStreams(posts, tagSets, archivePageUrl);
  const filterResult = writeFilterStreams(posts, tagSets);
  const tagResult = writeTags(posts);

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

  const validation = assertValid({ posts, tagSets });
  const filterSummary = [...filterResult.counts.entries()]
    .map(([slug, count]) => `${slug}:${count}`)
    .join(', ');

  console.log(`Built ${posts.length} posts into dist/ for ${absolute()}`);
  console.log(`Routes: ${validation.metrics.htmlFiles} HTML pages; quick picks ${filterSummary}`);
  console.log(`Assets: ${copiedAssets + copiedPostAssets} files; output ${formatBytes(validation.metrics.totalBytes)} across ${validation.metrics.files} files`);
  if (validation.warnings.length) console.log(`Validation warnings: ${validation.warnings.length}`);
}

build();
