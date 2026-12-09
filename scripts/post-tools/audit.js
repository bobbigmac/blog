const fs = require('fs');
const path = require('path');
const { POST_ASSETS } = require('../build/config');
const { normaliseTag } = require('../build/content');

function auditPostData({ posts, tagSets = [], graph }) {
  const postSlugs = new Set(posts.map((post) => post.slug));
  const nodes = graph.nodes || {};
  const edges = graph.edges || [];
  const dimensions = new Set(Object.keys(graph.dimensions || {}));

  const missingNodes = posts
    .filter((post) => !nodes[post.slug])
    .map((post) => post.slug);
  const extraNodes = Object.keys(nodes).filter((slug) => !postSlugs.has(slug));

  const badEdges = [];
  const duplicateEdges = [];
  const seenEdges = new Set();
  const invalidDimensions = [];

  for (const [slug, node] of Object.entries(nodes)) {
    for (const dimension of node.dimensions || []) {
      if (!dimensions.has(dimension)) invalidDimensions.push({ type: 'node', slug, dimension });
    }
  }

  edges.forEach((edge, index) => {
    const label = `${edge.source} -> ${edge.target}`;
    const missing = [];
    if (!postSlugs.has(edge.source)) missing.push('source');
    if (!postSlugs.has(edge.target)) missing.push('target');
    if (missing.length) badEdges.push({ index: index + 1, edge: label, missing });

    const key = `${edge.source}\0${edge.target}`;
    if (seenEdges.has(key)) duplicateEdges.push({ index: index + 1, edge: label });
    seenEdges.add(key);

    if (!dimensions.has(edge.dimension)) {
      invalidDimensions.push({ type: 'edge', edge: label, dimension: edge.dimension });
    } else {
      if (!nodes[edge.source]?.dimensions?.includes(edge.dimension)) {
        invalidDimensions.push({ type: 'edge-source', edge: label, dimension: edge.dimension });
      }
      if (!nodes[edge.target]?.dimensions?.includes(edge.dimension)) {
        invalidDimensions.push({ type: 'edge-target', edge: label, dimension: edge.dimension });
      }
    }
  });

  const outdegree = new Map(posts.map((post) => [post.slug, 0]));
  for (const edge of edges) {
    if (outdegree.has(edge.source)) outdegree.set(edge.source, outdegree.get(edge.source) + 1);
  }
  const sparseRecommendations = posts
    .map((post) => ({ slug: post.slug, outgoing: outdegree.get(post.slug) || 0 }))
    .filter((item) => item.outgoing < 3);

  const orphanAssetDirs = fs.existsSync(POST_ASSETS)
    ? fs.readdirSync(POST_ASSETS, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !postSlugs.has(entry.name))
      .map((entry) => path.join('assets', 'posts', entry.name).replace(/\\/g, '/'))
    : [];

  const usedPostTags = new Set(posts.flatMap((post) => post.tags.map(normaliseTag)));
  const unusedTagSetTags = tagSets.flatMap((set) => (set.tags || [])
    .filter((tag) => !usedPostTags.has(normaliseTag(tag)))
    .map((tag) => ({ set: set.slug, tag })));

  const usedDimensions = new Set(Object.values(nodes).flatMap((node) => node.dimensions || []));
  const unusedGraphDimensions = [...dimensions].filter((dimension) => !usedDimensions.has(dimension));

  return {
    counts: {
      posts: posts.length,
      nodes: Object.keys(nodes).length,
      edges: edges.length,
      assetDirectories: fs.existsSync(POST_ASSETS)
        ? fs.readdirSync(POST_ASSETS, { withFileTypes: true }).filter((entry) => entry.isDirectory()).length
        : 0,
    },
    errors: {
      missingNodes,
      extraNodes,
      badEdges,
      duplicateEdges,
      invalidDimensions,
    },
    warnings: {
      sparseRecommendations,
      orphanAssetDirs,
      unusedTagSetTags,
      unusedGraphDimensions,
    },
  };
}

function hasErrors(audit) {
  return Object.values(audit.errors).some((items) => items.length);
}

module.exports = {
  auditPostData,
  hasErrors,
};
