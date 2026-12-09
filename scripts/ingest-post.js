#!/usr/bin/env node
const fs = require('fs');
const path = require('path');
const { ROOT, POSTS_DIR, POST_ASSETS } = require('./build/config');
const { parseFrontmatter, readPosts } = require('./build/content');
const {
  readGraph,
  writeGraph,
  upsertNode,
  replaceOutgoingEdges,
  outgoingEdges,
} = require('./post-tools/graph-store');

function usage() {
  console.log(`Usage: node scripts/ingest-post.js <post.md|post.html> [options]

Ingests or re-ingests a trusted Markdown/HTML post into the canonical
posts/<year>/<slug>.<ext> location, updates its curated graph node/edges, and
invalidates the generated post OpenGraph card so the next build regenerates it.

Options:
  --dimensions a,b,c   Reader-interest dimensions for a new/changed graph node.
  --edge '<json>'      Repeatable curated outgoing edge JSON, for example:
                       {"target":"other-post","dimension":"ai-practice","strength":90,"reason":"Why this belongs next."}
  --defer-edges        Allow a new graph node without outgoing edges. The build
                       will still fail validation until edges are curated.
  --move               Move an outside-posts source instead of copying it.
  --force              Overwrite an existing canonical post file.
  --no-refresh-og      Do not remove the stale generated og.jpg card.
  --json               Print machine-readable results.

New posts need --dimensions and normally two or three --edge options. Existing
posts keep their current graph dimensions/edges unless those options are given.
The script deliberately does not infer recommendations from tags: edge choice
remains editorial curation.
`);
}

function fail(message, details = []) {
  console.error(message);
  for (const detail of details) console.error(`  - ${detail}`);
  process.exit(2);
}

function parseArgs(args) {
  const options = {
    dimensions: null,
    edgeSpecs: [],
    deferEdges: false,
    move: false,
    force: false,
    refreshOg: true,
    json: false,
    positional: [],
  };

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    const readValue = () => {
      if (arg.includes('=')) return arg.slice(arg.indexOf('=') + 1);
      index += 1;
      if (index >= args.length) fail(`Missing value for ${arg}`);
      return args[index];
    };

    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--dimensions' || arg.startsWith('--dimensions=')) options.dimensions = readValue();
    else if (arg === '--edge' || arg.startsWith('--edge=')) options.edgeSpecs.push(readValue());
    else if (arg === '--defer-edges') options.deferEdges = true;
    else if (arg === '--move') options.move = true;
    else if (arg === '--force') options.force = true;
    else if (arg === '--no-refresh-og') options.refreshOg = false;
    else if (arg === '--json') options.json = true;
    else if (arg.startsWith('--')) fail(`Unknown option: ${arg}`);
    else options.positional.push(arg);
  }
  return options;
}

function parseDimensions(value) {
  if (value == null) return null;
  return [...new Set(String(value).split(',').map((item) => item.trim()).filter(Boolean))];
}

function parseEdge(spec, index) {
  let edge;
  try {
    edge = JSON.parse(spec);
  } catch (error) {
    fail(`Invalid JSON in --edge ${index + 1}: ${error.message}`);
  }

  const problems = [];
  if (!edge.target) problems.push('target is required');
  if (!edge.dimension) problems.push('dimension is required');
  if (!Number.isInteger(edge.strength) || edge.strength < 1 || edge.strength > 100) problems.push('strength must be an integer from 1 to 100');
  if (!edge.reason || String(edge.reason).trim().length < 24) problems.push('reason needs at least 24 characters so it remains maintainable');
  if (problems.length) fail(`Invalid --edge ${index + 1}`, problems);

  return {
    target: String(edge.target),
    dimension: String(edge.dimension),
    strength: edge.strength,
    reason: String(edge.reason).trim(),
  };
}

function insideDir(file, dir) {
  const relative = path.relative(dir, file);
  return relative && !relative.startsWith('..') && !path.isAbsolute(relative);
}

function copyOrMove(source, target, move) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
  if (move && source !== target) fs.rmSync(source);
}

