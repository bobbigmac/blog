#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { ROOT, POSTS_DIR, POST_ASSETS } = require('./build/config');
const { readPosts } = require('./build/content');
const { readGraph, writeGraph, removePostFromGraph, outgoingEdges } = require('./post-tools/graph-store');

function usage() {
  console.log(`Usage: node scripts/remove-post.js <slug> [--apply] [--keep-assets] [--json]

Removes a post and its graph references. Dry-runs by default.

Options:
  --apply        Actually delete files and write content/post-graph.json.
  --keep-assets  Keep assets/posts/<slug>/ instead of deleting it.
  --json         Print machine-readable results.

The graph is curated data, so this script does not invent replacement
recommendations. It reports sources that lost a target so an editor/agent can
curate replacement edges deliberately.
`);
}

function directoryStats(dir) {
  let files = 0;
  let bytes = 0;
  if (!fs.existsSync(dir)) return { files, bytes };
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = directoryStats(file);
      files += nested.files;
      bytes += nested.bytes;
    } else if (entry.isFile()) {
      files += 1;
      bytes += fs.statSync(file).size;
    }
  }
  return { files, bytes };
}

function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h') || !args.length) {
    usage();
    process.exit(args.length ? 0 : 2);
  }

  const slug = args[0];
  const apply = args.includes('--apply');
  const keepAssets = args.includes('--keep-assets');
  const asJson = args.includes('--json');
  const unknown = args.slice(1).filter((arg) => !['--apply', '--keep-assets', '--json'].includes(arg));
  if (unknown.length) {
    console.error(`Unknown option(s): ${unknown.join(', ')}`);
    usage();
    process.exit(2);
  }

  const posts = readPosts();
  const post = posts.find((item) => item.slug === slug);
  const graph = readGraph();
  const removal = removePostFromGraph(graph, slug);
  const assetDir = path.join(POST_ASSETS, slug);
  const assetStats = directoryStats(assetDir);
  const sourceFile = post ? path.join(POSTS_DIR, post.sourceFile) : '';
  const sourceExists = Boolean(sourceFile && fs.existsSync(sourceFile));

  const affected = removal.affectedSources.map((source) => ({
    source,
    remainingOutgoing: outgoingEdges(graph, source).length,
  }));

  const actions = [];
  if (sourceExists) actions.push(`delete post source ${path.relative(ROOT, sourceFile)}`);
  if (removal.hadNode) actions.push(`remove graph node ${slug}`);
  if (removal.removedEdges.length) actions.push(`remove ${removal.removedEdges.length} graph edge${removal.removedEdges.length === 1 ? '' : 's'}`);
  if (!keepAssets && fs.existsSync(assetDir)) actions.push(`delete assets/posts/${slug}/ (${assetStats.files} files)`);

  const result = {
    slug,
    applied: apply,
    foundPost: Boolean(post),
    sourceFile: sourceExists ? path.relative(ROOT, sourceFile) : null,
    graphNodeRemoved: removal.hadNode,
    graphEdgesRemoved: removal.removedEdges.length,
    assetsKept: keepAssets,
    assetDirectory: fs.existsSync(assetDir) ? path.relative(ROOT, assetDir) : null,
    assetStats,
    affectedSources: affected,
    actions,
  };

  if (apply) {
    if (removal.hadNode || removal.removedEdges.length) writeGraph(graph);
    if (sourceExists) fs.rmSync(sourceFile);
    if (!keepAssets && fs.existsSync(assetDir)) fs.rmSync(assetDir, { recursive: true, force: true });
  }

  if (asJson) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`${apply ? 'Removed' : 'Would remove'} post: ${slug}`);
  printLines(actions);
  if (!actions.length) console.log('  - nothing found to remove');
  if (affected.length) {
    console.log('Sources that lost a recommendation target:');
    for (const item of affected) console.log(`  - ${item.source} (${item.remainingOutgoing} outgoing edges remain)`);
  }
  if (!apply) console.log('Dry run only. Re-run with --apply to perform these removals.');
  if (affected.length) console.log('Curate replacement edges in content/post-graph.json rather than letting the script guess.');
}

function printLines(lines) {
  for (const line of lines) console.log(`  - ${line}`);
}

main();
