#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./build/config');
const { readPosts, readTagSets } = require('./build/content');
const { readGraph, writeGraph } = require('./post-tools/graph-store');
const { auditPostData, hasErrors } = require('./post-tools/audit');

function usage() {
  console.log(`Usage: node scripts/sync-posts.js [--json] [--prune-graph] [--prune-assets]

Audits post files, post assets, tag sets and content/post-graph.json.

Options:
  --json          Print machine-readable audit JSON.
  --prune-graph   Remove graph nodes/edges whose post no longer exists.
  --prune-assets  Delete assets/posts/<slug>/ directories with no matching post.
`);
}

function printList(title, items, format = (item) => item) {
  if (!items.length) return;
  console.log(`${title}:`);
  for (const item of items) console.log(`  - ${format(item)}`);
}

function printAudit(audit) {
  console.log(`Post data: ${audit.counts.posts} posts, ${audit.counts.nodes} graph nodes, ${audit.counts.edges} graph edges, ${audit.counts.assetDirectories} asset directories`);

  printList('Missing graph nodes', audit.errors.missingNodes);
  printList('Graph nodes with no post', audit.errors.extraNodes);
  printList('Graph edges with missing endpoints', audit.errors.badEdges, (item) => `${item.edge} (${item.missing.join(', ')})`);
  printList('Duplicate graph edges', audit.errors.duplicateEdges, (item) => item.edge);
  printList('Invalid graph dimensions', audit.errors.invalidDimensions, (item) => `${item.type} ${item.slug || item.edge}: ${item.dimension}`);

  printList('Sparse continue-reading data', audit.warnings.sparseRecommendations, (item) => `${item.slug} (${item.outgoing}/3 outgoing edges)`);
  printList('Orphan post asset directories', audit.warnings.orphanAssetDirs);
  printList('Quick-pick tags not currently used', audit.warnings.unusedTagSetTags, (item) => `${item.set}: ${item.tag}`);
  printList('Graph dimensions not currently used', audit.warnings.unusedGraphDimensions);
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    usage();
    return;
  }

  const asJson = args.includes('--json');
  const pruneGraph = args.includes('--prune-graph');
  const pruneAssets = args.includes('--prune-assets');
  const unknown = args.filter((arg) => !['--json', '--prune-graph', '--prune-assets'].includes(arg));
  if (unknown.length) {
    console.error(`Unknown option(s): ${unknown.join(', ')}`);
    usage();
    process.exit(2);
  }

  const posts = readPosts();
  const tagSets = readTagSets();
  const graph = readGraph();
  const actions = [];

  if (pruneGraph) {
    const postSlugs = new Set(posts.map((post) => post.slug));
    let changed = false;

    for (const slug of Object.keys(graph.nodes || {})) {
      if (!postSlugs.has(slug)) {
        delete graph.nodes[slug];
        actions.push(`removed graph node ${slug}`);
        changed = true;
      }
    }

    const before = graph.edges.length;
    graph.edges = graph.edges.filter((edge) => postSlugs.has(edge.source) && postSlugs.has(edge.target));
    const removed = before - graph.edges.length;
    if (removed) {
      actions.push(`removed ${removed} graph edge${removed === 1 ? '' : 's'} with missing endpoints`);
      changed = true;
    }

    if (changed) writeGraph(graph);
  }

  if (pruneAssets) {
    const postSlugs = new Set(posts.map((post) => post.slug));
    const assetRoot = path.join(ROOT, 'assets', 'posts');
    if (fs.existsSync(assetRoot)) {
      for (const entry of fs.readdirSync(assetRoot, { withFileTypes: true })) {
        if (!entry.isDirectory() || postSlugs.has(entry.name)) continue;
        fs.rmSync(path.join(assetRoot, entry.name), { recursive: true, force: true });
        actions.push(`deleted assets/posts/${entry.name}/`);
      }
    }
  }

  const audit = auditPostData({ posts, tagSets, graph });
  const result = { ...audit, actions };

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    printAudit(audit);
    printList('Actions', actions);
    if (!actions.length && !hasErrors(audit)) console.log('No structural holes found.');
    if (!actions.length && hasErrors(audit)) console.log('Run with --prune-graph and/or --prune-assets only for the categories you want automatically cleaned.');
  }

  process.exitCode = hasErrors(audit) ? 1 : 0;
}

main();
