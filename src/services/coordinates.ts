// Coordinate mapping from isometric image pixels to real-world lat/lng

// Image dimensions from the DZI
const IMAGE_WIDTH = 123904;
const IMAGE_HEIGHT = 100864;

export interface GeoCoordinates {
  lat: number;
  lng: number;
}

export interface ImageCoordinates {
  x: number;
  y: number;
}

// Calibration values computed from known landmarks:
// - Empire State Building: Image (45033, 43370) → (40.7484, -73.9857)
// - One World Trade Center: Image (33941, 51060) → (40.7127, -74.0134)
const calibration = {
  // Reference point: Empire State Building
  refImageX: 45033,
  refImageY: 43370,
  refLat: 40.7484,
  refLng: -73.9857,

  // Scale factors computed from two-point calibration
  latPerPixelX: 0.00000100,
  latPerPixelY: -0.00000319,
  lngPerPixelX: 0.00000319,
  lngPerPixelY: 0.00000100,
};

/**
 * Convert image pixel coordinates to geographic lat/lng
 */
export function imageToGeo(imageCoords: ImageCoordinates): GeoCoordinates {
  const dx = imageCoords.x - calibration.refImageX;
  const dy = imageCoords.y - calibration.refImageY;

  const lat = calibration.refLat +
    (dx * calibration.latPerPixelX) +
    (dy * calibration.latPerPixelY);

  const lng = calibration.refLng +
    (dx * calibration.lngPerPixelX) +
    (dy * calibration.lngPerPixelY);

  return { lat, lng };
}

/**
 * Convert geographic coordinates to image pixel coordinates
 */
export function geoToImage(geoCoords: GeoCoordinates): ImageCoordinates {
  const dLat = geoCoords.lat - calibration.refLat;
  const dLng = geoCoords.lng - calibration.refLng;

  // Using matrix inverse for the 2x2 system
  const det = calibration.latPerPixelX * calibration.lngPerPixelY -
              calibration.latPerPixelY * calibration.lngPerPixelX;

  if (Math.abs(det) < 1e-20) {
    return {
      x: calibration.refImageX + Math.round(dLng / calibration.lngPerPixelX),
      y: calibration.refImageY + Math.round(dLat / calibration.latPerPixelY),
    };
  }

  const dx = (dLat * calibration.lngPerPixelY - dLng * calibration.latPerPixelY) / det;
  const dy = (dLng * calibration.latPerPixelX - dLat * calibration.lngPerPixelX) / det;

  return {
    x: Math.round(calibration.refImageX + dx),
    y: Math.round(calibration.refImageY + dy),
  };
}

export { IMAGE_WIDTH, IMAGE_HEIGHT };
