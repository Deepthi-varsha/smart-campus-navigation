import test from 'node:test';
import assert from 'node:assert/strict';
import { buildWeightedGraph, calculateDistanceMeters } from '../services/graphService.js';
import { findShortestRoute } from '../services/dijkstraService.js';
import { createCampusRepository } from '../services/campusRepository.js';

test('calculateDistanceMeters computes accurate distance for same point and distinct points', () => {
  assert.equal(calculateDistanceMeters(17.09, 82.06, 17.09, 82.06), 0);
  const dist = calculateDistanceMeters(17.0888, 82.0678, 17.0911, 82.0683);
  assert.ok(dist > 200 && dist < 350, `Expected ~260m, got ${dist}`);
});

test('findShortestRoute chooses shorter multi-hop path over longer direct edge', () => {
  const nodes = [
    { id: 'A', name: 'Start A', shortName: 'A', category: 'building', lat: 17.09, lng: 82.06 },
    { id: 'B', name: 'Mid B', shortName: 'B', category: 'landmark', lat: 17.0905, lng: 82.0605 },
    { id: 'C', name: 'End C', shortName: 'C', category: 'building', lat: 17.091, lng: 82.061 }
  ];
  const edges = [
    { from: 'A', to: 'C', distanceMeters: 500, pathName: 'Long Direct Road' },
    { from: 'A', to: 'B', distanceMeters: 120, pathName: 'Shortcut 1' },
    { from: 'B', to: 'C', distanceMeters: 130, pathName: 'Shortcut 2' }
  ];

  const graph = buildWeightedGraph(nodes, edges);
  const route = findShortestRoute(graph, 'A', 'C');

  assert.equal(route.totalDistanceMeters, 250);
  assert.deepEqual(
    route.path.map((n) => n.id),
    ['A', 'B', 'C']
  );
  assert.deepEqual(
    route.intermediateLandmarks.map((n) => n.id),
    ['B']
  );
  assert.equal(route.steps.length, 2);
  assert.equal(route.steps[0].remainingDistanceMeters, 130);
  assert.equal(route.steps[1].remainingDistanceMeters, 0);
});

test('findShortestRoute handles same start and end, unknown node, and disconnected node', () => {
  const nodes = [
    { id: 'A', name: 'A', category: 'building', lat: 17.09, lng: 82.06 },
    { id: 'B', name: 'B', category: 'building', lat: 17.091, lng: 82.061 },
    { id: 'ISOLATED', name: 'Isolated', category: 'building', lat: 17.092, lng: 82.062 }
  ];
  const edges = [{ from: 'A', to: 'B', distanceMeters: 100 }];
  const graph = buildWeightedGraph(nodes, edges);

  const same = findShortestRoute(graph, 'A', 'A');
  assert.equal(same.totalDistanceMeters, 0);
  assert.equal(same.estimatedWalkingMinutes, 0);

  const missing = findShortestRoute(graph, 'A', 'UNKNOWN');
  assert.equal(missing.statusCode, 404);
  assert.ok(missing.error);

  const unreachable = findShortestRoute(graph, 'A', 'ISOLATED');
  assert.equal(unreachable.statusCode, 404);
  assert.ok(unreachable.error);
});

test('campusData.json graph connects Main Gate to all searchable locations', () => {
  const repo = createCampusRepository();
  const graph = repo.getGraph();
  const locations = repo.getSearchableLocations();

  assert.ok(locations.length >= 12, 'Expected campus locations to be loaded');

  for (const loc of locations) {
    const route = findShortestRoute(graph, 'main-gate', loc.id);
    assert.ok(
      !route.error,
      `Expected valid path from main-gate to ${loc.id}, got error: ${route.error}`
    );
  }
});
