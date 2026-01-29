import { useState } from 'react';
import type { PlaceDetails } from '../services/googlePlaces';
import { getDisplayType, formatPriceLevel } from '../services/googlePlaces';
import type { BuildingInfo } from '../services/buildingData';
import { getBuildingClassDescription } from '../services/buildingData';

interface InfoPanelProps {
  imageCoords: { x: number; y: number } | null;
  geoCoords: { lat: number; lng: number } | null;
  building: BuildingInfo | null;
  placeDetails: PlaceDetails | null;
  loading: boolean;
  onClose: () => void;
}

export default function InfoPanel({
  imageCoords,
  geoCoords,
  building,
  placeDetails,
  loading,
  onClose
}: InfoPanelProps) {
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [showAllHours, setShowAllHours] = useState(false);
  const [showAllReviews, setShowAllReviews] = useState(false);

  if (!imageCoords) return null;

  const mapsUrl = geoCoords
    ? `https://www.google.com/maps?q=${geoCoords.lat},${geoCoords.lng}`
    : null;

  const place = placeDetails;
  const hasPhotos = place?.photos && place.photos.length > 0;

  return (
    <div className="info-panel">
      <button
        type="button"
        className="close-btn"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close"
      >
        &times;
      </button>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
          <p>Looking up location...</p>
        </div>
      ) : place ? (
        <>
          {/* Photo Carousel */}
          {hasPhotos && (
            <div className="photo-carousel">
              <img
                src={place.photos![activePhotoIndex]}
                alt={place.name}
                className="place-photo"
              />
              {place.photos!.length > 1 && (
                <div className="photo-nav">
                  <button
                    onClick={() => setActivePhotoIndex(i => i > 0 ? i - 1 : place.photos!.length - 1)}
                    className="photo-nav-btn"
                  >
                    ‹
                  </button>
                  <span className="photo-count">
                    {activePhotoIndex + 1} / {place.photos!.length}
                  </span>
                  <button
                    onClick={() => setActivePhotoIndex(i => i < place.photos!.length - 1 ? i + 1 : 0)}
                    className="photo-nav-btn"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          )}

          <div className="info-panel-header">
            <h3>{place.name}</h3>

            {/* Rating & Price */}
            <div className="place-meta">
              {place.rating && (
                <span className="place-rating">
                  <span className="star">★</span> {place.rating.toFixed(1)}
                  {place.userRatingsTotal && (
                    <span className="rating-count">({place.userRatingsTotal.toLocaleString()})</span>
                  )}
                </span>
              )}
              {place.priceLevel !== undefined && (
                <span className="place-price">{formatPriceLevel(place.priceLevel)}</span>
              )}
              <span className="place-type">{getDisplayType(place.types)}</span>
            </div>

            {/* Open/Closed Status */}
            {place.openingHours && (
              <span className={`open-status ${place.openingHours.openNow ? 'open' : 'closed'}`}>
                {place.openingHours.openNow ? 'Open now' : 'Closed'}
              </span>
            )}

            <p className="address-line">{place.address}</p>
          </div>

          <div className="info-content">
            {/* Editorial Summary */}
            {place.editorialSummary && (
              <p className="editorial-summary">{place.editorialSummary}</p>
            )}

            {/* Contact & Links */}
            <div className="contact-section">
              {place.formattedPhone && (
                <a href={`tel:${place.formattedPhone}`} className="contact-link">
                  <span className="contact-icon">📞</span>
                  {place.formattedPhone}
                </a>
              )}
              {place.website && (
                <a href={place.website} target="_blank" rel="noopener noreferrer" className="contact-link">
                  <span className="contact-icon">🌐</span>
                  Visit website
                </a>
              )}
            </div>

            {/* Opening Hours */}
            {place.openingHours?.weekdayText && place.openingHours.weekdayText.length > 0 && (
              <div className="hours-section">
                <button
                  className="hours-toggle"
                  onClick={() => setShowAllHours(!showAllHours)}
                >
                  <span>Hours</span>
                  <span className="toggle-icon">{showAllHours ? '−' : '+'}</span>
                </button>
                {showAllHours && (
                  <ul className="hours-list">
                    {place.openingHours.weekdayText.map((day, i) => (
                      <li key={i}>{day}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            {/* Reviews */}
            {place.reviews && place.reviews.length > 0 && (
              <div className="reviews-section">
                <button
                  className="reviews-toggle"
                  onClick={() => setShowAllReviews(!showAllReviews)}
                >
                  <span>Reviews ({place.reviews.length})</span>
                  <span className="toggle-icon">{showAllReviews ? '−' : '+'}</span>
                </button>
                {showAllReviews && (
                  <div className="reviews-list">
                    {place.reviews.slice(0, 3).map((review, i) => (
                      <div key={i} className="review-item">
                        <div className="review-header">
                          <span className="review-rating">
                            {'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}
                          </span>
                          <span className="review-time">{review.relativeTime}</span>
                        </div>
                        <p className="review-text">{review.text}</p>
                        <span className="review-author">— {review.authorName}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Building Data (if available) */}
            {building && (building.numFloors || building.yearBuilt) && (
              <div className="building-section">
                <div className="section-title">Building Info</div>
                <div className="info-grid">
                  {building.numFloors && (
                    <div className="info-item">
                      <span className="label">Floors</span>
                      <span className="value">{building.numFloors}</span>
                    </div>
                  )}
                  {building.yearBuilt && building.yearBuilt > 1800 && (
                    <div className="info-item">
                      <span className="label">Year Built</span>
                      <span className="value">{building.yearBuilt}</span>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </>
      ) : building ? (
        <>
          <div className="info-panel-header">
            <h3>{building.name || building.address}</h3>
            {building.name && <p className="address-line">{building.address}</p>}
            {building.neighborhood && (
              <p className="location-line">{building.neighborhood}, {building.borough || 'Manhattan'}</p>
            )}
            {building.type && <span className="building-type">{building.type}</span>}
          </div>

          <div className="info-content">
            {(building.numFloors || building.yearBuilt || building.numUnits || building.buildingArea) && (
              <div className="info-grid">
                {building.numFloors && (
                  <div className="info-item">
                    <span className="label">Floors</span>
                    <span className="value">{building.numFloors}</span>
                  </div>
                )}
                {building.yearBuilt && building.yearBuilt > 1800 && (
                  <div className="info-item">
                    <span className="label">Year Built</span>
                    <span className="value">{building.yearBuilt}</span>
                  </div>
                )}
                {building.numUnits && (
                  <div className="info-item">
                    <span className="label">Units</span>
                    <span className="value">{building.numUnits.toLocaleString()}</span>
                  </div>
                )}
                {building.buildingArea && (
                  <div className="info-item">
                    <span className="label">Area</span>
                    <span className="value">{(building.buildingArea / 1000).toFixed(0)}k</span>
                  </div>
                )}
              </div>
            )}

            {(building.landUse || building.buildingClass || building.zoneDist || building.ownerName) && (
              <div className="info-details">
                {building.landUse && <p><strong>Land Use</strong> {building.landUse}</p>}
                {building.buildingClass && (
                  <p><strong>Class</strong> {building.buildingClass} ({getBuildingClassDescription(building.buildingClass)})</p>
                )}
                {building.zoneDist && <p><strong>Zoning</strong> {building.zoneDist}</p>}
                {building.ownerName && building.ownerName !== 'Unknown' && building.ownerName !== '' && (
                  <p><strong>Owner</strong> {building.ownerName}</p>
                )}
              </div>
            )}

            {(building.bbl || building.postcode) && (
              <div className="info-meta">
                {building.bbl && <p><strong>BBL</strong> {building.bbl}</p>}
                {building.postcode && <p><strong>ZIP</strong> {building.postcode}</p>}
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="info-panel-header">
            <h3>Selected Location</h3>
            <p className="address-line">
              {geoCoords?.lat.toFixed(5)}, {geoCoords?.lng.toFixed(5)}
            </p>
          </div>
          <div className="info-content">
            <p className="no-data">No place data available for this location.</p>
          </div>
        </>
      )}

      <div className="info-footer">
        {mapsUrl && (
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="maps-link">
            Open in Maps
          </a>
        )}
        <small>{imageCoords.x}, {imageCoords.y}</small>
      </div>
    </div>
  );
}
