import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

function getMarkerStyle(
  nodeId,
  startId,
  destinationId,
  candidateId,
  routeNodeIds,
  category
) {
  if (nodeId === startId) {
    return {
      radius: 10,
      color: '#1D6B4A',
      fillColor: '#2EAA78',
      fillOpacity: 1,
      weight: 3,
      className: 'campus-marker campus-marker-start'
    };
  }
  if (nodeId === destinationId) {
    return {
      radius: 10,
      color: '#A5353E',
      fillColor: '#E15B64',
      fillOpacity: 1,
      weight: 3,
      className: 'campus-marker campus-marker-dest'
    };
  }
  if (nodeId === candidateId) {
    return {
      radius: 10,
      color: '#2A7FA8',
      fillColor: '#54B9E8',
      fillOpacity: 0.96,
      weight: 3,
      className: 'campus-marker campus-marker-candidate'
    };
  }
  if (routeNodeIds.has(nodeId)) {
    return {
      radius: 8,
      color: '#3454A6',
      fillColor: '#5479D8',
      fillOpacity: 0.96,
      weight: 2.5,
      className: 'campus-marker campus-marker-route'
    };
  }
  if (category === 'hostel') {
    return {
      radius: 7,
      color: '#4F5D75',
      fillColor: '#8EADF5',
      fillOpacity: 0.92,
      weight: 2,
      className: 'campus-marker'
    };
  }
  if (category === 'landmark' || category === 'facility') {
    return {
      radius: 7,
      color: '#2C6F91',
      fillColor: '#54B9E8',
      fillOpacity: 0.92,
      weight: 2,
      className: 'campus-marker'
    };
  }
  return {
    radius: 7,
    color: '#1E2B45',
    fillColor: '#5479D8',
    fillOpacity: 0.88,
    weight: 2,
    className: 'campus-marker'
  };
}

/**
 * Computes intermediate polyline coordinates at progress t in [0, 1]
 * so the shortest path draws progressively without changing actual route geometry.
 */
function interpolateRouteCoords(coords, progress) {
  if (coords.length < 2 || progress >= 1) return coords;
  if (progress <= 0) return [coords[0]];

  const segmentLengths = [];
  let totalLength = 0;

  for (let i = 0; i < coords.length - 1; i += 1) {
    const dx = coords[i + 1][0] - coords[i][0];
    const dy = coords[i + 1][1] - coords[i][1];
    const len = Math.hypot(dx, dy);
    segmentLengths.push(len);
    totalLength += len;
  }

  if (totalLength === 0) return coords;

  const targetLength = totalLength * progress;
  const result = [coords[0]];
  let covered = 0;

  for (let i = 0; i < segmentLengths.length; i += 1) {
    const segLen = segmentLengths[i];
    if (covered + segLen <= targetLength) {
      result.push(coords[i + 1]);
      covered += segLen;
    } else {
      const remaining = targetLength - covered;
      const ratio = segLen > 0 ? remaining / segLen : 0;
      const lat = coords[i][0] + (coords[i + 1][0] - coords[i][0]) * ratio;
      const lng = coords[i][1] + (coords[i + 1][1] - coords[i][1]) * ratio;
      result.push([lat, lng]);
      break;
    }
  }

  return result;
}

