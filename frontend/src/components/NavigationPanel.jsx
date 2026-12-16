import { useEffect, useState } from 'react';

function formatDistance(meters) {
  if (meters >= 1000) {
    return `${(meters / 1000).toFixed(2)} km (${meters} m)`;
  }
  return `${meters} m`;
}

function calculateStraightLineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function NavigationPanel({
  startLocation,
  destinationLocation,
  onOpenStartSearch,
  onOpenDestinationSearch,
  onClearStart,
  onClearDestination,
  onSwap,
  isSwapping,
  onFindRoute,
  onUseGpsStart,
  gpsStatus,
  gpsError,
  gpsLoading,
  pendingStartCandidate,
  onConfirmStartCandidate,
  onCancelStartCandidate,
  userGpsCoords,
  route,
  routeLoading,
  routeError
}) {
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  useEffect(() => {
    setActiveStepIndex(0);
  }, [route]);

  const liveRemainingMeters =
    userGpsCoords && route?.to
      ? calculateStraightLineMeters(
          userGpsCoords.lat,
          userGpsCoords.lng,
          route.to.lat,
          route.to.lng
        )
      : null;

  return (
    <div className="nav-stack">
      {/* Starting Location Section */}
      <section className={`card picker-card ${isSwapping ? 'swap-pulse' : ''}`}>
        <div className="label-with-action">
          <span className="field-label">Starting Location</span>
          <button
            type="button"
            className="link-btn gps-btn"
            onClick={onUseGpsStart}
          >
            {gpsLoading ? 'Detecting…' : 'Use My Location'}
          </button>
        </div>

        <div className="picker-row">
          <button
            type="button"
            className={`location-picker-btn ${startLocation ? 'has-value start-selected' : ''}`}
            onClick={onOpenStartSearch}
            aria-label="Search and select starting location"
          >
            <span className="picker-dot start" aria-hidden="true" />
            <span className="picker-text">
              {startLocation ? (
                <>
                  <strong>{startLocation.name}</strong>
                  <span className="picker-category">{startLocation.category}</span>
                </>
              ) : (
                <span className="picker-placeholder">
                  Select your current location
                </span>
              )}
            </span>
            <span className="picker-chevron" aria-hidden="true">Search</span>
          </button>

          {startLocation && (
            <button
              type="button"
              className="ghost-btn clear-picker-btn"
              onClick={onClearStart}
              aria-label="Clear starting location"
              title="Clear starting location"
            >
              &times;
            </button>
          )}
        </div>

        {gpsStatus && (
          <p className={`hint-text ${gpsError ? 'gps-error-text' : 'gps-status'}`}>
            {gpsStatus}
          </p>
        )}

        {pendingStartCandidate && (
          <div className="start-confirm-card" role="alertdialog" aria-label="Confirm detected starting location">
            <div>
              <span className="confirm-label">Detected starting location</span>
              <strong>{pendingStartCandidate.location.name}</strong>
              {pendingStartCandidate.distanceMeters > 0 && (
                <span className="confirm-distance">
                  About {pendingStartCandidate.distanceMeters} m from this location
                </span>
              )}
            </div>
            <div className="confirm-actions">
              <button
                type="button"
                className="ghost-btn small-btn"
                onClick={onCancelStartCandidate}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-btn small-btn"
                onClick={() => onConfirmStartCandidate(pendingStartCandidate.location)}
              >
                Confirm
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Swap Button */}
      <div className="swap-row centered">
        <button
          type="button"
          className={`ghost-btn small-btn swap-btn ${isSwapping ? 'is-swapping' : ''}`}
          onClick={onSwap}
          disabled={!startLocation && !destinationLocation}
        >
          <span className="swap-icon" aria-hidden="true">&#8645;</span> Swap Start &amp; Destination
        </button>
      </div>

      {/* Destination Section */}
      <section className={`card picker-card ${isSwapping ? 'swap-pulse' : ''}`}>
        <div className="label-with-action">
          <span className="field-label">Destination</span>
          <span className="hint-badge">Buildings, Hostels, Library, Canteen</span>
        </div>

        <div className="picker-row">
          <button
            type="button"
            className={`location-picker-btn ${destinationLocation ? 'has-value dest-selected' : ''}`}
            onClick={onOpenDestinationSearch}
            aria-label="Search and select destination"
          >
            <span className="picker-dot dest" aria-hidden="true" />
            <span className="picker-text">
              {destinationLocation ? (
                <>
                  <strong>{destinationLocation.name}</strong>
                  <span className="picker-category">{destinationLocation.category}</span>
                </>
              ) : (
                <span className="picker-placeholder">
                  Search destination building or landmark...
                </span>
              )}
            </span>
            <span className="picker-chevron" aria-hidden="true">Search</span>
          </button>

          {destinationLocation && (
            <button
              type="button"
              className="ghost-btn clear-picker-btn"
              onClick={onClearDestination}
              aria-label="Clear destination"
              title="Clear destination"
            >
              &times;
            </button>
          )}
        </div>
      </section>

      {/* Find Shortest Route Action & Results */}
      <section className="card nav-card">
        <button
          type="button"
          className="primary-btn full-width route-action-btn"
          onClick={onFindRoute}
          disabled={routeLoading}
        >
          {routeLoading ? (
            <span className="btn-loading-content">
              <span className="spinner" aria-hidden="true" />
              Calculating Shortest Route...
            </span>
          ) : (
            'Find Shortest Route'
          )}
        </button>

        {routeLoading && (
          <div className="route-loading-bar" aria-hidden="true">
            <div className="route-loading-progress" />
          </div>
        )}

        {routeError && (
          <div className="error-box" role="alert">
            {routeError}
          </div>
        )}

        {route && !routeError && (
          <div
            key={`${route.from.id}-${route.to.id}-${route.totalDistanceMeters}`}
            className="route-summary route-summary-enter"
            aria-live="polite"
          >
            <div className="route-endpoints">
              <div className="endpoint-chip start-chip">
                <span className="endpoint-label">From</span>
                <strong>{route.from.shortName || route.from.name}</strong>
              </div>
              <span className="arrow" aria-hidden="true">&rarr;</span>
              <div className="endpoint-chip dest-chip">
                <span className="endpoint-label">To</span>
                <strong>{route.to.shortName || route.to.name}</strong>
              </div>
            </div>

            <div className="metrics-grid">
              <div className="metric-box distance-box">
                <span className="metric-label">Total Walking Distance</span>
                <span className="metric-value">
                  {formatDistance(route.totalDistanceMeters)}
                </span>
              </div>
              <div className="metric-box time-box">
                <span className="metric-label">Est. Walking Time</span>
                <span className="metric-value">
                  {route.estimatedWalkingMinutes === 0
                    ? 'Arrived (0 min)'
                    : `${route.estimatedWalkingMinutes} min`}
                </span>
              </div>
            </div>

            {liveRemainingMeters !== null && (
              <div className="live-remaining-box">
                Live GPS distance to destination:{' '}
                <strong>{formatDistance(liveRemainingMeters)}</strong>
              </div>
            )}

            <div className="landmarks-section">
              <h3>Intermediate Landmarks</h3>
              {route.intermediateLandmarks && route.intermediateLandmarks.length > 0 ? (
                <ul className="landmark-list">
                  {route.intermediateLandmarks.map((lm) => (
                    <li key={lm.id} className="landmark-pill">
                      {lm.shortName || lm.name}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="hint-text">Direct path with no intermediate landmarks.</p>
              )}
            </div>

            {route.steps && route.steps.length > 0 && (
              <div className="steps-section">
                <div className="steps-header">
                  <h3>Step-by-Step Walking Path</h3>
                  <div className="step-controls">
                    <button
                      type="button"
                      className="ghost-btn tiny-btn"
                      onClick={() => setActiveStepIndex((prev) => Math.max(0, prev - 1))}
                      disabled={activeStepIndex === 0}
                      aria-label="Previous walking step"
                    >
                      Prev
                    </button>
                    <button
                      type="button"
                      className="ghost-btn tiny-btn"
                      onClick={() =>
                        setActiveStepIndex((prev) =>
                          Math.min(route.steps.length - 1, prev + 1)
                        )
                      }
                      disabled={activeStepIndex >= route.steps.length - 1}
                      aria-label="Next walking step"
                    >
                      Next
                    </button>
                  </div>
                </div>

                <ol className="timeline-steps-list">
                  {route.steps.map((step, index) => {
                    const status =
                      index < activeStepIndex
                        ? 'completed'
                        : index === activeStepIndex
                          ? 'current'
                          : 'upcoming';

                    return (
                      <li
                        key={step.stepNumber}
                        className={`timeline-step step-${status}`}
                      >
                        <button
                          type="button"
                          className="timeline-step-trigger"
                          onClick={() => setActiveStepIndex(index)}
                          aria-current={status === 'current' ? 'step' : undefined}
                        >
                          <span className="timeline-rail" aria-hidden="true">
                            <span className="timeline-node">
                              {status === 'completed' ? '✓' : step.stepNumber}
                            </span>
                            <span className="timeline-dots" />
                          </span>
                          <span className="timeline-content">
                            <span className="step-main-row">
                              <span className="step-main">
                                Walk to <strong>{step.toName}</strong>
                              </span>
                              {status === 'current' && (
                                <span className="step-status-tag">Current</span>
                              )}
                              {status === 'completed' && (
                                <span className="step-status-tag done">Done</span>
                              )}
                            </span>
                            <span className="step-meta">
                              {step.distanceMeters} m &bull; Via {step.pathName} &bull;{' '}
                              {step.remainingDistanceMeters} m remaining
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}

                  <li className="timeline-step timeline-destination-end">
                    <div className="timeline-step-static">
                      <span className="timeline-rail" aria-hidden="true">
                        <span className="timeline-node dest-pin">&#9679;</span>
                      </span>
                      <span className="timeline-content">
                        <span className="step-main">
                          <strong>{route.to.name}</strong>
                        </span>
                        <span className="step-meta">
                          Arrive at destination ({formatDistance(route.totalDistanceMeters)} total)
                        </span>
                      </span>
                    </div>
                  </li>
                </ol>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
