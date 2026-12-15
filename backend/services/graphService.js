/**
 * Converts degrees to radians for trigonometric distance math.
 * @param {number} degrees
 * @returns {number}
 */
function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculates straight-line walking distance in meters between two GPS points
 * using the Haversine formula.
 *
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 * @returns {number} Distance rounded to nearest meter
 */
export function calculateDistanceMeters(lat1, lng1, lat2, lng2) {
  const EARTH_RADIUS_METERS = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

/**
 * Builds an undirected weighted adjacency list from campus nodes and edges.
 * Each edge weight defaults to the Haversine distance unless an explicit
 * `distanceMeters` override is supplied in the dataset.
 *
 * @param {Array<Object>} nodes
 * @param {Array<Object>} edges
 * @returns {{ nodeMap: Map<string, Object>, adjacencyList: Map<string, Array<Object>>, weightedEdges: Array<Object> }}
 */
export function buildWeightedGraph(nodes, edges) {
  const nodeMap = new Map();
  const adjacencyList = new Map();

  for (const node of nodes) {
    nodeMap.set(node.id, node);
    adjacencyList.set(node.id, []);
  }

  const weightedEdges = [];

  for (const edge of edges) {
    const fromNode = nodeMap.get(edge.from);
    const toNode = nodeMap.get(edge.to);

    if (!fromNode || !toNode) {
      // Skip malformed edges referencing missing nodes rather than crashing startup.
      continue;
    }

    const weight =
      typeof edge.distanceMeters === 'number' && edge.distanceMeters > 0
        ? Math.round(edge.distanceMeters)
        : calculateDistanceMeters(fromNode.lat, fromNode.lng, toNode.lat, toNode.lng);

    const pathName = edge.pathName || 'Campus Walkway';

    // Walking paths are bidirectional, so add the edge in both directions.
    adjacencyList.get(fromNode.id).push({
      to: toNode.id,
      weight,
      pathName
    });
    adjacencyList.get(toNode.id).push({
      to: fromNode.id,
      weight,
      pathName
    });

    weightedEdges.push({
      from: fromNode.id,
      to: toNode.id,
      fromCoords: [fromNode.lat, fromNode.lng],
      toCoords: [toNode.lat, toNode.lng],
      distanceMeters: weight,
      pathName
    });
  }

  return { nodeMap, adjacencyList, weightedEdges };
}