export function CampusMap({
  campusMeta,
  locations,
  edges,
  startId = '',
  destinationId = '',
  candidateId = '',
  inspectedId = '',
  route = null,
  userGpsCoords = null,
  tappedCoords = null,
  onSelectLocation,
  onMapClick
}) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const layersRef = useRef(null);
  const lastRouteKeyRef = useRef('');
  const onMapClickRef = useRef(onMapClick);
  onMapClickRef.current = onMapClick;
  const [zoomLevel, setZoomLevel] = useState(campusMeta?.defaultZoom || 17);

  // Initialize Leaflet map once with smooth zoom and pan animations.
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const center = campusMeta?.center
      ? [campusMeta.center.lat, campusMeta.center.lng]
      : [17.0906, 82.0682];

    const initialZoom = campusMeta?.defaultZoom || 17;
    const reduceMotion = prefersReducedMotion();

    const map = L.map(mapContainerRef.current, {
      center,
      zoom: initialZoom,
      scrollWheelZoom: true,
      zoomAnimation: !reduceMotion,
      fadeAnimation: !reduceMotion,
      markerZoomAnimation: !reduceMotion,
      zoomSnap: 0.5,
      zoomDelta: 0.5,
      wheelPxPerZoomLevel: 90
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 20
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);

    const handleZoomEnd = () => {
      setZoomLevel(map.getZoom());
    };
    const handleClick = (event) => {
      if (onMapClickRef.current) {
        onMapClickRef.current(event.latlng.lat, event.latlng.lng);
      }
    };

    map.on('zoomend', handleZoomEnd);
    map.on('click', handleClick);

    mapInstanceRef.current = map;
    layersRef.current = layerGroup;

    return () => {
      map.off('zoomend', handleZoomEnd);
      map.off('click', handleClick);
      map.remove();
      mapInstanceRef.current = null;
      layersRef.current = null;
    };
  }, [campusMeta]);

  // Re-draw campus network, markers, and active shortest route whenever state updates.
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = layersRef.current;
    if (!map || !layerGroup) return;

    layerGroup.clearLayers();
    let animationFrameId = null;
    const reduceMotion = prefersReducedMotion();

    // 1. Draw all walkable campus paths subtly in the background.
    for (const edge of edges) {
      L.polyline([edge.fromCoords, edge.toCoords], {
        color: '#68758A',
        weight: 2.5,
        opacity: 0.42,
        dashArray: '5, 6',
        className: 'campus-edge-line'
      })
        .bindTooltip(`${edge.pathName} (${edge.distanceMeters} m)`, {
          sticky: true,
          className: 'campus-tooltip'
        })
        .addTo(layerGroup);
    }

    // 2. Highlight calculated shortest route progressively (only animate when route changes).
    const routeNodeIds = new Set();
    const routeKey = route
      ? `${route.from?.id}-${route.to?.id}-${route.totalDistanceMeters}`
      : '';
    const isNewRoute = Boolean(routeKey && routeKey !== lastRouteKeyRef.current);

    if (!routeKey) {
      lastRouteKeyRef.current = '';
    }

    if (route && Array.isArray(route.path) && route.path.length > 0) {
      const routeCoords = route.path.map((node) => {
        routeNodeIds.add(node.id);
        return [node.lat, node.lng];
      });

      if (routeCoords.length >= 2) {
        const shouldAnimateRoute = isNewRoute && !reduceMotion;

        // Soft outer glow under the active route line.
        const routeGlow = L.polyline(shouldAnimateRoute ? [routeCoords[0]] : routeCoords, {
          color: '#8EADF5',
          weight: 11,
          opacity: 0.55,
          lineCap: 'round',
          lineJoin: 'round'
        }).addTo(layerGroup);

        const routeLine = L.polyline(shouldAnimateRoute ? [routeCoords[0]] : routeCoords, {
          color: '#5479D8',
          weight: 5.5,
          opacity: 0.98,
          lineCap: 'round',
          lineJoin: 'round',
          className: 'campus-active-route'
        }).addTo(layerGroup);

        if (isNewRoute) {
          lastRouteKeyRef.current = routeKey;
          const fullBounds = L.latLngBounds(routeCoords);
          map.fitBounds(fullBounds, {
            padding: [48, 48],
            maxZoom: 18,
            animate: !reduceMotion,
            duration: 0.65
          });
        }

        if (shouldAnimateRoute) {
          const durationMs = 550;
          const startTime = performance.now();

          const stepAnimation = (now) => {
            const elapsed = now - startTime;
            const t = Math.min(1, elapsed / durationMs);
            const eased = 1 - Math.pow(1 - t, 3);
            const partialCoords = interpolateRouteCoords(routeCoords, eased);
            routeGlow.setLatLngs(partialCoords);
            routeLine.setLatLngs(partialCoords);

            if (t < 1) {
              animationFrameId = requestAnimationFrame(stepAnimation);
            }
          };

          animationFrameId = requestAnimationFrame(stepAnimation);
        }
      }
    }

    // 3. Draw clickable markers for searchable buildings & landmarks.
    for (const loc of locations) {
      const isEndpoint =
        loc.id === startId || loc.id === destinationId || loc.id === candidateId;
      const isRouteNode = routeNodeIds.has(loc.id);

      if (isEndpoint) {
        const haloColor =
          loc.id === startId
            ? '#2EAA78'
            : loc.id === destinationId
              ? '#E15B64'
              : '#54B9E8';

        L.circleMarker([loc.lat, loc.lng], {
          radius: 16,
          color: haloColor,
          fillColor: haloColor,
          fillOpacity: 0.22,
          weight: 1.5,
          interactive: false,
          className: 'campus-endpoint-halo'
        }).addTo(layerGroup);
      }

      const style = getMarkerStyle(
        loc.id,
        startId,
        destinationId,
        candidateId,
        routeNodeIds,
        loc.category
      );

      const marker = L.circleMarker([loc.lat, loc.lng], style).addTo(layerGroup);

      const roleTag =
        loc.id === startId
          ? ' [START]'
          : loc.id === destinationId
            ? ' [DEST]'
            : loc.id === candidateId
              ? ' [NEAREST]'
              : '';

      const showPermanentLabel = isEndpoint || isRouteNode || zoomLevel >= 17.5;

      marker.bindTooltip(`${loc.shortName || loc.name}${roleTag}`, {
        direction: 'top',
        offset: [0, -8],
        permanent: showPermanentLabel,
        className: isEndpoint
          ? 'campus-tooltip campus-tooltip-endpoint'
          : 'campus-tooltip'
      });

      marker.bindPopup(
        `<div class="campus-popup"><strong>${loc.name}</strong><div class="campus-popup-cat">${loc.category}</div><p>${loc.description}</p></div>`
      );

      marker.on('mouseover', () => {
        marker.setRadius(style.radius + 2.5);
        marker.setStyle({ weight: style.weight + 1, fillOpacity: 1 });
      });

      marker.on('mouseout', () => {
        marker.setRadius(style.radius);
        marker.setStyle({ weight: style.weight, fillOpacity: style.fillOpacity });
      });

      marker.on('click', (event) => {
        L.DomEvent.stopPropagation(event);
        if (onSelectLocation) {
          onSelectLocation(loc);
        }
      });

      if (loc.id === inspectedId) {
        marker.openPopup();
      }
    }

    // 4. Show tapped approximate map point if user tapped the map on Page 2.
    if (tappedCoords) {
      L.circleMarker([tappedCoords.lat, tappedCoords.lng], {
        radius: 6.5,
        color: '#FFFFFF',
        fillColor: '#54B9E8',
        fillOpacity: 1,
        weight: 2.5
      })
        .bindTooltip('Tapped Map Point', { className: 'campus-tooltip' })
        .addTo(layerGroup);
    }

    // 5. Show user's live GPS dot if they opted into geolocation.
    if (userGpsCoords) {
      L.circleMarker([userGpsCoords.lat, userGpsCoords.lng], {
        radius: 7,
        color: '#FFFFFF',
        fillColor: '#54B9E8',
        fillOpacity: 1,
        weight: 2.5,
        className: 'campus-gps-marker'
      })
        .bindTooltip('Your GPS Position', { className: 'campus-tooltip' })
        .addTo(layerGroup);
    }

    return () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [
    locations,
    edges,
    startId,
    destinationId,
    candidateId,
    inspectedId,
    route,
    userGpsCoords,
    tappedCoords,
    zoomLevel,
    onSelectLocation
  ]);

  return (
    <div className="map-wrapper">
      <div
        ref={mapContainerRef}
        className="leaflet-container-box"
        aria-label="Interactive campus map"
      />
      <div className="map-legend" aria-label="Map legend">
        <span><i className="dot start" /> Start</span>
        <span><i className="dot dest" /> Destination</span>
        <span><i className="dot route" /> Shortest Route</span>
        <span><i className="dot building" /> Academic Block</span>
        <span><i className="dot facility" /> Landmark / Facility</span>
        <span><i className="dot hostel" /> Hostel</span>
      </div>
    </div>
  );
}
