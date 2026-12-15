import { useEffect, useRef, useState } from 'react';
import { searchBuildings } from '../services/api.js';

export function SearchBar({
  locations,
  query,
  onQueryChange,
  onResultsChange,
  onSubmitFirst,
  placeholder = 'Search buildings, blocks, hostels, library, canteen...',
  label = 'Search Campus Location',
  inputId = 'campus-location-search',
  autoFocus = false
}) {
  const inputRef = useRef(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (autoFocus && inputRef.current) {
      inputRef.current.focus();
    }
  }, [autoFocus]);

  useEffect(() => {
    const trimmed = query.trim();

    if (!trimmed) {
      setSearchError('');
      setIsSearching(false);
      onResultsChange(locations);
      return;
    }

    let cancelled = false;
    setIsSearching(true);

    const timer = setTimeout(async () => {
      try {
        const data = await searchBuildings(trimmed);
        if (!cancelled) {
          onResultsChange(data.buildings || []);
          setSearchError('');
        }
      } catch (err) {
        if (!cancelled) {
          const fallback = locations.filter((loc) =>
            [loc.name, loc.shortName, loc.category, loc.description, ...(loc.facilities || [])]
              .join(' ')
              .toLowerCase()
              .includes(trimmed.toLowerCase())
          );
          onResultsChange(fallback);
          setSearchError(err.message);
        }
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, 160);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, locations, onResultsChange]);

  function handleFormSubmit(event) {
    event.preventDefault();
    if (onSubmitFirst) {
      onSubmitFirst();
    }
  }

  return (
    <div className="search-input-block">
      <label htmlFor={inputId} className="field-label">
        {label}
      </label>
      <form onSubmit={handleFormSubmit} className="search-row">
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          value={query}
          placeholder={placeholder}
          onChange={(e) => onQueryChange(e.target.value)}
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              onQueryChange('');
              setSearchError('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            Clear
          </button>
        )}
      </form>
      {isSearching && <p className="hint-text">Searching campus locations...</p>}
      {searchError && <p className="hint-text">{searchError}</p>}
    </div>
  );
}
