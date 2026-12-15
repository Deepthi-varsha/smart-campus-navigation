export function DestinationInfo({
  location,
  onSetAsStart,
  onSetAsDestination
}) {
  if (!location) {
    return (
      <section className="card info-card muted-card">
        <h2>Destination Details</h2>
        <p className="hint-text">
          Search for a building or click any marker on the map to inspect its
          details and facilities.
        </p>
      </section>
    );
  }

  return (
    <section key={location.id} className="card info-card info-card-enter">
      <div className="card-header-row">
        <h2>{location.name}</h2>
        <span className="category-pill">{location.category}</span>
      </div>
      <p className="description-text">{location.description}</p>

      {location.facilities && location.facilities.length > 0 && (
        <div className="tag-list" aria-label="Facilities">
          {location.facilities.map((facility) => (
            <span key={facility} className="facility-tag">
              {facility}
            </span>
          ))}
        </div>
      )}

      <p className="coords-text">
        Coordinates: {location.lat.toFixed(5)}° N, {location.lng.toFixed(5)}° E
      </p>

      <div className="action-row">
        <button
          type="button"
          className="secondary-btn"
          onClick={() => onSetAsStart(location.id)}
        >
          Set as Start
        </button>
        <button
          type="button"
          className="primary-btn"
          onClick={() => onSetAsDestination(location.id)}
        >
          Set as Destination
        </button>
      </div>
    </section>
  );
}