function validateEdges(edges, sourceSlug, sourceDimensions, graph, posts) {
  const problems = [];
  const postSlugs = new Set(posts.map((post) => post.slug));
  const dimensions = new Set(Object.keys(graph.dimensions || {}));
  const targets = new Set();

  edges.forEach((edge, index) => {
    const label = `edge ${index + 1} (${sourceSlug} -> ${edge.target})`;
    if (edge.target === sourceSlug) problems.push(`${label} is a self-link`);
    if (!postSlugs.has(edge.target)) problems.push(`${label} target is not an existing post`);
    if (!dimensions.has(edge.dimension)) problems.push(`${label} uses undefined dimension "${edge.dimension}"`);
    if (!sourceDimensions.includes(edge.dimension)) problems.push(`${label} uses dimension "${edge.dimension}" that is not on the source node`);
    if (!graph.nodes?.[edge.target]) problems.push(`${label} target has no graph node`);
    else if (!graph.nodes[edge.target].dimensions?.includes(edge.dimension)) problems.push(`${label} uses dimension "${edge.dimension}" that is not on the target node`);
    if (targets.has(edge.target)) problems.push(`${label} duplicates an earlier target`);
    targets.add(edge.target);
  });

  return problems;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    usage();
    return;
  }
  if (options.positional.length !== 1) {
    usage();
    process.exit(2);
  }

  const source = path.resolve(ROOT, options.positional[0]);
  if (!fs.existsSync(source)) fail(`Post source not found: ${options.positional[0]}`);

  const extension = path.extname(source).toLowerCase();
  if (!['.md', '.html'].includes(extension)) fail('Post source must be a .md or .html file');

  const raw = fs.readFileSync(source, 'utf8');
  let parsed;
  try {
    parsed = parseFrontmatter(raw);
  } catch (error) {
    fail(`Cannot parse post frontmatter: ${error.message}`);
  }

  const { meta } = parsed;
  const problems = [];
  if (!meta.title) problems.push('frontmatter needs title');
  if (!meta.date || Number.isNaN(Date.parse(meta.date))) problems.push('frontmatter needs a parseable date');
  if (!meta.slug) problems.push('frontmatter needs slug');
  if (meta.slug && !/^[a-z0-9][a-z0-9-]*$/.test(meta.slug)) problems.push('slug must use lowercase letters, numbers and hyphens');
  if (!parsed.body) problems.push('post body is empty');
  if (problems.length) fail('Invalid post source', problems);

  const slug = meta.slug;
  const year = String(new Date(meta.date).getUTCFullYear());
  const canonical = path.join(POSTS_DIR, year, `${slug}${extension}`);
  const sourceInsidePosts = insideDir(source, POSTS_DIR);
  const sameFile = source === canonical;

  const posts = readPosts();
  const existing = posts.find((post) => post.slug === slug);
  if (existing && path.resolve(POSTS_DIR, existing.sourceFile) !== source && !options.force) {
    fail(`A post with slug "${slug}" already exists at posts/${existing.sourceFile}`, ['Use --force to overwrite it as a re-ingest.']);
  }

  if (fs.existsSync(canonical) && !sameFile && !options.force) {
    const sameContent = fs.readFileSync(canonical, 'utf8') === raw;
    if (!sameContent) fail(`Canonical post already exists: ${path.relative(ROOT, canonical)}`, ['Use --force to overwrite it.']);
  }

  const graph = readGraph();
  const controlledDimensions = new Set(Object.keys(graph.dimensions || {}));
  const existingNode = graph.nodes?.[slug] || null;
  const cliDimensions = parseDimensions(options.dimensions);
  const dimensions = cliDimensions || existingNode?.dimensions || [];

  if (!dimensions.length) {
    fail('No graph dimensions supplied for this post', ['Use --dimensions with values from content/post-graph.json.']);
  }
  const unknownDimensions = dimensions.filter((dimension) => !controlledDimensions.has(dimension));
  if (unknownDimensions.length) fail('Unknown graph dimension(s)', unknownDimensions);

  const edges = options.edgeSpecs.map(parseEdge);
  const currentOutgoing = outgoingEdges(graph, slug);
  const validationProblems = [];

  if (edges.length) {
    if (edges.length < 2) validationProblems.push('provide at least two outgoing --edge options, or use --defer-edges');
    validationProblems.push(...validateEdges(edges, slug, dimensions, graph, posts));
  } else if (!currentOutgoing.length && !options.deferEdges) {
    validationProblems.push('this post has no outgoing recommendation edges; provide two or three curated --edge options or explicitly use --defer-edges');
  }
  if (validationProblems.length) fail('Invalid graph curation', validationProblems);

  const action = existing || existingNode ? 'reingested' : 'ingested';
  const fileActions = [];
  if (!sameFile) {
    copyOrMove(source, canonical, options.move || sourceInsidePosts);
    fileActions.push(`${options.move || sourceInsidePosts ? 'moved' : 'copied'} to ${path.relative(ROOT, canonical)}`);
  } else {
    fileActions.push(`already canonical at ${path.relative(ROOT, canonical)}`);
  }

  upsertNode(graph, slug, dimensions);
  if (edges.length) replaceOutgoingEdges(graph, slug, edges);
  writeGraph(graph);

  const ogFile = path.join(POST_ASSETS, slug, 'og.jpg');
  const customOg = Boolean(meta.ogImage || meta['og-image']);
  let ogAction = customOg ? 'custom ogImage left untouched' : 'no stale generated og.jpg present';
  if (!customOg && options.refreshOg && fs.existsSync(ogFile)) {
    fs.rmSync(ogFile);
    ogAction = 'removed stale generated og.jpg; next build will regenerate it';
  } else if (!options.refreshOg) {
    ogAction = 'generated og.jpg left untouched';
  }

  const result = {
    slug,
    action,
    file: path.relative(ROOT, canonical),
    dimensions,
    outgoingEdges: edges.length ? edges.length : currentOutgoing.length,
    edgesReplaced: Boolean(edges.length),
    deferredEdges: options.deferEdges && !edges.length && !currentOutgoing.length,
    fileActions,
    ogAction,
  };

  if (options.json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.log(`${action[0].toUpperCase()}${action.slice(1)} ${slug}`);
  for (const item of fileActions) console.log(`  - ${item}`);
  console.log(`  - graph dimensions: ${dimensions.join(', ')}`);
  console.log(`  - outgoing recommendation edges: ${result.outgoingEdges}${edges.length ? ' (replaced)' : ' (kept)'}`);
  if (result.deferredEdges) console.log('  - warning: edges deferred; content/post-graph.json still needs curated outgoing edges');
  console.log(`  - ${ogAction}`);
  console.log('Run npm run build to validate and regenerate derived output.');
}

main();
