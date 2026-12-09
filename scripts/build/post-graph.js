const fs = require('fs');
const { POST_GRAPH_FILE } = require('./config');

function graphError(errors) {
  throw new Error(`Invalid content/post-graph.json:\n${errors.map((error) => `- ${error}`).join('\n')}`);
}

function readPostGraph(posts) {
  if (!fs.existsSync(POST_GRAPH_FILE)) throw new Error('Missing content/post-graph.json');
  let graph;
  try {
    graph = JSON.parse(fs.readFileSync(POST_GRAPH_FILE, 'utf8'));
  } catch (error) {
    throw new Error(`Invalid content/post-graph.json: ${error.message}`);
  }

  const errors = [];
  const postSlugs = new Set(posts.map((post) => post.slug));
  const dimensions = graph.dimensions && typeof graph.dimensions === 'object' ? graph.dimensions : {};
  const dimensionNames = new Set(Object.keys(dimensions));
  const nodes = graph.nodes && typeof graph.nodes === 'object' ? graph.nodes : {};
  const edges = Array.isArray(graph.edges) ? graph.edges : [];

  if (graph.version !== 1) errors.push('version must be 1');
  if (!dimensionNames.size) errors.push('dimensions must define the controlled relation vocabulary');
  if (!Array.isArray(graph.edges)) errors.push('edges must be an array');

  for (const post of posts) {
    if (!nodes[post.slug]) errors.push(`missing graph node for post "${post.slug}"`);
  }

  for (const [slug, node] of Object.entries(nodes)) {
    if (!postSlugs.has(slug)) errors.push(`graph node "${slug}" does not match a post`);
    if (!Array.isArray(node.dimensions) || !node.dimensions.length) {
      errors.push(`graph node "${slug}" needs at least one reader-interest dimension`);
      continue;
    }
    for (const dimension of node.dimensions) {
      if (!dimensionNames.has(dimension)) errors.push(`graph node "${slug}" uses undefined dimension "${dimension}"`);
    }
    if (new Set(node.dimensions).size !== node.dimensions.length) errors.push(`graph node "${slug}" has duplicate dimensions`);
  }

  const seenEdges = new Set();
  const outbound = new Map();
  edges.forEach((edge, index) => {
    const label = `edge ${index + 1} (${edge.source || '?'} -> ${edge.target || '?'})`;
    if (!postSlugs.has(edge.source)) errors.push(`${label} has unknown source post`);
    if (!postSlugs.has(edge.target)) errors.push(`${label} has unknown target post`);
    if (edge.source === edge.target) errors.push(`${label} is a self-link`);
    if (!dimensionNames.has(edge.dimension)) {
      errors.push(`${label} uses undefined dimension "${edge.dimension}"`);
    } else {
      if (nodes[edge.source] && !nodes[edge.source].dimensions?.includes(edge.dimension)) {
        errors.push(`${label} uses dimension "${edge.dimension}" that is not present on the source node`);
      }
      if (nodes[edge.target] && !nodes[edge.target].dimensions?.includes(edge.dimension)) {
        errors.push(`${label} uses dimension "${edge.dimension}" that is not present on the target node`);
      }
    }
    if (!Number.isFinite(edge.strength) || edge.strength < 1 || edge.strength > 100) errors.push(`${label} needs strength between 1 and 100`);
    if (!edge.reason || String(edge.reason).trim().length < 24) errors.push(`${label} needs a maintainable editorial reason`);
    const key = `${edge.source}\0${edge.target}`;
    if (seenEdges.has(key)) errors.push(`${label} duplicates another edge between the same posts`);
    seenEdges.add(key);
    outbound.set(edge.source, (outbound.get(edge.source) || 0) + 1);
  });

  for (const post of posts) {
    if ((outbound.get(post.slug) || 0) < 2) errors.push(`post "${post.slug}" needs at least two outgoing recommendation edges`);
  }

  if (errors.length) graphError(errors);

  return {
    dimensions,
    nodes,
    edges: edges.map((edge, order) => ({ ...edge, order })),
  };
}

function continueReadingEdges(graph, sourceSlug, count = 3) {
  return graph.edges
    .filter((edge) => edge.source === sourceSlug)
    .sort((a, b) => b.strength - a.strength || a.order - b.order)
    .slice(0, count);
}

module.exports = {
  readPostGraph,
  continueReadingEdges,
};
