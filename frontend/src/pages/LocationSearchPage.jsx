import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useNavigation } from '../context/NavigationContext.jsx';
import { SearchBar } from '../components/SearchBar.jsx';

const CATEGORY_FILTERS = [
  { id: 'all', label: 'All Places' },
  { id: 'building', label: 'Buildings' },
  { id: 'facility', label: 'Libraries & Halls' },
  { id: 'landmark', label: 'Canteen & Landmarks' },
  { id: 'hostel', label: 'Hostels' }
];

function formatCategoryLabel(category) {
  if (!category) return 'Location';
  return category.charAt(0).toUpperCase() + category.slice(1);
}

export function LocationSearchPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const target = searchParams.get('target') === 'start' ? 'start' : 'destination';

  const {
    locations,
    startId,
    destinationId,
    startLocation,
    destinationLocation,
    recentLocations,
    loadingCampus,
    campusError,
    selectStartLocation,
    selectDestinationLocation,
    useMyGps,
    gpsStatus,
    gpsError,
    gpsLoading,
    pendingStartCandidate,
    confirmStartLocation,
    cancelStartCandidate
  } = useNavigation();

  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [apiMatchedLocations, setApiMatchedLocations] = useState(locations);

  const handleResultsChange = useCallback((results) => {
    setApiMatchedLocations(results);
  }, []);

  const filteredLocations = useMemo(() => {
    const base = query.trim() ? apiMatchedLocations : locations;
    if (activeCategory === 'all') return base;
    return base.filter((loc) => loc.category === activeCategory);
  }, [query, apiMatchedLocations, locations, activeCategory]);

  const currentSelectedId = target === 'start' ? startId : destinationId;
  const otherEndpoint = target === 'start' ? destinationLocation : startLocation;

  function handleSelectLocation(loc) {
    if (target === 'start') {
      selectStartLocation(loc);
    } else {
      selectDestinationLocation(loc);
    }
    navigate('/navigate');
  }

  function handleSubmitFirst() {
    if (filteredLocations.length > 0) {
      handleSelectLocation(filteredLocations[0]);
    }
  }

  return (
    <div className="search-page page-transition">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="ghost-btn small-btn"
            onClick={() => navigate('/navigate')}
          >
            &larr; Back to Map
          </button>
          <div>
            <h1>
              {target === 'start'
                ? 'Select Starting Location'
                : 'Select Destination'}
            </h1>
            <p className="topbar-sub">
              {otherEndpoint
                ? target === 'start'
                  ? `Destination currently set: ${otherEndpoint.shortName || otherEndpoint.name}`
                  : `Starting currently set: ${otherEndpoint.shortName || otherEndpoint.name}`
                : 'Aditya University, Surampalem'}
            </p>
          </div>
        </div>
        <span className={`target-mode-pill ${target}`}>
          {target === 'start' ? 'Start Point' : 'Destination'}
        </span>
      </header>

      <main className="search-page-body">
        {campusError ? (
          <div className="error-box">{campusError}</div>
        ) : loadingCampus ? (
          <div className="page-loading">Loading campus locations...</div>
        ) : (
          <div className="search-page-container">
            <section className="card search-hero-card">
              <SearchBar
                locations={locations}
                query={query}
                onQueryChange={setQuery}
                onResultsChange={handleResultsChange}
                onSubmitFirst={handleSubmitFirst}
                autoFocus
                label={
                  target === 'start'
                    ? 'Search your starting building or landmark'
                    : 'Search destination building, hostel, library, or canteen'
                }
                placeholder="Select your current location"
              />

              {target === 'start' && (
                <div className="gps-inline-bar">
                  <button
                    type="button"
                    className="link-btn gps-btn"
                    onClick={() => {
                      useMyGps();
                    }}
                  >
                    {gpsLoading ? 'Detecting…' : 'Use My Location'}
                  </button>
                  {gpsStatus && (
                    <p className={`hint-text ${gpsError ? 'gps-error-text' : 'gps-status'}`}>
                      {gpsStatus}
                    </p>
                  )}
                  {pendingStartCandidate && (
                    <div className="start-confirm-card search-confirm-card" role="alertdialog" aria-label="Confirm detected starting location">
                      <div>
                        <span className="confirm-label">Detected starting location</span>
                        <strong>{pendingStartCandidate.location.name}</strong>
                        {pendingStartCandidate.distanceMeters > 0 && (
                          <span className="confirm-distance">
                            About {pendingStartCandidate.distanceMeters} m away
                          </span>
                        )}
                      </div>
                      <div className="confirm-actions">
                        <button type="button" className="ghost-btn small-btn" onClick={cancelStartCandidate}>Cancel</button>
                        <button
                          type="button"
                          className="primary-btn small-btn"
                          onClick={() => {
                            confirmStartLocation(pendingStartCandidate.location);
                            navigate('/navigate');
                          }}
                        >
                          Confirm
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="smart-suggestions-block">
                <p className="smart-title">
                  <span aria-hidden="true">&#10022;</span> Smart suggestions
                </p>
                <div className="smart-chips" role="tablist" aria-label="Filter by location category">
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat.id}
                      className={`smart-chip ${activeCategory === cat.id ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {!query.trim() && activeCategory === 'all' && recentLocations.length > 0 && (
              <section className="search-section-group">
                <h2 className="section-subtitle">Recently viewed</h2>
                <div className="location-cards-list">
                  {recentLocations.map((loc) => (
                    <button
                      key={`recent-${loc.id}`}
                      type="button"
                      className={`location-result-card recent ${currentSelectedId === loc.id ? 'is-selected' : ''}`}
                      onClick={() => handleSelectLocation(loc)}
                    >
                      <span className="result-icon-circle" aria-hidden="true">
                        &#8634;
                      </span>
                      <span className="result-main">
                        <span className="result-title">{loc.name}</span>
                        <span className="result-sub">
                          {formatCategoryLabel(loc.category)} &bull; {loc.description}
                        </span>
                      </span>
                      <span className="suggestion-meta">
                        {currentSelectedId === loc.id
                          ? 'Selected'
                          : formatCategoryLabel(loc.category)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="search-section-group">
              <div className="results-header-row">
                <h2 className="section-subtitle">
                  {query.trim()
                    ? `Matching locations (${filteredLocations.length})`
                    : `Campus locations (${filteredLocations.length})`}
                </h2>
              </div>

              {filteredLocations.length > 0 ? (
                <div className="location-cards-list" role="listbox" aria-label="Campus locations">
                  {filteredLocations.map((loc, idx) => {
                    const isSelected = currentSelectedId === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        className={`location-result-card ${isSelected ? 'is-selected' : ''}`}
                        style={{ animationDelay: `${Math.min(idx * 25, 220)}ms` }}
                        onClick={() => handleSelectLocation(loc)}
                      >
                        <span className={`result-icon-circle cat-${loc.category}`} aria-hidden="true">
                          {loc.category === 'hostel'
                            ? 'H'
                            : loc.category === 'facility'
                              ? 'F'
                              : loc.category === 'landmark'
                                ? 'L'
                                : 'B'}
                        </span>
                        <span className="result-main">
                          <span className="result-title">{loc.name}</span>
                          <span className="result-sub">{loc.description}</span>
                          {loc.facilities && loc.facilities.length > 0 && (
                            <span className="result-facilities">
                              {loc.facilities.slice(0, 3).join(' • ')}
                            </span>
                          )}
                        </span>
                        <span className={`suggestion-meta ${isSelected ? 'selected-badge' : ''}`}>
                          {isSelected ? 'Selected' : formatCategoryLabel(loc.category)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="no-results">
                  No campus location matched &ldquo;{query.trim()}&rdquo;. Try searching for Main
                  Gate, Library, Bhavan, Block, Ball Canteen, or Hostel.
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
