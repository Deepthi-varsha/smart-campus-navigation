import { Router } from 'express';
import { findShortestRoute } from '../services/dijkstraService.js';

/**
 * Registers Version 1 REST API routes for campus data and navigation.
 * Future Version 2 endpoints (e.g. /api/v2/ev) can be mounted alongside this router.
 *
 * @param {ReturnType<import('../services/campusRepository.js').createCampusRepository>} repository
 * @returns {import('express').Router}
 */
export function createCampusRouter(repository) {
  const router = Router();

  router.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'Campus Navigation System API',
      campus: repository.getCampusMeta().name,
      version: '1.0.0'
    });
  });

  // Returns campus metadata, searchable locations, and walkable path segments for map rendering.
  router.get('/campus', (_req, res) => {
    res.json({
      campus: repository.getCampusMeta(),
      locations: repository.getSearchableLocations(),
      nodes: repository.getAllNodes(),
      edges: repository.getWeightedEdges()
    });
  });

  // Search buildings and landmarks by name, category, or facilities.
  router.get('/buildings', (req, res) => {
    const query = typeof req.query.q === 'string' ? req.query.q : '';
    const matches = repository.getSearchableLocations(query);
    res.json({
      query,
      count: matches.length,
      buildings: matches
    });
  });

  // Fetch details for a single building or landmark.
  router.get('/buildings/:id', (req, res) => {
    const location = repository.getLocationById(req.params.id);
    if (!location) {
      return res.status(404).json({
        error: `Building or landmark "${req.params.id}" was not found.`
      });
    }
    return res.json({ building: location });
  });

  // Find the nearest campus building/landmark to a user's GPS coordinates.
  router.get('/nearest', (req, res) => {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);

    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({
        error: 'Valid numeric "lat" and "lng" query parameters are required.'
      });
    }

    const result = repository.findNearestSearchableLocation(lat, lng);
    if (!result) {
      return res.status(404).json({ error: 'No campus locations available.' });
    }

    return res.json(result);
  });

  // Calculate shortest walking route using Dijkstra's algorithm.
  router.get('/route', (req, res) => {
    const from = typeof req.query.from === 'string' ? req.query.from.trim() : '';
    const to = typeof req.query.to === 'string' ? req.query.to.trim() : '';

    const campusMeta = repository.getCampusMeta();
    const result = findShortestRoute(
      repository.getGraph(),
      from,
      to,
      campusMeta.averageWalkingSpeedMps
    );

    if (result.error) {
      return res.status(result.statusCode || 400).json({ error: result.error });
    }

    return res.json(result);
  });

  return router;
}
