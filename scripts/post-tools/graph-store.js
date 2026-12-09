const fs = require('fs');
const { POST_GRAPH_FILE } = require('../build/config');

function readGraph() {
  return JSON.parse(fs.readFileSync(POST_GRAPH_FILE, 'utf8'));
}

function inlineValue(value) {
  if (Array.isArray(value)) return `[${value.map((item) => inlineValue(item)).join(', ')}]`;
  if (value && typeof value === 'object') return inlineObject(value);
  return JSON.stringify(value);
}

function inlineObject(object) {
  return `{ ${Object.entries(object).map(([key, value]) => `${JSON.stringify(key)}: ${inlineValue(value)}`).join(', ')} }`;
}

function serialiseGraph(graph) {
  const dimensions = Object.entries(graph.dimensions || {})
    .map(([name, description]) => `    ${JSON.stringify(name)}: ${JSON.stringify(description)}`)
    .join(',\n');
  const nodes = Object.entries(graph.nodes || {})
    .map(([slug, node]) => `    ${JSON.stringify(slug)}: ${inlineObject(node)}`)
    .join(',\n');
  const edges = (graph.edges || [])
    .map((edge) => `    ${inlineObject(edge)}`)
    .join(',\n');

  return `{
  "version": ${JSON.stringify(graph.version)},
  "dimensions": {
${dimensions}
  },
  "nodes": {
${nodes}
  },
  "edges": [
${edges}
  ]
}
`;
}

function writeGraph(graph) {
  fs.writeFileSync(POST_GRAPH_FILE, serialiseGraph(graph));
}

function removePostFromGraph(graph, slug) {
  const hadNode = Boolean(graph.nodes?.[slug]);
  if (hadNode) delete graph.nodes[slug];

  const removedEdges = [];
  graph.edges = (graph.edges || []).filter((edge) => {
    const remove = edge.source === slug || edge.target === slug;
    if (remove) removedEdges.push(edge);
    return !remove;
  });

  const affectedSources = [...new Set(removedEdges
    .filter((edge) => edge.target === slug && edge.source !== slug)
    .map((edge) => edge.source))];

  return { hadNode, removedEdges, affectedSources };
}

function outgoingEdges(graph, slug) {
  return (graph.edges || []).filter((edge) => edge.source === slug);
}

function upsertNode(graph, slug, dimensions) {
  graph.nodes ||= {};
  const existing = graph.nodes[slug];
  graph.nodes[slug] = {
    ...(existing || {}),
    dimensions,
  };
  return existing;
}

function replaceOutgoingEdges(graph, slug, edges) {
  const replacement = edges.map((edge) => ({
    source: slug,
    target: edge.target,
    dimension: edge.dimension,
    strength: edge.strength,
    reason: edge.reason,
  }));
  const current = graph.edges || [];
  const firstIndex = current.findIndex((edge) => edge.source === slug);
  const remaining = current.filter((edge) => edge.source !== slug);

  if (firstIndex === -1) {
    graph.edges = [...remaining, ...replacement];
    return;
  }

  const insertAt = current.slice(0, firstIndex).filter((edge) => edge.source !== slug).length;
  remaining.splice(insertAt, 0, ...replacement);
  graph.edges = remaining;
}

module.exports = {
  readGraph,
  writeGraph,
  serialiseGraph,
  removePostFromGraph,
  outgoingEdges,
  upsertNode,
  replaceOutgoingEdges,
};
