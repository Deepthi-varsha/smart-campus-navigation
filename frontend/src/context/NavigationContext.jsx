import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchCampusData,
  fetchNearestLocation,
  fetchShortestRoute
} from '../services/api.js';

const NavigationContext = createContext(null);
const MAX_CAMPUS_GPS_DISTANCE_METERS = 1000;

export function NavigationProvider({ children }) {
  const [campusMeta, setCampusMeta] = useState(null);
  const [locations, setLocations] = useState([]);
  const [edges, setEdges] = useState([]);
  const [loadingCampus, setLoadingCampus] = useState(true);
  const [campusError, setCampusError] = useState('');

  // Confirmed selections (using stable campus node IDs)
  const [startId, setStartId] = useState('');
  const [destinationId, setDestinationId] = useState('');
  const [inspectedLocation, setInspectedLocation] = useState(null);
  const [recentLocations, setRecentLocations] = useState([]);

  // Pending candidate for GPS / Map tap confirmation on Page 2
  const [pendingStartCandidate, setPendingStartCandidate] = useState(null);
  const [tappedMapCoords, setTappedMapCoords] = useState(null);

  // Route & GPS state
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState('');
  const [isSwapping, setIsSwapping] = useState(false);

  const [userGpsCoords, setUserGpsCoords] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsError, setGpsError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoadingCampus(true);
      setCampusError('');
      try {
        const data = await fetchCampusData();
        if (!cancelled) {
          setCampusMeta(data.campus);
          setLocations(data.locations || []);
          setEdges(data.edges || []);
        }
      } catch (err) {
        if (!cancelled) {
          setCampusError(
            err.message ||
              'Failed to load campus data. Make sure the backend server is running on port 5000.'
          );
        }
      } finally {
        if (!cancelled) setLoadingCampus(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Confirm a starting location (from Search or confirming GPS / Map candidate)
  const confirmStartLocation = useCallback(
    (locationOrId) => {
      const id = typeof locationOrId === 'string' ? locationOrId : locationOrId?.id || '';
      if (!id) {
        setStartId('');
        return;
      }

      setStartId(id);
      setPendingStartCandidate(null);
      setRoute(null);
      setRouteError('');

      const selectedLocation =
        typeof locationOrId === 'object' && locationOrId !== null
          ? locationOrId
          : locations.find((location) => location.id === id);
      if (selectedLocation) {
        setInspectedLocation(selectedLocation);
        setRecentLocations((current) => [
          selectedLocation,
          ...current.filter((location) => location.id !== selectedLocation.id)
        ].slice(0, 5));
      }

      // If previous destination matches newly chosen start, clear destination to avoid identical pair
      if (destinationId === id) {
        setDestinationId('');
      }
    },
    [destinationId, locations]
  );

  // Propose a starting candidate on Page 2 from clicking a marker directly on the map
  const proposeStartFromMarker = useCallback((location) => {
    if (!location) return;
    setTappedMapCoords(null);
    setPendingStartCandidate({
      location,
      distanceMeters: 0,
      source: 'marker'
    });
  }, []);

  // Propose nearest campus landmark when user taps anywhere on the map on Page 2
  const proposeStartFromMapTap = useCallback(async (lat, lng) => {
    setTappedMapCoords({ lat, lng });
    try {
      const nearest = await fetchNearestLocation(lat, lng);
      if (nearest?.location) {
        setPendingStartCandidate({
          location: nearest.location,
          distanceMeters: nearest.distanceMeters,
          source: 'map'
        });
      }
    } catch (err) {
      setGpsError(true);
      setGpsStatus(err.message || 'Could not match tapped point to a campus landmark.');
    }
  }, []);

  // Option 1: Request browser GPS only when user explicitly clicks the button
  const detectCurrentLocationGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError(true);
      setGpsStatus(
        'Geolocation is not supported by your browser. Please search or select your location on the map.'
      );
      return;
    }

    setGpsLoading(true);
    setGpsError(false);
    setGpsStatus('Requesting GPS permission and detecting your coordinates...');

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;
        setUserGpsCoords({ lat: latitude, lng: longitude });
        try {
          const nearest = await fetchNearestLocation(latitude, longitude);
          if (!nearest?.location) {
            setGpsError(true);
            setGpsStatus('Unable to match GPS coordinates to a campus location. Please select manually.');
            return;
          }

          if (nearest.distanceMeters > MAX_CAMPUS_GPS_DISTANCE_METERS) {
            setPendingStartCandidate(null);
            setGpsError(true);
            setGpsStatus(
              `Your GPS location is ~${nearest.distanceMeters} m outside the campus (${nearest.location.shortName || nearest.location.name} is nearest). Please choose your starting building manually below.`
            );
            return;
          }

          setPendingStartCandidate({
            location: nearest.location,
            distanceMeters: nearest.distanceMeters,
            source: 'gps'
          });
          setGpsError(false);
          setGpsStatus(
            `Detected near ${nearest.location.shortName || nearest.location.name} (${nearest.distanceMeters} m away). Please confirm below.`
          );
        } catch (err) {
          setGpsError(true);
          setGpsStatus(
            err.message || 'Could not match GPS coordinates. Please select your location manually.'
          );
        } finally {
          setGpsLoading(false);
        }
      },
      (error) => {
        setGpsLoading(false);
        setGpsError(true);
        if (error.code === error.PERMISSION_DENIED) {
          setGpsStatus(
            'GPS permission was denied. Please search for your building or tap it on the map.'
          );
        } else if (error.code === error.TIMEOUT) {
          setGpsStatus(
            'GPS request timed out. Please try again or select your location manually.'
          );
        } else {
          setGpsStatus(
            'GPS position is unavailable. Please search for your building or select it on the map.'
          );
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, []);

  // Select destination on Page 3 (prevents selecting the same node as Start)
  const selectDestinationLocation = useCallback(
    (locationOrId) => {
      const id = typeof locationOrId === 'string' ? locationOrId : locationOrId?.id || '';
      if (!id) {
        setDestinationId('');
        setRoute(null);
        setRouteError('');
        return true;
      }

      const locObj =
        typeof locationOrId === 'object' && locationOrId !== null
          ? locationOrId
          : locations.find((l) => l.id === id) || null;

      if (locObj) setInspectedLocation(locObj);

      if (startId && id === startId) {
        setRoute(null);
        setRouteError(
          'Destination cannot be the same as your current location. Please select a different destination.'
        );
        return false;
      }

      setDestinationId(id);
      setRoute(null);
      setRouteError('');
      return true;
    },
    [locations, startId]
  );

  const inspectMarkerLocation = useCallback((location) => {
    if (!location) return;
    setInspectedLocation(location);
    proposeStartFromMarker(location);
  }, [proposeStartFromMarker]);

  const swapLocations = useCallback(() => {
    if (!startId && !destinationId) return;
    setStartId(destinationId);
    setDestinationId(startId);
    setRoute(null);
    setRouteError('');
    setIsSwapping(true);
    window.setTimeout(() => setIsSwapping(false), 320);
  }, [startId, destinationId]);

  const selectStartLocation = confirmStartLocation;
  const useMyGps = detectCurrentLocationGps;
  const cancelStartCandidate = useCallback(() => {
    setPendingStartCandidate(null);
  }, []);

  // Validate and calculate shortest route via existing backend Dijkstra endpoint
  const calculateRoute = useCallback(async () => {
    if (!startId) {
      setRoute(null);
      setRouteError('Please select a starting location first.');
      return;
    }
    if (!destinationId) {
      setRoute(null);
      setRouteError('Please select a destination before calculating a route.');
      return;
    }
    if (startId === destinationId) {
      setRoute(null);
      setRouteError(
        'Starting location and destination cannot be the same. Please choose a different destination.'
      );
      return;
    }

    setRouteLoading(true);
    setRouteError('');
    try {
      const routeData = await fetchShortestRoute(startId, destinationId);
      setRoute(routeData);
    } catch (err) {
      setRoute(null);
      setRouteError(err.message || 'Unable to calculate shortest route.');
    } finally {
      setRouteLoading(false);
    }
  }, [startId, destinationId]);

  const startLocation = locations.find((loc) => loc.id === startId) || null;
  const destinationLocation = locations.find((loc) => loc.id === destinationId) || null;

  return (
    <NavigationContext.Provider
      value={{
        campusMeta,
        locations,
        edges,
        loadingCampus,
        campusError,
        startId,
        destinationId,
        startLocation,
        destinationLocation,
        inspectedLocation,
        recentLocations,
        pendingStartCandidate,
        tappedMapCoords,
        route,
        routeLoading,
        routeError,
        userGpsCoords,
        gpsLoading,
        isSwapping,
        gpsStatus,
        gpsError,
        setInspectedLocation,
        confirmStartLocation,
        cancelStartCandidate,
        selectStartLocation,
        useMyGps,
        proposeStartFromMarker,
        proposeStartFromMapTap,
        detectCurrentLocationGps,
        inspectMarkerLocation,
        swapLocations,
        selectDestinationLocation,
        calculateRoute
      }}
    >
      {children}
    </NavigationContext.Provider>
  );
}

export function useNavigation() {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used inside a NavigationProvider.');
  }
  return ctx;
}
