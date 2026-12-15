import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWeightedGraph, calculateDistanceMeters } from './graphService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DATA_PATH = path.resolve(__dirname, '../data/campusData.json');

/**
 * Data access layer for campus buildings, landmarks, and walkable paths.
 * Keeping file reads isolated here makes it easy to swap in MongoDB later
 * without changing route handlers or Dijkstra logic.
 */
export function createCampusRepository(dataFilePath = DEFAULT_DATA_PATH) {
  const raw = fs.readFileSync(dataFilePath, 'utf-8');
  const parsed = JSON.parse(raw);

  const campusMeta = parsed.campus;
  const nodes = parsed.nodes || [];
  const rawEdges = parsed.edges || [];
  const graph = buildWeightedGraph(nodes, rawEdges);

  return {
    getCampusMeta() {
      return campusMeta;
    },

    getAllNodes() {
      return nodes;
    },

    getSearchableLocations(query = '') {
      const normalized = query.trim().toLowerCase();
      const searchable = nodes.filter((node) => node.isSearchable !== false);

      if (!normalized) {
        return searchable;
      }

      return searchable.filter((node) => {
        const haystack = [
          node.name,
          node.shortName,
          node.category,
          node.description,
          ...(node.facilities || [])
        ]
          .join(' ')
          .toLowerCase();

        return haystack.includes(normalized);
      });
    },

    getLocationById(id) {
      if (!id) return null;
      return graph.nodeMap.get(id) || null;
    },

    getWeightedEdges() {
      return graph.weightedEdges;
    },

    getGraph() {
      return graph;
    },

    findNearestSearchableLocation(lat, lng) {
      const searchable = nodes.filter((node) => node.isSearchable !== false);
      let nearest = null;
      let minDistance = Infinity;

      for (const node of searchable) {
        const dist = calculateDistanceMeters(lat, lng, node.lat, node.lng);
        if (dist < minDistance) {
          minDistance = dist;
          nearest = node;
        }
      }

      if (!nearest) return null;

      return {
        location: nearest,
        distanceMeters: minDistance
      };
    }
  };
}
