import { useState, useCallback, useRef } from 'react';
import IsometricMap from './components/IsometricMap';
import type { IsometricMapRef } from './components/IsometricMap';
import InfoPanel from './components/InfoPanel';
import SearchBar from './components/SearchBar';
import { imageToGeo, geoToImage } from './services/coordinates';
import type { GeoCoordinates } from './services/coordinates';
import { getBuildingAtLocation } from './services/buildingData';
import type { BuildingInfo } from './services/buildingData';
import { getPlaceDetails, getNearbyPlaces } from './services/googlePlaces';
import type { PlaceDetails } from './services/googlePlaces';
import './App.css';

interface ClickInfo {
  x: number;
  y: number;
  imageX: number;
  imageY: number;
}

function App() {
  const [imageCoords, setImageCoords] = useState<{ x: number; y: number } | null>(null);
  const [geoCoords, setGeoCoords] = useState<GeoCoordinates | null>(null);
  const [building, setBuilding] = useState<BuildingInfo | null>(null);
  const [placeDetails, setPlaceDetails] = useState<PlaceDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const mapRef = useRef<IsometricMapRef | null>(null);

  const handleMapClick = useCallback(async (clickInfo: ClickInfo) => {
    const imgCoords = { x: clickInfo.imageX, y: clickInfo.imageY };
    setImageCoords(imgCoords);

    // Convert to geographic coordinates
    const geo = imageToGeo(imgCoords);
    setGeoCoords(geo);

    // Reset info and start loading
    setBuilding(null);
    setPlaceDetails(null);
    setLoading(true);

    try {
      // Fetch building data and nearby places in parallel
      const [buildingInfo, nearbyPlaces] = await Promise.all([
        getBuildingAtLocation(geo),
        getNearbyPlaces(geo.lat, geo.lng, 30)
      ]);

      setBuilding(buildingInfo);

      // If we found a nearby place, get its details
      if (nearbyPlaces.length > 0) {
        const details = await getPlaceDetails(nearbyPlaces[0].placeId);
        setPlaceDetails(details);
      }
    } catch (error) {
      console.error('Error fetching location data:', error);
      setBuilding(null);
      setPlaceDetails(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleClose = useCallback(() => {
    setImageCoords(null);
    setGeoCoords(null);
    setBuilding(null);
    setPlaceDetails(null);
  }, []);

  // Search handler - pan to location and show details
  const handleLocationSelect = useCallback(async (lat: number, lng: number, name: string, placeId?: string) => {
    const imagePos = geoToImage({ lat, lng });

    // Pan the map to this location
    if (mapRef.current) {
      mapRef.current.panTo(imagePos.x, imagePos.y);
    }

    // Set coordinates
    setImageCoords(imagePos);
    setGeoCoords({ lat, lng });
    setBuilding(null);
    setPlaceDetails(null);
    setLoading(true);

    try {
      // Fetch place details and building data in parallel
      const [details, buildingInfo] = await Promise.all([
        placeId ? getPlaceDetails(placeId) : Promise.resolve(null),
        getBuildingAtLocation({ lat, lng })
      ]);

      setPlaceDetails(details);
      setBuilding(buildingInfo);
    } catch (error) {
      console.error('Error fetching place details:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="app">
      <div className={`sidebar ${sidebarOpen ? 'open' : 'closed'}`}>
        <div className="app-title">
          <h1>Isometric NYC</h1>
          <p>Explore New York City in 3D</p>
        </div>
        <div className="search-container">
          <SearchBar onLocationSelect={handleLocationSelect} />
        </div>
        <div className="sidebar-content">
          <div className="sidebar-section">
            <div className="sidebar-section-title">About</div>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)', margin: 0, lineHeight: 1.5 }}>
              Click anywhere on the map to explore buildings and locations across New York City. Search for restaurants, stores, landmarks and more.
            </p>
          </div>
        </div>
      </div>

      <button
        type="button"
        className={`sidebar-toggle ${sidebarOpen ? 'open' : 'closed'}`}
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          {sidebarOpen ? (
            <path d="M15 18l-6-6 6-6" />
          ) : (
            <path d="M9 18l6-6-6-6" />
          )}
        </svg>
      </button>

      <main className="map-container">
        <IsometricMap onMapClick={handleMapClick} ref={mapRef} />
      </main>

      <InfoPanel
        imageCoords={imageCoords}
        geoCoords={geoCoords}
        building={building}
        placeDetails={placeDetails}
        loading={loading}
        onClose={handleClose}
      />
    </div>
  );
}

export default App;
