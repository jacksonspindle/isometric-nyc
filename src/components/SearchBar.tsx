import { useState, useCallback } from 'react';
import { searchPlaces, getDisplayType } from '../services/googlePlaces';
import type { PlaceSearchResult } from '../services/googlePlaces';

interface SearchBarProps {
  onLocationSelect: (lat: number, lng: number, name: string, placeId?: string) => void;
}

export default function SearchBar({ onLocationSelect }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<PlaceSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const search = useCallback(async () => {
    if (!query.trim()) return;

    setLoading(true);
    setShowResults(true);

    try {
      const places = await searchPlaces(query);
      setResults(places);
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      search();
    }
  };

  const handleSelect = (result: PlaceSearchResult) => {
    onLocationSelect(result.lat, result.lng, result.name, result.placeId);
    setShowResults(false);
    setQuery('');
  };

  return (
    <div className="search-bar">
      <div className="search-input-wrapper">
        <span className="search-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="11" cy="11" r="8"/>
            <path d="m21 21-4.35-4.35"/>
          </svg>
        </span>
        <input
          type="text"
          placeholder="Search places, restaurants, stores..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
        />
      </div>

      {showResults && (loading || results.length > 0) && (
        <div className="search-results">
          {loading ? (
            <div className="search-loading">
              <div className="spinner-small"></div>
              <span>Searching...</span>
            </div>
          ) : (
            results.map((result) => (
              <div
                key={result.placeId}
                className="search-result-item"
                onClick={() => handleSelect(result)}
              >
                <div className="search-result-main">
                  <strong>{result.name}</strong>
                  {result.rating && (
                    <span className="search-result-rating">
                      ★ {result.rating.toFixed(1)}
                    </span>
                  )}
                </div>
                <small>
                  <span className="search-result-type">{getDisplayType(result.types)}</span>
                  {result.address && ` · ${result.address.split(',')[0]}`}
                </small>
              </div>
            ))
          )}
        </div>
      )}

      {showResults && !loading && results.length === 0 && query && (
        <div className="search-results">
          <div className="search-no-results">No results found</div>
        </div>
      )}
    </div>
  );
}
