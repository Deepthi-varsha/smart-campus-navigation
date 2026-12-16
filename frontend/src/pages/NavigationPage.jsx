import { useNavigate } from 'react-router-dom';
import { useNavigation } from '../context/NavigationContext.jsx';
import { DestinationInfo } from '../components/DestinationInfo.jsx';
import { NavigationPanel } from '../components/NavigationPanel.jsx';
import { CampusMap } from '../components/CampusMap.jsx';

export function NavigationPage() {
  const navigate = useNavigate();
  const {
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
    route,
    routeLoading,
    routeError,
    userGpsCoords,
    gpsStatus,
    gpsError,
    gpsLoading,
    isSwapping,
    pendingStartCandidate,
    tappedMapCoords,
    confirmStartLocation,
    cancelStartCandidate,
    selectStartLocation,
    selectDestinationLocation,
    inspectMarkerLocation,
    proposeStartFromMapTap,
    calculateRoute,
    swapLocations,
    useMyGps
  } = useNavigation();

  return (
    <div className="app-shell page-transition">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="ghost-btn small-btn"
            onClick={() => navigate('/')}
          >
            &larr; Back
          </button>
          <div>
            <h1>Campus Navigator</h1>
            <p className="topbar-sub">
              {campusMeta ? campusMeta.name : 'Aditya University, Surampalem'}
            </p>
          </div>
        </div>
      </header>

      {campusError ? (
        <div className="page-error">
          <h2>Connection Error</h2>
          <p>{campusError}</p>
        </div>
      ) : loadingCampus ? (
        <div className="page-loading">Loading campus map and buildings...</div>
      ) : (
        <div className="workspace-grid">
          <aside className="sidebar" aria-label="Navigation controls">
            <NavigationPanel
              startLocation={startLocation}
              destinationLocation={destinationLocation}
              onOpenStartSearch={() => navigate('/search?target=start')}
              onOpenDestinationSearch={() => navigate('/search?target=destination')}
              onClearStart={() => selectStartLocation('')}
              onClearDestination={() => selectDestinationLocation('')}
              onSwap={swapLocations}
              isSwapping={isSwapping}
              onFindRoute={() => calculateRoute()}
              onUseGpsStart={useMyGps}
              gpsStatus={gpsStatus}
              gpsError={gpsError}
              gpsLoading={gpsLoading}
              pendingStartCandidate={pendingStartCandidate}
              onConfirmStartCandidate={confirmStartLocation}
              onCancelStartCandidate={cancelStartCandidate}
              userGpsCoords={userGpsCoords}
              route={route}
              routeLoading={routeLoading}
              routeError={routeError}
            />

            <DestinationInfo
              location={inspectedLocation}
              onSetAsStart={(id) => selectStartLocation(id)}
              onSetAsDestination={(id) => selectDestinationLocation(id)}
            />
          </aside>

          <section className="map-section" aria-label="Campus Map">
            <CampusMap
              campusMeta={campusMeta}
              locations={locations}
              edges={edges}
              startId={startId}
              destinationId={destinationId}
              candidateId={pendingStartCandidate?.location?.id}
              inspectedId={inspectedLocation?.id}
              route={route}
              userGpsCoords={userGpsCoords}
              tappedCoords={tappedMapCoords}
              onSelectLocation={inspectMarkerLocation}
              onMapClick={proposeStartFromMapTap}
            />
          </section>
        </div>
      )}
    </div>
  );
}
