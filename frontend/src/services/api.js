const API_BASE_URL = import.meta.env.VITE_API_URL || '';

async function requestJson(url) {
  const response = await fetch(`${API_BASE_URL}${url}`);
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data;
}

export function fetchCampusData() {
  return requestJson('/api/campus');
}

export function searchBuildings(query) {
  const encoded = encodeURIComponent(query);
  return requestJson(`/api/buildings?q=${encoded}`);
}

export function fetchShortestRoute(fromId, toId) {
  const from = encodeURIComponent(fromId);
  const to = encodeURIComponent(toId);
  return requestJson(`/api/route?from=${from}&to=${to}`);
}

export function fetchNearestLocation(lat, lng) {
  return requestJson(`/api/nearest?lat=${lat}&lng=${lng}`);
}
