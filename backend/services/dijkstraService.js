/**
 * Computes the shortest walking path between `startId` and `endId`
 * using Dijkstra's algorithm on a non-negative weighted graph.
 *
 * @param {{ nodeMap: Map<string, Object>, adjacencyList: Map<string, Array<Object>> }} graph
 * @param {string} startId
 * @param {string} endId
 * @param {number} [walkingSpeedMps=1.35] Average campus walking speed (~4.86 km/h)
 * @returns {Object} Route result or `{ error, statusCode }` when invalid/unreachable
 */
export function findShortestRoute(graph, startId, endId, walkingSpeedMps = 1.35) {
  const { nodeMap, adjacencyList } = graph;

  if (!startId || !endId) {
    return {
      statusCode: 400,
      error: 'Both starting location (from) and destination (to) are required.'
    };
  }

  const startNode = nodeMap.get(startId);
  const endNode = nodeMap.get(endId);

  if (!startNode) {
    return {
      statusCode: 404,
      error: `Starting location "${startId}" was not found on the campus map.`
    };
  }

  if (!endNode) {
    return {
      statusCode: 404,
      error: `Destination "${endId}" was not found on the campus map.`
    };
  }

  // Edge case: user selected the same start and destination.
  if (startId === endId) {
    return {
      from: startNode,
      to: endNode,
      path: [startNode],
      intermediateLandmarks: [],
      steps: [],
      totalDistanceMeters: 0,
      estimatedWalkingMinutes: 0
    };
  }

  // 1. Initialize Dijkstra tables.
  const distances = new Map();
  const previousNode = new Map();
  const previousEdge = new Map();
  const unvisited = new Set();

  for (const nodeId of nodeMap.keys()) {
    distances.set(nodeId, Infinity);
    previousNode.set(nodeId, null);
    previousEdge.set(nodeId, null);
    unvisited.add(nodeId);
  }
  distances.set(startId, 0);

  // 2. Main Dijkstra loop: pick the unvisited node with the smallest known distance.
  while (unvisited.size > 0) {
    let currentId = null;
    let smallestDistance = Infinity;

    for (const candidateId of unvisited) {
      const dist = distances.get(candidateId);
      if (dist < smallestDistance) {
        smallestDistance = dist;
        currentId = candidateId;
      }
    }

    // Remaining nodes are unreachable, or we've reached our destination cleanly.
    if (currentId === null || smallestDistance === Infinity || currentId === endId) {
      break;
    }

    unvisited.delete(currentId);

    // 3. Relax edges to each unvisited neighbor.
    const neighbors = adjacencyList.get(currentId) || [];
    for (const neighbor of neighbors) {
      if (!unvisited.has(neighbor.to)) continue;

      const candidateDistance = smallestDistance + neighbor.weight;
      if (candidateDistance < distances.get(neighbor.to)) {
        distances.set(neighbor.to, candidateDistance);
        previousNode.set(neighbor.to, currentId);
        previousEdge.set(neighbor.to, neighbor);
      }
    }
  }

  const totalDistanceMeters = distances.get(endId);

  if (totalDistanceMeters === Infinity) {
    return {
      statusCode: 404,
      error: `No walkable path connects "${startNode.name}" to "${endNode.name}".`
    };
  }

  // 4. Reconstruct path from destination back to start.
  const pathNodes = [];
  const edgeSegments = [];
  let cursor = endId;

  while (cursor !== null) {
    pathNodes.unshift(nodeMap.get(cursor));
    const edgeUsed = previousEdge.get(cursor);
    const parentId = previousNode.get(cursor);
    if (edgeUsed && parentId) {
      edgeSegments.unshift({
        from: nodeMap.get(parentId),
        to: nodeMap.get(cursor),
        pathName: edgeUsed.pathName,
        distanceMeters: edgeUsed.weight
      });
    }
    cursor = parentId;
  }

  // Build step-by-step directions including remaining distance after each step.
  let remainingDistance = totalDistanceMeters;
  const steps = edgeSegments.map((segment, index) => {
    remainingDistance = Math.max(0, remainingDistance - segment.distanceMeters);
    return {
      stepNumber: index + 1,
      fromName: segment.from.shortName || segment.from.name,
      toName: segment.to.shortName || segment.to.name,
      toId: segment.to.id,
      pathName: segment.pathName,
      distanceMeters: segment.distanceMeters,
      remainingDistanceMeters: remainingDistance
    };
  });

  // Intermediate landmarks exclude start, end, and internal routing-only junctions unless notable.
  const intermediateLandmarks = pathNodes
    .slice(1, -1)
    .filter((node) => node.category !== 'junction');

  const estimatedWalkingMinutes = Math.max(
    1,
    Math.ceil(totalDistanceMeters / (walkingSpeedMps * 60))
  );

  return {
    from: startNode,
    to: endNode,
    path: pathNodes,
    intermediateLandmarks,
    steps,
    totalDistanceMeters,
    estimatedWalkingMinutes
  };
}
